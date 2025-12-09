<?php

class MidtransConfig {
    private static $serverKey;
    private static $clientKey;
    private static $isProduction;
    
    const IS_SANITIZED = true;
    const IS_3DS = true;

    private static function loadEnv() {
        if (self::$serverKey === null) {
            self::$serverKey = getenv('MIDTRANS_SERVER_KEY') ?: 'SB-Mid-server-XtDRcPdKEMJ5O7Bju46JWSeU';
            self::$clientKey = getenv('MIDTRANS_CLIENT_KEY') ?: 'SB-Mid-client-JMwA9odkRhZMZsWj';
            self::$isProduction = filter_var(getenv('MIDTRANS_IS_PRODUCTION') ?: 'false', FILTER_VALIDATE_BOOLEAN);
        }
    }

    public static function init() {
        self::loadEnv();
        require_once __DIR__ . '/../vendor/autoload.php';
        
        \Midtrans\Config::$serverKey = self::$serverKey;
        \Midtrans\Config::$isProduction = self::$isProduction;
        \Midtrans\Config::$isSanitized = self::IS_SANITIZED;
        \Midtrans\Config::$is3ds = self::IS_3DS;
    }

    public static function getClientKey() {
        self::loadEnv();
        return self::$clientKey;
    }
}
