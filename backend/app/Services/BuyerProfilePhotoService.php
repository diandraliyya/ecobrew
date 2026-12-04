<?php

namespace App\Services;

use Illuminate\Http\Client\PendingRequest;
use Illuminate\Http\Client\Response;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use RuntimeException;

class BuyerProfilePhotoService
{
    /** Upload foto baru dan kembalikan path untuk disimpan di users. */
    public function upload(UploadedFile $file, int $buyerId): string
    {
        $extensions = [
            'image/jpeg' => 'jpg',
            'image/png' => 'png',
            'image/webp' => 'webp',
        ];

        $mime = $file->isValid() ? $file->getMimeType() : null;
        $maxBytes = (int) config('buyer_profile.photo_max_size_kb', 2048) * 1024;

        if (
            !$file->isValid()
            || !isset($extensions[$mime])
            || $file->getSize() === false
            || $file->getSize() > $maxBytes
        ) {
            throw ValidationException::withMessages([
                'photo' => 'Foto harus berupa JPG, PNG, atau WebP, maksimal 2 MB.',
            ]);
        }

        $path = 'buyers/' . $buyerId . '/' . Str::uuid()
            . '.' . $extensions[$mime];

        $contents = file_get_contents($file->getRealPath());

        if ($contents === false) {
            throw new RuntimeException('File foto profil tidak dapat dibaca.');
        }

        $response = $this->request()
            ->withHeaders(['x-upsert' => 'false'])
            ->withBody($contents, $mime)
            ->post($this->objectUrl($buyerId, $path));

        if (!$response->successful()) {
            throw new RuntimeException('Foto profil gagal diunggah ke penyimpanan EcoBrew.');
        }

        return $path;
    }

    /** Ambil foto dari bucket private; controller wajib memeriksa akun login. */
    public function download(int $buyerId, string $path): Response
    {
        $response = $this->request()->get($this->objectUrl($buyerId, $path));

        if (!$response->successful()) {
            throw new RuntimeException('Foto profil tidak dapat diambil dari penyimpanan EcoBrew.');
        }

        return $response;
    }

    /** Hapus foto lama atau file baru jika penyimpanan database gagal. */
    public function delete(int $buyerId, string $path): void
    {
        $this->validatePath($buyerId, $path);

        $response = $this->request()->delete($this->bucketUrl(), [
            'prefixes' => [$path],
        ]);

        if (!$response->successful()) {
            throw new RuntimeException('Foto profil gagal dihapus dari penyimpanan EcoBrew.');
        }
    }

    /** Batasi operasi file ke folder milik Buyer yang diberikan controller. */
    private function validatePath(int $buyerId, string $path): void
    {
        $pattern = '~\Abuyers/' . $buyerId
            . '/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\.(jpg|png|webp)\z~i';

        if ($buyerId <= 0 || preg_match($pattern, $path) !== 1) {
            throw new RuntimeException('Path foto profil Buyer tidak valid.');
        }
    }

    private function objectUrl(int $buyerId, string $path): string
    {
        $this->validatePath($buyerId, $path);

        return $this->bucketUrl() . '/'
            . implode('/', array_map('rawurlencode', explode('/', $path)));
    }

    private function bucketUrl(): string
    {
        $url = rtrim((string) config('services.supabase.url'), '/');
        $bucket = (string) config('buyer_profile.photo_bucket');

        if ($url === '' || $bucket === '') {
            throw new RuntimeException('Konfigurasi bucket foto profil belum lengkap.');
        }

        return $url . '/storage/v1/object/' . rawurlencode($bucket);
    }

    private function request(): PendingRequest
    {
        $key = (string) config('services.supabase.service_role_key');

        if ($key === '') {
            throw new RuntimeException('Konfigurasi Supabase Storage belum lengkap.');
        }

        return Http::timeout(30)->withHeaders([
            'apikey' => $key,
            'Authorization' => 'Bearer ' . $key,
        ]);
    }
}
