<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Services\SupabaseStorageService;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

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
     * Memperbarui informasi profil Buyer.
     */
    public function update(Request $request): JsonResponse
    {
        $user = $request->user();

        // Hanya pemilik akun Buyer aktif yang boleh memperbarui profil.
        abort_unless(
            $user
            && $user->role === 'buyer'
            && $user->account_status === 'active',
            403,
            'Akses hanya tersedia untuk Buyer aktif.'
        );

        $validated = $request->validate([
            'name' => [
                'required',
                'string',
                'max:120',
            ],
            'phone' => [
                'sometimes',
                'nullable',
                'string',
                'max:30',
            ],
            'address' => [
                'sometimes',
                'nullable',
                'string',
                'max:1000',
            ],
        ], [
            'name.required' => 'Nama lengkap wajib diisi.',
            'name.max' => 'Nama lengkap maksimal 120 karakter.',
            'phone.max' => 'Nomor kontak maksimal 30 karakter.',
            'address.max' => 'Alamat maksimal 1000 karakter.',
        ]);

        $user->fill($validated);
        $user->save();
        $user->refresh();

        return response()->json([
            'success' => true,
            'message' => 'Profil berhasil diperbarui.',
            'data' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
                'account_status' => $user->account_status,
                'phone' => $user->phone,
                'address' => $user->address,
                'updated_at' => $user->updated_at,
            ],
        ], 200);
    }
}
