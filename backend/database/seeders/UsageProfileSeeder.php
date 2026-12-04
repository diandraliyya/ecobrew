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
                'slug' => 'pupuk-organik-komposting-tanah',
                'name' => 'Pupuk Organik / Komposting Tanah',
                'ideal_purity' => 'any',
                'ideal_moisture' => 'any',
                'max_age_days' => 7,
                'allow_organic_mix' => true,
                'forbidden_materials' => [
                    'plastik', 'logam', 'kaca', 'bahan kimia'
                ],
                'processing_tips' =>
                    'Campurkan ampas kopi dengan bahan organik lain untuk proses pengomposan.',
            ],
            [
                'slug' => 'media-budidaya-jamur-tiram',
                'name' => 'Media Budidaya Jamur Tiram',
                'ideal_purity' => 'pure',
                'ideal_moisture' => 'wet',
                'max_age_days' => 1,
                'allow_organic_mix' => true,
                'forbidden_materials' => [
                    'plastik', 'logam', 'kaca', 'bahan kimia'
                ],
                'processing_tips' =>
                    'Gunakan ampas kopi segar dan bersih. Campurkan dengan media organik lain dan lakukan sterilisasi yang sesuai.',
            ],
            [
                'slug' => 'briket-biomassa',
                'name' => 'Briket Biomassa',
                'ideal_purity' => 'any',
                'ideal_moisture' => 'dry',
                'max_age_days' => 30,
                'allow_organic_mix' => true,
                'forbidden_materials' => [
                    'plastik', 'logam', 'kaca', 'bahan kimia'
                ],
                'processing_tips' =>
                    'Keringkan ampas kopi hingga kadar air rendah sebelum dicampur dengan bahan biomassa dan perekat.',
            ],
        ];

        foreach ($profiles as $profile) {
            DB::table('usage_profiles')->updateOrInsert(
                ['slug' => $profile['slug']],
                [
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
                    'created_at' => now(),
                    'updated_at' => now(),
                ]
            );
        }
    }
}
