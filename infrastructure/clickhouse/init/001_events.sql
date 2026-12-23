CREATE DATABASE IF NOT EXISTS pulse;

CREATE TABLE IF NOT EXISTS pulse.events
(
    event_id String,
    event_name LowCardinality(String),
    source LowCardinality(String),
    occurred_at DateTime64(3, 'UTC'),
    received_at DateTime64(3, 'UTC'),
    attributes String
)
ENGINE = MergeTree
PARTITION BY toYYYYMM(occurred_at)
ORDER BY (source, event_name, occurred_at, event_id)
TTL occurred_at + INTERVAL 90 DAY DELETE;
