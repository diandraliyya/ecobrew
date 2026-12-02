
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
use App\Http\Controllers\Api\V1\BuyerListingController;
use App\Http\Controllers\Api\V1\BuyerOrderController;
use App\Http\Controllers\Api\V1\UsageProfileController;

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

        // Dashboard Admin
        Route::get(
            '/overview',
            [AdminOverviewController::class, 'index']
        );

        // Data Pengguna
        Route::get(
            '/users',
            [AdminUserController::class, 'index']
        );

        // Detail Pengguna
        Route::get(
            '/users/{id}',
            [AdminUserController::class, 'show']
        )->whereNumber('id');

        // Mengaktifkan / menonaktifkan pengguna
        Route::patch(
            '/users/{id}/status',
            [AdminUserController::class, 'updateStatus']
        )->whereNumber('id');

        // Data Listing
        Route::get(
            '/listings',
            [AdminListingController::class, 'index']
        );

        // Dokumen verifikasi usaha
        Route::get(
            '/sellers/{id}/verification-document',
            [AdminSellerApprovalController::class, 'verificationDocument']
        )->whereNumber('id');

        // Menyetujui pendaftaran Penjual
        Route::post(
            '/sellers/{id}/approve',
            [AdminSellerApprovalController::class, 'approve']
        );

        // Menolak pendaftaran Penjual
        Route::post(
            '/sellers/{id}/reject',
            [AdminSellerApprovalController::class, 'reject']
        );

    });


/**
 * API v1 EcoBrew - Pengelolaan Listing Penjual.
 */
Route::prefix('v1/seller')
    ->middleware(['auth:sanctum', 'seller.active'])
    ->group(function () {

        // Daftar listing milik Seller
        Route::get(
            '/listings',
            [SellerListingController::class, 'index']
        );

        // Detail listing milik Seller
        Route::get(
            '/listings/{id}',
            [SellerListingController::class, 'show']
        )->whereNumber('id');

        // Membuat listing baru
        Route::post(
            '/listings',
            [SellerListingController::class, 'store']
        );

        // Memperbarui listing
        Route::put(
            '/listings/{id}',
            [SellerListingController::class, 'update']
        )->whereNumber('id');

        // Mengubah status listing
        Route::patch(
            '/listings/{id}/status',
            [SellerListingController::class, 'updateStatus']
        )->whereNumber('id');

        // Upload foto listing
        Route::post(
            '/listings/{id}/images',
            [SellerListingImageController::class, 'store']
        )->whereNumber('id');

        // Hapus foto listing
        Route::delete(
            '/listings/{id}/images/{imageId}',
            [SellerListingImageController::class, 'destroy']
        )
            ->whereNumber('id')
            ->whereNumber('imageId');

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

    });