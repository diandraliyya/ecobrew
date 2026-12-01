<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Requests\Auth\RegisterRequest;
use App\Models\SellerProfile;
use App\Models\SellerVerificationDocument;
use App\Models\User;
use App\Services\SupabaseStorageService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Throwable;

class AuthController extends Controller
{
    /** Registrasi akun Pembeli atau Penjual EcoBrew. */
    public function register(
        RegisterRequest $request,
        SupabaseStorageService $storage
    ): JsonResponse {
        $data = $request->validated();
        $verificationFile = $data['verification_document'] ?? null;
        unset($data['verification_document']);

        $uploadedPath = null;

        try {
            $user = DB::transaction(function () use (
                $data,
                $verificationFile,
                $storage,
                &$uploadedPath
            ): User {
                $user = new User();
                $user->name = $data['name'];
                $user->email = $data['email'];
                $user->password = $data['password'];
                $user->phone = $data['phone'] ?? null;
                $user->address = $data['role'] === 'buyer'
                    ? ($data['address'] ?? null)
                    : null;
                $user->role = $data['role'];
                $user->account_status = $data['role'] === 'buyer'
                    ? 'active'
                    : 'pending_approval';
                $user->save();

                if ($user->role === 'seller') {
                    SellerProfile::create([
                        'user_id' => $user->id,
                        'business_name' => $data['business_name'],
                        'description' => $data['business_description'] ?? null,
                        'business_address' => $data['business_address'],
                        'business_latitude' => $data['business_latitude'],
                        'business_longitude' => $data['business_longitude'],
                    ]);

                    $file = $verificationFile;
                    $extension = strtolower($file->getClientOriginalExtension() ?: 'bin');
                    $uploadedPath = sprintf(
                        'seller-verification/%d/%s.%s',
                        $user->id,
                        Str::uuid(),
                        $extension
                    );

                    $storage->upload($file, $uploadedPath);

                    SellerVerificationDocument::create([
                        'user_id' => $user->id,
                        'storage_path' => $uploadedPath,
                        'original_filename' => mb_substr(
                            basename($file->getClientOriginalName()),
                            0,
                            255
                        ),
                        'mime_type' => $file->getMimeType() ?: 'application/octet-stream',
                        'file_size_bytes' => $file->getSize(),
                        'submitted_at' => now(),
                        'status' => 'pending',
                    ]);
                }

                return $user;
            });
        } catch (Throwable $exception) {
            // Supabase Storage berada di luar transaksi PostgreSQL.
            // Bersihkan object jika proses database setelah upload gagal.
            if ($uploadedPath !== null) {
                try {
                    $storage->delete($uploadedPath);
                } catch (Throwable) {
                    // Kegagalan cleanup tidak boleh menutupi error utama.
                }
            }

            throw $exception;
        }

        return response()->json([
            'data' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
                'account_status' => $user->account_status,
            ],
            'message' => $user->role === 'seller'
                ? 'Registrasi berhasil. Pengajuan Penjual menunggu verifikasi Admin.'
                : 'Registrasi berhasil.',
        ], 201);
    }

    /** Login akun EcoBrew menggunakan session Laravel. */
    public function login(LoginRequest $request): JsonResponse
    {
        $credentials = $request->validated();

        if (!Auth::attempt($credentials)) {
            throw ValidationException::withMessages([
                'email' => ['Email atau kata sandi tidak sesuai.'],
            ]);
        }

        $user = $request->user();

        if ($user->account_status === 'disabled') {
            Auth::logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();

            throw ValidationException::withMessages([
                'email' => ['Akun Anda dinonaktifkan. Hubungi Admin.'],
            ]);
        }

        $request->session()->regenerate();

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

    /** Mengambil data pengguna yang sedang login. */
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

    /** Logout akun EcoBrew dan mengakhiri session. */
    public function logout(Request $request): JsonResponse
    {
        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->json([
            'message' => 'Logout berhasil.',
        ], 200);
    }
}
