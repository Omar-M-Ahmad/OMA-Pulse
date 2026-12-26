FROM rust:1.94-alpine AS engine
RUN apk add --no-cache build-base
WORKDIR /engine
COPY engine/Cargo.toml ./
RUN mkdir src && printf 'fn main() {}\\n' > src/main.rs && cargo build --release
RUN rm -rf src
COPY engine/src ./src
RUN cargo build --release

FROM node:22-alpine AS assets
WORKDIR /app
COPY package.json ./
RUN npm install
COPY resources ./resources
COPY vite.config.ts tsconfig.json ./
RUN npm run build

FROM php:8.3-fpm-alpine AS application
RUN apk add --no-cache ca-certificates icu-libs libpq libzip oniguruma libxml2 libcurl libgcc nginx su-exec \
    && apk add --no-cache --virtual .build-deps $PHPIZE_DEPS icu-dev postgresql-dev libzip-dev oniguruma-dev \
    && docker-php-ext-install intl pdo_pgsql bcmath mbstring opcache \
    && apk del .build-deps
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer
WORKDIR /var/www/html
COPY . .
RUN mkdir -p bootstrap/cache storage/framework/cache storage/framework/sessions storage/framework/views storage/logs \
    && composer install --no-dev --no-interaction --prefer-dist --optimize-autoloader \
    && chown -R www-data:www-data storage bootstrap/cache
COPY --from=assets /app/public/build ./public/build
COPY --from=engine /engine/target/release/oma-pulse-engine /usr/local/bin/oma-pulse-engine
COPY infrastructure/nginx/default.conf /etc/nginx/http.d/default.conf
COPY infrastructure/php/www.conf /usr/local/etc/php-fpm.d/www.conf
COPY infrastructure/php/opcache.ini /usr/local/etc/php/conf.d/99-opcache.ini
RUN nginx -t && php-fpm -t
EXPOSE 10000
CMD set -e; \
    if [ -z "${APP_KEY:-}" ] && [ -n "${APP_KEY_B64:-}" ]; then export APP_KEY="base64:${APP_KEY_B64}"; fi; \
    if [ -n "${DB_URL:-}" ]; then php artisan migrate --force; php artisan db:seed --class=DemoAccountSeeder --force; fi; \
    su-exec www-data env ENGINE_HOST=127.0.0.1 ENGINE_PORT=8081 /usr/local/bin/oma-pulse-engine & \
    php-fpm -F & \
    sleep 1; \
    attempt=0; until wget -q -O /dev/null http://127.0.0.1:8081/healthz; do attempt=$((attempt + 1)); if [ "$attempt" -ge 20 ]; then echo "Rust ingestion engine failed to start" >&2; exit 1; fi; sleep 1; done; \
    exec nginx -g 'daemon off;'
