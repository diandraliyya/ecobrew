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
use Carbon\Carbon;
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
            ->orderBy('id', $sort === 'oldest' ? 'asc' : 'desc')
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

            // Hitung stok dalam satuan 0,01 kg agar tidak bergantung
            // pada operasi floating point.
            $availableHundredths =
                $this->kgToHundredths($batch->quantity_total_kg)
                - $this->kgToHundredths($batch->quantity_reserved_kg)
                - $this->kgToHundredths($batch->quantity_distributed_kg);

            $requestedHundredths = $this->kgToHundredths(
                $order->requested_quantity_kg
            );

            if ($requestedHundredths > $availableHundredths) {
                throw ValidationException::withMessages([
                    'stock' => 'Stok tersedia tidak mencukupi untuk memenuhi permintaan ini.',
                ]);
            }

            $previousStatus = $order->status;

            $reservedHundredths =
                $this->kgToHundredths($batch->quantity_reserved_kg);

            $batch->quantity_reserved_kg = $this->hundredthsToKg(
                $reservedHundredths + $requestedHundredths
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
        }, 3);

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
        }, 3);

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

            $order->confirmed_start_at = Carbon::parse(
    $validated['confirmed_start_at'],
    'Asia/Jakarta'
)->utc();

$order->confirmed_end_at = Carbon::parse(
    $validated['confirmed_end_at'],
    'Asia/Jakarta'
)->utc();

            $order->confirmed_handoff_point =
                $validated['confirmed_handoff_point']
                ?? $order->listing->pickup_address;

            $order->seller_instructions = array_key_exists(
                'seller_instructions',
                $validated
            )
                ? $validated['seller_instructions']
                : $order->seller_instructions;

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
        }, 3);

        return response()->json([
            'message' => 'Jadwal penjemputan berhasil disimpan.',
            'data' => $order->load($this->orderRelations()),
        ]);
    }

    /**
     * Menyelesaikan pesanan terjadwal dan mencatat transaksi penyaluran.
     *
     * Untuk MVP, jumlah yang disalurkan harus sama dengan jumlah yang diminta.
     * Pelepasan reservasi, penambahan stok terdistribusi, perubahan status,
     * transaksi, dan histori dilakukan dalam satu database transaction.
     */
    public function complete(
        Request $request,
        int $id
    ): JsonResponse {
        $validated = $request->validate([
            'delivered_quantity_kg' => [
                'required',
                'numeric',
                'decimal:0,2',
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

            // MVP: penyelesaian hanya diperbolehkan setelah Seller
            // mengonfirmasi jadwal sehingga status pesanan sudah scheduled.
            if ($order->status !== Order::STATUS_SCHEDULED) {
                throw ValidationException::withMessages([
                    'status' => 'Pesanan hanya dapat diselesaikan setelah jadwal penjemputan dikonfirmasi.',
                ]);
            }

            // Mencegah transaksi ganda untuk satu pesanan.
            if ($order->transaction()->exists()) {
                throw ValidationException::withMessages([
                    'transaction' => 'Transaksi untuk pesanan ini sudah tercatat.',
                ]);
            }

            // Kunci batch agar perubahan inventori tidak saling menimpa.
            $batch = ListingBatch::query()
                ->whereKey($order->listing_batch_id)
                ->where('listing_id', $order->listing_id)
                ->lockForUpdate()
                ->firstOrFail();

            // Gunakan satuan 0,01 kg untuk perbandingan dan pencatatan stok.
            $requestedHundredths = $this->kgToHundredths(
                $order->requested_quantity_kg
            );

            $deliveredHundredths = $this->kgToHundredths(
                $validated['delivered_quantity_kg']
            );

            if ($deliveredHundredths !== $requestedHundredths) {
                throw ValidationException::withMessages([
                    'delivered_quantity_kg' => 'Jumlah yang disalurkan harus sama dengan jumlah yang diminta ('
                        . number_format($requestedHundredths / 100, 2, ',', '.')
                        . ' kg) sesuai ketentuan MVP.',
                ]);
            }

            $reservedHundredths = $this->kgToHundredths(
                $batch->quantity_reserved_kg
            );

            if ($reservedHundredths < $requestedHundredths) {
                throw ValidationException::withMessages([
                    'stock' => 'Stok reservasi tidak mencukupi untuk menyelesaikan pesanan.',
                ]);
            }

            // Reservasi dilepas dan jumlah yang sama dicatat sebagai
            // stok terdistribusi. Total stok batch tidak berubah.
            $batch->quantity_reserved_kg = $this->hundredthsToKg(
                $reservedHundredths - $requestedHundredths
            );

            $distributedHundredths = $this->kgToHundredths(
                $batch->quantity_distributed_kg
            );

            $batch->quantity_distributed_kg = $this->hundredthsToKg(
                $distributedHundredths + $requestedHundredths
            );

            $batch->save();

            $previousStatus = $order->status;
            $completedAt = now();

            $order->status = Order::STATUS_COMPLETED;
            $order->completed_at = $completedAt;
            $order->save();

            // Indeks UNIQUE pada transactions.order_id menjadi lapisan
            // perlindungan tambahan terhadap transaksi ganda.
            Transaction::create([
                'order_id' => $order->id,
                'delivered_quantity_kg' => $this->hundredthsToKg(
                    $requestedHundredths
                ),
                'completed_at' => $completedAt,
                'completed_by' => $sellerId,
                'notes' => $validated['notes'] ?? null,
            ]);

            $this->recordStatusHistory(
                $order,
                $previousStatus,
                Order::STATUS_COMPLETED,
                $sellerId,
                'Penyaluran pesanan berhasil diselesaikan sesuai jumlah permintaan.'
            );

            return $order;
        }, 3);

        return response()->json([
            'message' => 'Pesanan berhasil diselesaikan dan transaksi penyaluran telah dicatat.',
            'data' => $order->load($this->orderRelations()),
        ]);
    }

    /**
     * Mengubah nilai kilogram dengan presisi dua desimal menjadi satuan 0,01 kg.
     * Contoh: 12.34 kg menjadi 1234.
     */
    private function kgToHundredths(string|int|float|null $quantity): int
    {
        return (int) round(
            (float) ($quantity ?? 0) * 100,
            0,
            PHP_ROUND_HALF_UP
        );
    }

    /**
     * Mengubah satuan 0,01 kg menjadi string desimal dua angka.
     * Contoh: 1234 menjadi "12.34".
     */
    private function hundredthsToKg(int $hundredths): string
    {
        $whole = intdiv($hundredths, 100);
        $fraction = $hundredths % 100;

        return sprintf('%d.%02d', $whole, $fraction);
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
