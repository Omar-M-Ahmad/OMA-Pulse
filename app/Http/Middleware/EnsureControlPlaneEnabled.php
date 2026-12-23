<?php
namespace App\Http\Middleware;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;
class EnsureControlPlaneEnabled {
    public function handle(Request $request, Closure $next): Response {
        if (! config('pulse.control_plane_enabled')) {
            return response()->json([
                'error' => 'control_plane_unavailable',
                'message' => 'طبقة الحسابات تحتاج إلى قاعدة بيانات دائمة. فعّلها بعد إعداد PostgreSQL.',
            ], 503);
        }
        return $next($request);
    }
}
