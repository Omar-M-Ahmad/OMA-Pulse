# النشر على Render

## الخدمة الحالية

- Repository: https://github.com/Omar-M-Ahmad/OMA-Pulse
- Branch: `main` فقط.
- خدمة واحدة Docker على Render Free في Frankfurt.
- Health check: `/up`.
- النشر التلقائي عند كل commit على `main`.
- Dockerfile يبني Laravel وواجهة React ومحرك Rust وNginx؛ يستقبل Nginx على المنفذ العام، ويمرر ingestion مباشرة إلى Rust على `127.0.0.1:8081`، بينما يمرر بقية المسارات إلى PHP-FPM/Laravel على `127.0.0.1:9000`.
- لا تُنشأ خدمة Render إضافية أو قاعدة بيانات مدفوعة.

## متغيرات البيئة

- `APP_KEY_B64`: مولّد بواسطة Render.
- `APP_ENV=production` و`APP_DEBUG=false`.
- `DB_CONNECTION=pgsql`.
- `DB_URL`: pooled Neon connection string مع SSL؛ سر لا يُحفظ في Git.
- `SESSION_DRIVER=database`.
- `PULSE_CONTROL_PLANE_ENABLED=true`.
- `PULSE_ENGINE_URL=http://127.0.0.1:8081`.
- `RUST_LOG=info`.
- `MAX_EVENT_BYTES=65536`.

Docker entrypoint ينفذ migrations وDemoAccountSeeder قبل تشغيل Rust وPHP-FPM. إعداد PHP-FPM يمرر متغيرات البيئة للتطبيق ويحدد عدد العمال لتناسب موارد الخطة المجانية. محرك Rust يستخدم نفس DB_URL ويعطل statement cache للتوافق مع Neon PgBouncer.

## مخزن الأحداث

PostgreSQL على Neon Free هو مخزن الأحداث الفعلي في هذه النسخة. لم يتم إنشاء ClickHouse أو Redis مستضافين، ولم تتم إضافة أي موارد مدفوعة. ClickHouse يبقى خياراً محلياً/مستقبلياً عند الحاجة إلى تحليلات كثيفة وبعد قياس الاستهلاك.

## حدود الخطة المجانية

- Render Free يوقف الخدمة بعد 15 دقيقة من عدم النشاط؛ قد يتأخر أول طلب.
- نظام ملفات Render مؤقت.
- Neon Free له حدود compute/storage/network وقد يتوقف compute تلقائياً عند الخمول.
- هذه البنية للمعاينة والاختبارات المبكرة، وليست ضمان توافر أو سعة تجارية.

## المسارات

- الصفحة العامة: `/`.
- تسجيل الدخول: `/login`.
- التطبيق: `/app`.
- المشاريع: `/app/projects`.
- الأحداث: `/app/events`.
- التنبيهات: `/app/alerts`.
- إعدادات: `/app/settings`.
- استقبال الأحداث: `POST /api/ingest/v1/events`.

## التحقق بعد النشر

1. تحقق من `/up`، ثم `/api/ingest/readyz` للتأكد من أن محرك Rust يصل إلى PostgreSQL.
2. سجل الدخول بحساب غير تجريبي.
3. أنشئ مشروعاً واحفظ API key.
4. أرسل حدثاً عبر endpoint باستخدام Bearer key.
5. تحقق من ظهوره في `/app/events` وعدادات `/app`.
6. أنشئ قاعدة تنبيه لاسم الحدث نفسه وحدد threshold=1.
7. أرسل حدثاً جديداً بعد إنشاء القاعدة، ثم تحقق من ظهور incident في `/app/alerts`.

لا تختبر ingestion باستخدام حساب العرض؛ مشاريع المحاكاة ومفاتيحها غير صالحة لاستقبال الأحداث الحقيقية.
