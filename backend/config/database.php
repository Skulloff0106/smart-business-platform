
<?php

class Database
{
    public function connect()
    {
        $host = getenv('DB_HOST');
        $port = getenv('DB_PORT') ?: '3306';
        $database = getenv('DB_DATABASE');
        $username = getenv('DB_USERNAME');
        $password = getenv('DB_PASSWORD');
        $sslCa = getenv('DB_SSL_CA') ?: '';

        if (
            $host === false || trim($host) === '' ||
            $database === false || trim($database) === '' ||
            $username === false || trim($username) === '' ||
            $password === false || $password === ''
        ) {
            throw new RuntimeException(
                'Database configuration is incomplete. Check DB_HOST, DB_DATABASE, DB_USERNAME and DB_PASSWORD.'
            );
        }

        $options = [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ];

        // Configure verified TLS when a CA certificate is provided.
        if ($sslCa !== '') {
            if (!is_file($sslCa) || !is_readable($sslCa)) {
                throw new RuntimeException(
                    'Database CA certificate is missing or unreadable.'
                );
            }

            if (
                !defined('PDO::MYSQL_ATTR_SSL_CA') ||
                !defined('PDO::MYSQL_ATTR_SSL_VERIFY_SERVER_CERT')
            ) {
                throw new RuntimeException(
                    'PDO MySQL SSL certificate verification is unavailable.'
                );
            }

            $options[constant('PDO::MYSQL_ATTR_SSL_CA')] = $sslCa;
            $options[constant('PDO::MYSQL_ATTR_SSL_VERIFY_SERVER_CERT')] = true;
        }

        try {
            $pdo = new PDO(
                "mysql:host={$host};port={$port};dbname={$database};charset=utf8mb4",
                $username,
                $password,
                $options
            );

            // Refuse an unencrypted connection when TLS was requested.
            if ($sslCa !== '') {
                $cipher = $pdo->query(
                    "SHOW SESSION STATUS LIKE 'Ssl_cipher'"
                )->fetch(PDO::FETCH_NUM);

                if (empty($cipher[1])) {
                    throw new RuntimeException(
                        'Database connection is not encrypted with TLS.'
                    );
                }
            }

            return $pdo;

        } catch (Throwable $e) {
            error_log('Database connection failed: ' . $e->getMessage());

            throw new RuntimeException(
                'Database connection failed. Check database credentials, TLS and configuration.',
                0,
                $e
            );
        }
    }
}
