<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\UsageProfile;
use Illuminate\Http\JsonResponse;

class UsageProfileController extends Controller
{
    /**
     * Mengambil daftar tujuan penggunaan ampas kopi
     * yang masih aktif.
     */
    public function index(): JsonResponse
    {
        $usageProfiles = UsageProfile::query()
            ->where('is_active', true)
            ->orderBy('name')
            ->get([
                'id',
                'slug',
                'name',
                'ideal_purity',
                'ideal_moisture',
                'max_age_days',
                'allow_organic_mix',
                'forbidden_materials',
                'processing_tips',
            ]);

        return response()->json([
            'success' => true,
            'message' => 'Daftar tujuan penggunaan berhasil diambil.',
            'data' => $usageProfiles,
        ], 200);
    }
}
