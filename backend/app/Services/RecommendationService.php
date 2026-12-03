<?php

namespace App\Services;

use App\Models\Listing;
use App\Models\UsageProfile;

class RecommendationService
{
    /** Jarak garis lurus dalam kilometer (Haversine). */
    public static function distanceKm(
        float $lat1, float $lon1, float $lat2, float $lon2
    ): float {
        $dLat = deg2rad($lat2 - $lat1);
        $dLon = deg2rad($lon2 - $lon1);

        $a = sin($dLat / 2) ** 2
            + cos(deg2rad($lat1)) * cos(deg2rad($lat2))
            * sin($dLon / 2) ** 2;

        $a = max(0.0, min(1.0, $a));

        return 6371.0 * 2 * atan2(sqrt($a), sqrt(1 - $a));
    }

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

    public static function freshnessScore(int $age, int $maxAge): float
    {
        if ($age < 0 || $age > $maxAge) return 0.0;
        if ($maxAge === 0) return 1.0;

        return max(0.0, 1 - $age / $maxAge);
    }

    private function normalizeMaterial(string $material): string
    {
        $material = strtolower(trim($material));

        return match ($material) {
            'plastik' => 'plastic',
            'logam' => 'metal',
            'kaca' => 'glass',
            'bahan kimia' => 'chemical',
            default => $material,
        };
    }

    /**
     * Asumsi whitelist prototipe: filter kertas dan tisu.
     * Bahan dengan komposisi tidak jelas tidak diloloskan.
     */
    private function materialsAllowed(Listing $listing, UsageProfile $profile): bool
    {
        $materials = array_map(
            fn ($value) => $this->normalizeMaterial((string) $value),
            $listing->mixture_materials ?? []
        );
        $forbidden = array_map(
            fn ($value) => $this->normalizeMaterial((string) $value),
            $profile->forbidden_materials ?? []
        );

        if (array_intersect($materials, $forbidden)) return false;

        if ($listing->purity === 'pure') return count($materials) === 0;

        return $listing->purity === 'mixed'
            && count($materials) > 0
            && !array_diff($materials, ['paper_filter', 'tissue']);
    }

    /** $criteria harus sudah divalidasi oleh controller. */
    public function recommend(
        UsageProfile $profile,
        array $criteria,
        SupabaseStorageService $storage
    ): array {
        $lat = (float) $criteria['latitude'];
        $lon = (float) $criteria['longitude'];
        $radius = (float) $criteria['radius_km'];
        $requested = (float) $criteria['requested_quantity_kg'];
        $maxAge = min((int) $criteria['max_age_days'], (int) $profile->max_age_days);
        $purityPreference = $criteria['purity_preference'] ?? 'any';
        $moisturePreference = $criteria['moisture_preference'] ?? 'any';
        $today = now('Asia/Jakarta')->startOfDay();
        $oldestDate = $today->copy()->subDays($maxAge)->toDateString();

        $query = Listing::query()
            ->join('users as seller', 'seller.id', '=', 'listings.seller_id')
            ->join('seller_profiles as profile', 'profile.user_id', '=', 'seller.id')
            ->where('listings.status', 'active')
            ->whereNotNull('listings.published_at')
            ->where('seller.role', 'seller')
            ->where('seller.account_status', 'active')
            ->whereBetween('listings.pickup_latitude', [-90, 90])
            ->whereBetween('listings.pickup_longitude', [-180, 180])
            ->select('listings.*', 'profile.business_name as seller_name')
            ->with([
                'images' => fn ($q) => $q->orderByDesc('is_primary')
                    ->orderBy('sort_order')->orderBy('id'),
                'batches' => fn ($q) => $q->where('status', 'available')
                    ->whereRaw('quantity_total_kg > quantity_reserved_kg + quantity_distributed_kg')
                    ->whereBetween('collected_on', [$oldestDate, $today->toDateString()]),
            ]);

        if (!empty($criteria['free_only'])) {
            $query->where('listings.contribution_scheme', 'free');
        }
        if (isset($criteria['max_price_per_kg'])) {
            $query->where('listings.price_per_kg', '<=', $criteria['max_price_per_kg']);
        }

        $results = [];

        foreach ($query->get() as $listing) {
            if (!$this->materialsAllowed($listing, $profile)) continue;

            $distance = self::distanceKm(
                $lat, $lon,
                (float) $listing->pickup_latitude,
                (float) $listing->pickup_longitude
            );

            // Hard filter: bandingkan jarak sebelum pembulatan.
            if ($distance > $radius) continue;

            $purity = 0.0;
            if ($listing->purity === 'pure' && in_array($profile->ideal_purity, ['pure', 'any'], true)) {
                $purity = 1.0;
            } elseif ($listing->purity === 'mixed'
                && $purityPreference !== 'pure'
                && $profile->allow_organic_mix
                && in_array($profile->ideal_purity, ['mixed_organic', 'any'], true)) {
                $purity = 0.8;
            }

            $moisture = (
                ($profile->ideal_moisture === 'any' || $listing->moisture_condition === $profile->ideal_moisture)
                && ($moisturePreference === 'any' || $listing->moisture_condition === $moisturePreference)
            ) ? 1.0 : 0.0;

            foreach ($listing->batches as $batch) {
                if (!$batch->collected_on) continue;

                $collected = \Carbon\Carbon::parse(
                    $batch->collected_on->toDateString(), 'Asia/Jakarta'
                )->startOfDay();
                $age = (int) $collected->diffInDays($today, false);
                if ($age < 0 || $age > $maxAge) continue;

                $available = round(
                    (float) $batch->quantity_total_kg
                    - (float) $batch->quantity_reserved_kg
                    - (float) $batch->quantity_distributed_kg, 2
                );
                if ($available <= 0) continue;

                $scores = [
                    'purity' => $purity,
                    'moisture' => $moisture,
                    'freshness' => self::freshnessScore($age, $maxAge),
                    'distance' => max(0.0, 1 - $distance / $radius),
                    'quantity' => min(1.0, $available / $requested),
                ];
                $score = self::weightedScore($scores);
                $enough = $available >= $requested;
                $reasons = ['WITHIN_RADIUS', 'WITHIN_AGE_LIMIT'];
                $reasons[] = $purity > 0 ? 'PURITY_MATCH' : 'PURITY_MISMATCH';
                $reasons[] = $moisture > 0 ? 'MOISTURE_MATCH' : 'MOISTURE_MISMATCH';
                $reasons[] = $enough ? 'ENOUGH_QUANTITY' : 'INSUFFICIENT_QUANTITY';
                $image = $listing->images->first();

                $results[] = [
                    'listing_id' => $listing->id,
                    'listing_batch_id' => $batch->id,
                    'title' => $listing->title,
                    'seller_name' => $listing->seller_name,
                    'purity' => $listing->purity,
                    'moisture_condition' => $listing->moisture_condition,
                    'mixture_materials' => $listing->mixture_materials,
                    'pickup_address' => $listing->pickup_address,
                    'pickup_latitude' => (float) $listing->pickup_latitude,
                    'pickup_longitude' => (float) $listing->pickup_longitude,
                    'collected_on' => $collected->toDateString(),
                    'age_days' => $age,
                    'available_kg' => $available,
                    'contribution_scheme' => $listing->contribution_scheme,
                    'price_per_kg' => (int) $listing->price_per_kg,
                    'distance_km' => $distance,
                    'score_percentage' => $score,
                    'match_label' => $score >= 90 ? 'Sangat Cocok' : ($score >= 50 ? 'Cukup Cocok' : 'Kurang Cocok'),
                    'is_requestable' => $enough,
                    'reason_codes' => $reasons,
                    'score_breakdown' => $scores,
                    'processing_tips' => $profile->processing_tips,
                    'primary_image_url' => $image ? $storage->listingImagePublicUrl($image->storage_path) : null,
                ];
            }
        }

        // Skor tertinggi; jika sama, jarak terdekat lalu batch tersegar.
        usort($results, fn ($a, $b) =>
            ($b['score_percentage'] <=> $a['score_percentage'])
            ?: ($a['distance_km'] <=> $b['distance_km'])
            ?: ($a['age_days'] <=> $b['age_days'])
            ?: ($a['listing_batch_id'] <=> $b['listing_batch_id'])
        );

        foreach ($results as &$result) {
            $result['distance_km'] = round($result['distance_km'], 3);
            // Floor menghindari label di bawah 90 tampil sebagai 90.
            $result['score_percentage'] = floor($result['score_percentage'] * 100) / 100;
            $result['score_breakdown'] = array_map(fn ($v) => round($v, 4), $result['score_breakdown']);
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