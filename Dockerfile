FROM php:8.3-fpm

RUN apt-get update \
    && apt-get install -y libpq-dev zip unzip git \
    && docker-php-ext-install pgsql pdo pdo_pgsql \
    && rm -rf /var/lib/apt/lists/*

COPY --from=composer:latest /usr/bin/composer /usr/bin/composer

WORKDIR /var/www/html

COPY ./php/composer.json ./php/composer.lock* /var/www/html/

RUN composer install --no-dev --optimize-autoloader --no-scripts --no-autoloader

COPY ./php/src /var/www/html

RUN composer dump-autoload --optimize

EXPOSE 9000