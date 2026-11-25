<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Listing;
use App\Models\User;
use Illuminate\Http\JsonResponse;

class AdminOverviewController extends Controller
{
    /**
     * Mengambil ringkasan data untuk Dashboard Admin EcoBrew.
     */
    public function index(): JsonResponse
    {
        // Menghitung akun berdasarkan role
        $totalSellers = User::query()
            ->where('role', 'seller')
            ->count();

        $totalBuyers = User::query()
            ->where('role', 'buyer')
            ->count();

        // Menghitung listing berdasarkan status
        $totalListings = Listing::query()->count();

        $activeListings = Listing::query()
            ->where('status', 'active')
            ->count();

        $inactiveListings = $totalListings - $activeListings;

        // Mengambil 5 pengguna terbaru
        $latestUsers = User::query()
            ->whereIn('role', ['seller', 'buyer'])
            ->select([
                'id',
                'name',
                'email',
                'role',
                'account_status',
                'created_at',
            ])
            ->latest()
            ->limit(5)
            ->get();

        // Mengambil 5 listing terbaru beserta nama penjual
        $latestListings = Listing::query()
            ->with('seller:id,name')
            ->latest()
            ->limit(5)
            ->get()
            ->map(function ($listing) {
                return [
                    'id' => $listing->id,
                    'title' => $listing->title,
                    'seller_name' => $listing->seller?->name,
                    'nominal_quantity_kg' => $listing->nominal_quantity_kg,
                    'accumulation_cycle' => $listing->accumulation_cycle,
                    'purity' => $listing->purity,
                    'moisture_condition' => $listing->moisture_condition,
                    'latest_collected_on' => null,
                    'status' => $listing->status,
                    'created_at' => $listing->created_at,
                ];
            });

        // Mengembalikan JSON sesuai kontrak API frontend Admin
        return response()->json([
            'data' => [
                'totals' => [
                    'sellers' => $totalSellers,
                    'buyers' => $totalBuyers,
                    'total_users' => $totalSellers + $totalBuyers,
                    'active_listings' => $activeListings,
                    'inactive_listings' => $inactiveListings,
                    'total_listings' => $totalListings,
                ],
                'latest_users' => $latestUsers,
                'latest_listings' => $latestListings,
            ],
        ], 200);
    }
}
