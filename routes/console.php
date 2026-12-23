<?php

use Illuminate\Support\Facades\Artisan;

Artisan::command('pulse:about', function (): void {
    $this->info('نبض — منصة مراقبة الأحداث وتحليلها في الوقت الفعلي.');
})->purpose('عرض معلومات مشروع نبض');
