<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureAdmin
{
    /**
     * Hanya Admin aktif yang boleh mengakses fitur Admin.
     */
    public function handle(
        Request $request,
        Closure $next
    ): Response {
        $user = $request->user();

        if (
            !$user ||
            $user->role !== 'admin' ||
            $user->account_status !== 'active'
        ) {
            abort(403, 'Akses hanya untuk Admin EcoBrew.');
        }

        return $next($request);
    }
}
