<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="theme-color" content="#0E1013">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <meta name="description" content="نبض — منصة عربية لمراقبة الأحداث وتحليلها في الوقت الفعلي.">
    <title inertia>{{ config('app.name', 'نبض') }}</title>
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
