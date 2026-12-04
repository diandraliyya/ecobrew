<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class BuyerLocationController extends Controller
{
    /**
     * Mengambil koordinat lokasi Buyer
     * yang sedang login.
     */
    public function show(Request $request): JsonResponse
    {
        $user = $request->user();

        // Hanya Buyer aktif yang diperbolehkan.
        abort_unless(
            $user
            && $user->role === 'buyer'
            && $user->account_status === 'active',
            403,
            'Akses hanya tersedia untuk Buyer aktif.'
        );

        return response()->json([
            'success' => true,

            'message' =>
                'Lokasi Buyer berhasil diambil.',

            'data' => [
                'latitude' => $user->latitude !== null
                    ? (float) $user->latitude
                    : null,

                'longitude' => $user->longitude !== null
                    ? (float) $user->longitude
                    : null,

                'has_location' =>
                    $user->latitude !== null
                    && $user->longitude !== null,
            ],
        ], 200);
    }

    /**
     * Menyimpan koordinat lokasi Buyer
     * yang diperoleh melalui GPS browser.
     */
    public function update(Request $request): JsonResponse
    {
        $user = $request->user();

        // Hanya Buyer aktif yang diperbolehkan.
        abort_unless(
            $user
            && $user->role === 'buyer'
            && $user->account_status === 'active',
            403,
            'Akses hanya tersedia untuk Buyer aktif.'
        );

        // Validasi koordinat lokasi.
        $validated = $request->validate([
            'latitude' => [
                'required',
                'numeric',
                'between:-90,90',
            ],

            'longitude' => [
                'required',
                'numeric',
                'between:-180,180',
            ],
        ], [
            'latitude.required' =>
                'Latitude lokasi wajib diisi.',

            'latitude.numeric' =>
                'Latitude harus berupa angka.',

            'latitude.between' =>
                'Latitude lokasi tidak valid.',

            'longitude.required' =>
                'Longitude lokasi wajib diisi.',

            'longitude.numeric' =>
                'Longitude harus berupa angka.',

            'longitude.between' =>
                'Longitude lokasi tidak valid.',
        ]);

        // Menyimpan lokasi milik Buyer yang login.
        $user->latitude = $validated['latitude'];
        $user->longitude = $validated['longitude'];

        $user->save();

        return response()->json([
            'success' => true,

            'message' =>
                'Lokasi Buyer berhasil disimpan.',

            'data' => [
                'latitude' =>
                    (float) $user->latitude,

                'longitude' =>
                    (float) $user->longitude,

                'has_location' => true,
            ],
        ], 200);
    }
}
