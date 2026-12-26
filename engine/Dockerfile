FROM rust:1.85-bookworm AS builder
WORKDIR /app
COPY Cargo.toml ./
COPY src ./src
RUN cargo build --release

FROM debian:bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY --from=builder /app/target/release/oma-pulse-engine /usr/local/bin/oma-pulse-engine
ENV ENGINE_HOST=0.0.0.0 ENGINE_PORT=8081
EXPOSE 8081
USER 10001:10001
CMD ["oma-pulse-engine"]
