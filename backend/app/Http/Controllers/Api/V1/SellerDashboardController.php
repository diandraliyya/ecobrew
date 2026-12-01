<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Listing;
use App\Models\ListingBatch;
use App\Models\Order;
use App\Models\OrderStatusHistory;
use App\Models\Transaction;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SellerDashboardController extends Controller
{
    /**
     * Mengambil seluruh statistik Dashboard Penjual.
     * Data dibatasi berdasarkan Penjual yang sedang login.
     */
    public function index(Request $request): JsonResponse
    {
        $sellerId = (int) $request->user()->id;

        // =====================================
        // 1. QUERY DASAR
        // =====================================

        $sellerOrders = Order::query()
            ->whereHas('listing', function (Builder $query) use ($sellerId) {
                $query->where('seller_id', $sellerId);
            });

        $completedTransactions = Transaction::query()
            ->whereHas('order.listing', function (Builder $query) use ($sellerId) {
                $query->where('seller_id', $sellerId);
            });

        // =====================================
        // 2. KPI DASHBOARD
        // =====================================

        // Total ampas yang berhasil disalurkan.
        $totalDelivered = (clone $completedTransactions)
            ->sum('delivered_quantity_kg');

        // Jumlah penjemputan yang selesai.
        $completedPickups = (clone $completedTransactions)
            ->count();

        // Batch tersedia dengan stok tersisa
        // dari listing yang masih aktif.
        $availableBatches = ListingBatch::query()
            ->where('status', 'available')
            ->whereRaw(
                '(quantity_total_kg
                - quantity_reserved_kg
                - quantity_distributed_kg) > 0'
            )
            ->whereHas('listing', function (Builder $query) use ($sellerId) {
                $query
                    ->where('seller_id', $sellerId)
                    ->where('status', 'active');
            })
            ->count();

        // Jumlah listing yang sedang aktif.
        $activeListings = Listing::query()
            ->where('seller_id', $sellerId)
            ->where('status', 'active')
            ->count();

        // =====================================
        // 3. TREN PENYALURAN 6 BULAN TERAKHIR
        // =====================================

        $now = now();

        $firstMonth = $now->copy()
            ->startOfMonth()
            ->subMonths(5);

        $monthlyTransactions = (clone $completedTransactions)
            ->whereBetween('completed_at', [
                $firstMonth,
                $now,
            ])
            ->get([
                'id',
                'completed_at',
                'delivered_quantity_kg',
            ]);

        // Kelompokkan transaksi berdasarkan bulan.
        $monthlyTotals = $monthlyTransactions
            ->groupBy(function (Transaction $transaction): string {
                return $transaction->completed_at->format('Y-m');
            })
            ->map(function ($transactions): float {
                return round(
                    (float) $transactions->sum('delivered_quantity_kg'),
                    2
                );
            });

        $monthLabels = [
            1 => 'Jan',
            2 => 'Feb',
            3 => 'Mar',
            4 => 'Apr',
            5 => 'Mei',
            6 => 'Jun',
            7 => 'Jul',
            8 => 'Agu',
            9 => 'Sep',
            10 => 'Okt',
            11 => 'Nov',
            12 => 'Des',
        ];

        $monthlyDeliveries = collect(range(0, 5))
            ->map(function (int $offset) use (
                $firstMonth,
                $monthLabels,
                $monthlyTotals
            ): array {
                $month = $firstMonth->copy()
                    ->addMonths($offset);

                $monthKey = $month->format('Y-m');

                return [
                    'month' => $monthKey,
                    'label' => $monthLabels[(int) $month->format('n')],
                    'delivered_kg' => round(
                        (float) $monthlyTotals->get($monthKey, 0),
                        2
                    ),
                ];
            })
            ->values();

        // =====================================
        // 4. DISTRIBUSI STATUS PESANAN
        // =====================================

        $statusCounts = (clone $sellerOrders)
            ->selectRaw('status, COUNT(*) as aggregate')
            ->groupBy('status')
            ->pluck('aggregate', 'status');

        // Seluruh status tetap ditampilkan,
        // termasuk status dengan jumlah nol.
        $statusDefinitions = [
            [
                'status' => Order::STATUS_PENDING,
                'label' => 'Menunggu Konfirmasi',
            ],
            [
                'status' => Order::STATUS_ACCEPTED,
                'label' => 'Diterima',
            ],
            [
                'status' => Order::STATUS_SCHEDULED,
                'label' => 'Terjadwal',
            ],
            [
                'status' => Order::STATUS_COMPLETED,
                'label' => 'Selesai',
            ],
            [
                'status' => Order::STATUS_REJECTED,
                'label' => 'Ditolak',
            ],
            [
                'status' => Order::STATUS_CANCELLED,
                'label' => 'Dibatalkan',
            ],
        ];

        $orderStatuses = collect($statusDefinitions)
            ->map(function (array $definition) use ($statusCounts): array {
                return [
                    'status' => $definition['status'],
                    'label' => $definition['label'],
                    'total' => (int) $statusCounts->get(
                        $definition['status'],
                        0
                    ),
                ];
            })
            ->values();

        // =====================================
        // 5. JADWAL PENJEMPUTAN MENDATANG
        // =====================================

        $upcomingPickups = (clone $sellerOrders)
            ->where('status', Order::STATUS_SCHEDULED)
            ->whereNotNull('confirmed_start_at')
            ->where('confirmed_start_at', '>=', $now)
            ->with([
                'listing:id,title',
                'buyer:id,name',
            ])
            ->orderBy('confirmed_start_at')
            ->limit(5)
            ->get([
                'id',
                'request_code',
                'listing_id',
                'buyer_id',
                'requested_quantity_kg',
                'confirmed_start_at',
            ])
            ->map(function (Order $order): array {
                return [
                    'id' => $order->id,
                    'request_code' => $order->request_code,
                    'listing_title' => $order->listing?->title ?? '-',
                    'confirmed_start_at' =>
                        $order->confirmed_start_at?->toIso8601String(),
                    'quantity_kg' =>
                        (float) $order->requested_quantity_kg,
                    'buyer_name' => $order->buyer?->name,
                ];
            })
            ->values();

        // =====================================
        // 6. AKTIVITAS TERBARU
        // =====================================

        $recentActivities = OrderStatusHistory::query()
            ->whereHas('order.listing', function (Builder $query) use ($sellerId) {
                $query->where('seller_id', $sellerId);
            })
            ->with([
                'order:id,request_code,listing_id,buyer_id',
                'order.listing:id,title',
                'order.buyer:id,name',
            ])
            ->orderByDesc('created_at')
            ->limit(5)
            ->get([
                'id',
                'order_id',
                'to_status',
                'reason',
                'created_at',
            ])
            ->map(function (OrderStatusHistory $history): array {
                $order = $history->order;

                return [
                    'id' => $history->id,
                    'status' => $history->to_status,
                    'request_code' => $order?->request_code,
                    'listing_title' => $order?->listing?->title ?? '-',
                    'buyer_name' => $order?->buyer?->name,
                    'updated_at' =>
                        $history->created_at?->toIso8601String(),
                    'reason' => $history->reason,
                ];
            })
            ->values();

        // =====================================
        // 7. RESPONSE
        // =====================================

        return response()->json([
            'message' => 'Dashboard Penjual berhasil diambil.',
            'data' => [
                // KPI
                'total_delivered_kg' => round(
                    (float) $totalDelivered,
                    2
                ),

                'available_batches' => (int) $availableBatches,

                'completed_pickups' => (int) $completedPickups,

                'active_listings' => (int) $activeListings,

                // Visualisasi
                'monthly_deliveries' => $monthlyDeliveries,

                'order_statuses' => $orderStatuses,

                // Informasi aktivitas
                'upcoming_pickups' => $upcomingPickups,

                'recent_activities' => $recentActivities,
            ],
        ], 200);
    }
}
