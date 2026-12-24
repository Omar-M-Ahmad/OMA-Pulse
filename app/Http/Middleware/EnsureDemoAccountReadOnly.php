<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureDemoAccountReadOnly
{
    public function handle(Request $request, Closure $next): Response
    {
        $demoEmail = config('pulse.demo_account.email');
        $isDemoAccount = $request->user()?->email === $demoEmail;
        $isLogout = $request->isMethod('POST') && $request->is('api/logout');

        if ($isDemoAccount && ! $isLogout && ! in_array($request->method(), ['GET', 'HEAD', 'OPTIONS'], true)) {
            return response()->json([
                'message' => 'حساب العرض للقراءة فقط. أنشئ حسابك الخاص لإضافة المشاريع أو تعديل البيانات.',
            ], 403);
        }

        return $next($request);
    }
}
