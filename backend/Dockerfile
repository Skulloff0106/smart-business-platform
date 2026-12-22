FROM php:8.4-cli

RUN apt-get update && apt-get install -y --no-install-recommends libzip-dev libxml2-dev \
    && docker-php-ext-install pdo_mysql zip dom \
    && printf "upload_max_filesize=6M\\npost_max_size=7M\\n" > /usr/local/etc/php/conf.d/uploads.ini \
    && rm -rf /var/lib/apt/lists/*
