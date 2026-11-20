<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AuthController;

// Halaman awal Laravel
Route::get('/', function () {
    return view('welcome');
});

// Registrasi akun Pembeli dan Penjual EcoBrew
Route::post('/register', [AuthController::class, 'register'])
    ->middleware('guest');

// Login akun EcoBrew
Route::post('/login', [AuthController::class, 'login'])
    ->middleware(['guest', 'throttle:5,1']);

// Logout akun EcoBrew
Route::post('/logout', [AuthController::class, 'logout'])
    ->middleware('auth');
