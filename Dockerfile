FROM node:22-alpine AS assets
WORKDIR /app
COPY package.json ./
RUN npm install
COPY resources ./resources
COPY vite.config.ts tsconfig.json ./
RUN npm run build

FROM php:8.3-cli-alpine AS application
RUN apk add --no-cache icu-libs libpq libzip oniguruma libxml2 libcurl \
    && apk add --no-cache --virtual .build-deps $PHPIZE_DEPS icu-dev postgresql-dev libzip-dev oniguruma-dev libxml2-dev curl-dev \
    && docker-php-ext-install intl pdo_pgsql bcmath mbstring opcache dom xml curl \
    && apk del .build-deps
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer
WORKDIR /var/www/html
COPY . .
RUN mkdir -p bootstrap/cache storage/framework/cache storage/framework/sessions storage/framework/views storage/logs \
    && composer install --no-dev --no-interaction --prefer-dist --optimize-autoloader \
    && chown -R www-data:www-data storage bootstrap/cache
COPY --from=assets /app/public/build ./public/build
USER www-data
EXPOSE 10000
CMD if [ -z "${APP_KEY:-}" ] && [ -n "${APP_KEY_B64:-}" ]; then export APP_KEY="base64:${APP_KEY_B64}"; fi; if [ -n "${DB_URL:-}" ]; then php artisan migrate --force || exit $?; php artisan db:seed --class=DemoAccountSeeder --force || exit $?; fi; exec php artisan serve --host=0.0.0.0 --port="${PORT:-10000}"
