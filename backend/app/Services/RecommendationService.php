<?php

namespace App\Services;

use App\Models\Listing;
use App\Models\UsageProfile;
use InvalidArgumentException;

class RecommendationService
{
    /**
     * Menghitung jarak menggunakan rumus Haversine.
     */
    public static function distanceKm(
        float $lat1,
        float $lon1,
        float $lat2,
        float $lon2
    ): float {
        $dLat = deg2rad($lat2 - $lat1);
        $dLon = deg2rad($lon2 - $lon1);

        $a = sin($dLat / 2) ** 2
            + cos(deg2rad($lat1))
            * cos(deg2rad($lat2))
            * sin($dLon / 2) ** 2;

        $a = max(0.0, min(1.0, $a));

        return 6371.0 * 2 * atan2(
            sqrt($a),
            sqrt(1 - $a)
        );
    }

    /**
     * Menghitung skor akhir rekomendasi.
     */
    public static function weightedScore(array $scores): float
    {
        return 100 * (
            0.30 * $scores['purity']
            + 0.25 * $scores['moisture']
            + 0.20 * $scores['freshness']
            + 0.15 * $scores['distance']
            + 0.10 * $scores['quantity']
        );
    }

    /**
     * Menghitung skor kesegaran.
     */
    public static function freshnessScore(
        int $age,
        int $maxAge
    ): float {
        if ($age < 0 || $age > $maxAge) {
            return 0.0;
        }

        if ($maxAge === 0) {
            return 1.0;
        }

        return max(0.0, 1 - $age / $maxAge);
    }

    /**
     * Menormalisasi nama material.
     */
    private function normalizeMaterial(string $material): string
    {
        $material = strtolower(trim($material));

        return match ($material) {
            'plastik' => 'plastic',
            'logam' => 'metal',
            'kaca' => 'glass',
            'bahan kimia' => 'chemical',
            'paper filter' => 'paper_filter',
            default => $material,
        };
    }

    /**
     * Memeriksa apakah material listing diperbolehkan.
     *
     * Campuran tetap menggunakan whitelist prototipe
     * yang sudah ada: paper_filter dan tissue.
     */
    private function materialsAllowed(
        Listing $listing,
        UsageProfile $profile
    ): bool {
        $materials = $listing->mixture_materials ?? [];

        $forbidden = $profile->forbidden_materials ?? [];

        if (!is_array($materials) || !is_array($forbidden)) {
            return false;
        }

        $materials = array_map(
            fn ($value) => $this->normalizeMaterial(
                (string) $value
            ),
            $materials
        );

        $forbidden = array_map(
            fn ($value) => $this->normalizeMaterial(
                (string) $value
            ),
            $forbidden
        );

        // Tolak semua material terlarang.
        if (count(array_intersect($materials, $forbidden)) > 0) {
            return false;
        }

        // Ampas murni tidak boleh memiliki material campuran.
        if ($listing->purity === 'pure') {
            return count($materials) === 0;
        }

        // Material campuran harus diizinkan oleh profil.
        if (
            $listing->purity !== 'mixed'
            || !$profile->allow_organic_mix
            || count($materials) === 0
        ) {
            return false;
        }

        // Tolak material campuran yang tidak dikenal.
        $allowedMaterials = [
            'paper_filter',
            'tissue',
        ];

        return count(array_diff(
            $materials,
            $allowedMaterials
        )) === 0;
    }

    /**
     * Memeriksa kecocokan kemurnian.
     */
    private function purityScore(
        Listing $listing,
        UsageProfile $profile,
        string $preference
    ): float {
        $purity = $listing->purity;

        if (!in_array($purity, ['pure', 'mixed'], true)) {
            return 0.0;
        }

        if ($preference === 'pure' && $purity !== 'pure') {
            return 0.0;
        }

        if (
            in_array($preference, ['mixed', 'mixed_organic'], true)
            && $purity !== 'mixed'
        ) {
            return 0.0;
        }

        return match ($profile->ideal_purity) {
            'pure' => $purity === 'pure' ? 1.0 : 0.0,

            'mixed_organic' =>
                ($purity === 'mixed' && $profile->allow_organic_mix)
                    ? 1.0
                    : 0.0,

            'any' => $purity === 'pure'
                ? 1.0
                : ($profile->allow_organic_mix ? 0.8 : 0.0),

            default => 0.0,
        };
    }

    /**
     * Memeriksa kecocokan kelembapan.
     */
    private function moistureScore(
        Listing $listing,
        UsageProfile $profile,
        string $preference
    ): float {
        $moisture = $listing->moisture_condition;

        if (!in_array($moisture, ['wet', 'dry'], true)) {
            return 0.0;
        }

        if (
            $profile->ideal_moisture !== 'any'
            && $moisture !== $profile->ideal_moisture
        ) {
            return 0.0;
        }

        if (
            $preference !== 'any'
            && $moisture !== $preference
        ) {
            return 0.0;
        }

        return 1.0;
    }

    /**
     * Proses utama rekomendasi.
     */
    public function recommend(
        UsageProfile $profile,
        array $criteria,
        SupabaseStorageService $storage
    ): array {
        if (!$profile->is_active) {
            throw new InvalidArgumentException(
                'Profil pemanfaatan tidak aktif.'
            );
        }

        $lat = (float) $criteria['latitude'];
        $lon = (float) $criteria['longitude'];
        $radius = (float) $criteria['radius_km'];

        $requested = (float) $criteria['requested_quantity_kg'];

        if ($radius <= 0 || $requested <= 0) {
            throw new InvalidArgumentException(
                'Radius dan jumlah permintaan harus lebih besar dari nol.'
            );
        }

        $maxAge = min(
            (int) $criteria['max_age_days'],
            (int) $profile->max_age_days
        );

        if ($maxAge < 0) {
            throw new InvalidArgumentException(
                'Batas umur ampas tidak valid.'
            );
        }

        $purityPreference =
            $criteria['purity_preference'] ?? 'any';

        $moisturePreference =
            $criteria['moisture_preference'] ?? 'any';

        $today = now('Asia/Jakarta')->startOfDay();

        $oldestDate = $today
            ->copy()
            ->subDays($maxAge)
            ->toDateString();

        $query = Listing::query()
            ->join(
                'users as seller',
                'seller.id',
                '=',
                'listings.seller_id'
            )
            ->join(
                'seller_profiles as profile',
                'profile.user_id',
                '=',
                'seller.id'
            )
            ->where('listings.status', 'active')
            ->whereNotNull('listings.published_at')
            ->where('seller.role', 'seller')
            ->where('seller.account_status', 'active')
            ->whereBetween(
                'listings.pickup_latitude',
                [-90, 90]
            )
            ->whereBetween(
                'listings.pickup_longitude',
                [-180, 180]
            )
            ->select(
                'listings.*',
                'profile.business_name as seller_name'
            )
            ->with([
                'images' => fn ($q) => $q
                    ->orderByDesc('is_primary')
                    ->orderBy('sort_order')
                    ->orderBy('id'),

                'batches' => fn ($q) => $q
                    ->where('status', 'available')
                    ->whereRaw(
                        'quantity_total_kg >
                         quantity_reserved_kg +
                         quantity_distributed_kg'
                    )
                    ->whereBetween(
                        'collected_on',
                        [$oldestDate, $today->toDateString()]
                    ),
            ]);

        if (!empty($criteria['free_only'])) {
            $query->where(
                'listings.contribution_scheme',
                'free'
            );
        }

        if (isset($criteria['max_price_per_kg'])) {
            $query->where(
                'listings.price_per_kg',
                '<=',
                $criteria['max_price_per_kg']
            );
        }

        $results = [];

        foreach ($query->get() as $listing) {

            // Filter material.
            if (!$this->materialsAllowed($listing, $profile)) {
                continue;
            }

            // Filter kemurnian.
            $purity = $this->purityScore(
                $listing,
                $profile,
                $purityPreference
            );

            if ($purity <= 0) {
                continue;
            }

            // Filter kelembapan.
            $moisture = $this->moistureScore(
                $listing,
                $profile,
                $moisturePreference
            );

            if ($moisture <= 0) {
                continue;
            }

            // Hitung jarak.
            $distance = self::distanceKm(
                $lat,
                $lon,
                (float) $listing->pickup_latitude,
                (float) $listing->pickup_longitude
            );

            if ($distance > $radius) {
                continue;
            }

            foreach ($listing->batches as $batch) {

                if (!$batch->collected_on) {
                    continue;
                }

                $collected = \Carbon\Carbon::parse(
                    $batch->collected_on->toDateString(),
                    'Asia/Jakarta'
                )->startOfDay();

                $age = (int) $collected->diffInDays(
                    $today,
                    false
                );

                if ($age < 0 || $age > $maxAge) {
                    continue;
                }

                $available = round(
                    (float) $batch->quantity_total_kg
                    - (float) $batch->quantity_reserved_kg
                    - (float) $batch->quantity_distributed_kg,
                    2
                );

                if ($available <= 0) {
                    continue;
                }

                $freshness = self::freshnessScore(
                    $age,
                    $maxAge
                );

                $distanceScore = max(
                    0.0,
                    1 - ($distance / $radius)
                );

                $quantityScore = min(
                    1.0,
                    $available / $requested
                );

                $scores = [
                    'purity' => $purity,
                    'moisture' => $moisture,
                    'freshness' => $freshness,
                    'distance' => $distanceScore,
                    'quantity' => $quantityScore,
                ];

                $score = self::weightedScore($scores);

                $enough = $available >= $requested;

                $image = $listing->images->first();

                $results[] = [
                    'listing_id' => $listing->id,
                    'listing_batch_id' => $batch->id,

                    'title' => $listing->title,
                    'seller_name' => $listing->seller_name,

                    'purity' => $listing->purity,
                    'moisture_condition' =>
                        $listing->moisture_condition,

                    'mixture_materials' =>
                        $listing->mixture_materials,

                    'pickup_address' =>
                        $listing->pickup_address,

                    'pickup_latitude' =>
                        (float) $listing->pickup_latitude,

                    'pickup_longitude' =>
                        (float) $listing->pickup_longitude,

                    'collected_on' =>
                        $collected->toDateString(),

                    'age_days' => $age,
                    'available_kg' => $available,

                    'contribution_scheme' =>
                        $listing->contribution_scheme,

                    'price_per_kg' =>
                        (int) $listing->price_per_kg,

                    'distance_km' => $distance,

                    'score_percentage' => $score,

                    'match_label' => $score >= 90
                        ? 'Sangat Cocok'
                        : ($score >= 50
                            ? 'Cukup Cocok'
                            : 'Kurang Cocok'),

                    'is_requestable' => $enough,

                    'reason_codes' => [
                        'WITHIN_RADIUS',
                        'WITHIN_AGE_LIMIT',
                        'PURITY_MATCH',
                        'MOISTURE_MATCH',
                        $enough
                            ? 'ENOUGH_QUANTITY'
                            : 'INSUFFICIENT_QUANTITY',
                    ],

                    'score_breakdown' => $scores,

                    'processing_tips' =>
                        $profile->processing_tips,

                    'primary_image_url' => $image
                        ? $storage->listingImagePublicUrl(
                            $image->storage_path
                        )
                        : null,
                ];
            }
        }

        // Urutkan berdasarkan skor, jarak, dan kesegaran.
        usort($results, fn ($a, $b) =>
            ($b['score_percentage'] <=> $a['score_percentage'])
            ?: ($a['distance_km'] <=> $b['distance_km'])
            ?: ($a['age_days'] <=> $b['age_days'])
            ?: ($a['listing_batch_id'] <=> $b['listing_batch_id'])
        );

        foreach ($results as &$result) {
            $result['distance_km'] = round(
                $result['distance_km'],
                3
            );

            $result['score_percentage'] = floor(
                $result['score_percentage'] * 100
            ) / 100;

            $result['score_breakdown'] = array_map(
                fn ($value) => round($value, 4),
                $result['score_breakdown']
            );
        }

        unset($result);

        return [
            'data' => $results,

            'meta' => [
                'radius_km' => $radius,
                'max_age_days' => $maxAge,
                'results_count' => count($results),
            ],
        ];
    }
}
