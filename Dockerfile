FROM node:24-alpine AS frontend
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY index.html .
COPY src src
COPY public public
RUN npm run build
FROM php:8.4-apache
RUN apt-get update && apt-get install -y --no-install-recommends libcurl4-openssl-dev && docker-php-ext-install pdo_mysql && (php -m | grep -qi '^curl$' || docker-php-ext-install curl) && rm -rf /var/lib/apt/lists/*
COPY --from=frontend /app/dist/ /var/www/html/
COPY server/ /var/www/server/
