<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="theme-color" content="#0E1013">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <meta name="description" content="نبض — منصة عربية لاستقبال الأحداث التشغيلية من تطبيقاتك وتخزينها ومراقبتها وتقييم قواعد التنبيه.">
    <meta name="application-name" content="نبض — OMA Pulse">
    <meta name="author" content="OMA">
    <meta property="og:type" content="website">
    <meta property="og:locale" content="ar_AR">
    <meta property="og:site_name" content="نبض — OMA Pulse">
    <meta property="og:title" content="نبض — منصة مراقبة الأحداث التشغيلية">
    <meta property="og:description" content="استقبل الأحداث من خوادمك، اعرضها في لوحة واحدة، وقيّم قواعد التنبيه لاكتشاف ارتفاع الأخطاء.">
    <meta property="og:url" content="{{ url()->current() }}">
    <meta name="twitter:card" content="summary">
    @if(request()->path() === '/')
        <link rel="canonical" href="{{ url('/') }}">
    @endif
    <link rel="icon" type="image/svg+xml" href="/favicon.svg">
    <link rel="alternate icon" href="/favicon.svg">
    <link rel="apple-touch-icon" href="/favicon.svg">
    <title inertia>{{ config('app.name', 'نبض — OMA Pulse') }}</title>
    @unless(app()->environment('testing'))
        @viteReactRefresh
        @vite(['resources/js/app.tsx', 'resources/css/app.css'])
    @endunless
    @inertiaHead
</head>
<body>
    @inertia
</body>
</html>
