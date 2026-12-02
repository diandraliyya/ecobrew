<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Listing;
use App\Models\ListingBatch;
use App\Models\Order;
use App\Models\UsageProfile;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class BuyerOrderController extends Controller
{
    /**
     * Mengajukan permintaan pengambilan ampas kopi.
     */
    public function store(Request $request, int $id): JsonResponse
    {
        // Validasi input Buyer
        $validated = $request->validate([
            'requested_quantity_kg' => [
                'required',
                'numeric',
                'gt:0',
            ],

            'usage_profile_id' => [
                'required',
                'integer',
                'exists:usage_profiles,id',
            ],

            'requested_pickup_date' => [
                'required',
                'date',
                'after_or_equal:today',
            ],

            'requested_time_from' => [
                'nullable',
                'date_format:H:i',
            ],

            'requested_time_to' => [
                'nullable',
                'date_format:H:i',
                'after:requested_time_from',
            ],

            'buyer_note' => [
                'nullable',
                'string',
                'max:2000',
            ],
        ]);

        // Pastikan listing tersedia
        $listing = Listing::findOrFail($id);

        // Pastikan tujuan penggunaan aktif
        $usageProfile = UsageProfile::where(
            'id',
            $validated['usage_profile_id']
        )->where('is_active', true)->first();

        if (!$usageProfile) {
            throw ValidationException::withMessages([
                'usage_profile_id' => [
                    'Tujuan penggunaan tidak tersedia.',
                ],
            ]);
        }

        // Proses pemesanan dan reservasi stok
        $order = DB::transaction(function () use (
            $validated,
            $listing
        ) {
            $quantity = (float) $validated[
                'requested_quantity_kg'
            ];

            // Cari batch yang stoknya mencukupi
            // Lock agar tidak dipesan bersamaan melebihi stok
            $batch = ListingBatch::where(
                'listing_id',
                $listing->id
            )
                ->where('status', 'available')
                ->whereRaw(
                    '(quantity_total_kg - quantity_reserved_kg - quantity_distributed_kg) >= ?',
                    [$quantity]
                )
                ->orderBy('collected_on', 'asc')
                ->lockForUpdate()
                ->first();

            if (!$batch) {
                throw ValidationException::withMessages([
                    'requested_quantity_kg' => [
                        'Stok ampas kopi tidak mencukupi untuk jumlah permintaan Anda.',
                    ],
                ]);
            }

            // Menambahkan stok yang direservasi
            $batch->quantity_reserved_kg =
                (float) $batch->quantity_reserved_kg + $quantity;

            $batch->save();

            // Membuat kode permintaan unik
            $requestCode = 'REQ-' .
                now()->format('Ymd') . '-' .
                Str::upper(Str::random(6));

            // Menyimpan pesanan
            return Order::create([
                'request_code' => $requestCode,
                'listing_id' => $listing->id,
                'listing_batch_id' => $batch->id,
                'buyer_id' => Auth::id(),
                'usage_profile_id' => $validated['usage_profile_id'],
                'requested_quantity_kg' => $quantity,
                'status' => 'pending',
                'requested_pickup_date' =>
                    $validated['requested_pickup_date'],
                'requested_time_from' =>
                    $validated['requested_time_from'] ?? null,
                'requested_time_to' =>
                    $validated['requested_time_to'] ?? null,
                'buyer_note' =>
                    $validated['buyer_note'] ?? null,
            ]);
        });

        return response()->json([
            'success' => true,
            'message' => 'Permintaan pengambilan berhasil diajukan.',
            'data' => $order,
        ], 201);
    }
}
