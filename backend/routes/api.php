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
    });
