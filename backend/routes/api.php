<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\V1\AdminSellerApprovalController;
use App\Http\Controllers\Api\V1\SellerListingController;
use App\Http\Controllers\Api\V1\AdminOverviewController;
use App\Http\Controllers\Api\V1\AdminUserController;
use App\Http\Controllers\Api\V1\AdminListingController;

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');

/**
 * API v1 EcoBrew - Informasi akun login
 */
Route::prefix('v1')
    ->middleware('auth:sanctum')
    ->group(function () {
        Route::get('/me', [AuthController::class, 'me']);
    });

/**
 * API v1 EcoBrew - Verifikasi akun Penjual oleh Admin.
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

        // Mengambil daftar listing milik Penjual login
        Route::get(
            '/listings',
            [SellerListingController::class, 'index']
        );

    });
