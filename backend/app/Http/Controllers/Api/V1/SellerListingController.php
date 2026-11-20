<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Listing;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Query\Builder as QueryBuilder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SellerListingController extends Controller
{
    /**
     * Daftar listing milik Penjual yang sedang login.
     */
    public function index(Request $request): JsonResponse
    {
        // Identitas Penjual berasal dari session Laravel
        $sellerId = $request->user()->id;

        // Batch tersedia harus memiliki stok nyata > 0
        $availableBatch = function (Builder $query): void {
            $query
                ->where('status', 'available')
                ->whereRaw(
                    'quantity_total_kg >
                     quantity_reserved_kg +
                     quantity_distributed_kg'
                );
        };

        // Query hanya untuk listing milik Penjual login
        $ownedListings = Listing::query()
            ->where('seller_id', $sellerId);

        // Statistik dari seluruh listing milik Penjual
        $total = (clone $ownedListings)->count();

        $active = (clone $ownedListings)
            ->where('status', 'active')
            ->whereHas('batches', $availableBatch)
            ->count();

        $unavailable = $total - $active;

        // Ambil daftar listing, terbaru diperbarui di atas
        $listings = (clone $ownedListings)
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
                'pickup_address',
                'pickup_time_from',
                'pickup_time_to',
                'status',
                'created_at',
                'updated_at',
            ])

            // Jumlah stok nyata dari batch tersedia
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

            // Menentukan apakah listing siap ditawarkan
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

        // Susun respons JSON untuk React
        $data = $listings->getCollection()->map(
            function (Listing $listing): array {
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
                    'status' => $listing->status,
                    'is_available' =>
                        (int) $listing->is_available === 1,
                    'created_at' =>
                        $listing->created_at,
                    'updated_at' =>
                        $listing->updated_at,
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
