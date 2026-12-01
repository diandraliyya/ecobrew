<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Listing;
use App\Services\SupabaseStorageService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Throwable;

class SellerListingImageController extends Controller
{
    /**
     * Mengunggah foto untuk listing milik Penjual login.
     */
    public function store(
        Request $request,
        SupabaseStorageService $storage,
        int $id
    ): JsonResponse {

        $validated = $request->validate([
            'images' => [
                'required',
                'array',
                'min:1',
                'max:5',
            ],

            'images.*' => [
                'required',
                'image',
                'mimes:jpg,jpeg,png,webp',
                'max:5120',
            ],

            'alt_texts' => [
                'sometimes',
                'array',
            ],

            'alt_texts.*' => [
                'nullable',
                'string',
                'max:200',
            ],

            // Indeks foto yang ingin dijadikan foto utama.
            'primary_index' => [
                'sometimes',
                'nullable',
                'integer',
                'min:0',
                'max:4',
            ],
        ]);

        $files = array_values($validated['images']);

        $altTexts = array_values(
            $validated['alt_texts'] ?? []
        );

        $primaryIndex = isset($validated['primary_index'])
            ? (int) $validated['primary_index']
            : null;

        if (
            $primaryIndex !== null
            && $primaryIndex >= count($files)
        ) {
            throw ValidationException::withMessages([
                'primary_index' =>
                    'Indeks foto utama tidak valid.',
            ]);
        }

        // Menampung file yang berhasil diunggah
        // untuk keperluan cleanup jika transaksi gagal.
        $uploadedPaths = [];

        try {

            $images = DB::transaction(
                function () use (
                    $request,
                    $storage,
                    $id,
                    $files,
                    $altTexts,
                    $primaryIndex,
                    &$uploadedPaths
                ) {

                    // Pastikan listing milik Penjual login.
                    $listing = Listing::query()
                        ->where('seller_id', $request->user()->id)
                        ->whereKey($id)
                        ->lockForUpdate()
                        ->firstOrFail();

                    // Hitung foto yang sudah tersimpan.
                    $currentCount = $listing->images()->count();

                    if (
                        $currentCount + count($files) > 5
                    ) {
                        throw ValidationException::withMessages([
                            'images' =>
                                'Maksimal 5 foto untuk setiap listing.',
                        ]);
                    }

                    // Periksa apakah sudah ada foto utama.
                    $hasPrimary = $listing->images()
                        ->where('is_primary', true)
                        ->exists();

                    // Jika belum ada foto utama,
                    // otomatis jadikan foto pertama sebagai utama.
                    $selectedPrimary = $primaryIndex;

                    if (
                        $selectedPrimary === null
                        && !$hasPrimary
                    ) {
                        $selectedPrimary = 0;
                    }

                    // Lepaskan status foto utama sebelumnya
                    // jika Penjual memilih foto utama baru.
                    if ($selectedPrimary !== null) {
                        $listing->images()
                            ->where('is_primary', true)
                            ->update([
                                'is_primary' => false,
                            ]);
                    }

                    // Tentukan urutan foto berikutnya.
                    $nextSortOrder = (int) (
                        $listing->images()->max('sort_order') ?? -1
                    ) + 1;

                    $result = [];

                    foreach ($files as $index => $file) {

                        // Nama file unik agar tidak bentrok.
                        $extension = $file->guessExtension() ?: 'jpg';

                        $path = 'listings/'
                            . $listing->id
                            . '/'
                            . Str::uuid()
                            . '.'
                            . $extension;

                        // Upload file ke Supabase Storage.
                        $storage->uploadListingImage(
                            $file,
                            $path
                        );

                        $uploadedPaths[] = $path;

                        // Simpan metadata foto ke PostgreSQL.
                        $image = $listing->images()->create([
                            'storage_path' => $path,

                            'alt_text' =>
                                $altTexts[$index] ?? null,

                            'is_primary' =>
                                $selectedPrimary === $index,

                            'sort_order' =>
                                $nextSortOrder + $index,
                        ]);

                        $result[] = [
                            'id' => $image->id,
                            'alt_text' => $image->alt_text,
                            'is_primary' => $image->is_primary,
                            'sort_order' => $image->sort_order,

                            'url' => $storage->listingImagePublicUrl(
                                $image->storage_path
                            ),
                        ];
                    }

                    return $result;
                }
            );

        } catch (Throwable $exception) {

            // Bersihkan file yang sudah terunggah
            // jika penyimpanan metadata gagal.
            foreach ($uploadedPaths as $path) {

                try {
                    $storage->deleteListingImage($path);

                } catch (Throwable $cleanupException) {

                    Log::warning(
                        'Gagal membersihkan foto listing di Supabase.',
                        [
                            'path' => $path,
                            'exception' => $cleanupException::class,
                        ]
                    );
                }
            }

            throw $exception;
        }

        return response()->json([
            'message' => 'Foto listing berhasil diunggah.',
            'data' => $images,
        ], 201);
    }

    /**
     * Menghapus foto dari listing milik Penjual login.
     */
    public function destroy(
        Request $request,
        SupabaseStorageService $storage,
        int $id,
        int $imageId
    ): JsonResponse {

        // Pastikan listing milik Penjual login.
        $listing = Listing::query()
            ->where('seller_id', $request->user()->id)
            ->findOrFail($id);

        // Hapus metadata dalam transaksi.
        $deletedImage = DB::transaction(
            function () use ($listing, $imageId) {

                $lockedListing = Listing::query()
                    ->whereKey($listing->id)
                    ->lockForUpdate()
                    ->firstOrFail();

                // Foto harus benar-benar milik listing tersebut.
                $image = $lockedListing->images()
                    ->whereKey($imageId)
                    ->firstOrFail();

                $wasPrimary = $image->is_primary;

                $path = $image->storage_path;

                $image->delete();

                // Jika foto utama dihapus,
                // promosikan foto berikutnya.
                if ($wasPrimary) {

                    $nextImage = $lockedListing->images()
                        ->orderBy('sort_order')
                        ->orderBy('id')
                        ->first();

                    if ($nextImage) {
                        $nextImage->update([
                            'is_primary' => true,
                        ]);
                    }
                }

                return $path;
            }
        );

        // Hapus file fisik dari Supabase Storage.
        // Jika gagal, catat agar bisa dibersihkan kemudian.
        try {

            $storage->deleteListingImage($deletedImage);

        } catch (Throwable $exception) {

            Log::warning(
                'Metadata foto terhapus, tetapi file Supabase gagal dibersihkan.',
                [
                    'listing_id' => $listing->id,
                    'image_id' => $imageId,
                    'exception' => $exception::class,
                ]
            );
        }

        return response()->json([
            'message' => 'Foto listing berhasil dihapus.',
        ], 200);
    }
}
