FROM node:24-alpine AS frontend
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY index.html vite.config.js ./
COPY src src
COPY public public
RUN npm run build
FROM php:8.4-apache
RUN apt-get update && apt-get install -y --no-install-recommends libcurl4-openssl-dev libonig-dev && docker-php-ext-install pdo_mysql && (php -m | grep -qi '^mbstring$' || docker-php-ext-install mbstring) && (php -m | grep -qi '^curl$' || docker-php-ext-install curl) && rm -rf /var/lib/apt/lists/*
COPY --from=frontend /app/dist/ /var/www/html/
COPY server/ /var/www/server/
RUN cp "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini" && a2enmod headers
COPY server/security.conf /etc/apache2/conf-enabled/movie.conf
