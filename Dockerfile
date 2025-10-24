FROM php:8.3-apache
# add configuration here as needed

RUN apt-get update \
    && apt-get install -y libpq-dev \
    && docker-php-ext-install pgsql pdo pdo_pgsql \
    && rm -rf /var/lib/apt/lists/*

COPY ./php/src /var/www/html

RUN a2enmod rewrite