<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\ListingBatch;
use App\Models\OrderStatusHistory;
use App\Models\Transaction;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class SellerOrderController extends Controller
{
    /**
     * Mengambil seluruh permintaan dari listing milik Penjual login.
     */
    public function index(Request $request): JsonResponse
    {
        $sellerId = (int) $request->user()->id;

        $validated = $request->validate([
            'listing_id' => [
                'nullable',
                'integer',
                Rule::exists('listings', 'id')->where(
                    fn ($query) => $query->where('seller_id', $sellerId)
                ),
            ],
            'status' => [
                'nullable',
                Rule::in([
                    'pending',
                    'accepted',
                    'scheduled',
                    'completed',
                    'rejected',
                    'cancelled',
                ]),
            ],
            'sort' => [
                'nullable',
                Rule::in(['newest', 'oldest']),
            ],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:50'],
        ]);

        $baseQuery = $this->sellerOrdersQuery($sellerId);

        if (!empty($validated['listing_id'])) {
            $baseQuery->where('listing_id', $validated['listing_id']);
        }

        // Ringkasan jumlah pesanan berdasarkan status.
        $statusCounts = (clone $baseQuery)
            ->select('status', DB::raw('COUNT(*) as aggregate'))
            ->groupBy('status')
            ->pluck('aggregate', 'status');

        $summary = [
            'total' => (int) $statusCounts->sum(),
            'pending' => (int) ($statusCounts['pending'] ?? 0),
            'accepted' => (int) ($statusCounts['accepted'] ?? 0),
            'scheduled' => (int) ($statusCounts['scheduled'] ?? 0),
            'completed' => (int) ($statusCounts['completed'] ?? 0),
            'rejected' => (int) ($statusCounts['rejected'] ?? 0),
            'cancelled' => (int) ($statusCounts['cancelled'] ?? 0),
        ];

        $query = clone $baseQuery;

        if (!empty($validated['status'])) {
            $query->where('status', $validated['status']);
        }

        $sort = $validated['sort'] ?? 'newest';

        $orders = $query
            ->with($this->orderRelations())
            ->orderBy(
                'created_at',
                $sort === 'oldest' ? 'asc' : 'desc'
            )
            ->paginate($validated['per_page'] ?? 10);

        return response()->json([
            'message' => 'Daftar permintaan berhasil diambil.',
            'data' => $orders->items(),
            'meta' => [
                'current_page' => $orders->currentPage(),
                'last_page' => $orders->lastPage(),
                'per_page' => $orders->perPage(),
                'total' => $orders->total(),
                'summary' => $summary,
            ],
        ]);
    }

    /**
     * Mengambil detail satu pesanan milik Penjual.
     */
    public function show(
        Request $request,
        int $id
    ): JsonResponse {
        $order = $this->sellerOrdersQuery(
            (int) $request->user()->id
        )
            ->with($this->orderRelations())
            ->findOrFail($id);

        return response()->json([
            'message' => 'Detail pesanan berhasil diambil.',
            'data' => $order,
        ]);
    }

    /**
     * Menerima permintaan dan mereservasi stok batch.
     */
    public function accept(
        Request $request,
        int $id
    ): JsonResponse {
        $validated = $request->validate([
            'seller_note' => ['nullable', 'string', 'max:2000'],
        ]);

        $sellerId = (int) $request->user()->id;

        $order = DB::transaction(function () use (
            $id,
            $sellerId,
            $validated
        ) {
            $order = $this->sellerOrdersQuery($sellerId)
                ->whereKey($id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($order->status !== Order::STATUS_PENDING) {
                throw ValidationException::withMessages([
                    'status' => 'Hanya permintaan yang menunggu konfirmasi yang dapat diterima.',
                ]);
            }

            $batch = ListingBatch::query()
                ->whereKey($order->listing_batch_id)
                ->where('listing_id', $order->listing_id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($batch->status !== 'available') {
                throw ValidationException::withMessages([
                    'stock' => 'Batch stok ini sudah tidak tersedia.',
                ]);
            }

            $available = round(
                (float) $batch->quantity_total_kg
                - (float) $batch->quantity_reserved_kg
                - (float) $batch->quantity_distributed_kg,
                2
            );

            $requested = (float) $order->requested_quantity_kg;

            if ($requested > $available) {
                throw ValidationException::withMessages([
                    'stock' => 'Stok tersedia tidak mencukupi untuk memenuhi permintaan ini.',
                ]);
            }

            $previousStatus = $order->status;

            $batch->quantity_reserved_kg = round(
                (float) $batch->quantity_reserved_kg + $requested,
                2
            );

            $batch->save();

            $order->status = Order::STATUS_ACCEPTED;
            $order->accepted_at = now();
            $order->seller_note = $validated['seller_note']
                ?? $order->seller_note;

            $order->save();

            $this->recordStatusHistory(
                $order,
                $previousStatus,
                Order::STATUS_ACCEPTED,
                $sellerId,
                $validated['seller_note'] ?? 'Permintaan diterima oleh Penjual.'
            );

            return $order;
        });

        return response()->json([
            'message' => 'Permintaan berhasil diterima dan stok telah direservasi.',
            'data' => $order->load($this->orderRelations()),
        ]);
    }

    /**
     * Menolak permintaan Pembeli.
     */
    public function reject(
        Request $request,
        int $id
    ): JsonResponse {
        $validated = $request->validate([
            'rejection_reason' => [
                'required',
                'string',
                'min:3',
                'max:2000',
            ],
        ]);

        $sellerId = (int) $request->user()->id;

        $order = DB::transaction(function () use (
            $id,
            $sellerId,
            $validated
        ) {
            $order = $this->sellerOrdersQuery($sellerId)
                ->whereKey($id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($order->status !== Order::STATUS_PENDING) {
                throw ValidationException::withMessages([
                    'status' => 'Hanya permintaan yang menunggu konfirmasi yang dapat ditolak.',
                ]);
            }

            $previousStatus = $order->status;

            $order->status = Order::STATUS_REJECTED;
            $order->rejected_at = now();
            $order->rejection_reason = $validated['rejection_reason'];

            $order->save();

            $this->recordStatusHistory(
                $order,
                $previousStatus,
                Order::STATUS_REJECTED,
                $sellerId,
                $validated['rejection_reason']
            );

            return $order;
        });

        return response()->json([
            'message' => 'Permintaan berhasil ditolak.',
            'data' => $order->load($this->orderRelations()),
        ]);
    }

    /**
     * Membuat atau memperbarui jadwal penjemputan.
     */
    public function schedule(
        Request $request,
        int $id
    ): JsonResponse {
        $validated = $request->validate([
            'confirmed_start_at' => [
                'required',
                'date',
                'after_or_equal:now',
            ],
            'confirmed_end_at' => [
                'required',
                'date',
                'after:confirmed_start_at',
            ],
            'confirmed_handoff_point' => [
                'nullable',
                'string',
                'max:2000',
            ],
            'seller_instructions' => [
                'nullable',
                'string',
                'max:2000',
            ],
        ]);

        $sellerId = (int) $request->user()->id;

        $order = DB::transaction(function () use (
            $id,
            $sellerId,
            $validated
        ) {
            $order = $this->sellerOrdersQuery($sellerId)
                ->whereKey($id)
                ->lockForUpdate()
                ->firstOrFail();

            if (!in_array($order->status, [
                Order::STATUS_ACCEPTED,
                Order::STATUS_SCHEDULED,
            ], true)) {
                throw ValidationException::withMessages([
                    'status' => 'Jadwal hanya dapat dibuat atau diubah pada permintaan yang sudah diterima.',
                ]);
            }

            $order->loadMissing('listing');

            $previousStatus = $order->status;

            $order->status = Order::STATUS_SCHEDULED;
            $order->scheduled_at = now();

            $order->confirmed_start_at =
                $validated['confirmed_start_at'];

            $order->confirmed_end_at =
                $validated['confirmed_end_at'];

            $order->confirmed_handoff_point =
                $validated['confirmed_handoff_point']
                ?? $order->listing->pickup_address;

            $order->seller_instructions =
                $validated['seller_instructions'] ?? null;

            $order->save();

            $reason = $previousStatus === Order::STATUS_SCHEDULED
                ? 'Jadwal penjemputan diperbarui.'
                : 'Jadwal penjemputan dikonfirmasi oleh Penjual.';

            $this->recordStatusHistory(
                $order,
                $previousStatus,
                Order::STATUS_SCHEDULED,
                $sellerId,
                $reason
            );

            return $order;
        });

        return response()->json([
            'message' => 'Jadwal penjemputan berhasil disimpan.',
            'data' => $order->load($this->orderRelations()),
        ]);
    }

    /**
     * Menyelesaikan pesanan dan mencatat transaksi penyaluran.
     */
    public function complete(
        Request $request,
        int $id
    ): JsonResponse {
        $validated = $request->validate([
            'delivered_quantity_kg' => [
                'required',
                'numeric',
                'min:0.01',
                'max:99999999.99',
            ],
            'notes' => [
                'nullable',
                'string',
                'max:2000',
            ],
        ]);

        $sellerId = (int) $request->user()->id;

        $order = DB::transaction(function () use (
            $id,
            $sellerId,
            $validated
        ) {
            $order = $this->sellerOrdersQuery($sellerId)
                ->whereKey($id)
                ->lockForUpdate()
                ->firstOrFail();

            // Pesanan terjadwal dapat diselesaikan setelah serah terima.
            // Untuk pesanan yang sudah diterima tetapi belum sempat dijadwalkan,
            // penjual boleh mencatat penyelesaian jika batas waktu usulan pembeli
            // sudah lewat dan serah terima memang telah dilakukan.
            $requestedPickupDate = $order->getRawOriginal('requested_pickup_date');
            $requestedPickupTime = $order->requested_time_to ?: '23:59:59';
            $requestedPickupEnd = $requestedPickupDate
                ? new \DateTimeImmutable(
                    $requestedPickupDate . ' ' . $requestedPickupTime,
                    new \DateTimeZone('Asia/Jakarta')
                )
                : null;

            $pickupWindowHasPassed = $requestedPickupEnd !== null
                && new \DateTimeImmutable('now', new \DateTimeZone('Asia/Jakarta')) >= $requestedPickupEnd;

            $canCompleteAcceptedOrder =
                $order->status === Order::STATUS_ACCEPTED
                && $pickupWindowHasPassed;

            if (
                $order->status !== Order::STATUS_SCHEDULED
                && !$canCompleteAcceptedOrder
            ) {
                throw ValidationException::withMessages([
                    'status' => 'Pesanan hanya dapat diselesaikan setelah waktu usulan pengambilan terlewati atau jadwal penjemputan dikonfirmasi.',
                ]);
            }

            if ($order->transaction()->exists()) {
                throw ValidationException::withMessages([
                    'transaction' => 'Transaksi untuk pesanan ini sudah tercatat.',
                ]);
            }

            $batch = ListingBatch::query()
                ->whereKey($order->listing_batch_id)
                ->where('listing_id', $order->listing_id)
                ->lockForUpdate()
                ->firstOrFail();

            $requested = round(
                (float) $order->requested_quantity_kg,
                2
            );

            $delivered = round(
                (float) $validated['delivered_quantity_kg'],
                2
            );

            $reserved = round(
                (float) $batch->quantity_reserved_kg,
                2
            );

            if ($delivered > $requested) {
                throw ValidationException::withMessages([
                    'delivered_quantity_kg' => 'Jumlah yang disalurkan tidak boleh melebihi jumlah permintaan.',
                ]);
            }

            if ($reserved < $requested) {
                throw ValidationException::withMessages([
                    'stock' => 'Stok reservasi tidak mencukupi untuk menyelesaikan pesanan.',
                ]);
            }

            // Perbarui stok batch.
            // Seluruh reservasi dilepas, sedangkan jumlah aktual
            // yang diserahkan dicatat sebagai stok terdistribusi.
            $batch->quantity_reserved_kg = round(
                $reserved - $requested,
                2
            );

            $batch->quantity_distributed_kg = round(
                (float) $batch->quantity_distributed_kg + $delivered,
                2
            );

            $batch->save();

            // Perbarui status pesanan.
            $previousStatus = $order->status;
            $completedAt = now();

            $order->status = Order::STATUS_COMPLETED;
            $order->completed_at = $completedAt;
            $order->save();

            // Catat transaksi penyaluran.
            Transaction::create([
                'order_id' => $order->id,
                'delivered_quantity_kg' => $delivered,
                'completed_at' => $completedAt,
                'completed_by' => $sellerId,
                'notes' => $validated['notes'] ?? null,
            ]);

            // Catat riwayat perubahan status.
            $historyReason = $previousStatus === Order::STATUS_ACCEPTED
                ? 'Penyaluran diselesaikan berdasarkan waktu usulan pengambilan yang telah terlewati.'
                : 'Penyaluran pesanan berhasil diselesaikan.';

            $this->recordStatusHistory(
                $order,
                $previousStatus,
                Order::STATUS_COMPLETED,
                $sellerId,
                $historyReason
            );

            return $order;
        });

        return response()->json([
            'message' => 'Pesanan berhasil diselesaikan dan transaksi penyaluran telah dicatat.',
            'data' => $order->load($this->orderRelations()),
        ]);
    }

    /**
     * Query pesanan yang hanya berasal dari listing milik Penjual login.
     */
    private function sellerOrdersQuery(int $sellerId): Builder
    {
        return Order::query()
            ->whereHas('listing', function (Builder $query) use ($sellerId) {
                $query->where('seller_id', $sellerId);
            });
    }

    /**
     * Relasi yang dibutuhkan halaman Pesanan.
     */
    private function orderRelations(): array
    {
        return [
            'listing',
            'listing.images',
            'buyer:id,name,phone',
            'batch',
            'usageProfile',
            'transaction',
            'statusHistories.actor:id,name',
        ];
    }

    /**
     * Mencatat setiap perubahan status pesanan.
     */
    private function recordStatusHistory(
        Order $order,
        ?string $fromStatus,
        string $toStatus,
        int $actorId,
        ?string $reason = null
    ): void {
        OrderStatusHistory::create([
            'order_id' => $order->id,
            'from_status' => $fromStatus,
            'to_status' => $toStatus,
            'actor_user_id' => $actorId,
            'reason' => $reason,
        ]);
    }
}
