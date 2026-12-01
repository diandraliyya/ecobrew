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


        // Dokumen verifikasi usaha (akses Admin saja).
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

        // Dashboard Penjualan
        Route::get(
            '/dashboard',
            [SellerDashboardController::class, 'index']
        );

        // =====================================
        // CHAT PENJUAL
        // =====================================

        // Mengambil daftar percakapan
        Route::get(
            '/conversations',
            [SellerChatController::class, 'index']
        );

        // Mengambil riwayat pesan
        Route::get(
            '/conversations/{id}/messages',
            [SellerChatController::class, 'messages']
        )->whereNumber('id');

        // Mengirim pesan
        Route::post(
            '/conversations/{id}/messages',
            [SellerChatController::class, 'storeMessage']
        )->whereNumber('id');

        // Menandai pesan sebagai sudah dibaca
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

        // Mengambil daftar listing milik Penjual login
        Route::get(
            '/listings',
            [SellerListingController::class, 'index']
        );

        // Mengambil detail satu listing milik Penjual login
        Route::get(
            '/listings/{id}',
            [SellerListingController::class, 'show']
        )->whereNumber('id');

        // Membuat listing baru beserta batch stok awal
        Route::post(
            '/listings',
            [SellerListingController::class, 'store']
        );

        // Memperbarui informasi listing
        Route::put(
            '/listings/{id}',
            [SellerListingController::class, 'update']
        )->whereNumber('id');

        // Mengaktifkan atau menonaktifkan listing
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
        )->whereNumber('id')
        ->whereNumber('imageId');


        // =====================================
        // PESANAN DAN PERMINTAAN PENJUAL
        // =====================================

        // Daftar permintaan masuk
        Route::get(
            '/orders',
            [SellerOrderController::class, 'index']
        );

        // Detail pesanan
        Route::get(
            '/orders/{id}',
            [SellerOrderController::class, 'show']
        )->whereNumber('id');

        // Menerima permintaan
        Route::post(
            '/orders/{id}/accept',
            [SellerOrderController::class, 'accept']
        )->whereNumber('id');

        // Menolak permintaan
        Route::post(
            '/orders/{id}/reject',
            [SellerOrderController::class, 'reject']
        )->whereNumber('id');

        // Membuat atau mengubah jadwal
        Route::patch(
            '/orders/{id}/schedule',
            [SellerOrderController::class, 'schedule']
        )->whereNumber('id');

        // Menyelesaikan pesanan dan mencatat transaksi.
        Route::post(
            '/orders/{id}/complete',
            [SellerOrderController::class, 'complete']
        )->whereNumber('id');

    });
