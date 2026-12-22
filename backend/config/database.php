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

        try {
            return new PDO(
                "mysql:host={$host};port={$port};dbname={$database};charset=utf8mb4",
                $username,
                $password,
                [
                    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                    PDO::ATTR_EMULATE_PREPARES => false,
                ]
            );
        } catch (PDOException $e) {
            error_log('Database connection failed: ' . $e->getMessage());
            throw new RuntimeException(
                'Database connection failed. Check database credentials and configuration.',
                0,
                $e
            );
        }
    }
}
