<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Validation\ValidationException;

class BuyerEmailChangeController extends Controller
{
    /**
     * Memperbarui email Buyer menggunakan konfirmasi password.
     * Tidak membutuhkan OTP atau pengiriman email.
     */
    public function updateEmail(Request $request): JsonResponse
    {
        $user = $request->user();

        // Hanya Buyer aktif yang boleh mengubah email.
        abort_unless(
            $user
            && $user->role === 'buyer'
            && $user->account_status === 'active',
            403,
            'Akses hanya tersedia untuk Buyer aktif.'
        );

        $validated = $request->validate([
            'new_email' => [
                'required',
                'string',
                'email:rfc',
                'max:255',
            ],
            'current_password' => [
                'required',
                'string',
                'max:255',
            ],
        ]);

        $newEmail = strtolower(trim($validated['new_email']));

        // Batasi percobaan perubahan email.
        $rateLimitKey = "buyer-email-change:update:{$user->id}";

        abort_if(
            RateLimiter::tooManyAttempts($rateLimitKey, 5),
            429,
            'Terlalu banyak percobaan. Coba lagi setelah satu menit.'
        );

        RateLimiter::hit($rateLimitKey, 60);

        try {
            $updatedUser = DB::transaction(function () use (
                $user,
                $validated,
                $newEmail
            ) {
                // Kunci akun untuk mencegah perubahan bersamaan.
                $account = User::query()
                    ->lockForUpdate()
                    ->findOrFail($user->id);

                abort_unless(
                    $account->role === 'buyer'
                    && $account->account_status === 'active',
                    403,
                    'Akses hanya tersedia untuk Buyer aktif.'
                );

                // Periksa password akun saat ini.
                if (!Hash::check(
                    $validated['current_password'],
                    $account->password
                )) {
                    throw ValidationException::withMessages([
                        'current_password' => 'Password saat ini tidak sesuai.',
                    ]);
                }

                // Email baru harus berbeda dari email sebelumnya.
                if (strtolower($account->email) === $newEmail) {
                    throw ValidationException::withMessages([
                        'new_email' => 'Gunakan alamat email yang berbeda dari email saat ini.',
                    ]);
                }

                // Pastikan email belum digunakan akun lain.
                $emailExists = User::query()
                    ->whereRaw('LOWER(email) = ?', [$newEmail])
                    ->where('id', '!=', $account->id)
                    ->exists();

                if ($emailExists) {
                    throw ValidationException::withMessages([
                        'new_email' => 'Email tidak dapat digunakan karena sudah terdaftar.',
                    ]);
                }

                // Simpan email baru.
                $account->email = $newEmail;

                // Email baru belum dibuktikan kepemilikannya.
                $account->email_verified_at = null;

                $account->save();

                // Hapus permintaan OTP lama jika masih tersimpan.
                DB::table('buyer_email_changes')
                    ->where('user_id', $account->id)
                    ->delete();

                return $account->refresh();
            });
        } catch (QueryException $exception) {
            // Menangani benturan unique constraint PostgreSQL.
            if ((string) $exception->getCode() === '23505') {
                throw ValidationException::withMessages([
                    'new_email' => 'Email tidak dapat digunakan karena sudah terdaftar.',
                ]);
            }

            throw $exception;
        }

        RateLimiter::clear($rateLimitKey);

        if ($request->hasSession()) {
            $request->session()->regenerate();
        }

        return response()->json([
            'success' => true,
            'message' => 'Alamat email berhasil diperbarui. Email baru belum terverifikasi.',
            'data' => [
                'id' => $updatedUser->id,
                'name' => $updatedUser->name,
                'email' => $updatedUser->email,
                'email_verified' => $updatedUser->email_verified_at !== null,
            ],
        ], 200);
    }
}
