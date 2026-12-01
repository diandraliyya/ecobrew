<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\SellerProfile;
use App\Models\User;
use App\Services\SupabaseStorageService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Throwable;

class SellerProfileController extends Controller
{
    /**
     * Menampilkan profil usaha Penjual yang sedang login.
     */
    public function show(
        Request $request,
        SupabaseStorageService $storage
    ): JsonResponse {
        $user = $request->user();

        $profile = $user->sellerProfile;

        if (!$profile) {
            return response()->json([
                'message' => 'Profil usaha belum ditemukan.',
            ], 404);
        }

        return response()->json([
            'data' => $this->profileData(
                $user,
                $profile,
                $storage
            ),
        ], 200);
    }

    /**
     * Memperbarui informasi akun dan profil usaha Penjual.
     */
    public function update(
        Request $request,
        SupabaseStorageService $storage
    ): JsonResponse {
        $user = $request->user();

        $profile = $user->sellerProfile;

        if (!$profile) {
            return response()->json([
                'message' => 'Profil usaha belum ditemukan.',
            ], 404);
        }

        $validated = $request->validate([
            // Informasi akun
            'name' => [
                'required',
                'string',
                'max:255',
            ],

            'email' => [
                'required',
                'email',
                'max:255',
                Rule::unique('users', 'email')
                    ->ignore($user->id),
            ],

            'phone' => [
                'nullable',
                'string',
                'max:30',
            ],

            // Informasi usaha
            'business_name' => [
                'required',
                'string',
                'max:160',
            ],

            'description' => [
                'nullable',
                'string',
                'max:5000',
            ],

            'business_address' => [
                'required',
                'string',
                'max:2000',
            ],

            // Koordinat lokasi usaha
            'business_latitude' => [
                'nullable',
                'numeric',
                'between:-90,90',
            ],

            'business_longitude' => [
                'nullable',
                'numeric',
                'between:-180,180',
            ],

            // Jadwal operasional
            'operating_days' => [
                'nullable',
                'array',
                'max:7',
            ],

            'operating_days.*' => [
                'string',
                'max:20',
                'distinct',
            ],

            'opens_at' => [
                'nullable',
                'date_format:H:i',
            ],

            'closes_at' => [
                'nullable',
                'date_format:H:i',
            ],

            // Informasi pengumpulan ampas
            'collection_start_time' => [
                'nullable',
                'date_format:H:i',
            ],

            'collection_end_time' => [
                'nullable',
                'date_format:H:i',
            ],

            'average_daily_kg' => [
                'nullable',
                'numeric',
                'min:0',
                'max:99999999.99',
            ],

            // Informasi serah terima
            'handoff_point' => [
                'nullable',
                'string',
                'max:2000',
            ],

            'container_type' => [
                'nullable',
                'string',
                'max:120',
            ],

            // Foto profil usaha
            'cover_image' => [
                'nullable',
                'image',
                'mimes:jpg,jpeg,png,webp',
                'max:2048',
            ],
        ]);

        $oldImagePath = $profile->cover_image_path;
        $newImagePath = null;

        /*
         * Upload foto baru terlebih dahulu.
         * Foto lama belum dihapus sebelum perubahan
         * database berhasil disimpan.
         */
        if ($request->hasFile('cover_image')) {
            $file = $request->file('cover_image');

            $extension = $file->guessExtension() ?: 'jpg';

            $newImagePath = sprintf(
                'seller-profiles/%d/cover-%s.%s',
                $user->id,
                Str::uuid(),
                $extension
            );

            try {
                $storage->uploadSellerProfileImage(
                    $file,
                    $newImagePath
                );
            } catch (Throwable $exception) {
                Log::error(
                    'Gagal mengunggah foto profil Penjual.',
                    [
                        'user_id' => $user->id,
                        'error' => $exception->getMessage(),
                    ]
                );

                return response()->json([
                    'message' => 'Foto profil gagal diunggah. Silakan coba kembali.',
                ], 502);
            }
        }

        try {
            DB::transaction(function () use (
                $validated,
                $user,
                $profile,
                $newImagePath
            ): void {
                // Update informasi akun
                $user->fill(
                    Arr::only($validated, [
                        'name',
                        'email',
                        'phone',
                    ])
                );

                $user->save();

                // Update informasi usaha
                $profile->fill(
                    Arr::only($validated, [
                        'business_name',
                        'description',
                        'business_address',
                        'business_latitude',
                        'business_longitude',
                        'operating_days',
                        'opens_at',
                        'closes_at',
                        'collection_start_time',
                        'collection_end_time',
                        'average_daily_kg',
                        'handoff_point',
                        'container_type',
                    ])
                );

                if ($newImagePath !== null) {
                    $profile->cover_image_path = $newImagePath;
                }

                $profile->save();
            });
        } catch (Throwable $exception) {
            // Bersihkan foto baru jika penyimpanan database gagal.
            if ($newImagePath !== null) {
                try {
                    $storage->deleteSellerProfileImage(
                        $newImagePath
                    );
                } catch (Throwable $cleanupException) {
                    Log::error(
                        'Gagal membersihkan foto profil sementara.',
                        [
                            'user_id' => $user->id,
                            'error' => $cleanupException->getMessage(),
                        ]
                    );
                }
            }

            throw $exception;
        }

        /*
         * Hapus foto lama hanya setelah foto baru
         * berhasil disimpan dan database diperbarui.
         */
        if (
            $newImagePath !== null
            && $oldImagePath !== null
            && $oldImagePath !== $newImagePath
        ) {
            try {
                $storage->deleteSellerProfileImage(
                    $oldImagePath
                );
            } catch (Throwable $exception) {
                Log::warning(
                    'Foto profil lama gagal dihapus.',
                    [
                        'user_id' => $user->id,
                        'path' => $oldImagePath,
                        'error' => $exception->getMessage(),
                    ]
                );
            }
        }

        $user->refresh();
        $profile->refresh();

        return response()->json([
            'message' => 'Profil usaha berhasil diperbarui.',
            'data' => $this->profileData(
                $user,
                $profile,
                $storage
            ),
        ], 200);
    }

    /**
     * Menyiapkan format response profil.
     */
    private function profileData(
        User $user,
        SellerProfile $profile,
        SupabaseStorageService $storage
    ): array {
        return [
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
            ],

            'profile' => [
                'business_name' => $profile->business_name,
                'description' => $profile->description,
                'business_address' => $profile->business_address,

                'business_latitude' => $profile->business_latitude,
                'business_longitude' => $profile->business_longitude,

                'operating_days' => $profile->operating_days,

                'opens_at' => $profile->opens_at
                    ? substr((string) $profile->opens_at, 0, 5)
                    : null,

                'closes_at' => $profile->closes_at
                    ? substr((string) $profile->closes_at, 0, 5)
                    : null,

                'collection_start_time' => $profile->collection_start_time
                    ? substr((string) $profile->collection_start_time, 0, 5)
                    : null,

                'collection_end_time' => $profile->collection_end_time
                    ? substr((string) $profile->collection_end_time, 0, 5)
                    : null,

                'average_daily_kg' => $profile->average_daily_kg,
                'handoff_point' => $profile->handoff_point,
                'container_type' => $profile->container_type,

                'cover_image_url' => $profile->cover_image_path
                    ? $storage->sellerProfileImagePublicUrl(
                        $profile->cover_image_path
                    )
                    : null,
            ],
        ];
    }
}
