<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\Rule;

class AdminUserController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'q' => ['nullable', 'string', 'max:255'],
            'role' => ['nullable', Rule::in(['buyer', 'seller'])],
            'page' => ['nullable', 'integer', 'min:1'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $query = User::query()
            ->whereIn('role', ['buyer', 'seller']);

        if (!empty($validated['q'])) {
            $keyword = $validated['q'];

            $query->where(function ($q) use ($keyword) {
                $q->where('name', 'ilike', "%{$keyword}%")
                  ->orWhere('email', 'ilike', "%{$keyword}%");
            });
        }

        if (!empty($validated['role'])) {
            $query->where('role', $validated['role']);
        }

        $users = $query
            ->select([
                'id', 'name', 'email', 'phone',
                'role', 'account_status', 'created_at',
            ])
            ->latest()
            ->paginate($validated['per_page'] ?? 10);

        return response()->json([
            'data' => $users->items(),
            'meta' => [
                'current_page' => $users->currentPage(),
                'last_page' => $users->lastPage(),
                'per_page' => $users->perPage(),
                'total' => $users->total(),
            ],
        ]);
    }

    public function show(int $id): JsonResponse
    {
        $user = User::query()
            ->whereIn('role', ['buyer', 'seller'])
            ->findOrFail($id);

        $data = $user->only([
            'id',
            'name',
            'email',
            'phone',
            'address',
            'role',
            'account_status',
            'rejection_reason',
            'created_at',
            'approved_at',
        ]);

        $data['seller_profile'] = null;

        if (
            $user->role === 'seller' &&
            Schema::hasTable('seller_profiles')
        ) {
            $profile = DB::table('seller_profiles')
                ->where('user_id', $user->id)
                ->first();

            if ($profile) {
                $data['seller_profile'] = [
                    'business_name' => $profile->business_name ?? null,
                    'business_address' => $profile->business_address ?? null,
                ];
            }
        }

        return response()->json([
            'data' => $data,
        ]);
    }

    public function updateStatus(
        Request $request,
        int $id
    ): JsonResponse {
        $validated = $request->validate([
            'account_status' => [
                'required',
                Rule::in(['active', 'disabled']),
            ],
        ]);

        $user = DB::transaction(function () use ($id, $validated) {
            $user = User::query()
                ->lockForUpdate()
                ->findOrFail($id);

            abort_unless(
                in_array($user->role, ['buyer', 'seller'], true),
                403,
                'Status akun ini tidak dapat diubah.'
            );

            abort_unless(
                in_array($user->account_status, ['active', 'disabled'], true),
                409,
                'Status akun ini tidak dapat diubah langsung.'
            );

            $user->account_status = $validated['account_status'];
            $user->save();

            return $user;
        });

        return response()->json([
            'data' => $user->only([
                'id', 'name', 'role', 'account_status',
            ]),
            'message' => 'Status pengguna berhasil diperbarui.',
        ]);
    }
}