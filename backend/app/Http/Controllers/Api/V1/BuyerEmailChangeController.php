<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Validation\ValidationException;
use Throwable;

class BuyerEmailChangeController extends Controller
{
    private const OTP_TTL_MINUTES = 10;
    private const MAX_ATTEMPTS = 5;
    private const RESEND_SECONDS = 60;

    /** Mengajukan perubahan email dan mengirim OTP ke alamat baru. */
    public function requestChange(Request $request): JsonResponse
    {
        $buyerId = $this->buyerId($request);
        $this->limitRequests($buyerId, 'request', 5);

        $validated = $request->validate([
            'new_email' => ['required', 'string', 'email:rfc', 'max:255'],
            'current_password' => ['required', 'string', 'max:255'],
        ]);

        $newEmail = strtolower(trim($validated['new_email']));
        $mode = $this->mailMode();
        $otp = (string) random_int(100000, 999999);

        $challenge = DB::transaction(function () use (
            $buyerId, $validated, $newEmail, $mode, $otp
        ) {
            // Kunci akun terlebih dahulu agar request dan verify tidak berlomba.
            $user = $this->lockBuyer($buyerId);
            $this->checkPassword($user, $validated['current_password']);
            $this->checkDemoAddresses($mode, $user->email, $newEmail);
            $this->checkNewEmail($user, $newEmail);

            $previous = DB::table('buyer_email_changes')
                ->where('user_id', $buyerId)
                ->lockForUpdate()
                ->first();

            $now = now();

            if ($previous && $now->lt(
                Carbon::parse($previous->last_sent_at)->addSeconds(self::RESEND_SECONDS)
            )) {
                return null;
            }

            $hash = Hash::make($this->otpMaterial($buyerId, $newEmail, $mode, $otp));

            $values = [
                'new_email' => $newEmail,
                'otp_hash' => $hash,
                'attempts' => 0,
                'expires_at' => $now->copy()->addMinutes(self::OTP_TTL_MINUTES),
                'last_sent_at' => $now,
                'updated_at' => $now,
            ];

            if ($previous) {
                DB::table('buyer_email_changes')
                    ->where('user_id', $buyerId)
                    ->update($values);
            } else {
                DB::table('buyer_email_changes')->insert($values + [
                    'user_id' => $buyerId,
                    'created_at' => $now,
                ]);
            }

            return $hash;
        });

        if ($challenge === null) {
            return $this->failure('Tunggu minimal 60 detik sebelum meminta kode baru.', 429);
        }

        try {
            // OTP tidak dikembalikan dalam JSON atau disimpan sebagai teks di tabel.
            $body = "Kode verifikasi perubahan email EcoBrew: {$otp}\n"
                . "Kode berlaku selama 10 menit. Jangan bagikan kode ini.\n"
                . "Jika bukan kamu yang mengajukan perubahan, abaikan pesan ini.";

            Mail::mailer($mode)->raw($body, function ($message) use ($newEmail) {
                $message->to($newEmail)->subject('Kode Verifikasi Email EcoBrew');
            });
        } catch (Throwable $exception) {
            // Batalkan hanya kode yang pengirimannya gagal. Jeda kirim tetap berlaku.
            DB::table('buyer_email_changes')
                ->where('user_id', $buyerId)
                ->where('otp_hash', $challenge)
                ->update(['expires_at' => now(), 'updated_at' => now()]);

            Log::warning('Pengiriman kode perubahan email Buyer gagal.', [
                'buyer_id' => $buyerId,
                'exception_type' => get_class($exception),
            ]);

            return $this->failure('Kode gagal dikirim. Coba lagi setelah 60 detik.', 502);
        }

        return response()->json([
            'success' => true,
            'message' => $mode === 'log'
                ? 'Kode dibuat untuk pengujian lokal. Email sungguhan belum dikirim.'
                : 'Kode verifikasi telah dikirim ke email baru.',
            'data' => [
                'new_email' => $newEmail,
                'expires_in_seconds' => self::OTP_TTL_MINUTES * 60,
                'resend_after_seconds' => self::RESEND_SECONDS,
                'demo_mode' => $mode === 'log',
            ],
        ]);
    }

    /** Memeriksa OTP sebelum mengganti email akun Buyer. */
    public function verifyChange(Request $request): JsonResponse
    {
        $buyerId = $this->buyerId($request);
        $this->limitRequests($buyerId, 'verify', 10);

        $validated = $request->validate([
            'new_email' => ['required', 'string', 'email:rfc', 'max:255'],
            'current_password' => ['required', 'string', 'max:255'],
            'otp' => ['required', 'string', 'regex:/^[0-9]{6}$/'],
        ]);

        $newEmail = strtolower(trim($validated['new_email']));
        $mode = $this->mailMode();

        try {
            $result = DB::transaction(function () use (
                $buyerId, $validated, $newEmail, $mode
            ) {
                $user = $this->lockBuyer($buyerId);
                $this->checkPassword($user, $validated['current_password']);
                $this->checkDemoAddresses($mode, $user->email, $newEmail);

                $challenge = DB::table('buyer_email_changes')
                    ->where('user_id', $buyerId)
                    ->lockForUpdate()
                    ->first();

                if (!$challenge || $challenge->new_email !== $newEmail) {
                    return $this->failure('Ajukan kode verifikasi untuk email ini terlebih dahulu.', 422);
                }

                if ((int) $challenge->attempts >= self::MAX_ATTEMPTS) {
                    return $this->failure('Batas percobaan tercapai. Minta kode baru.', 429);
                }

                if (now()->gte(Carbon::parse($challenge->expires_at))) {
                    return $this->failure('Kode sudah kedaluwarsa. Minta kode baru.', 422);
                }

                $material = $this->otpMaterial(
                    $buyerId, $newEmail, $mode, $validated['otp']
                );

                if (!Hash::check($material, $challenge->otp_hash)) {
                    $attempts = (int) $challenge->attempts + 1;

                    DB::table('buyer_email_changes')
                        ->where('id', $challenge->id)
                        ->update(['attempts' => $attempts, 'updated_at' => now()]);

                    // Return (bukan throw) supaya kenaikan attempts tetap tersimpan.
                    return $attempts >= self::MAX_ATTEMPTS
                        ? $this->failure('Batas percobaan tercapai. Minta kode baru.', 429)
                        : $this->failure('Kode verifikasi tidak sesuai.', 422);
                }

                // Periksa lagi karena alamat mungkin telah dipakai sejak OTP diminta.
                $this->checkNewEmail($user, $newEmail);

                $user->email = $newEmail;
                // Mode log tidak membuktikan kepemilikan kotak masuk email sungguhan.
                $user->email_verified_at = $mode === 'log' ? null : now();
                $user->save();

                DB::table('buyer_email_changes')->where('id', $challenge->id)->delete();

                return response()->json([
                    'success' => true,
                    'message' => $mode === 'log'
                        ? 'Email akun dummy berhasil diubah untuk pengujian lokal.'
                        : 'Email baru berhasil diverifikasi dan disimpan.',
                    'data' => [
                        'id' => $user->id,
                        'name' => $user->name,
                        'email' => $user->email,
                        'email_verified' => $user->email_verified_at !== null,
                        'demo_mode' => $mode === 'log',
                    ],
                ]);
            });
        } catch (QueryException $exception) {
            // PostgreSQL: unique constraint violation, termasuk race email yang sama.
            if ((string) $exception->getCode() === '23505') {
                throw ValidationException::withMessages([
                    'new_email' => 'Email tidak dapat digunakan.',
                ]);
            }

            throw $exception;
        }

        if ($result->getStatusCode() === 200 && $request->hasSession()) {
            $request->session()->regenerate();
        }

        return $result;
    }

    private function buyerId(Request $request): int
    {
        $user = $request->user();
        abort_unless($user && $user->role === 'buyer' && $user->account_status === 'active', 403);

        return (int) $user->id;
    }

    private function lockBuyer(int $buyerId): User
    {
        $user = User::query()->lockForUpdate()->findOrFail($buyerId);
        abort_unless($user->role === 'buyer' && $user->account_status === 'active', 403);

        return $user;
    }

    private function checkPassword(User $user, string $password): void
    {
        if (!Hash::check($password, $user->password)) {
            throw ValidationException::withMessages([
                'current_password' => 'Password saat ini tidak sesuai.',
            ]);
        }
    }

    private function checkNewEmail(User $user, string $email): void
    {
        if (strtolower($user->email) === $email) {
            throw ValidationException::withMessages([
                'new_email' => 'Gunakan alamat email yang berbeda dari email saat ini.',
            ]);
        }

        if (User::query()->whereRaw('LOWER(email) = ?', [$email])->exists()) {
            throw ValidationException::withMessages([
                'new_email' => 'Email tidak dapat digunakan.',
            ]);
        }
    }

    private function mailMode(): string
    {
        $mode = (string) config('mail.default');

        if ($mode === 'log' && app()->environment('local', 'testing')) {
            return $mode;
        }

        if ($mode === 'smtp' && filled(config('mail.mailers.smtp.username'))
            && filled(config('mail.mailers.smtp.password'))) {
            return $mode;
        }

        abort(503, 'Layanan verifikasi email belum dikonfigurasi.');
    }

    private function checkDemoAddresses(string $mode, string $oldEmail, string $newEmail): void
    {
        if ($mode !== 'log') {
            return;
        }

        foreach ([$oldEmail, $newEmail] as $email) {
            $domain = strtolower(substr(strrchr($email, '@') ?: '', 1));

            if (!in_array($domain, ['example.com', 'example.net', 'example.org'], true)) {
                throw ValidationException::withMessages([
                    'new_email' => 'Mode log hanya untuk akun dummy dengan domain example.com, example.net, atau example.org.',
                ]);
            }
        }
    }

    private function otpMaterial(int $buyerId, string $email, string $mode, string $otp): string
    {
        // Rahasia aplikasi menambah perlindungan terhadap brute force hash OTP offline.
        // Mengikat kode ke akun, alamat baru, serta mode pengiriman log/smtp.
        $key = (string) config('app.key');
        abort_if($key === '', 503, 'Konfigurasi aplikasi belum lengkap.');

        return hash_hmac('sha256', "{$buyerId}|{$email}|{$mode}|{$otp}", $key);
    }

    private function limitRequests(int $buyerId, string $action, int $limit): void
    {
        $key = "buyer-email-change:{$action}:{$buyerId}";

        abort_if(RateLimiter::tooManyAttempts($key, $limit), 429, 'Terlalu banyak percobaan. Coba lagi sebentar.');
        RateLimiter::hit($key, 60);
    }

    private function failure(string $message, int $status): JsonResponse
    {
        return response()->json(['success' => false, 'message' => $message], $status);
    }
}
