use axum::{
    extract::{DefaultBodyLimit, State},
    http::{header, HeaderMap, StatusCode},
    response::{IntoResponse, Response},
    routing::{get, post},
    Json, Router,
};
use chrono::{DateTime, Utc};
use clickhouse::Client;
use serde::{Deserialize, Serialize};
use std::{env, net::SocketAddr, sync::Arc};
use tower_http::trace::TraceLayer;
use tracing::{error, info};
use uuid::Uuid;

#[derive(Clone)]
struct AppState {
    clickhouse: Client,
    api_key: Arc<String>,
}

fn empty_attributes() -> serde_json::Value {
    serde_json::Value::Object(serde_json::Map::new())
}

#[derive(Debug, Deserialize)]
struct EventInput {
    event_name: String,
    source: String,
    occurred_at: DateTime<Utc>,
    #[serde(default = "empty_attributes")]
    attributes: serde_json::Value,
}

#[derive(Debug, Serialize, clickhouse::Row)]
struct StoredEvent {
    event_id: String,
    event_name: String,
    source: String,
    occurred_at: DateTime<Utc>,
    received_at: DateTime<Utc>,
    attributes: String,
}

#[derive(Serialize)]
struct Accepted {
    accepted: bool,
    event_id: String,
    received_at: DateTime<Utc>,
}

#[derive(Serialize)]
struct ErrorBody {
    error: &'static str,
    message: &'static str,
}

#[tokio::main]
async fn main() {
    dotenvy::dotenv().ok();
    tracing_subscriber::fmt()
        .with_env_filter(env::var("RUST_LOG").unwrap_or_else(|_| "info".into()))
        .init();

    let host = env::var("ENGINE_HOST").unwrap_or_else(|_| "0.0.0.0".into());
    let port = env::var("ENGINE_PORT")
        .or_else(|_| env::var("PORT"))
        .unwrap_or_else(|_| "8080".into());
    let address: SocketAddr = format!("{host}:{port}")
        .parse()
        .expect("invalid engine bind address");
    let api_key = env::var("INGESTION_API_KEY")
        .expect("INGESTION_API_KEY must be configured");
    assert!(!api_key.trim().is_empty(), "INGESTION_API_KEY must not be empty");

    let database = env::var("CLICKHOUSE_DATABASE").unwrap_or_else(|_| "pulse".into());
    let url = env::var("CLICKHOUSE_URL")
        .unwrap_or_else(|_| "http://127.0.0.1:8123".into());
    let client = Client::default().with_url(url).with_database(database);
    let state = AppState {
        clickhouse: client,
        api_key: Arc::new(api_key),
    };
    let max_bytes = env::var("MAX_EVENT_BYTES")
        .ok()
        .and_then(|value| value.parse().ok())
        .unwrap_or(65_536);

    let app = Router::new()
        .route("/healthz", get(health))
        .route("/v1/events", post(ingest_event))
        .layer(DefaultBodyLimit::max(max_bytes))
        .layer(TraceLayer::new_for_http())
        .with_state(state);

    info!(%address, "Pulse ingestion engine starting");
    let listener = tokio::net::TcpListener::bind(address)
        .await
        .expect("failed to bind");
    axum::serve(listener, app)
        .with_graceful_shutdown(shutdown_signal())
        .await
        .expect("server failed");
}

async fn health() -> impl IntoResponse {
    (
        StatusCode::OK,
        Json(serde_json::json!({"status": "ok", "service": "pulse-engine"})),
    )
}

async fn ingest_event(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(input): Json<EventInput>,
) -> Response {
    if !authorized(&headers, &state.api_key) {
        return api_error(
            StatusCode::UNAUTHORIZED,
            "unauthorized",
            "مفتاح الوصول غير صالح.",
        );
    }

    if validate_event(&input).is_err() {
        return api_error(
            StatusCode::UNPROCESSABLE_ENTITY,
            "invalid_event",
            "بيانات الحدث غير صالحة.",
        );
    }

    let received_at = Utc::now();
    let event_id = Uuid::new_v4().to_string();
    let row = StoredEvent {
        event_id: event_id.clone(),
        event_name: input.event_name,
        source: input.source,
        occurred_at: input.occurred_at,
        received_at,
        attributes: input.attributes.to_string(),
    };

    let result = async {
        let mut insert = state.clickhouse.insert("events")?;
        insert.write(&row).await?;
        insert.end().await
    }
    .await;

    if let Err(error) = result {
        error!(%error, "event persistence failed");
        return api_error(
            StatusCode::SERVICE_UNAVAILABLE,
            "storage_unavailable",
            "تعذر حفظ الحدث حالياً. أعد المحاولة لاحقاً.",
        );
    }

    (
        StatusCode::ACCEPTED,
        Json(Accepted {
            accepted: true,
            event_id,
            received_at,
        }),
    )
        .into_response()
}

fn validate_event(input: &EventInput) -> Result<(), &'static str> {
    if input.event_name.trim().is_empty() {
        return Err("event_name is required");
    }
    if input.event_name.len() > 160 {
        return Err("event_name exceeds 160 bytes");
    }
    if input.source.trim().is_empty() {
        return Err("source is required");
    }
    if input.source.len() > 120 {
        return Err("source exceeds 120 bytes");
    }
    if !input.attributes.is_object() {
        return Err("attributes must be a JSON object");
    }

    Ok(())
}

fn authorized(headers: &HeaderMap, expected: &str) -> bool {
    let Some(value) = headers
        .get(header::AUTHORIZATION)
        .and_then(|value| value.to_str().ok())
    else {
        return false;
    };
    let Some(provided) = value.strip_prefix("Bearer ") else {
        return false;
    };

    let left = provided.as_bytes();
    let right = expected.as_bytes();
    if left.len() != right.len() {
        return false;
    }

    left.iter()
        .zip(right.iter())
        .fold(0_u8, |difference, (a, b)| difference | (a ^ b))
        == 0
}

fn api_error(status: StatusCode, code: &'static str, message: &'static str) -> Response {
    (
        status,
        Json(ErrorBody {
            error: code,
            message,
        }),
    )
        .into_response()
}

async fn shutdown_signal() {
    let _ = tokio::signal::ctrl_c().await;
    info!("shutdown signal received");
}
#[cfg(test)]
mod tests {
    use super::*;
    use axum::http::HeaderValue;

    fn valid_event() -> EventInput {
        EventInput {
            event_name: "user.signed_in".into(),
            source: "web-app".into(),
            occurred_at: "2026-12-23T12:00:00Z".parse().unwrap(),
            attributes: serde_json::json!({"user_id": "usr_123"}),
        }
    }

    #[test]
    fn accepts_a_valid_event() {
        assert!(validate_event(&valid_event()).is_ok());
    }

    #[test]
    fn defaults_missing_attributes_to_an_empty_object() {
        let event: EventInput = serde_json::from_value(serde_json::json!({
            "event_name": "user.signed_in",
            "source": "web-app",
            "occurred_at": "2026-12-23T12:00:00Z"
        }))
        .unwrap();

        assert_eq!(event.attributes, serde_json::json!({}));
        assert!(validate_event(&event).is_ok());
    }

    #[test]
    fn rejects_an_empty_event_name() {
        let mut event = valid_event();
        event.event_name = "   ".into();
        assert_eq!(validate_event(&event), Err("event_name is required"));
    }

    #[test]
    fn rejects_an_event_name_over_the_limit() {
        let mut event = valid_event();
        event.event_name = "x".repeat(161);
        assert_eq!(
            validate_event(&event),
            Err("event_name exceeds 160 bytes")
        );
    }

    #[test]
    fn rejects_an_empty_source() {
        let mut event = valid_event();
        event.source.clear();
        assert_eq!(validate_event(&event), Err("source is required"));
    }

    #[test]
    fn rejects_a_source_over_the_limit() {
        let mut event = valid_event();
        event.source = "x".repeat(121);
        assert_eq!(validate_event(&event), Err("source exceeds 120 bytes"));
    }

    #[test]
    fn rejects_non_object_attributes() {
        let mut event = valid_event();
        event.attributes = serde_json::json!(["not", "an", "object"]);
        assert_eq!(
            validate_event(&event),
            Err("attributes must be a JSON object")
        );
    }

    #[test]
    fn accepts_the_configured_bearer_token() {
        let mut headers = HeaderMap::new();
        headers.insert(
            header::AUTHORIZATION,
            HeaderValue::from_static("Bearer test-secret"),
        );
        assert!(authorized(&headers, "test-secret"));
    }

    #[test]
    fn rejects_missing_or_invalid_bearer_tokens() {
        assert!(!authorized(&HeaderMap::new(), "test-secret"));

        let mut headers = HeaderMap::new();
        headers.insert(
            header::AUTHORIZATION,
            HeaderValue::from_static("Basic test-secret"),
        );
        assert!(!authorized(&headers, "test-secret"));
    }

    #[test]
    fn rejects_a_wrong_bearer_token() {
        let mut headers = HeaderMap::new();
        headers.insert(
            header::AUTHORIZATION,
            HeaderValue::from_static("Bearer wrong-secret"),
        );
        assert!(!authorized(&headers, "test-secret"));
    }
}

