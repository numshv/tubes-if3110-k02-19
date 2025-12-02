FROM php:8.3-fpm

RUN apt-get update \
    && apt-get install -y libpq-dev \
    && docker-php-ext-install pgsql pdo pdo_pgsql \
    && rm -rf /var/lib/apt/lists/*

COPY ./php/src /var/www/html

EXPOSE 9000