
<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Buyer Profile Storage
    |--------------------------------------------------------------------------
    |
    | Konfigurasi penyimpanan foto profil khusus Buyer EcoBrew.
    |
    */

    'photo_bucket' => env(
        'SUPABASE_BUYER_PROFILE_PHOTOS_BUCKET',
        'buyer-profile-photos'
    ),

    'photo_max_size_kb' => 2048,

    'bio_max_length' => 200,

];
