<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class UsageProfileSeeder extends Seeder
{
    public function run(): void
    {
        $profiles = [
            [
                'slug' => 'compost',
                'name' => 'Komposting',
                'ideal_purity' => 'any',
                'ideal_moisture' => 'any',
                'max_age_days' => 7,
                'allow_organic_mix' => true,
                'forbidden_materials' => [
                    'plastic', 'metal', 'glass', 'chemical'
                ],
                'processing_tips' =>
                    'Campurkan ampas kopi dengan bahan organik lain untuk proses pengomposan. Pastikan tidak tercampur bahan anorganik atau kontaminan.',
            ],
            [
                'slug' => 'mushroom',
                'name' => 'Budidaya Jamur',
                'ideal_purity' => 'pure',
                'ideal_moisture' => 'wet',
                'max_age_days' => 1,
                'allow_organic_mix' => false,
                'forbidden_materials' => [
                    'plastic', 'metal', 'glass', 'chemical'
                ],
                'processing_tips' =>
                    'Gunakan ampas kopi segar dan bersih. Campurkan dengan media organik yang sesuai dan lakukan sterilisasi sebelum inokulasi jamur.',
            ],
            [
                'slug' => 'biochar',
                'name' => 'Arang Hayati',
                'ideal_purity' => 'any',
                'ideal_moisture' => 'dry',
                'max_age_days' => 30,
                'allow_organic_mix' => true,
                'forbidden_materials' => [
                    'plastic', 'metal', 'glass', 'chemical'
                ],
                'processing_tips' =>
                    'Keringkan ampas kopi sebelum proses pirolisis. Gunakan bahan baku yang bebas kontaminan dan kendalikan proses pemanasan.',
            ],
            [
                'slug' => 'cosmetics',
                'name' => 'Bahan Baku Kosmetik',
                'ideal_purity' => 'pure',
                'ideal_moisture' => 'dry',
                'max_age_days' => 1,
                'allow_organic_mix' => false,
                'forbidden_materials' => [
                    'plastic', 'metal', 'glass', 'chemical'
                ],
                'processing_tips' =>
                    'Gunakan bahan baku ampas kopi yang bersih dan terkontrol. Lakukan pengeringan, pemeriksaan kontaminasi, dan pengolahan sesuai standar bahan kosmetik.',
            ],
            [
                'slug' => 'bioplastic',
                'name' => 'Bioplastik',
                'ideal_purity' => 'pure',
                'ideal_moisture' => 'dry',
                'max_age_days' => 7,
                'allow_organic_mix' => false,
                'forbidden_materials' => [
                    'plastic', 'metal', 'glass', 'chemical'
                ],
                'processing_tips' =>
                    'Gunakan ampas kopi yang bersih dan kering. Persiapkan bahan melalui pengeringan dan penghalusan sebelum proses formulasi bioplastik.',
            ],
            [
                'slug' => 'biofuel',
                'name' => 'Biofuel',
                'ideal_purity' => 'any',
                'ideal_moisture' => 'dry',
                'max_age_days' => 30,
                'allow_organic_mix' => true,
                'forbidden_materials' => [
                    'plastic', 'metal', 'glass', 'chemical'
                ],
                'processing_tips' =>
                    'Keringkan ampas kopi dan gunakan bahan organik yang sesuai dengan teknologi konversi biofuel yang dipilih.',
            ],
        ];

        DB::transaction(function () use ($profiles) {

            // Migrasi slug lama tanpa mengubah ID profil.
            $legacySlugs = [
                'pupuk-organik-komposting-tanah' => 'compost',
                'media-budidaya-jamur-tiram' => 'mushroom',
                'briket-biomassa' => 'biochar',
            ];

            foreach ($legacySlugs as $oldSlug => $newSlug) {
                $old = DB::table('usage_profiles')
                    ->where('slug', $oldSlug)
                    ->first();

                $newExists = DB::table('usage_profiles')
                    ->where('slug', $newSlug)
                    ->exists();

                if ($old && !$newExists) {
                    DB::table('usage_profiles')
                        ->where('id', $old->id)
                        ->update([
                            'slug' => $newSlug,
                            'updated_at' => now(),
                        ]);
                } elseif ($old && $newExists) {
                    // Pertahankan profil lama agar relasi pesanan aman.
                    DB::table('usage_profiles')
                        ->where('id', $old->id)
                        ->update([
                            'is_active' => false,
                            'updated_at' => now(),
                        ]);
                }
            }

            // Masukkan atau perbarui enam profil.
            foreach ($profiles as $profile) {
                $exists = DB::table('usage_profiles')
                    ->where('slug', $profile['slug'])
                    ->exists();

                $values = [
                    'name' => $profile['name'],
                    'ideal_purity' => $profile['ideal_purity'],
                    'ideal_moisture' => $profile['ideal_moisture'],
                    'max_age_days' => $profile['max_age_days'],
                    'allow_organic_mix' => $profile['allow_organic_mix'],
                    'forbidden_materials' => json_encode(
                        $profile['forbidden_materials']
                    ),
                    'processing_tips' => $profile['processing_tips'],
                    'is_active' => true,
                    'updated_at' => now(),
                ];

                // created_at hanya ditentukan ketika profil baru dibuat.
                if (!$exists) {
                    $values['created_at'] = now();
                }

                DB::table('usage_profiles')->updateOrInsert(
                    ['slug' => $profile['slug']],
                    $values
                );
            }

        });
    }
}
