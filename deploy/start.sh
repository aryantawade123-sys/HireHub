#!/bin/sh
set -eu
: "${JWT_SECRET:?Missing JWT_SECRET}" "${DB_USERNAME:?Missing DB_USERNAME}" "${DB_PASSWORD:?Missing DB_PASSWORD}"
export DB_URL="jdbc:postgresql://${DB_HOST:?}:${DB_PORT:-5432}/${DB_NAME:?}"
export CORS_ALLOWED_ORIGINS="${RENDER_EXTERNAL_URL:-http://localhost:$PORT}"
export APP_SAMPLE_JOBS=true APP_SEED_DEMO=false SPRING_PROFILES_ACTIVE=local CACHE_TYPE=simple
export MANAGEMENT_HEALTH_REDIS_ENABLED=false MANAGEMENT_HEALTH_MAIL_ENABLED=false
caddy run --config Caddyfile --adapter caddyfile &
exec java -Xmx230m -Xss512k -XX:ActiveProcessorCount=2 -jar app.jar --server.address=127.0.0.1 --server.port=8080 --spring.datasource.hikari.maximum-pool-size=4
