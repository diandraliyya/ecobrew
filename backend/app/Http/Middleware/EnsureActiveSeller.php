<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureActiveSeller
{
    /**
     * Hanya Penjual aktif yang boleh
     * mengakses fitur pengelolaan listing.
     */
    public function handle(
        Request $request,
        Closure $next
    ): Response {
        $user = $request->user();

        if (
            !$user ||
            $user->role !== 'seller' ||
            $user->account_status !== 'active'
        ) {
            abort(
                403,
                'Fitur ini hanya tersedia untuk akun Penjual yang sudah disetujui Admin.'
            );
        }

        return $next($request);
    }
}
