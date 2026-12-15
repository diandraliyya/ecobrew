<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Cross-Origin Resource Sharing (CORS)
    |--------------------------------------------------------------------------
    */

    // Endpoint yang diizinkan menggunakan CORS
    'paths' => [
        'api/*',
        'sanctum/csrf-cookie',
        'register',
        'login',
        'logout',
    ],

    // HTTP methods yang diizinkan
    'allowed_methods' => ['*'],

    // Alamat frontend React EcoBrew
    'allowed_origins' => [
        'http://127.0.0.1:5173',
        'http://localhost:5173',
        'https://ecobrew-ivory.vercel.app',
    ],

    'allowed_origins_patterns' => [],

    // Header yang diizinkan
    'allowed_headers' => ['*'],

    'exposed_headers' => [],

    'max_age' => 0,

    // Wajib untuk autentikasi berbasis cookie
    'supports_credentials' => true,

];
