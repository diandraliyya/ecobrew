<?php

namespace App\Services;

use Illuminate\Http\Client\PendingRequest;
use Illuminate\Http\Client\Response;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class SupabaseStorageService
{
    /**
     * ==========================================
     * SELLER VERIFICATION DOCUMENTS
     * ==========================================
     * Fungsi lama tetap dipertahankan agar
     * AuthController dan Admin tidak terganggu.
     */

    public function upload(UploadedFile $file, string $path): void
    {
        $this->uploadToBucket(
            $file,
            $path,
            $this->sellerDocumentsBucket(),
            'Dokumen gagal diunggah ke penyimpanan EcoBrew.'
        );
    }

    public function download(string $path): Response
    {
        return $this->downloadFromBucket(
            $path,
            $this->sellerDocumentsBucket(),
            'Dokumen tidak dapat diambil dari penyimpanan EcoBrew.'
        );
    }

    public function delete(string $path): void
    {
        $this->deleteFromBucket(
            $path,
            $this->sellerDocumentsBucket(),
            'Dokumen sementara gagal dibersihkan dari penyimpanan.'
        );
    }

    /**
     * ==========================================
     * LISTING IMAGES
     * ==========================================
     * Fungsi khusus untuk foto listing Penjual.
     */

    public function uploadListingImage(
        UploadedFile $file,
        string $path
    ): void {
        $this->uploadToBucket(
            $file,
            $path,
            $this->listingImagesBucket(),
            'Foto listing gagal diunggah ke penyimpanan EcoBrew.'
        );
    }

    public function deleteListingImage(string $path): void
    {
        $this->deleteFromBucket(
            $path,
            $this->listingImagesBucket(),
            'Foto listing gagal dihapus dari penyimpanan EcoBrew.'
        );
    }

    /**
     * ==========================================
     * SELLER PROFILE IMAGES
     * ==========================================
     */

    public function uploadSellerProfileImage(
        UploadedFile $file,
        string $path
    ): void {
        $this->uploadToBucket(
            $file,
            $path,
            $this->sellerProfileImagesBucket(),
            'Foto profil usaha gagal diunggah.'
        );
    }

    public function deleteSellerProfileImage(string $path): void
    {
        $this->deleteFromBucket(
            $path,
            $this->sellerProfileImagesBucket(),
            'Foto profil usaha gagal dihapus.'
        );
    }

    public function sellerProfileImagePublicUrl(string $path): string
    {
        return $this->baseUrl()
            . '/storage/v1/object/public/'
            . rawurlencode($this->sellerProfileImagesBucket())
            . '/'
            . $this->encodePath($path);
    }

    /**
     * Menghasilkan URL publik foto listing.
     * Bucket listing-images harus disetel Public.
     */
    public function listingImagePublicUrl(string $path): string
    {
        return $this->baseUrl()
            . '/storage/v1/object/public/'
            . rawurlencode($this->listingImagesBucket())
            . '/'
            . $this->encodePath($path);
    }

    /**
     * ==========================================
     * INTERNAL STORAGE OPERATIONS
     * ==========================================
     */

    private function uploadToBucket(
        UploadedFile $file,
        string $path,
        string $bucket,
        string $errorMessage
    ): void {
        $contents = file_get_contents($file->getRealPath());

        if ($contents === false) {
            throw new RuntimeException(
                'File tidak dapat dibaca.'
            );
        }

        $mimeType = $file->getMimeType()
            ?: 'application/octet-stream';

        $response = $this->request()
            ->withHeaders([
                'Content-Type' => $mimeType,
                'x-upsert' => 'false',
            ])
            ->withBody($contents, $mimeType)
            ->post($this->objectUrl($path, $bucket));

        if (!$response->successful()) {
            throw new RuntimeException($errorMessage);
        }
    }

    private function downloadFromBucket(
        string $path,
        string $bucket,
        string $errorMessage
    ): Response {
        $response = $this->request()
            ->get($this->objectUrl($path, $bucket));

        if (!$response->successful()) {
            throw new RuntimeException($errorMessage);
        }

        return $response;
    }

    private function deleteFromBucket(
        string $path,
        string $bucket,
        string $errorMessage
    ): void {
        $response = $this->request()->delete(
            $this->baseUrl()
                . '/storage/v1/object/'
                . rawurlencode($bucket),
            [
                'prefixes' => [$path],
            ]
        );

        if (!$response->successful()) {
            throw new RuntimeException($errorMessage);
        }
    }

    /**
     * ==========================================
     * CONFIGURATION & REQUEST
     * ==========================================
     */

    private function request(): PendingRequest
    {
        $key = (string) config(
            'services.supabase.service_role_key'
        );

        if ($key === '') {
            throw new RuntimeException(
                'Konfigurasi Supabase Storage belum lengkap.'
            );
        }

        return Http::timeout(30)->withHeaders([
            'apikey' => $key,
            'Authorization' => 'Bearer ' . $key,
        ]);
    }

    private function objectUrl(
        string $path,
        string $bucket
    ): string {
        return $this->baseUrl()
            . '/storage/v1/object/'
            . rawurlencode($bucket)
            . '/'
            . $this->encodePath($path);
    }

    private function encodePath(string $path): string
    {
        $segments = explode('/', ltrim($path, '/'));

        if ($path === '' || in_array('', $segments, true)) {
            throw new RuntimeException(
                'Lokasi file penyimpanan tidak valid.'
            );
        }

        return implode(
            '/',
            array_map('rawurlencode', $segments)
        );
    }

    private function baseUrl(): string
    {
        $url = rtrim(
            (string) config('services.supabase.url'),
            '/'
        );

        if ($url === '') {
            throw new RuntimeException(
                'SUPABASE_URL belum dikonfigurasi.'
            );
        }

        return $url;
    }

    private function sellerDocumentsBucket(): string
    {
        return $this->configuredBucket(
            'seller_documents_bucket',
            'Bucket dokumen verifikasi belum dikonfigurasi.'
        );
    }

    private function listingImagesBucket(): string
    {
        return $this->configuredBucket(
            'listing_images_bucket',
            'Bucket foto listing belum dikonfigurasi.'
        );
    }

    private function sellerProfileImagesBucket(): string
    {
        return $this->configuredBucket(
            'seller_profile_images_bucket',
            'Bucket foto profil usaha belum dikonfigurasi.'
        );
    }

    private function configuredBucket(
        string $configKey,
        string $errorMessage
    ): string {
        $bucket = (string) config(
            'services.supabase.' . $configKey
        );

        if ($bucket === '') {
            throw new RuntimeException($errorMessage);
        }

        return $bucket;
    }
}
