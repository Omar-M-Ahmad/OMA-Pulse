use axum::{
    extract::{DefaultBodyLimit, State},
    http::{header, HeaderMap, StatusCode},
    response::{IntoResponse, Response},
    routing::{get, post},
    Json, Router,
};
use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use sqlx::{
    postgres::{PgConnectOptions, PgPoolOptions, PgSslMode},
    PgPool, Row,
};
use std::{env, net::SocketAddr, str::FromStr, time::Duration};
use tower_http::trace::TraceLayer;
use tracing::{error, info, warn};
use uuid::Uuid;

#[derive(Clone)]
struct AppState {
    database: PgPool,
}

fn remove_unsupported_channel_binding_parameter(database_url: &str) -> String {
    let Some((base, query)) = database_url.split_once('?') else {
        return database_url.to_owned();
    };
    let parameters = query
        .split('&')
        .filter(|parameter| !parameter.starts_with("channel_binding="))
        .collect::<Vec<_>>();

    if parameters.is_empty() {
        base.to_owned()
    } else {
        format!("{base}?{}", parameters.join("&"))
    }
}

fn empty_attributes() -> serde_json::Value {
    serde_json::Value::Object(serde_json::Map::new())
}

fn default_severity() -> String {
    "info".to_owned()
}

#[derive(Debug, Deserialize)]
struct EventInput {
    event_name: String,
    source: String,
    occurred_at: DateTime<Utc>,
    #[serde(default = "empty_attributes")]
    attributes: serde_json::Value,
    #[serde(default = "default_severity")]
    severity: String,
}

#[derive(Debug, Serialize)]
struct Accepted {
    accepted: bool,
    duplicate: bool,
    event_id: Uuid,
    received_at: DateTime<Utc>,
    triggered_alerts: u64,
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
        .unwrap_or_else(|_| "8081".into());
    let address: SocketAddr = format!("{host}:{port}")
        .parse()
        .expect("invalid engine bind address");

    let database_url = env::var("DB_URL")
        .or_else(|_| env::var("DATABASE_URL"))
        .expect("DB_URL or DATABASE_URL must be configured");
    let normalized_database_url = remove_unsupported_channel_binding_parameter(&database_url);
    let options = PgConnectOptions::from_str(&normalized_database_url)
        .expect("invalid PostgreSQL connection URL");
    let options = if database_url.contains(".neon.tech") {
        options.ssl_mode(PgSslMode::VerifyFull)
    } else {
        options
    }
    .statement_cache_capacity(0);
    let database = PgPoolOptions::new()
        .max_connections(5)
        .acquire_timeout(Duration::from_secs(30))
        .connect_lazy_with(options);

    let readiness_pool = database.clone();
    tokio::spawn(async move {
        let mut retry_delay = Duration::from_secs(2);
        loop {
            match sqlx::query("SELECT 1").execute(&readiness_pool).await {
                Ok(_) => {
                    info!("PostgreSQL connection ready");
                    break;
                }
                Err(error) => {
                    warn!(%error, "PostgreSQL readiness probe failed");
                    tokio::time::sleep(retry_delay).await;
                    retry_delay = (retry_delay * 2).min(Duration::from_secs(30));
                }
            }
        }
    });

    let state = AppState { database };
    let max_bytes = env::var("MAX_EVENT_BYTES")
        .ok()
        .and_then(|value| value.parse().ok())
        .unwrap_or(65_536);

    let app = Router::new()
        .route("/healthz", get(health))
        .route("/readyz", get(readiness))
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

async fn readiness(State(state): State<AppState>) -> Response {
    match sqlx::query("SELECT 1").execute(&state.database).await {
        Ok(_) => (
            StatusCode::OK,
            Json(serde_json::json!({"status": "ready", "database": "connected"})),
        )
            .into_response(),
        Err(error) => {
            error!(%error, "database readiness check failed");
            api_error(
                StatusCode::SERVICE_UNAVAILABLE,
                "database_unavailable",
                "مخزن الأحداث غير متاح حالياً.",
            )
        }
    }
}

async fn ingest_event(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(input): Json<EventInput>,
) -> Response {
    let Some(token) = bearer_token(&headers) else {
        return api_error(
            StatusCode::UNAUTHORIZED,
            "unauthorized",
            "مفتاح المشروع مفقود أو غير صالح.",
        );
    };

    if validate_event(&input).is_err() {
        return api_error(
            StatusCode::UNPROCESSABLE_ENTITY,
            "invalid_event",
            "بيانات الحدث غير صالحة.",
        );
    }

    let idempotency_key = match headers
        .get("Idempotency-Key")
        .and_then(|value| value.to_str().ok())
    {
        Some(value) if value.trim().is_empty() || value.len() > 128 => {
            return api_error(
                StatusCode::BAD_REQUEST,
                "invalid_idempotency_key",
                "قيمة Idempotency-Key غير صالحة.",
            );
        }
        Some(value) => Some(value.to_owned()),
        None => None,
    };

    let credential = match lookup_project_credentials(&state.database, token).await {
        Ok(Some(credential)) => credential,
        Ok(None) => {
            return api_error(
                StatusCode::UNAUTHORIZED,
                "unauthorized",
                "مفتاح المشروع مفقود أو غير صالح.",
            );
        }
        Err(error) => {
            error!(%error, "project key lookup failed");
            return api_error(
                StatusCode::SERVICE_UNAVAILABLE,
                "database_unavailable",
                "تعذر التحقق من مفتاح المشروع حالياً.",
            );
        }
    };

    match persist_event(
        &state.database,
        credential.key_id,
        credential.project_id,
        credential.organization_id,
        &input,
        idempotency_key.as_deref(),
    )
    .await
    {
        Ok(result) => (
            StatusCode::ACCEPTED,
            Json(Accepted {
                accepted: true,
                duplicate: result.duplicate,
                event_id: result.event_id,
                received_at: result.received_at,
                triggered_alerts: result.triggered_alerts,
            }),
        )
            .into_response(),
        Err(error) => {
            error!(%error, project_id = credential.project_id, "event persistence or alert evaluation failed");
            api_error(
                StatusCode::SERVICE_UNAVAILABLE,
                "persistence_failed",
                "تعذر حفظ الحدث أو تقييم التنبيهات. أعد المحاولة باستخدام Idempotency-Key نفسه.",
            )
        }
    }
}

struct ProjectCredentials {
    key_id: i64,
    project_id: i64,
    organization_id: i64,
}

async fn lookup_project_credentials(
    pool: &PgPool,
    token: &str,
) -> Result<Option<ProjectCredentials>, sqlx::Error> {
    let row = sqlx::query(
        "SELECT keys.id AS key_id, projects.id AS project_id, projects.organization_id
         FROM project_api_keys AS keys
         INNER JOIN projects ON projects.id = keys.project_id
         WHERE keys.key_hash = $1
           AND keys.revoked_at IS NULL
           AND projects.is_demo IS FALSE
         LIMIT 1",
    )
    .bind(hash_api_key(token))
    .fetch_optional(pool)
    .await?;

    let Some(row) = row else {
        return Ok(None);
    };

    Ok(Some(ProjectCredentials {
        key_id: row.try_get("key_id")?,
        project_id: row.try_get("project_id")?,
        organization_id: row.try_get("organization_id")?,
    }))
}

struct PersistedEvent {
    event_id: Uuid,
    received_at: DateTime<Utc>,
    duplicate: bool,
    triggered_alerts: u64,
}

async fn persist_event(
    pool: &PgPool,
    key_id: i64,
    project_id: i64,
    organization_id: i64,
    input: &EventInput,
    idempotency_key: Option<&str>,
) -> Result<PersistedEvent, sqlx::Error> {
    let mut transaction = pool.begin().await?;
    let event_id = Uuid::new_v4();
    let received_at = Utc::now();

    let inserted = sqlx::query(
        "INSERT INTO events
            (id, organization_id, project_id, event_name, source, severity,
             occurred_at, received_at, attributes, idempotency_key, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $8, $8)
         ON CONFLICT (project_id, idempotency_key) DO NOTHING
         RETURNING id, received_at",
    )
    .bind(event_id)
    .bind(organization_id)
    .bind(project_id)
    .bind(&input.event_name)
    .bind(&input.source)
    .bind(&input.severity)
    .bind(input.occurred_at)
    .bind(received_at)
    .bind(&input.attributes)
    .bind(idempotency_key)
    .fetch_optional(&mut *transaction)
    .await?;

    let Some(inserted) = inserted else {
        let existing = sqlx::query(
            "SELECT id, received_at FROM events WHERE project_id = $1 AND idempotency_key = $2",
        )
        .bind(project_id)
        .bind(idempotency_key)
        .fetch_one(&mut *transaction)
        .await?;
        let existing_id: Uuid = existing.try_get("id")?;
        let existing_received_at: DateTime<Utc> = existing.try_get("received_at")?;
        transaction.commit().await?;
        return Ok(PersistedEvent {
            event_id: existing_id,
            received_at: existing_received_at,
            duplicate: true,
            triggered_alerts: 0,
        });
    };
    let received_at: DateTime<Utc> = inserted.try_get("received_at")?;

    sqlx::query("UPDATE project_api_keys SET last_used_at = $1, updated_at = $1 WHERE id = $2")
        .bind(received_at)
        .bind(key_id)
        .execute(&mut *transaction)
        .await?;

    let rules = sqlx::query(
        "SELECT id, threshold, window_minutes
         FROM alert_rules
         WHERE project_id = $1 AND event_name = $2 AND enabled IS TRUE
         FOR UPDATE",
    )
    .bind(project_id)
    .bind(&input.event_name)
    .fetch_all(&mut *transaction)
    .await?;

    let mut triggered_alerts = 0_u64;
    for rule in rules {
        let rule_id: i64 = rule.try_get("id")?;
        let threshold: i32 = rule.try_get("threshold")?;
        let window_minutes: i32 = rule.try_get("window_minutes")?;
        let window_seconds = i64::from(window_minutes) * 60;
        let epoch = received_at.timestamp();
        let window_start = epoch - epoch.rem_euclid(window_seconds);
        let window_started_at = DateTime::<Utc>::from_timestamp(window_start, 0)
            .expect("valid alert window timestamp");

        let count: i64 = sqlx::query(
            "SELECT COUNT(*)::BIGINT AS total
             FROM events
             WHERE project_id = $1
               AND event_name = $2
               AND received_at >= $3
               AND received_at < $4",
        )
        .bind(project_id)
        .bind(&input.event_name)
        .bind(window_started_at)
        .bind(window_started_at + chrono::Duration::seconds(window_seconds))
        .fetch_one(&mut *transaction)
        .await?
        .try_get("total")?;

        if count >= i64::from(threshold) {
            let incident = sqlx::query(
                "INSERT INTO alert_incidents
                    (organization_id, project_id, alert_rule_id, event_name, threshold,
                     observed_count, window_started_at, triggered_at, created_at, updated_at)
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $8, $8)
                 ON CONFLICT (alert_rule_id, window_started_at) DO NOTHING
                 RETURNING id",
            )
            .bind(organization_id)
            .bind(project_id)
            .bind(rule_id)
            .bind(&input.event_name)
            .bind(threshold)
            .bind(count)
            .bind(window_started_at)
            .bind(received_at)
            .fetch_optional(&mut *transaction)
            .await?;

            if incident.is_some() {
                triggered_alerts += 1;
            }
        }
    }

    transaction.commit().await?;
    Ok(PersistedEvent {
        event_id,
        received_at,
        duplicate: false,
        triggered_alerts,
    })
}

fn validate_event(input: &EventInput) -> Result<(), &'static str> {
    if input.event_name.trim().is_empty() || input.event_name.len() > 160 {
        return Err("invalid event name");
    }
    if input.source.trim().is_empty() || input.source.len() > 120 {
        return Err("invalid source");
    }
    if !input.attributes.is_object() {
        return Err("attributes must be an object");
    }
    if !matches!(input.severity.as_str(), "info" | "warning" | "error" | "critical") {
        return Err("invalid severity");
    }
    Ok(())
}

fn bearer_token(headers: &HeaderMap) -> Option<&str> {
    headers
        .get(header::AUTHORIZATION)?
        .to_str()
        .ok()?
        .strip_prefix("Bearer ")
        .filter(|value| !value.trim().is_empty())
}

fn hash_api_key(token: &str) -> String {
    format!("{:x}", Sha256::digest(token.as_bytes()))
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
            severity: "info".into(),
        }
    }

    #[test]
    fn accepts_a_valid_event() {
        assert!(validate_event(&valid_event()).is_ok());
    }

    #[test]
    fn defaults_missing_attributes_and_severity() {
        let event: EventInput = serde_json::from_value(serde_json::json!({
            "event_name": "user.signed_in",
            "source": "web-app",
            "occurred_at": "2026-12-23T12:00:00Z"
        }))
        .unwrap();
        assert_eq!(event.attributes, serde_json::json!({}));
        assert_eq!(event.severity, "info");
    }

    #[test]
    fn rejects_invalid_names_sources_attributes_and_severity() {
        let mut event = valid_event();
        event.event_name = " ".into();
        assert!(validate_event(&event).is_err());
        event = valid_event();
        event.source = " ".into();
        assert!(validate_event(&event).is_err());
        event = valid_event();
        event.attributes = serde_json::json!([]);
        assert!(validate_event(&event).is_err());
        event = valid_event();
        event.severity = "fatal".into();
        assert!(validate_event(&event).is_err());
    }

    #[test]
    fn extracts_only_bearer_tokens() {
        let mut headers = HeaderMap::new();
        headers.insert(header::AUTHORIZATION, HeaderValue::from_static("Bearer secret"));
        assert_eq!(bearer_token(&headers), Some("secret"));
        headers.insert(header::AUTHORIZATION, HeaderValue::from_static("Basic secret"));
        assert_eq!(bearer_token(&headers), None);
    }

    #[test]
    fn removes_libpq_channel_binding_parameter_for_sqlx() {
        assert_eq!(
            remove_unsupported_channel_binding_parameter(
                "postgresql://user:pass@host/db?sslmode=require&channel_binding=require",
            ),
            "postgresql://user:pass@host/db?sslmode=require",
        );
        assert_eq!(
            remove_unsupported_channel_binding_parameter(
                "postgresql://user:pass@host/db?channel_binding=require",
            ),
            "postgresql://user:pass@host/db",
        );
    }

    #[test]
    fn hashes_api_keys_with_sha256() {
        assert_eq!(
            hash_api_key("abc"),
            "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
        );
    }

    #[tokio::test]
    async fn postgres_pipeline_persists_events_and_deduplicates_alerts() {
        let Ok(database_url) = env::var("DATABASE_URL") else {
            return;
        };
        let pool = PgPoolOptions::new()
            .max_connections(1)
            .connect(&database_url)
            .await
            .unwrap();

        for statement in [
            "CREATE TEMP TABLE projects (id BIGINT PRIMARY KEY, organization_id BIGINT NOT NULL, is_demo BOOLEAN NOT NULL)",
            "CREATE TEMP TABLE project_api_keys (id BIGINT PRIMARY KEY, project_id BIGINT NOT NULL, key_hash VARCHAR(64) NOT NULL, revoked_at TIMESTAMPTZ, last_used_at TIMESTAMPTZ, updated_at TIMESTAMPTZ)",
            "CREATE TEMP TABLE events (id UUID PRIMARY KEY, organization_id BIGINT NOT NULL, project_id BIGINT NOT NULL, event_name TEXT NOT NULL, source TEXT NOT NULL, severity TEXT NOT NULL, occurred_at TIMESTAMPTZ NOT NULL, received_at TIMESTAMPTZ NOT NULL, attributes JSONB NOT NULL, idempotency_key VARCHAR(128), created_at TIMESTAMPTZ NOT NULL, updated_at TIMESTAMPTZ NOT NULL, UNIQUE(project_id, idempotency_key))",
            "CREATE TEMP TABLE alert_rules (id BIGINT PRIMARY KEY, project_id BIGINT NOT NULL, event_name TEXT NOT NULL, threshold INTEGER NOT NULL, window_minutes INTEGER NOT NULL, enabled BOOLEAN NOT NULL)",
            "CREATE TEMP TABLE alert_incidents (id BIGSERIAL PRIMARY KEY, organization_id BIGINT NOT NULL, project_id BIGINT NOT NULL, alert_rule_id BIGINT NOT NULL, event_name TEXT NOT NULL, threshold INTEGER NOT NULL, observed_count BIGINT NOT NULL, window_started_at TIMESTAMPTZ NOT NULL, triggered_at TIMESTAMPTZ NOT NULL, created_at TIMESTAMPTZ NOT NULL, updated_at TIMESTAMPTZ NOT NULL, UNIQUE(alert_rule_id, window_started_at))",
            "INSERT INTO projects (id, organization_id, is_demo) VALUES (10, 20, FALSE), (11, 20, TRUE)",
            "INSERT INTO project_api_keys (id, project_id, key_hash) VALUES (1, 10, '2bb80d537b1da3e38bd30361aa855686bde0eacd7162fef6a25fe97bf527a25b'), (2, 10, '4bb47f186df233e48b09d241ee4defb821add0c35ac8311469fe1522c6813dd5'), (3, 11, '2a97516c354b68848cdbd8f54a226a0a55b21ed138e207ad6c5cbb9c00aa5aea')",
            "UPDATE project_api_keys SET revoked_at = NOW() WHERE id = 2",
            "INSERT INTO alert_rules (id, project_id, event_name, threshold, window_minutes, enabled) VALUES (1, 10, 'payment.failed', 2, 5, TRUE)",
        ] {
            sqlx::query(statement).execute(&pool).await.unwrap();
        }

        let active = lookup_project_credentials(&pool, "secret").await.unwrap().unwrap();
        assert_eq!(active.key_id, 1);
        assert_eq!(active.project_id, 10);
        assert_eq!(active.organization_id, 20);
        assert!(lookup_project_credentials(&pool, "revoked").await.unwrap().is_none());
        assert!(lookup_project_credentials(&pool, "demo").await.unwrap().is_none());

        let input = EventInput {
            event_name: "payment.failed".into(),
            source: "checkout-api".into(),
            occurred_at: Utc::now(),
            attributes: serde_json::json!({"order_id": "order_1"}),
            severity: "error".into(),
        };

        let first = persist_event(&pool, 1, 10, 20, &input, Some("payment-failure-1"))
            .await
            .unwrap();
        assert!(!first.duplicate);
        assert_eq!(first.triggered_alerts, 0);

        let second = persist_event(&pool, 1, 10, 20, &input, None)
            .await
            .unwrap();
        assert!(!second.duplicate);
        assert_eq!(second.triggered_alerts, 1);

        let duplicate = persist_event(&pool, 1, 10, 20, &input, Some("payment-failure-1"))
            .await
            .unwrap();
        assert!(duplicate.duplicate);
        assert_eq!(duplicate.event_id, first.event_id);
        assert_eq!(duplicate.received_at, first.received_at);
        assert_eq!(duplicate.triggered_alerts, 0);

        let event_count: i64 = sqlx::query("SELECT COUNT(*)::BIGINT AS total FROM events")
            .fetch_one(&pool)
            .await
            .unwrap()
            .try_get("total")
            .unwrap();
        let incident_count: i64 = sqlx::query("SELECT COUNT(*)::BIGINT AS total FROM alert_incidents")
            .fetch_one(&pool)
            .await
            .unwrap()
            .try_get("total")
            .unwrap();

        assert_eq!(event_count, 2);
        assert_eq!(incident_count, 1);
    }
}
