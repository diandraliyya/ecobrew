<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\SupabaseStorageService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\Response;

class AdminSellerApprovalController extends Controller
{
    /** Menampilkan dokumen verifikasi hanya kepada Admin. */
    public function verificationDocument(
        int $id,
        SupabaseStorageService $storage
    ): Response {
        $seller = User::query()
            ->where('role', 'seller')
            ->findOrFail($id);

        $document = $seller->verificationDocuments()
            ->latest('submitted_at')
            ->firstOrFail();

        $file = $storage->download($document->storage_path);
        $filename = str_replace(
            ["\r", "\n", '"'],
            ['', '', "'"],
            basename($document->original_filename)
        );

        return response($file->body(), 200, [
            'Content-Type' => $document->mime_type,
            'Content-Disposition' => 'inline; filename="'.$filename.'"',
            'Cache-Control' => 'private, no-store, max-age=0',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    /** Menyetujui pendaftaran Penjual setelah seluruh pemeriksaan dicatat. */
    public function approve(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'review_checklist' => ['required', 'array'],
            'review_checklist.identity' => ['required', 'accepted'],
            'review_checklist.contact' => ['required', 'accepted'],
            'review_checklist.business' => ['required', 'accepted'],
            'review_checklist.location' => ['required', 'accepted'],
            'review_checklist.signed_document' => ['required', 'accepted'],
            'review_notes' => ['nullable', 'string', 'max:2000'],
        ]);

        $seller = DB::transaction(function () use ($request, $id, $validated) {
            $seller = User::query()
                ->where('role', 'seller')
                ->lockForUpdate()
                ->findOrFail($id);

            abort_unless(
                $seller->account_status === 'pending_approval',
                409,
                'Akun ini tidak sedang menunggu persetujuan.'
            );

            $profile = $seller->sellerProfile;
            abort_if(!$profile, 409, 'Profil usaha penjual belum tersedia.');
            abort_if(
                $profile->business_latitude === null || $profile->business_longitude === null,
                409,
                'Koordinat lokasi usaha belum tersedia.'
            );

            $document = $seller->verificationDocuments()
                ->lockForUpdate()
                ->first();

            abort_if(!$document, 409, 'Surat pernyataan penjual belum diunggah.');
            abort_unless(
                $document->status === 'pending',
                409,
                'Dokumen terbaru tidak sedang menunggu pemeriksaan.'
            );

            $document->status = 'approved';
            $document->reviewed_by = $request->user()->id;
            $document->reviewed_at = now();
            $document->review_checklist = $validated['review_checklist'];
            $document->review_notes = $validated['review_notes'] ?? null;
            $document->save();

            $seller->account_status = 'active';
            $seller->approved_at = now();
            $seller->approved_by = $request->user()->id;
            $seller->rejection_reason = null;
            $seller->save();

            return $seller;
        });

        return response()->json([
            'data' => [
                'id' => $seller->id,
                'name' => $seller->name,
                'role' => $seller->role,
                'account_status' => $seller->account_status,
                'approved_at' => $seller->approved_at,
            ],
            'message' => 'Akun Penjual berhasil disetujui.',
        ], 200);
    }

    /** Menolak pendaftaran Penjual dengan alasan yang wajib dicatat. */
    public function reject(Request $request, int $id): JsonResponse
    {
        $data = $request->validate([
            'reason' => ['required', 'string', 'min:5', 'max:1000'],
        ]);

        $seller = DB::transaction(function () use ($request, $id, $data) {
            $seller = User::query()
                ->where('role', 'seller')
                ->lockForUpdate()
                ->findOrFail($id);

            abort_unless(
                $seller->account_status === 'pending_approval',
                409,
                'Akun ini tidak sedang menunggu persetujuan.'
            );

            $document = $seller->verificationDocuments()
                ->lockForUpdate()
                ->first();

            if ($document && $document->status === 'pending') {
                $document->status = 'rejected';
                $document->reviewed_by = $request->user()->id;
                $document->reviewed_at = now();
                $document->review_notes = trim($data['reason']);
                $document->save();
            }

            $seller->account_status = 'rejected';
            $seller->rejection_reason = trim($data['reason']);
            $seller->approved_at = null;
            $seller->approved_by = null;
            $seller->save();

            return $seller;
        });

        return response()->json([
            'data' => [
                'id' => $seller->id,
                'name' => $seller->name,
                'role' => $seller->role,
                'account_status' => $seller->account_status,
                'rejection_reason' => $seller->rejection_reason,
            ],
            'message' => 'Pendaftaran Penjual berhasil ditolak.',
        ], 200);
    }
}
