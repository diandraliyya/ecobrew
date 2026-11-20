<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AdminSellerApprovalController extends Controller
{
    /**
     * Menyetujui pendaftaran Penjual.
     */
    public function approve(
        Request $request,
        int $id
    ): JsonResponse {
        $seller = DB::transaction(function () use ($request, $id) {

            $seller = User::query()
                ->lockForUpdate()
                ->findOrFail($id);

            // Pastikan akun memang milik Penjual
            abort_unless(
                $seller->role === 'seller',
                404,
                'Akun Penjual tidak ditemukan.'
            );

            // Hanya akun pending yang dapat disetujui
            abort_unless(
                $seller->account_status === 'pending_approval',
                409,
                'Akun ini tidak sedang menunggu persetujuan.'
            );

            // Catat persetujuan Admin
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

    /**
     * Menolak pendaftaran Penjual.
     */
    public function reject(
        Request $request,
        int $id
    ): JsonResponse {
        // Alasan penolakan wajib diberikan Admin
        $data = $request->validate([
            'reason' => [
                'required',
                'string',
                'max:1000',
            ],
        ]);

        $seller = DB::transaction(function () use ($id, $data) {

            $seller = User::query()
                ->lockForUpdate()
                ->findOrFail($id);

            abort_unless(
                $seller->role === 'seller',
                404,
                'Akun Penjual tidak ditemukan.'
            );

            abort_unless(
                $seller->account_status === 'pending_approval',
                409,
                'Akun ini tidak sedang menunggu persetujuan.'
            );

            // Simpan status dan alasan penolakan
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
