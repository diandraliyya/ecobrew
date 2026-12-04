<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Listing;
use App\Models\ListingBatch;
use App\Models\Order;
use App\Models\UsageProfile;
use App\Services\SupabaseStorageService;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class BuyerOrderController extends Controller
{
    /**
     * Mengambil daftar pesanan milik Buyer yang login.
     */
    public function index(
        Request $request,
        SupabaseStorageService $storage
    ): JsonResponse {

        // Pastikan pengguna adalah Buyer aktif.
        abort_unless(
            $request->user()->role === 'buyer'
            && $request->user()->account_status === 'active',
            403,
            'Akses hanya tersedia untuk Buyer aktif.'
        );

        // Validasi filter dan pagination.
        $validated = $request->validate([
            'status' => [
                'nullable',
                'in:pending,accepted,scheduled,rejected,completed,cancelled',
            ],

            'page' => [
                'nullable',
                'integer',
                'min:1',
            ],

            'per_page' => [
                'nullable',
                'integer',
                'between:1,50',
            ],
        ]);

        // Ambil pesanan hanya milik Buyer yang login.
        $orders = Order::query()
            ->where('buyer_id', $request->user()->id)

            ->when(
                $validated['status'] ?? null,
                function ($query, $status) {
                    $query->where('status', $status);
                }
            )

            // Mengambil relasi yang dibutuhkan.
            ->with([
                'listing.seller.sellerProfile',

                'listing.images' => function ($query) {
                    $query
                        ->orderByDesc('is_primary')
                        ->orderBy('sort_order')
                        ->orderBy('id');
                },

                'usageProfile:id,name,slug',

                'batch:id,listing_id,collected_on',
            ])

            ->orderByDesc('created_at')
            ->orderByDesc('id')

            ->paginate(
                (int) ($validated['per_page'] ?? 10)
            );

        // Menyiapkan data untuk frontend.
        $data = $orders->getCollection()->map(
            function (Order $order) use ($storage): array {

                $listing = $order->listing;

                $seller = $listing?->seller;

                $profile = $seller?->sellerProfile;

                // Mengambil foto listing.
                $images = $listing->images->map(
                    function ($image) use ($storage): array {
                        return [
                            'id' => $image->id,

                            'alt_text' => $image->alt_text,

                            'is_primary' => $image->is_primary,

                            'sort_order' => $image->sort_order,

                            'url' => $storage->listingImagePublicUrl(
                                $image->storage_path
                            ),
                        ];
                    }
                )->values();

                // Menentukan foto utama.
                $primaryImage =
                    $images->firstWhere('is_primary', true)
                    ?? $images->first();

                return [

                    // Informasi pesanan.
                    'id' => $order->id,

                    'request_code' => $order->request_code,

                    'status' => $order->status,

                    'requested_quantity_kg' =>
                        (float) $order->requested_quantity_kg,

                    // Jadwal usulan Buyer.
                    'requested_pickup_date' =>
                        $order->requested_pickup_date?->toDateString(),

                    'requested_time_from' =>
                        $order->requested_time_from,

                    'requested_time_to' =>
                        $order->requested_time_to,

                    // Catatan dan informasi Seller.
                    'buyer_note' => $order->buyer_note,

                    'seller_note' => $order->seller_note,

                    'rejection_reason' => $order->rejection_reason,

                    // Jadwal final dari Seller.
                    'confirmed_start_at' =>
                        $order->confirmed_start_at,

                    'confirmed_end_at' =>
                        $order->confirmed_end_at,

                    'confirmed_handoff_point' =>
                        $order->confirmed_handoff_point,

                    'seller_instructions' =>
                        $order->seller_instructions,

                    // Riwayat waktu perubahan status.
                    'accepted_at' => $order->accepted_at,

                    'scheduled_at' => $order->scheduled_at,

                    'rejected_at' => $order->rejected_at,

                    'cancelled_at' => $order->cancelled_at,

                    'completed_at' => $order->completed_at,

                    'created_at' => $order->created_at,

                    'updated_at' => $order->updated_at,

                    // Informasi listing.
                    'listing' => [
                        'id' => $listing->id,

                        'title' => $listing->title,

                        'description' => $listing->description,

                        'contribution_scheme' =>
                            $listing->contribution_scheme,

                        'price_per_kg' =>
                            (int) $listing->price_per_kg,

                        'pickup_address' =>
                            $listing->pickup_address,

                        'pickup_latitude' =>
                            $listing->pickup_latitude,

                        'pickup_longitude' =>
                            $listing->pickup_longitude,

                        'pickup_days' =>
                            $listing->pickup_days,

                        'pickup_time_from' =>
                            $listing->pickup_time_from,

                        'pickup_time_to' =>
                            $listing->pickup_time_to,

                        'pickup_note' =>
                            $listing->pickup_note,

                        // Informasi Seller.
                        'seller' => [
                            'id' => $seller?->id,

                            'name' => $seller?->name,

                            'business_name' =>
                                $profile?->business_name,

                            'business_address' =>
                                $profile?->business_address,

                            'handoff_point' =>
                                $profile?->handoff_point,
                        ],

                        // Foto listing.
                        'primary_image_url' =>
                            $primaryImage['url'] ?? null,

                        'images' => $images->all(),
                    ],

                    // Tujuan pemanfaatan.
                    'usage_profile' => $order->usageProfile
                        ? [
                            'id' => $order->usageProfile->id,

                            'name' => $order->usageProfile->name,

                            'slug' => $order->usageProfile->slug,
                        ]
                        : null,

                    // Informasi batch stok.
                    'batch' => $order->batch
                        ? [
                            'id' => $order->batch->id,

                            'collected_on' =>
                                $order->batch->collected_on?->toDateString(),
                        ]
                        : null,
                ];
            }
        );

        return response()->json([
            'success' => true,

            'message' =>
                'Daftar pesanan berhasil diambil.',

            'data' => $data->values(),

            'meta' => [
                'current_page' => $orders->currentPage(),

                'last_page' => $orders->lastPage(),

                'per_page' => $orders->perPage(),

                'total' => $orders->total(),
            ],

        ], 200);
    }


    /**
     * Mengajukan permintaan pengambilan ampas kopi.
     */
    public function store(Request $request, int $id): JsonResponse
    {
        $user = $request->user();

        // Hanya Buyer aktif yang dapat mengajukan permintaan.
        abort_unless(
            $user
            && $user->role === 'buyer'
            && $user->account_status === 'active',
            403,
            'Akses hanya tersedia untuk Buyer aktif.'
        );

        $validated = $request->validate([
            'listing_batch_id' => ['nullable', 'integer', 'min:1'],
            'requested_quantity_kg' => [
                'required', 'numeric', 'decimal:0,2',
                'min:0.01', 'max:99999999.99',
            ],
            'usage_profile_id' => [
                'required', 'integer', 'exists:usage_profiles,id',
            ],
            'requested_pickup_date' => [
                'required', 'date', 'after_or_equal:today',
            ],
            'requested_time_from' => ['nullable', 'date_format:H:i'],
            'requested_time_to' => [
                'nullable', 'date_format:H:i', 'after:requested_time_from',
            ],
            'buyer_note' => ['nullable', 'string', 'max:2000'],
        ]);

        // Pastikan listing dan Seller masih aktif.
        $listing = Listing::query()
            ->where('status', 'active')
            ->whereNotNull('published_at')
            ->whereHas('seller', function ($query) {
                $query->where('role', 'seller')
                    ->where('account_status', 'active');
            })
            ->findOrFail($id);

        $usageProfile = UsageProfile::query()
            ->where('id', $validated['usage_profile_id'])
            ->where('is_active', true)
            ->first();

        if (!$usageProfile) {
            throw ValidationException::withMessages([
                'usage_profile_id' => [
                    'Tujuan penggunaan tidak tersedia.',
                ],
            ]);
        }

        // Reservasi stok dan pembuatan pesanan dalam satu transaksi.
        $order = DB::transaction(function () use ($validated, $listing, $user) {
            $quantity = (float) $validated['requested_quantity_kg'];
            $selectedBatchId = $validated['listing_batch_id'] ?? null;

            $batchQuery = ListingBatch::query()
                ->where('listing_id', $listing->id)
                ->where('status', 'available')
                ->whereRaw(
                    '(quantity_total_kg - quantity_reserved_kg - quantity_distributed_kg) >= ?',
                    [$quantity]
                );

            // Rekomendasi: gunakan batch terpilih, tanpa fallback ke batch lain.
            if ($selectedBatchId !== null) {
                $batchQuery->where('id', $selectedBatchId);
            }

            // Marketplace biasa: pilih batch tersedia paling awal.
            $batch = $batchQuery
                ->orderBy('collected_on')
                ->orderBy('id')
                ->lockForUpdate()
                ->first();

            if (!$batch) {
                if ($selectedBatchId !== null) {
                    throw ValidationException::withMessages([
                        'listing_batch_id' => [
                            'Batch rekomendasi sudah tidak tersedia atau stok tidak mencukupi. Silakan hitung ulang rekomendasi.',
                        ],
                    ]);
                }

                throw ValidationException::withMessages([
                    'requested_quantity_kg' => [
                        'Stok ampas kopi tidak mencukupi untuk jumlah permintaan Anda.',
                    ],
                ]);
            }

            $batch->quantity_reserved_kg =
                (float) $batch->quantity_reserved_kg + $quantity;
            $batch->save();

            $requestCode = 'REQ-' . now()->format('Ymd') . '-' .
                Str::upper(Str::random(6));

            return Order::create([
                'request_code' => $requestCode,
                'listing_id' => $listing->id,
                'listing_batch_id' => $batch->id,
                'buyer_id' => $user->id,
                'usage_profile_id' => $validated['usage_profile_id'],
                'requested_quantity_kg' => $quantity,
                'status' => 'pending',
                'requested_pickup_date' => $validated['requested_pickup_date'],
                'requested_time_from' => $validated['requested_time_from'] ?? null,
                'requested_time_to' => $validated['requested_time_to'] ?? null,
                'buyer_note' => $validated['buyer_note'] ?? null,
            ]);
        });

        $order->refresh();

        return response()->json([
            'success' => true,
            'message' => 'Permintaan pengambilan berhasil diajukan.',
            'data' => $order,
        ], 201);
    }
}
