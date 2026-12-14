<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\V1\AdminSellerApprovalController;
use App\Http\Controllers\Api\V1\SellerListingController;
use App\Http\Controllers\Api\V1\AdminOverviewController;
use App\Http\Controllers\Api\V1\AdminUserController;
use App\Http\Controllers\Api\V1\AdminListingController;
use App\Http\Controllers\Api\V1\SellerListingImageController;
use App\Http\Controllers\Api\V1\SellerOrderController;
use App\Http\Controllers\Api\V1\SellerProfileController;
use App\Http\Controllers\Api\V1\SellerDashboardController;
use App\Http\Controllers\Api\V1\SellerChatController;
use App\Http\Controllers\Api\V1\BuyerListingController;
use App\Http\Controllers\Api\V1\BuyerOrderController;
use App\Http\Controllers\Api\V1\UsageProfileController;
use App\Http\Controllers\Api\V1\BuyerLocationController;
use App\Http\Controllers\Api\V1\RecommendationController;
use App\Http\Controllers\Api\V1\BuyerProfileController;
use App\Http\Controllers\Api\V1\BuyerEmailChangeController;
use App\Http\Controllers\Api\V1\BuyerChatController;

// Informasi pengguna yang sedang login
Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');


/**
 * API v1 EcoBrew - Informasi akun login.
 */
Route::prefix('v1')
    ->middleware('auth:sanctum')
    ->group(function () {

        Route::get('/me', [AuthController::class, 'me']);

    });


/**
 * API v1 EcoBrew - Admin.
 */
Route::prefix('v1/admin')
    ->middleware(['auth:sanctum', 'admin'])
    ->group(function () {

        Route::get(
            '/overview',
            [AdminOverviewController::class, 'index']
        );

        Route::get(
            '/users',
            [AdminUserController::class, 'index']
        );

        Route::get(
            '/users/{id}',
            [AdminUserController::class, 'show']
        )->whereNumber('id');

        Route::patch(
            '/users/{id}/status',
            [AdminUserController::class, 'updateStatus']
        )->whereNumber('id');

        Route::get(
            '/listings',
            [AdminListingController::class, 'index']
        );

        Route::get(
            '/sellers/{id}/verification-document',
            [AdminSellerApprovalController::class, 'verificationDocument']
        )->whereNumber('id');

        Route::post(
            '/sellers/{id}/approve',
            [AdminSellerApprovalController::class, 'approve']
        );

        Route::post(
            '/sellers/{id}/reject',
            [AdminSellerApprovalController::class, 'reject']
        );

    });


/**
 * API v1 EcoBrew - Pengelolaan Seller.
 */
Route::prefix('v1/seller')
    ->middleware(['auth:sanctum', 'seller.active'])
    ->group(function () {

        // Dashboard Penjualan
        Route::get(
            '/dashboard',
            [SellerDashboardController::class, 'index']
        );

        // Chat Penjual
        Route::get(
            '/conversations',
            [SellerChatController::class, 'index']
        );

        Route::get(
            '/conversations/{id}/messages',
            [SellerChatController::class, 'messages']
        )->whereNumber('id');

        Route::post(
            '/conversations/{id}/messages',
            [SellerChatController::class, 'storeMessage']
        )->whereNumber('id');

        Route::patch(
            '/conversations/{id}/read',
            [SellerChatController::class, 'markRead']
        )->whereNumber('id');

        // Profil Penjual
        Route::get(
            '/profile',
            [SellerProfileController::class, 'show']
        );

        Route::put(
            '/profile',
            [SellerProfileController::class, 'update']
        );

        // Listing Penjual
        Route::get(
            '/listings',
            [SellerListingController::class, 'index']
        );

        Route::get(
            '/listings/{id}',
            [SellerListingController::class, 'show']
        )->whereNumber('id');

        Route::post(
            '/listings',
            [SellerListingController::class, 'store']
        );

        Route::put(
            '/listings/{id}',
            [SellerListingController::class, 'update']
        )->whereNumber('id');

        Route::patch(
            '/listings/{id}/status',
            [SellerListingController::class, 'updateStatus']
        )->whereNumber('id');

        Route::post(
            '/listings/{id}/images',
            [SellerListingImageController::class, 'store']
        )->whereNumber('id');

        Route::delete(
            '/listings/{id}/images/{imageId}',
            [SellerListingImageController::class, 'destroy']
        )
            ->whereNumber('id')
            ->whereNumber('imageId');

        // Pesanan Penjual
        Route::get(
            '/orders',
            [SellerOrderController::class, 'index']
        );

        Route::get(
            '/orders/{id}',
            [SellerOrderController::class, 'show']
        )->whereNumber('id');

        Route::post(
            '/orders/{id}/accept',
            [SellerOrderController::class, 'accept']
        )->whereNumber('id');

        Route::post(
            '/orders/{id}/reject',
            [SellerOrderController::class, 'reject']
        )->whereNumber('id');

        Route::patch(
            '/orders/{id}/schedule',
            [SellerOrderController::class, 'schedule']
        )->whereNumber('id');

        Route::post(
            '/orders/{id}/complete',
            [SellerOrderController::class, 'complete']
        )->whereNumber('id');

    });


/**
 * API v1 EcoBrew - Marketplace Buyer.
 */
Route::prefix('v1')
    ->middleware('auth:sanctum')
    ->group(function () {

        // Mengambil daftar pesanan milik Buyer
        Route::get(
            '/orders',
            [BuyerOrderController::class, 'index']
        );

        // Beranda Buyer - Daftar ampas kopi tersedia
        Route::get(
            '/listings',
            [BuyerListingController::class, 'index']
        );

        // Detail Listing Buyer
        Route::get(
            '/listings/{id}',
            [BuyerListingController::class, 'show']
        )->whereNumber('id');

        // Daftar tujuan penggunaan ampas kopi
        Route::get(
            '/usage-profiles',
            [UsageProfileController::class, 'index']
        );

        // Mengajukan permintaan pengambilan ampas kopi
        Route::post(
            '/listings/{id}/orders',
            [BuyerOrderController::class, 'store']
        )->whereNumber('id');

// Membatalkan pesanan Buyer
Route::post(
    '/orders/{id}/cancel',
    [BuyerOrderController::class, 'cancel']
)->whereNumber('id');

        // Rekomendasi berdasarkan koordinat
        // dan kriteria kebutuhan Buyer
        Route::post(
            '/recommendations',
            [RecommendationController::class, 'store']
        );

    });


/**
 * API v1 EcoBrew - Lokasi dan Profil Buyer.
 */
Route::prefix('v1/buyer')
    ->middleware('auth:sanctum')
    ->group(function () {

        // Mengambil koordinat lokasi Buyer
        Route::get(
            '/location',
            [BuyerLocationController::class, 'show']
        );

        // Menyimpan koordinat lokasi Buyer
        Route::put(
            '/location',
            [BuyerLocationController::class, 'update']
        );

        // Mengambil profil dan statistik Buyer
        Route::get(
            '/profile',
            [BuyerProfileController::class, 'show']
        );

        // Memperbarui informasi profil Buyer
        Route::put(
            '/profile',
            [BuyerProfileController::class, 'update']
        );

        // Mengambil foto profil privat Buyer
        Route::get(
            '/profile/photo',
            [BuyerProfileController::class, 'photo']
        );

        // Mengajukan perubahan email dan mengirim OTP
        Route::post(
            '/profile/email/request',
            [BuyerEmailChangeController::class, 'requestChange']
        );

        // Memverifikasi OTP dan memperbarui email
        Route::post(
            '/profile/email/verify',
            [BuyerEmailChangeController::class, 'verifyChange']
        );


        // Chat Buyer - daftar dan pembukaan percakapan
        Route::get(
            '/conversations',
            [BuyerChatController::class, 'index']
        );

        Route::post(
            '/conversations',
            [BuyerChatController::class, 'start']
        );

        Route::get(
            '/conversations/{id}/messages',
            [BuyerChatController::class, 'messages']
        )->whereNumber('id');

        Route::post(
            '/conversations/{id}/messages',
            [BuyerChatController::class, 'storeMessage']
        )->whereNumber('id');

        Route::patch(
            '/conversations/{id}/read',
            [BuyerChatController::class, 'markRead']
        )->whereNumber('id');

    });