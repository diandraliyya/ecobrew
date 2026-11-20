<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\RegisterRequest;
use App\Http\Requests\Auth\LoginRequest;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;
use Illuminate\Http\Request;

class AuthController extends Controller
{
    /**
     * Registrasi akun Pembeli atau Penjual EcoBrew.
     */
    public function register(
        RegisterRequest $request
    ): JsonResponse {
        // Data sudah divalidasi oleh RegisterRequest
        $data = $request->validated();

        // Buat objek pengguna baru
        $user = new User();

        // Informasi akun
        $user->name = $data['name'];
        $user->email = $data['email'];
        $user->password = $data['password'];

        // Kontak dan alamat
        $user->phone = $data['phone'] ?? null;
        $user->address = $data['address'] ?? null;

        // Role hanya buyer atau seller,
        // sesuai validasi RegisterRequest
        $user->role = $data['role'];

        // Status ditentukan oleh backend,
        // bukan input dari frontend
        $user->account_status =
            $data['role'] === 'buyer'
                ? 'active'
                : 'pending_approval';

        // Simpan ke Supabase PostgreSQL
        $user->save();

        // Response JSON sesuai kontrak API
        return response()->json([
            'data' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
                'account_status' => $user->account_status,
            ],
            'message' => 'Registrasi berhasil.',
        ], 201);
    }

    /**
     * Login akun EcoBrew menggunakan session Laravel.
     */
    public function login(LoginRequest $request): JsonResponse
    {
        // Data telah divalidasi oleh LoginRequest
        $credentials = $request->validated();

        // Periksa email dan password
        if (!Auth::attempt($credentials)) {
            throw ValidationException::withMessages([
                'email' => [
                    'Email atau kata sandi tidak sesuai.',
                ],
            ]);
        }

        // Ambil pengguna yang berhasil diautentikasi
        $user = $request->user();

        // Akun disabled tidak boleh login
        if ($user->account_status === 'disabled') {
            Auth::logout();

            $request->session()->invalidate();
            $request->session()->regenerateToken();

            throw ValidationException::withMessages([
                'email' => [
                    'Akun Anda dinonaktifkan. Hubungi Admin.',
                ],
            ]);
        }

        // Regenerasi session untuk mencegah session fixation
        $request->session()->regenerate();

        // Kirim data pengguna tanpa password
        return response()->json([
            'data' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
                'account_status' => $user->account_status,
            ],
            'message' => 'Login berhasil.',
        ], 200);
    }

    /**
    * Mengambil data pengguna yang sedang login.
    */
    public function me(Request $request): JsonResponse
    {
        $user = $request->user();

        return response()->json([
            'data' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
                'account_status' => $user->account_status,
            ],
        ], 200);
    }

    /**
     * Logout akun EcoBrew dan mengakhiri session.
    */
    public function logout(Request $request): JsonResponse
    {
        Auth::guard('web')->logout();

        // Hapus session lama
        $request->session()->invalidate();

        // Buat token CSRF baru
        $request->session()->regenerateToken();

        return response()->json([
            'message' => 'Logout berhasil.',
        ], 200);
    }

}
