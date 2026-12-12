<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Listing;
use Illuminate\Database\Query\Builder as QueryBuilder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use App\Services\SupabaseStorageService;

class SellerListingController extends Controller
{
    /**
     * Membuat listing baru sekaligus batch stok awal.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:160'],
            'description' => ['nullable', 'string'],

            'purity' => ['required', 'in:pure,mixed'],
            'moisture_condition' => ['required', 'in:wet,dry'],

            'mixture_materials' => ['present', 'array'],
            'mixture_materials.*' => [
                'string',
                'distinct',
                'in:paper_filter,tissue,plastic,cup,other',
            ],

            'moisture_percent' => [
                'nullable',
                'numeric',
                'between:0,100',
            ],

            'accumulation_cycle' => [
                'required',
                'in:daily,per_batch',
            ],

            'nominal_quantity_kg' => [
                'required',
                'numeric',
                'gt:0',
                'max:99999999.99',
            ],

            'contribution_scheme' => [
                'required',
                'in:free,paid',
            ],

            'price_per_kg' => [
                'required',
                'integer',
                'min:0',
                'max:5000',
            ],

            'pickup_address' => ['required', 'string'],
            'pickup_latitude' => [
                'required',
                'numeric',
                'between:-90,90',
            ],
            'pickup_longitude' => [
                'required',
                'numeric',
                'between:-180,180',
            ],

            'pickup_days' => ['nullable', 'array', 'min:1', 'max:7'],
            'pickup_days.*' => [
                'integer',
                'between:1,7',
                'distinct',
            ],

            'pickup_time_from' => [
                'required',
                'date_format:H:i',
            ],
            'pickup_time_to' => [
                'required',
                'date_format:H:i',
            ],

            'pickup_note' => ['nullable', 'string'],

            // Batch stok awal
            'initial_batch' => ['required', 'array'],
            'initial_batch.collected_on' => [
                'required',
                'date',
                'before_or_equal:today',
            ],
            'initial_batch.quantity_total_kg' => [
                'required',
                'numeric',
                'gt:0',
                'max:99999999.99',
            ],
            'initial_batch.notes' => ['nullable', 'string'],
        ]);

        // Validasi konsistensi pemilahan ampas.
        if (
            $validated['purity'] === 'pure'
            && count($validated['mixture_materials']) > 0
        ) {
            throw ValidationException::withMessages([
                'mixture_materials' =>
                    'Ampas kopi murni tidak boleh memiliki bahan campuran.',
            ]);
        }

        if (
            $validated['purity'] === 'mixed'
            && count($validated['mixture_materials']) === 0
        ) {
            throw ValidationException::withMessages([
                'mixture_materials' =>
                    'Pilih minimal satu bahan campuran.',
            ]);
        }

        // Validasi skema kontribusi dan harga.
        if (
            $validated['contribution_scheme'] === 'free'
            && (int) $validated['price_per_kg'] !== 0
        ) {
            throw ValidationException::withMessages([
                'price_per_kg' =>
                    'Listing gratis harus memiliki harga Rp0/kg.',
            ]);
        }

        if (
            $validated['contribution_scheme'] === 'paid'
            && (int) $validated['price_per_kg'] <= 0
        ) {
            throw ValidationException::withMessages([
                'price_per_kg' =>
                    'Listing berbayar harus memiliki harga lebih dari Rp0/kg.',
            ]);
        }

        // Jam selesai harus lebih besar dari jam mulai.
        if (
            $validated['pickup_time_to']
            <= $validated['pickup_time_from']
        ) {
            throw ValidationException::withMessages([
                'pickup_time_to' =>
                    'Jam selesai pengambilan harus setelah jam mulai.',
            ]);
        }

        $seller = $request->user();

        // Profil usaha wajib tersedia sebelum publikasi listing.
        $profile = $seller->sellerProfile;

        abort_if(
            !$profile
            || blank($profile->business_name)
            || blank($profile->business_address),
            409,
            'Lengkapi profil usaha sebelum membuat listing.'
        );

        // Simpan listing dan batch awal dalam satu transaksi.
        [$listing, $batch] = DB::transaction(
            function () use ($seller, $validated) {

                $listing = new Listing();

                // Data yang hanya boleh ditentukan backend.
                $listing->seller_id = $seller->id;
                $listing->status = 'active';
                $listing->published_at = now();

                $listing->fill([
                    'title' => $validated['title'],
                    'description' => $validated['description'] ?? null,
                    'purity' => $validated['purity'],
                    'moisture_condition' =>
                        $validated['moisture_condition'],
                    'mixture_materials' =>
                        $validated['mixture_materials'],
                    'moisture_percent' =>
                        $validated['moisture_percent'] ?? null,
                    'accumulation_cycle' =>
                        $validated['accumulation_cycle'],
                    'nominal_quantity_kg' =>
                        $validated['nominal_quantity_kg'],
                    'price_per_kg' =>
                        $validated['price_per_kg'],
                    'contribution_scheme' =>
                        $validated['contribution_scheme'],
                    'pickup_address' =>
                        $validated['pickup_address'],
                    'pickup_latitude' =>
                        $validated['pickup_latitude'],
                    'pickup_longitude' =>
                        $validated['pickup_longitude'],
                    'pickup_days' =>
                        $validated['pickup_days'] ?? null,
                    'pickup_time_from' =>
                        $validated['pickup_time_from'],
                    'pickup_time_to' =>
                        $validated['pickup_time_to'],
                    'pickup_note' =>
                        $validated['pickup_note'] ?? null,
                ]);

                $listing->save();

                // Buat stok aktual pertama.
                $batch = $listing->batches()->create([
                    'collected_on' =>
                        $validated['initial_batch']['collected_on'],
                    'quantity_total_kg' =>
                        $validated['initial_batch']['quantity_total_kg'],
                    'notes' =>
                        $validated['initial_batch']['notes'] ?? null,
                ]);

                return [$listing, $batch];
            }
        );

        return response()->json([
            'data' => [
                'id' => $listing->id,
                'title' => $listing->title,
                'description' => $listing->description,
                'purity' => $listing->purity,
                'moisture_condition' => $listing->moisture_condition,
                'mixture_materials' => $listing->mixture_materials,
                'moisture_percent' => $listing->moisture_percent,
                'accumulation_cycle' => $listing->accumulation_cycle,
                'nominal_quantity_kg' => $listing->nominal_quantity_kg,
                'price_per_kg' => $listing->price_per_kg,
                'contribution_scheme' => $listing->contribution_scheme,
                'pickup_address' => $listing->pickup_address,
                'pickup_latitude' => $listing->pickup_latitude,
                'pickup_longitude' => $listing->pickup_longitude,
                'pickup_days' => $listing->pickup_days,
                'pickup_time_from' => $listing->pickup_time_from,
                'pickup_time_to' => $listing->pickup_time_to,
                'pickup_note' => $listing->pickup_note,
                'status' => $listing->status,
                'published_at' => $listing->published_at,

                'initial_batch' => [
                    'id' => $batch->id,
                    'collected_on' =>
                        $batch->collected_on->toDateString(),
                    'quantity_total_kg' =>
                        $batch->quantity_total_kg,
                    'quantity_reserved_kg' =>
                        $batch->quantity_reserved_kg,
                    'quantity_distributed_kg' =>
                        $batch->quantity_distributed_kg,
                    'status' => $batch->status,
                ],

                'images' => [],
            ],
            'message' => 'Listing berhasil dipublikasikan.',
        ], 201);
    }


    /**
     * Detail listing milik Penjual yang sedang login.
     */
    public function show(
        Request $request,
        SupabaseStorageService $storage,
        int $id
    ): JsonResponse {
        $listing = Listing::query()
            ->where('seller_id', $request->user()->id)
            ->with([
                'images' => function ($query) {
                    $query
                        ->orderByDesc('is_primary')
                        ->orderBy('sort_order')
                        ->orderBy('id');
                },
                'batches',
                'seller.sellerProfile',
            ])
            ->findOrFail($id);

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

        $availableQuantity = $listing->batches
            ->where('status', 'available')
            ->sum(function ($batch): float {
                return max(
                    0,
                    (float) $batch->quantity_total_kg
                    - (float) $batch->quantity_reserved_kg
                    - (float) $batch->quantity_distributed_kg
                );
            });

        $totalDistributedQuantity = $listing->batches
            ->sum('quantity_distributed_kg');

        $batches = $listing->batches
            ->sortByDesc('collected_on')
            ->values()
            ->map(function ($batch): array {
                $total = (float) $batch->quantity_total_kg;
                $reserved = (float) $batch->quantity_reserved_kg;
                $distributed = (float) $batch->quantity_distributed_kg;

                return [
                    'id' => $batch->id,
                    'collected_on' => $batch->collected_on?->format('Y-m-d'),
                    'quantity_total_kg' => number_format($total, 2, '.', ''),
                    'quantity_reserved_kg' => number_format($reserved, 2, '.', ''),
                    'quantity_distributed_kg' => number_format($distributed, 2, '.', ''),
                    'quantity_available_kg' => number_format(
                        max(0, $total - $reserved - $distributed),
                        2,
                        '.',
                        ''
                    ),
                    'status' => $batch->status,
                    'notes' => $batch->notes,
                ];
            });

        return response()->json([
            'data' => [
                'id' => $listing->id,
                'seller' => [
                    'business_name' => $listing->seller?->sellerProfile?->business_name,
                ],
                'title' => $listing->title,
                'description' => $listing->description,
                'purity' => $listing->purity,
                'moisture_condition' => $listing->moisture_condition,
                'mixture_materials' => $listing->mixture_materials,
                'moisture_percent' => $listing->moisture_percent,
                'accumulation_cycle' => $listing->accumulation_cycle,
                'nominal_quantity_kg' => $listing->nominal_quantity_kg,
                'available_quantity_kg' => number_format($availableQuantity, 2, '.', ''),
                'is_available' => $listing->status === 'active' && $availableQuantity > 0,
                'total_distributed_quantity_kg' => number_format($totalDistributedQuantity, 2, '.', ''),
                'price_per_kg' => $listing->price_per_kg,
                'contribution_scheme' => $listing->contribution_scheme,
                'pickup_address' => $listing->pickup_address,
                'pickup_latitude' => $listing->pickup_latitude,
                'pickup_longitude' => $listing->pickup_longitude,
                'pickup_days' => $listing->pickup_days,
                'pickup_time_from' => $listing->pickup_time_from,
                'pickup_time_to' => $listing->pickup_time_to,
                'pickup_note' => $listing->pickup_note,
                'status' => $listing->status,
                'published_at' => $listing->published_at,
                'images' => $images,
                'batches' => $batches,
                'created_at' => $listing->created_at,
                'updated_at' => $listing->updated_at,
            ],
        ], 200);
    }

    /**
     * Memperbarui informasi listing milik Penjual yang sedang login.
     * Stok aktual tetap dikelola melalui batch, bukan diubah dari form edit listing.
     */
    public function update(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:160'],
            'description' => ['nullable', 'string'],
            'purity' => ['required', 'in:pure,mixed'],
            'moisture_condition' => ['required', 'in:wet,dry'],
            'mixture_materials' => ['present', 'array'],
            'mixture_materials.*' => [
                'string',
                'distinct',
                'in:paper_filter,tissue,plastic,cup,other',
            ],
            'moisture_percent' => [
                'nullable',
                'numeric',
                'between:0,100',
            ],
            'accumulation_cycle' => [
                'required',
                'in:daily,per_batch',
            ],
            'nominal_quantity_kg' => [
                'required',
                'numeric',
                'gt:0',
                'max:99999999.99',
            ],
            'contribution_scheme' => [
                'required',
                'in:free,paid',
            ],
            'price_per_kg' => [
                'required',
                'integer',
                'min:0',
                'max:5000',
            ],
            'pickup_address' => ['required', 'string'],
            'pickup_latitude' => [
                'required',
                'numeric',
                'between:-90,90',
            ],
            'pickup_longitude' => [
                'required',
                'numeric',
                'between:-180,180',
            ],
            'pickup_days' => ['required', 'array', 'min:1', 'max:7'],
            'pickup_days.*' => [
                'integer',
                'between:1,7',
                'distinct',
            ],
            'pickup_time_from' => [
                'required',
                'date_format:H:i',
            ],
            'pickup_time_to' => [
                'required',
                'date_format:H:i',
            ],
            'pickup_note' => ['nullable', 'string'],
        ]);

        if (
            $validated['purity'] === 'pure'
            && count($validated['mixture_materials']) > 0
        ) {
            throw ValidationException::withMessages([
                'mixture_materials' =>
                    'Ampas kopi murni tidak boleh memiliki bahan campuran.',
            ]);
        }

        if (
            $validated['purity'] === 'mixed'
            && count($validated['mixture_materials']) === 0
        ) {
            throw ValidationException::withMessages([
                'mixture_materials' =>
                    'Pilih minimal satu bahan campuran.',
            ]);
        }

        if (
            $validated['contribution_scheme'] === 'free'
            && (int) $validated['price_per_kg'] !== 0
        ) {
            throw ValidationException::withMessages([
                'price_per_kg' =>
                    'Listing gratis harus memiliki harga Rp0/kg.',
            ]);
        }

        if (
            $validated['contribution_scheme'] === 'paid'
            && (int) $validated['price_per_kg'] <= 0
        ) {
            throw ValidationException::withMessages([
                'price_per_kg' =>
                    'Listing berbayar harus memiliki harga lebih dari Rp0/kg.',
            ]);
        }

        if (
            $validated['pickup_time_to']
            <= $validated['pickup_time_from']
        ) {
            throw ValidationException::withMessages([
                'pickup_time_to' =>
                    'Jam selesai pengambilan harus setelah jam mulai.',
            ]);
        }

        $listing = Listing::query()
            ->where('seller_id', $request->user()->id)
            ->findOrFail($id);

        $listing->fill([
            'title' => $validated['title'],
            'description' => $validated['description'] ?? null,
            'purity' => $validated['purity'],
            'moisture_condition' => $validated['moisture_condition'],
            'mixture_materials' => $validated['mixture_materials'],
            'moisture_percent' => $validated['moisture_percent'] ?? null,
            'accumulation_cycle' => $validated['accumulation_cycle'],
            'nominal_quantity_kg' => $validated['nominal_quantity_kg'],
            'price_per_kg' => $validated['price_per_kg'],
            'contribution_scheme' => $validated['contribution_scheme'],
            'pickup_address' => $validated['pickup_address'],
            'pickup_latitude' => $validated['pickup_latitude'],
            'pickup_longitude' => $validated['pickup_longitude'],
            'pickup_days' => $validated['pickup_days'],
            'pickup_time_from' => $validated['pickup_time_from'],
            'pickup_time_to' => $validated['pickup_time_to'],
            'pickup_note' => $validated['pickup_note'] ?? null,
        ]);

        $listing->save();

        return response()->json([
            'message' => 'Listing berhasil diperbarui.',
            'data' => [
                'id' => $listing->id,
                'title' => $listing->title,
                'updated_at' => $listing->updated_at,
            ],
        ], 200);
    }

    /**
     * Mengubah status aktif/nonaktif listing milik Penjual.
     */
    public function updateStatus(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['required', 'in:active,inactive'],
        ]);

        $listing = Listing::query()
            ->where('seller_id', $request->user()->id)
            ->findOrFail($id);

        $listing->status = $validated['status'];

        if ($validated['status'] === 'active' && !$listing->published_at) {
            $listing->published_at = now();
        }

        $listing->save();

        return response()->json([
            'message' => $validated['status'] === 'active'
                ? 'Listing berhasil diaktifkan kembali.'
                : 'Listing berhasil dinonaktifkan.',
            'data' => [
                'id' => $listing->id,
                'status' => $listing->status,
            ],
        ], 200);
    }

    /**
     * Daftar listing milik Penjual yang sedang login.
     */
    public function index(
        Request $request,
        SupabaseStorageService $storage
    ): JsonResponse {

        $sellerId = $request->user()->id;

        // Query hanya untuk listing milik Penjual login.
        $ownedListings = Listing::query()
            ->where('seller_id', $sellerId);

        // Statistik seluruh listing.
        $total = (clone $ownedListings)->count();

        // Aktif berdasarkan status publikasi.
        $active = (clone $ownedListings)
            ->where('status', 'active')
            ->whereHas('batches', function ($query) {
                $query
                    ->where('status', 'available')
                    ->whereRaw(
                        'quantity_total_kg >
                        quantity_reserved_kg +
                        quantity_distributed_kg'
                    );
            })
            ->count();

        $unavailable = $total - $active;

        // Ambil listing beserta foto-fotonya.
        $listings = (clone $ownedListings)
            ->with([
                'images' => function ($query) {
                    $query
                        ->orderByDesc('is_primary')
                        ->orderBy('sort_order')
                        ->orderBy('id');
                }
            ])
            ->select([
                'id',
                'seller_id',
                'title',
                'description',
                'purity',
                'moisture_condition',
                'accumulation_cycle',
                'nominal_quantity_kg',
                'price_per_kg',
                'contribution_scheme',
                'mixture_materials',
                'moisture_percent',
                'pickup_days',
                'pickup_address',
                'pickup_time_from',
                'pickup_time_to',
                'status',
                'created_at',
                'updated_at',
            ])

            // Menghitung stok aktual dari seluruh batch tersedia.
            ->selectSub(
                function (QueryBuilder $query): void {
                    $query
                        ->from('listing_batches')
                        ->selectRaw(
                            'COALESCE(
                                SUM(
                                    quantity_total_kg -
                                    quantity_reserved_kg -
                                    quantity_distributed_kg
                                ), 0
                            )'
                        )
                        ->whereColumn(
                            'listing_batches.listing_id',
                            'listings.id'
                        )
                        ->where(
                            'listing_batches.status',
                            'available'
                        );
                },
                'available_quantity_kg'
            )

            // Menentukan ketersediaan listing.
            ->selectRaw(
                "CASE
                    WHEN listings.status = 'active'
                    AND EXISTS (
                        SELECT 1
                        FROM listing_batches AS batch
                        WHERE batch.listing_id = listings.id
                        AND batch.status = 'available'
                        AND batch.quantity_total_kg >
                            batch.quantity_reserved_kg +
                            batch.quantity_distributed_kg
                    )
                    THEN 1
                    ELSE 0
                END AS is_available"
            )

            ->orderByDesc('updated_at')
            ->paginate(10);

        // Susun data dan URL foto untuk React.
        $data = $listings->getCollection()->map(
            function (Listing $listing) use ($storage): array {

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

                // Foto utama, atau foto pertama sebagai fallback.
                $primaryImage =
                    $images->firstWhere('is_primary', true)
                    ?? $images->first();

                return [
                    'id' => $listing->id,
                    'title' => $listing->title,
                    'description' => $listing->description,

                    'purity' => $listing->purity,
                    'moisture_condition' =>
                        $listing->moisture_condition,

                    'accumulation_cycle' =>
                        $listing->accumulation_cycle,

                    'nominal_quantity_kg' =>
                        $listing->nominal_quantity_kg,

                    'available_quantity_kg' =>
                        (string) $listing->available_quantity_kg,

                    'price_per_kg' =>
                        $listing->price_per_kg,

                    'pickup_address' =>
                        $listing->pickup_address,

                    'pickup_time_from' =>
                        $listing->pickup_time_from,

                    'pickup_time_to' =>
                        $listing->pickup_time_to,
                    'contribution_scheme' =>
                        $listing->contribution_scheme,

                    'mixture_materials' =>
                        $listing->mixture_materials,

                    'moisture_percent' =>
                        $listing->moisture_percent,

                    'pickup_days' =>
                        $listing->pickup_days,

                    'status' => $listing->status,

                    'is_available' =>
                        (int) $listing->is_available === 1,

                    // URL foto utama untuk kartu listing.
                    'primary_image_url' =>
                        $primaryImage['url'] ?? null,

                    // Seluruh foto listing.
                    'images' => $images->all(),

                    'created_at' => $listing->created_at,
                    'updated_at' => $listing->updated_at,
                ];
            }
        );

        return response()->json([
            'data' => $data->values(),

            'meta' => [
                'current_page' => $listings->currentPage(),
                'last_page' => $listings->lastPage(),
                'per_page' => $listings->perPage(),
                'total' => $listings->total(),

                'summary' => [
                    'active' => $active,
                    'unavailable' => $unavailable,
                    'total' => $total,
                ],
            ],
        ], 200);
    }

}
