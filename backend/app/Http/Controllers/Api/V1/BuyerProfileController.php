<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\User;
use App\Services\BuyerProfilePhotoService;
use App\Services\SupabaseStorageService;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Throwable;

class BuyerProfileController extends Controller
{
    /**
     * Menampilkan profil, statistik, dan riwayat terbaru Buyer.
     */
    public function show(
        Request $request,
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

        // Menghitung permintaan pengambilan aktif.
        $activeRequests = Order::query()
            ->where('buyer_id', $user->id)
            ->whereIn('status', [
                'pending',
                'accepted',
                'scheduled',
            ])
            ->count();

        // Sumber statistik dan riwayat: transaksi yang benar-benar
        // selesai dan terkait dengan pesanan milik Buyer ini.
        $completedTransactions = DB::table('transactions')
            ->join('orders', 'transactions.order_id', '=', 'orders.id')
            ->where('orders.buyer_id', $user->id)
            ->where('orders.status', 'completed');

        $transactionStats = (clone $completedTransactions)
            ->selectRaw('
                COUNT(*) AS completed_transactions,
                COALESCE(SUM(transactions.delivered_quantity_kg), 0)
                    AS total_received_kg
            ')
            ->first();

        // Ambil maksimal tiga transaksi terbaru.
        // Gunakan foto utama listing, atau foto pertama jika tidak ada.
        $recentTransactions = (clone $completedTransactions)
            ->join('listings', 'orders.listing_id', '=', 'listings.id')
            ->join('users as sellers', 'listings.seller_id', '=', 'sellers.id')
            ->leftJoin('seller_profiles', 'seller_profiles.user_id', '=', 'sellers.id')
            ->join('usage_profiles', 'orders.usage_profile_id', '=', 'usage_profiles.id')
            ->select([
                'transactions.id as transaction_id',
                'transactions.order_id',
                'transactions.completed_at',
                'transactions.delivered_quantity_kg',
                'orders.request_code',
                'orders.status',
                'listings.id as listing_id',
                'listings.title as listing_title',
                'sellers.name as seller_name',
                'seller_profiles.business_name',
                'usage_profiles.name as usage_profile_name',
            ])
            ->selectSub(function ($query) {
                $query->from('listing_images')
                    ->select('storage_path')
                    ->whereColumn('listing_images.listing_id', 'listings.id')
                    ->orderByDesc('is_primary')
                    ->orderBy('sort_order')
                    ->orderBy('id')
                    ->limit(1);
            }, 'image_path')
            ->orderByDesc('transactions.completed_at')
            ->orderByDesc('transactions.id')
            ->limit(3)
            ->get();

        $recentHistory = $recentTransactions->map(
            function ($transaction) use ($storage): array {
                return [
                    'transaction_id' => (int) $transaction->transaction_id,
                    'order_id' => (int) $transaction->order_id,
                    'request_code' => $transaction->request_code,
                    'status' => $transaction->status,
                    'listing_id' => (int) $transaction->listing_id,
                    'listing_title' => $transaction->listing_title,
                    'seller_name' => $transaction->business_name
                        ?: $transaction->seller_name,
                    'usage_profile_name' => $transaction->usage_profile_name,
                    'delivered_quantity_kg' => (float) $transaction->delivered_quantity_kg,
                    'completed_at' => Carbon::parse($transaction->completed_at)
                        ->toIso8601String(),
                    'primary_image_url' => $transaction->image_path
                        ? $storage->listingImagePublicUrl($transaction->image_path)
                        : null,
                ];
            }
        )->values();

        return response()->json([
            'success' => true,
            'message' => 'Profil Buyer berhasil diambil.',
            'data' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
                'account_status' => $user->account_status,
                'phone' => $user->phone,
                'address' => $user->address,
                'bio' => $user->bio,
                'has_photo' => (bool) $user->profile_photo_path,
                'profile_photo_url' => $user->profile_photo_path
                    ? '/api/v1/buyer/profile/photo' : null,
                'email_verified' => $user->email_verified_at !== null,
                'has_location' => $user->latitude !== null
                    && $user->longitude !== null,
                'statistics' => [
                    'active_requests' => $activeRequests,
                    'completed_transactions' => (int) $transactionStats->completed_transactions,
                    'total_received_kg' => (float) $transactionStats->total_received_kg,
                ],
                'recent_history' => $recentHistory,
                'created_at' => $user->created_at,
                'updated_at' => $user->updated_at,
            ],
        ], 200);
    }

    /**
     * Memperbarui informasi profil Buyer, termasuk bio dan foto opsional.
     * Untuk file multipart gunakan POST dengan _method=PUT di frontend.
     */
    public function update(
        Request $request,
        BuyerProfilePhotoService $photos
    ): JsonResponse {
        $user = $request->user();

        abort_unless(
            $user
            && $user->role === 'buyer'
            && $user->account_status === 'active',
            403,
            'Akses hanya tersedia untuk Buyer aktif.'
        );

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'phone' => ['sometimes', 'nullable', 'string', 'max:30'],
            'address' => ['sometimes', 'nullable', 'string', 'max:1000'],
            'bio' => [
                'sometimes', 'nullable', 'string',
                'max:' . min(200, (int) config('buyer_profile.bio_max_length', 200)),
            ],
            'photo' => [
                'sometimes', 'required', 'image', 'mimes:jpg,jpeg,png,webp',
                'max:' . min(2048, (int) config('buyer_profile.photo_max_size_kb', 2048)),
            ],
        ], [
            'name.required' => 'Nama lengkap wajib diisi.',
            'name.max' => 'Nama lengkap maksimal 120 karakter.',
            'phone.max' => 'Nomor kontak maksimal 30 karakter.',
            'address.max' => 'Alamat maksimal 1000 karakter.',
            'bio.max' => 'Bio maksimal 200 karakter.',
            'photo.image' => 'Foto profil harus berupa gambar.',
            'photo.mimes' => 'Gunakan foto JPG, PNG, atau WebP.',
            'photo.max' => 'Foto profil maksimal 2 MB.',
        ]);

        $buyerId = (int) $user->id;
        $newPath = null;
        $oldPath = null;

        // Upload foto baru sebelum mengubah database. Jika gagal, profil lama tetap.
        if ($request->hasFile('photo')) {
            try {
                $newPath = $photos->upload($request->file('photo'), $buyerId);
            } catch (\Illuminate\Validation\ValidationException $exception) {
                throw $exception;
            } catch (Throwable $exception) {
                Log::warning('Upload foto profil Buyer gagal.', [
                    'buyer_id' => $buyerId,
                    'exception_type' => get_class($exception),
                ]);

                return response()->json([
                    'success' => false,
                    'message' => 'Foto profil gagal diunggah. Silakan coba lagi.',
                ], 502);
            }
        }

        try {
            $updatedUser = DB::transaction(function () use (
                $buyerId, $validated, $newPath, &$oldPath
            ) {
                $account = User::query()->lockForUpdate()->findOrFail($buyerId);

                abort_unless(
                    $account->role === 'buyer' && $account->account_status === 'active',
                    403,
                    'Akses hanya tersedia untuk Buyer aktif.'
                );

                $oldPath = $account->profile_photo_path;

                // Hanya kolom yang telah divalidasi. Tidak mengubah role,
                // status, email, atau koordinat dari request profil.
                foreach (['name', 'phone', 'address', 'bio'] as $field) {
                    if (array_key_exists($field, $validated)) {
                        $account->{$field} = $validated[$field];
                    }
                }

                if ($newPath !== null) {
                    $account->profile_photo_path = $newPath;
                }

                $account->save();

                return $account->refresh();
            });
        } catch (Throwable $exception) {
            // Bersihkan file baru hanya jika dapat dipastikan tidak dipakai DB.
            // Jika koneksi DB bermasalah, jangan mengambil risiko menghapus
            // foto yang mungkin telah berhasil direferensikan.
            if ($newPath !== null) {
                try {
                    if (!User::query()->where('id', $buyerId)
                        ->where('profile_photo_path', $newPath)->exists()) {
                        $photos->delete($buyerId, $newPath);
                    }
                } catch (Throwable $cleanupException) {
                    Log::warning('Pembersihan foto baru Buyer tertunda.', [
                        'buyer_id' => $buyerId,
                    ]);
                }
            }

            throw $exception;
        }

        // Hapus foto lama hanya setelah perubahan database berhasil.
        // Kegagalan pembersihan tidak membatalkan profil yang sudah tersimpan.
        if ($newPath !== null && $oldPath && $oldPath !== $newPath) {
            try {
                $photos->delete($buyerId, $oldPath);
            } catch (Throwable $exception) {
                Log::warning('Pembersihan foto lama Buyer tertunda.', [
                    'buyer_id' => $buyerId,
                ]);
            }
        }

        return response()->json([
            'success' => true,
            'message' => 'Profil berhasil diperbarui.',
            'data' => [
                'id' => $updatedUser->id,
                'name' => $updatedUser->name,
                'email' => $updatedUser->email,
                'role' => $updatedUser->role,
                'account_status' => $updatedUser->account_status,
                'phone' => $updatedUser->phone,
                'address' => $updatedUser->address,
                'bio' => $updatedUser->bio,
                'has_photo' => (bool) $updatedUser->profile_photo_path,
                'profile_photo_url' => $updatedUser->profile_photo_path
                    ? '/api/v1/buyer/profile/photo' : null,
                'email_verified' => $updatedUser->email_verified_at !== null,
                'updated_at' => $updatedUser->updated_at,
            ],
        ], 200);
    }

    /**
     * Mengambil foto privat milik Buyer yang sedang login.
     * Path berasal dari database, bukan parameter dari pengguna.
     */
    public function photo(
        Request $request,
        BuyerProfilePhotoService $photos
    ): Response|JsonResponse {
        $user = $request->user();

        abort_unless(
            $user && $user->role === 'buyer' && $user->account_status === 'active',
            403,
            'Akses hanya tersedia untuk Buyer aktif.'
        );

        abort_unless($user->profile_photo_path, 404, 'Foto profil belum tersedia.');

        $path = $user->profile_photo_path;
        $mime = match (strtolower(pathinfo($path, PATHINFO_EXTENSION))) {
            'jpg' => 'image/jpeg',
            'png' => 'image/png',
            'webp' => 'image/webp',
            default => null,
        };

        abort_unless($mime, 404, 'Format foto profil tidak tersedia.');

        try {
            $storedPhoto = $photos->download((int) $user->id, $path);
        } catch (Throwable $exception) {
            Log::warning('Foto profil Buyer gagal diambil.', [
                'buyer_id' => (int) $user->id,
                'exception_type' => get_class($exception),
            ]);
            abort(502, 'Foto profil tidak dapat diambil.');
        }

        $contents = $storedPhoto->body();
        $imageInfo = @getimagesizefromstring($contents);

        // Pastikan respons Storage berisi gambar sesuai format yang diizinkan.
        abort_unless(
            $imageInfo !== false && ($imageInfo['mime'] ?? null) === $mime,
            502,
            'Data foto profil tidak valid.'
        );

        // Alternatif transport untuk browser yang gagal membaca respons biner.
        // Base64 hanya mengubah representasi data, bukan isi gambar asli.
        if ($request->query('format') === 'base64') {
            return response()->json([
                'success' => true,
                'data' => [
                    'mime_type' => $mime,
                    'base64' => base64_encode($contents),
                ],
            ], 200, [
                'Cache-Control' => 'private, no-store',
                'X-Content-Type-Options' => 'nosniff',
            ]);
        }

        // Pertahankan respons biner untuk pemanggil API sebelumnya.
        return response($contents, 200, [
            'Content-Type' => $mime,
            'Cache-Control' => 'private, no-store',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }
}
