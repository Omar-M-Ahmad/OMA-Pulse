# نبض | OMA Pulse

منصة عربية لمراقبة الأحداث التشغيلية واستقبالها وتحليلها في الوقت الفعلي.

## المشكلة التي يعالجها نبض

تنتج التطبيقات والخدمات أحداثاً تشغيلية كثيرة. وعندما تتوزع هذه الأحداث بين أدوات وسجلات متعددة، يصبح اكتشاف الأعطال والأنماط غير المعتادة وفهم أثرها أبطأ وأكثر صعوبة. وقد لا يلاحظ الفريق المشكلة إلا بعد تأثر المستخدمين.

## كيف يحل نبض المشكلة؟

يوحّد نبض مسار استقبال الأحداث: يرسل التطبيق الحدث إلى محرك Rust، ويتحقق المحرك من مفتاح الوصول وبنية البيانات وحجم الطلب، ثم يحفظ الحدث في ClickHouse. يشكل ذلك أساساً لمستكشف الأحداث والتحليلات الزمنية واكتشاف الحالات الشاذة والتنبيهات.

## التقنيات

- Laravel 12: منطق التطبيق والتوجيه وواجهات الخادم.
- Inertia.js + React 19 + TypeScript: واجهة تفاعلية مرتبطة مباشرة بتطبيق Laravel.
- Vite: بناء أصول الواجهة.
- Rust + Axum + Tokio: استقبال الأحداث والتحقق منها.
- PostgreSQL: قاعدة بيانات المنصة العلائقية (جاهزة للإعداد، ولم تُبنَ وحدات المنتج عليها بعد).
- Redis: التخزين المؤقت والتنسيق (موجود في بيئة التطوير، ولم تُفعّل الطوابير بعد).
- ClickHouse: تخزين الأحداث والتحليلات.
- Docker Compose: بيئة الخدمات المحلية.

## حالة المشروع

المستودع في مرحلة التأسيس التقني، وليس منتج SaaS مكتملاً بعد. يتضمن التأسيس واجهة تعريفية عربية، وتطبيق Laravel/Inertia/React، ومحرك Rust أولياً يستقبل الأحداث ويكتبها إلى ClickHouse. المصادقة وإدارة المؤسسات وعزل المستأجرين ومستكشف الأحداث والتنبيهات والتحديثات اللحظية واختبارات التحمل والأمان ما زالت ضمن خارطة الطريق.

## التشغيل المحلي

المتطلبات: PHP 8.2+، Composer 2، Node.js 22+، npm، Rust stable، Docker Compose.

1. استنسخ المستودع: git clone https://github.com/Omar-M-Ahmad/OMA-Pulse.git
2. ادخل إلى المجلد: cd OMA-Pulse
3. انسخ إعدادات Laravel: cp .env.example .env
4. أنشئ مجلدات Laravel اللازمة قبل تثبيت Composer: mkdir -p bootstrap/cache storage/framework/cache storage/framework/sessions storage/framework/views storage/logs
5. ثبّت الحزم: composer install
6. أنشئ مفتاح التطبيق: php artisan key:generate
7. ثبّت حزم الواجهة: npm install
8. شغّل الخدمات: docker compose up -d postgres redis clickhouse
9. شغّل Laravel: php artisan serve --host=0.0.0.0 --port=8000
10. شغّل Vite في نافذة أخرى: npm run dev
11. افتح http://localhost:8000

لتشغيل المحرك: من مجلد engine انسخ .env.example إلى .env ثم نفّذ cargo run.

## اختبار استقبال حدث

بعد تشغيل ClickHouse والمحرك، أرسل POST إلى http://localhost:8080/v1/events مع ترويسة Authorization: Bearer local-development-key-change-me وContent-Type: application/json، وجسم مثل:

    {
      "event_name": "checkout.completed",
      "source": "store-api",
      "occurred_at": "2026-12-23T12:00:00Z",
      "attributes": { "order_id": "ord_1001", "total": 49.9 }
    }

يعيد المحرك قبول الحدث بعد نجاح إدراجه في ClickHouse فقط. هذا المسار الأولي لا يمثل بعد نظام مفاتيح متعدد المشاريع أو ضمان تسليم دائم.

## فحوص الجودة

- PHP: composer validate ثم php artisan test.
- الواجهة: npm run lint ثم npm run typecheck ثم npm run build.
- Rust: cargo fmt ثم cargo clippy --all-targets --all-features -- -D warnings ثم cargo test.

## النشر على Render

يتطلب النشر الكامل خدمات منفصلة لتطبيق Laravel ومحرك Rust، إضافة إلى PostgreSQL وRedis وClickHouse. راجع docs/deployment-render.md. لم تُنشأ خدمات Render أو تضبط أسرارها تلقائياً. لا تستخدم تخزيناً مؤقتاً لبيانات ClickHouse التي تتطلب الاستمرارية.

## الهوية واللغة

واجهة المنتج عربية واتجاهها RTL. المصطلحات الموحدة موثقة في docs/terminology.md. اللون الأساسي أصفر ذهبي #F5C542، والأحمر للحالات الحرجة، والخلفية #0E1013. شعار OMA توقيع المطوّر وليس بديلاً عن هوية المنتج.

## خارطة الطريق

- [x] تأسيس Laravel وInertia وReact وVite.
- [x] محرك Rust أولي لاستقبال الأحداث.
- [x] مخطط ClickHouse وبيئة Docker المحلية.
- [ ] المصادقة وإدارة المؤسسات والعضويات والصلاحيات.
- [ ] مفاتيح وصول مستقلة لكل مشروع وبيئة.
- [ ] عزل المؤسسات واختبارات أمنية.
- [ ] مستكشف الأحداث والتحليلات الحقيقية.
- [ ] اكتشاف الحالات الشاذة وقواعد التنبيه.
- [ ] التحديثات اللحظية وسجل التدقيق.
- [ ] اختبارات التحمل والتعافي وقياسات أداء قابلة لإعادة الإنتاج.

التطوير على main فقط. لا تُعرض البيانات التجريبية على أنها بيانات حقيقية، ولا تُعلن ميزة مكتملة قبل تنفيذها والتحقق منها.

صُمّم وطُوّر بواسطة **Omar Ahmad — OMA**.
