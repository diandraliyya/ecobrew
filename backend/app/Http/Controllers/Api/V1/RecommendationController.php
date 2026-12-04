<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\UsageProfile;
use App\Services\RecommendationService;
use App\Services\SupabaseStorageService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class RecommendationController extends Controller
{
    /**
     * Menghasilkan rekomendasi ampas kopi
     * berdasarkan kebutuhan dan lokasi Buyer.
     */
    public function store(
        Request $request,
        RecommendationService $recommendation,
        SupabaseStorageService $storage
    ): JsonResponse {

        $user = $request->user();

        // Hanya Buyer aktif yang diperbolehkan.
        abort_unless(
            $user
            && $user->role === 'buyer'
            && $user->account_status === 'active',
            403,
            'Akses hanya tersedia untuk Buyer aktif.'
        );

        // Validasi kriteria rekomendasi.
        $validated = $request->validate([

            'usage_profile_slug' => [
                'required',
                'string',
                'max:40',
            ],

            'purity_preference' => [
                'required',
                'in:pure,mixed,any',
            ],

            'moisture_preference' => [
                'required',
                'in:wet,dry,any',
            ],

            'max_age_days' => [
                'required',
                'integer',
                'in:0,1,3,7',
            ],

            'requested_quantity_kg' => [
                'required',
                'numeric',
                'decimal:0,2',
                'min:0.01',
                'max:99999999.99',
            ],

            'radius_km' => [
                'required',
                'numeric',
                'gt:0',
                'max:25',
            ],

            'latitude' => [
                'required_with:longitude',
                'nullable',
                'numeric',
                'between:-90,90',
            ],

            'longitude' => [
                'required_with:latitude',
                'nullable',
                'numeric',
                'between:-180,180',
            ],

            'free_only' => [
                'nullable',
                'boolean',
            ],

            'max_price_per_kg' => [
                'nullable',
                'numeric',
                'min:0',
            ],

        ], [

            'usage_profile_slug.required' =>
                'Tujuan penggunaan wajib dipilih.',

            'purity_preference.required' =>
                'Pilih tingkat kemurnian ampas kopi.',

            'moisture_preference.required' =>
                'Pilih kondisi ampas kopi.',

            'max_age_days.in' =>
                'Pilihan batas usia ampas tidak valid.',

            'requested_quantity_kg.required' =>
                'Volume kebutuhan wajib diisi.',

            'requested_quantity_kg.min' =>
                'Volume kebutuhan minimal 0,01 kg.',

            'requested_quantity_kg.decimal' =>
                'Volume kebutuhan maksimal dua angka desimal.',

            'radius_km.gt' =>
                'Radius pencarian harus lebih dari 0 km.',

            'radius_km.max' =>
                'Radius pencarian maksimal 25 km.',

            'latitude.between' =>
                'Koordinat latitude tidak valid.',

            'longitude.between' =>
                'Koordinat longitude tidak valid.',

        ]);

        // Mengambil profil tujuan penggunaan aktif.
        $profile = UsageProfile::query()
            ->where(
                'slug',
                $validated['usage_profile_slug']
            )
            ->where('is_active', true)
            ->first();

        if (!$profile) {
            throw ValidationException::withMessages([
                'usage_profile_slug' => [
                    'Tujuan penggunaan tidak tersedia atau sudah tidak aktif.',
                ],
            ]);
        }

        // Gunakan koordinat dari permintaan jika tersedia.
        // Jika tidak, gunakan lokasi Buyer yang tersimpan.
        $latitude =
            $validated['latitude'] ?? $user->latitude;

        $longitude =
            $validated['longitude'] ?? $user->longitude;

        // Pastikan koordinat Buyer tersedia dan valid.
        if (
            !is_numeric($latitude)
            || !is_numeric($longitude)
            || (float) $latitude < -90
            || (float) $latitude > 90
            || (float) $longitude < -180
            || (float) $longitude > 180
        ) {
            throw ValidationException::withMessages([
                'location' => [
                    'Lokasi Buyer belum tersedia. Silakan gunakan fitur Deteksi GPS terlebih dahulu.',
                ],
            ]);
        }

        // Menyiapkan input untuk RecommendationService.
        $criteria = [

            'latitude' =>
                (float) $latitude,

            'longitude' =>
                (float) $longitude,

            'purity_preference' =>
                $validated['purity_preference'],

            'moisture_preference' =>
                $validated['moisture_preference'],

            'max_age_days' =>
                (int) $validated['max_age_days'],

            'requested_quantity_kg' =>
                (float) $validated['requested_quantity_kg'],

            'radius_km' =>
                (float) $validated['radius_km'],

            'free_only' =>
                (bool) ($validated['free_only'] ?? false),

            'max_price_per_kg' =>
                $validated['max_price_per_kg'] ?? null,

        ];

        // Menjalankan algoritma Haversine
        // dan Weighted Scoring.
        $result = $recommendation->recommend(
            $profile,
            $criteria,
            $storage
        );

        // Mengembalikan hasil rekomendasi.
        return response()->json([

            'success' => true,

            'message' => count($result['data']) > 0
                ? 'Rekomendasi berhasil ditemukan.'
                : 'Belum ada ampas kopi yang memenuhi penyaringan rekomendasi.',

            'usage_profile' => [
                'id' => $profile->id,
                'slug' => $profile->slug,
                'name' => $profile->name,
                'processing_tips' =>
                    $profile->processing_tips,
            ],

            'criteria' => $criteria,

            'data' => $result['data'],

            'meta' => $result['meta'],

        ], 200);
    }
}
