# نبض | OMA Pulse

منصة عربية لاستقبال الأحداث التشغيلية والتحقق منها وتخزينها وتقييم قواعد التنبيه.

## ما يعمل في دورة الحدث

1. ينشئ المستخدم مشروعاً ويحصل على مفتاح API يظهر مرة واحدة.
2. يرسل الخادم الخاص بالعميل الحدث إلى `POST /api/ingest/v1/events`.
3. يمر الطلب عبر Nginx مباشرة إلى محرك Rust/Axum الداخلي، دون تنفيذ Laravel في مسار كل حدث.
4. يتحقق Rust من SHA-256 لمفتاح المشروع ومن أنه نشط ويتبع مشروعاً حقيقياً.
5. يُحفظ الحدث في PostgreSQL مع المؤسسة والمشروع.
6. تُقيّم قواعد المشروع النشطة المطابقة للحدث داخل معاملة قاعدة البيانات.
7. تُنشأ حادثة تنبيه واحدة لكل قاعدة ونافذة UTC عند تحقق الحد.
8. تظهر الأحداث والحوادث في لوحة التحكم، ويتم تحديثها كل 15 ثانية.

تظل بيانات المشاريع والأحداث التجريبية منفصلة عن بيانات الأحداث الحقيقية.

## التقنيات

- Laravel 13: الحسابات، المشاريع، واجهات الإدارة وقراءة الأحداث.
- Inertia.js وReact 19 وTypeScript: واجهة عربية RTL.
- Rust وAxum وTokio وSQLx: استقبال الأحداث والتحقق من المفاتيح وتقييم قواعد التنبيه.
- PostgreSQL على Neon: المصدر الدائم للحسابات والأحداث والحوادث.
- Redis وClickHouse: خيارات محلية/مستقبلية للتوسع والتحليلات؛ لا تدخل في مسار الحدث المنشور حالياً.

## تشغيل محلي

المتطلبات: PHP 8.3+، Composer 2، Node.js 22+، npm، Rust 1.85+، Docker Compose.

1. استنسخ المستودع:
   `git clone https://github.com/Omar-M-Ahmad/OMA-Pulse.git`
2. ادخل المجلد:
   `cd OMA-Pulse`
3. انسخ إعدادات Laravel:
   `cp .env.example .env`
4. جهز مجلدات Laravel:
   `mkdir -p bootstrap/cache storage/framework/cache storage/framework/sessions storage/framework/views storage/logs`
5. ثبّت اعتماديات PHP والواجهة:
   `composer install && npm install`
6. أنشئ مفتاح التطبيق:
   `php artisan key:generate`
7. شغّل PostgreSQL ومحرك Rust:
   `docker compose up -d postgres engine`
8. تأكد أن `.env` يحتوي:
   `DB_URL=postgresql://pulse:local-pulse-password@127.0.0.1:5432/pulse`
   و
   `PULSE_ENGINE_URL=http://127.0.0.1:8081`
9. نفّذ ترحيلات قاعدة البيانات:
   `php artisan migrate`
10. شغّل Laravel:
    `php artisan serve --host=0.0.0.0 --port=8000`
11. شغّل Vite في نافذة أخرى:
    `npm run dev`
12. افتح `http://localhost:8000`.

يجب تشغيل Laravel migrations قبل إرسال أول حدث حتى تكون جداول `events` و`alert_incidents` موجودة. Docker Compose يشغّل محرك Rust على المنفذ المحلي 8081، بينما يمرر Nginx مسار الاستقبال مباشرة إلى Rust، وتبقى Laravel واجهة الإدارة والقراءة.

## تكامل تطبيق عميل

- أنشئ مشروعاً من `/app/projects`.
- انسخ مفتاح API الكامل فور إنشائه وخزّنه في متغير بيئة على خادم تطبيقك.
- أرسل الأحداث إلى `POST /api/ingest/v1/events` مع `Authorization: Bearer <project-key>`.
- استخدم `Idempotency-Key` ثابتاً عند إعادة محاولة الطلب نفسه.
- راجع [عقد استقبال الأحداث](docs/api/event-ingestion.md) للأمثلة والاستجابات.

لا تضع مفاتيح المشاريع في كود المتصفح أو في المستودع.

## الاختبارات

- الواجهة: `npm run lint`، `npm run typecheck`، `npm run build`.
- Laravel: `composer validate`، `php artisan test`.
- Rust: `cargo fmt --all`، `cargo clippy --all-targets --all-features -- -D warnings`، `cargo test`.

## النشر

راجع [دليل Render](docs/deployment-render.md). خدمة المعاينة تستخدم خطة Render Free وقاعدة Neon Free، وتشغل Laravel وRust داخل الحاوية نفسها دون إنشاء موارد مدفوعة جديدة.

## حدود النسخة الحالية

- PostgreSQL هو مخزن الأحداث الفعلي؛ ClickHouse غير متصل بمسار الأحداث المنشور.
- التنبيهات حوادث داخل التطبيق، ولا يوجد إرسال بريد أو Slack أو Webhook.
- نوافذ التنبيه ثابتة ومحاذاة إلى UTC.
- حد الطلبات الحالي على Nginx حسب IP، وليس موزعاً حسب API key.
- تحديث اللوحة polling كل 15 ثانية، وليس WebSocket.
- خطط Free للمعاينة والاختبار وليست ضماناً لتوافر أو سعة تجارية.

راجع `docs/architecture.md` و`docs/security.md` للتفاصيل الهندسية والأمنية.

صُمّم وطُوّر بواسطة **Omar Ahmad — OMA**.
