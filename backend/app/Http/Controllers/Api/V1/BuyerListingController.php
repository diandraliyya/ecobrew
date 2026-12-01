<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Listing;
use App\Services\SupabaseStorageService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BuyerListingController extends Controller
{
    /**
     * Menampilkan marketplace ampas kopi untuk Buyer.
     */
    public function index(
        Request $request,
        SupabaseStorageService $storage
    ): JsonResponse {

        // Hanya Buyer aktif yang dapat mengakses.
        abort_unless(
            $request->user()->role === 'buyer'
            && $request->user()->account_status === 'active',
            403,
            'Akses hanya tersedia untuk Buyer aktif.'
        );

        // Validasi pencarian dan filter.
        $validated = $request->validate([
            'search' => ['nullable', 'string', 'max:160'],

            'purity' => ['nullable', 'array'],
            'purity.*' => ['in:pure,mixed'],

            'moisture_condition' => ['nullable', 'array'],
            'moisture_condition.*' => ['in:wet,dry'],

            'contribution_scheme' => [
                'nullable',
                'in:free,paid',
            ],

            'min_quantity_kg' => [
                'nullable',
                'numeric',
                'min:0',
            ],

            'sort' => [
                'nullable',
                'in:latest,price-low,price-high,stock',
            ],

            'page' => ['nullable', 'integer', 'min:1'],

            'per_page' => [
                'nullable',
                'integer',
                'between:1,24',
            ],
        ]);

        // Menghitung stok aktual dari batch tersedia.
        $stockSql = "(
            SELECT COALESCE(
                SUM(
                    GREATEST(
                        quantity_total_kg
                        - quantity_reserved_kg
                        - quantity_distributed_kg,
                        0
                    )
                ), 0
            )
            FROM listing_batches
            WHERE listing_batches.listing_id = listings.id
            AND listing_batches.status = 'available'
        )";

        // Mengambil listing aktif dari Seller aktif.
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
            ->whereRaw("$stockSql > 0")

            ->select([
                'listings.*',
                'profile.business_name as seller_name',
            ])

            ->selectRaw(
                "$stockSql AS available_quantity_kg"
            )

            ->with([
                'images' => function ($query) {
                    $query
                        ->orderByDesc('is_primary')
                        ->orderBy('sort_order')
                        ->orderBy('id');
                },

                'batches' => function ($query) {
                    $query
                        ->where('status', 'available')
                        ->whereRaw(
                            'quantity_total_kg >
                            quantity_reserved_kg +
                            quantity_distributed_kg'
                        )
                        ->orderByDesc('collected_on');
                },
            ]);

        // Pencarian berdasarkan judul, deskripsi,
        // nama coffee shop, dan lokasi.
        if (!empty($validated['search'])) {

            $keyword =
                '%' . trim($validated['search']) . '%';

            $query->where(function ($query) use ($keyword) {
                $query
                    ->where(
                        'listings.title',
                        'ilike',
                        $keyword
                    )
                    ->orWhere(
                        'listings.description',
                        'ilike',
                        $keyword
                    )
                    ->orWhere(
                        'profile.business_name',
                        'ilike',
                        $keyword
                    )
                    ->orWhere(
                        'listings.pickup_address',
                        'ilike',
                        $keyword
                    );
            });
        }

        // Filter tingkat pemilahan.
        if (!empty($validated['purity'])) {
            $query->whereIn(
                'listings.purity',
                $validated['purity']
            );
        }

        // Filter kondisi ampas.
        if (!empty($validated['moisture_condition'])) {
            $query->whereIn(
                'listings.moisture_condition',
                $validated['moisture_condition']
            );
        }

        // Filter skema pengambilan.
        if (!empty($validated['contribution_scheme'])) {
            $query->where(
                'listings.contribution_scheme',
                $validated['contribution_scheme']
            );
        }

        // Filter volume minimum berdasarkan stok aktual.
        if (isset($validated['min_quantity_kg'])) {
            $query->whereRaw(
                "$stockSql >= ?",
                [$validated['min_quantity_kg']]
            );
        }

        // Pengurutan listing.
        switch ($validated['sort'] ?? 'latest') {

            case 'price-low':
                $query->orderBy(
                    'listings.price_per_kg'
                );
                break;

            case 'price-high':
                $query->orderByDesc(
                    'listings.price_per_kg'
                );
                break;

            case 'stock':
                $query->orderByDesc(
                    'available_quantity_kg'
                );
                break;

            default:
                $query->orderByDesc(
                    'listings.published_at'
                );
                break;
        }

        $query->orderByDesc('listings.id');

        // Pagination: enam listing per halaman.
        $listings = $query->paginate(
            (int) ($validated['per_page'] ?? 6)
        );

        // Menyiapkan respons untuk frontend Buyer.
        $data = $listings->getCollection()->map(
            function (Listing $listing) use ($storage): array {

                // Mengambil foto dari Supabase Storage.
                $images = $listing->images->map(
                    function ($image) use ($storage): array {
                        return [
                            'id' => $image->id,

                            'alt_text' =>
                                $image->alt_text,

                            'is_primary' =>
                                $image->is_primary,

                            'sort_order' =>
                                $image->sort_order,

                            'url' =>
                                $storage->listingImagePublicUrl(
                                    $image->storage_path
                                ),
                        ];
                    }
                )->values();

                // Foto utama listing.
                $primaryImage =
                    $images->firstWhere('is_primary', true)
                    ?? $images->first();

                // Batch terbaru yang masih tersedia.
                $latestBatch = $listing->batches->first();

                return [
                    'id' => $listing->id,
                    'title' => $listing->title,
                    'description' => $listing->description,

                    'seller_id' =>
                        $listing->seller_id,

                    'seller_name' =>
                        $listing->seller_name,

                    'purity' =>
                        $listing->purity,

                    'moisture_condition' =>
                        $listing->moisture_condition,

                    'mixture_materials' =>
                        $listing->mixture_materials,

                    'moisture_percent' =>
                        $listing->moisture_percent,

                    'accumulation_cycle' =>
                        $listing->accumulation_cycle,

                    'nominal_quantity_kg' =>
                        (float) $listing->nominal_quantity_kg,

                    'available_quantity_kg' =>
                        (float) $listing->available_quantity_kg,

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

                    'collected_on' =>
                        $latestBatch?->collected_on?->toDateString(),

                    'primary_image_url' =>
                        $primaryImage['url'] ?? null,

                    'images' => $images->all(),

                    'status' => $listing->status,

                    'published_at' =>
                        $listing->published_at,
                ];
            }
        );

        return response()->json([
            'data' => $data->values(),

            'meta' => [
                'current_page' =>
                    $listings->currentPage(),

                'last_page' =>
                    $listings->lastPage(),

                'per_page' =>
                    $listings->perPage(),

                'total' =>
                    $listings->total(),
            ],
        ], 200);
    }

    /**
     * Menampilkan detail listing untuk Buyer.
     */
    public function show(
        Request $request,
        SupabaseStorageService $storage,
        int $id
    ): JsonResponse {

        // Hanya Buyer aktif yang dapat mengakses.
        abort_unless(
            $request->user()->role === 'buyer'
            && $request->user()->account_status === 'active',
            403,
            'Akses hanya tersedia untuk Buyer aktif.'
        );

        // Mengambil listing aktif beserta relasinya.
        $listing = Listing::query()
            ->where('status', 'active')
            ->whereNotNull('published_at')

            ->whereHas('seller', function ($query) {
                $query
                    ->where('role', 'seller')
                    ->where('account_status', 'active');
            })

            ->with([
                'seller.sellerProfile',

                'images' => function ($query) {
                    $query
                        ->orderByDesc('is_primary')
                        ->orderBy('sort_order')
                        ->orderBy('id');
                },

                'batches' => function ($query) {
                    $query
                        ->where('status', 'available')
                        ->whereRaw(
                            'quantity_total_kg >
                            quantity_reserved_kg +
                            quantity_distributed_kg'
                        )
                        ->orderByDesc('collected_on');
                },
            ])

            ->findOrFail($id);

        // Menghitung stok aktual dari batch tersedia.
        $availableQuantity = $listing->batches->sum(
            function ($batch): float {

                return max(
                    0,
                    (float) $batch->quantity_total_kg
                    - (float) $batch->quantity_reserved_kg
                    - (float) $batch->quantity_distributed_kg
                );
            }
        );

        // Mengambil seluruh foto listing.
        $images = $listing->images->map(
            function ($image) use ($storage): array {

                return [
                    'id' => $image->id,

                    'alt_text' =>
                        $image->alt_text,

                    'is_primary' =>
                        $image->is_primary,

                    'sort_order' =>
                        $image->sort_order,

                    'url' =>
                        $storage->listingImagePublicUrl(
                            $image->storage_path
                        ),
                ];
            }
        )->values();

        // Menentukan foto utama.
        $primaryImage =
            $images->firstWhere('is_primary', true)
            ?? $images->first();

        // Mengambil profil usaha Seller.
        $profile = $listing->seller->sellerProfile;

        // Mengambil batch tersedia terbaru.
        $latestBatch = $listing->batches->first();

        return response()->json([
            'data' => [

                // Informasi utama listing.
                'id' => $listing->id,

                'title' =>
                    $listing->title,

                'description' =>
                    $listing->description,

                'status' =>
                    $listing->status,

                'is_available' =>
                    $availableQuantity > 0,

                // Spesifikasi ampas kopi.
                'purity' =>
                    $listing->purity,

                'moisture_condition' =>
                    $listing->moisture_condition,

                'mixture_materials' =>
                    $listing->mixture_materials,

                'moisture_percent' =>
                    $listing->moisture_percent,

                'accumulation_cycle' =>
                    $listing->accumulation_cycle,

                'nominal_quantity_kg' =>
                    (float) $listing->nominal_quantity_kg,

                'available_quantity_kg' =>
                    (float) $availableQuantity,

                'collected_on' =>
                    $latestBatch?->collected_on?->toDateString(),

                // Harga dan skema kontribusi.
                'contribution_scheme' =>
                    $listing->contribution_scheme,

                'price_per_kg' =>
                    (int) $listing->price_per_kg,

                // Informasi pengambilan.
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

                // Informasi profil Seller.
                'seller' => [

                    'id' =>
                        $listing->seller_id,

                    'business_name' =>
                        $profile?->business_name,

                    'business_address' =>
                        $profile?->business_address,

                    'business_latitude' =>
                        $profile?->business_latitude,

                    'business_longitude' =>
                        $profile?->business_longitude,

                    'description' =>
                        $profile?->description,

                    'operating_days' =>
                        $profile?->operating_days,

                    'opens_at' =>
                        $profile?->opens_at,

                    'closes_at' =>
                        $profile?->closes_at,

                    'handoff_point' =>
                        $profile?->handoff_point,

                    'container_type' =>
                        $profile?->container_type,
                ],

                // Foto dan galeri listing.
                'primary_image_url' =>
                    $primaryImage['url'] ?? null,

                'images' =>
                    $images->all(),

                // Informasi waktu publikasi.
                'published_at' =>
                    $listing->published_at,

                'updated_at' =>
                    $listing->updated_at,
            ],
        ], 200);
    }
}