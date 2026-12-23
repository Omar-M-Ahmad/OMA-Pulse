# نبض | OMA Pulse

منصة عربية لمراقبة الأحداث التشغيلية واستقبالها وتحليلها في الوقت الفعلي.

## المشكلة

تنتج التطبيقات والخدمات أحداثاً تشغيلية كثيرة. وعندما تتوزع هذه الأحداث بين أدوات وسجلات متعددة، يصبح اكتشاف الأعطال والأنماط غير المعتادة وفهم أثرها أبطأ وأكثر صعوبة.

## الحل

يوحّد نبض مسار استقبال الأحداث من التطبيقات والخدمات، ويتحقق من بنيتها ومصدرها، ثم يجهزها للتخزين والتحليل. يهدف المنتج إلى توفير مستكشف أحداث موحد، وتحليلات زمنية، واكتشاف الحالات الشاذة، وتنبيهات قابلة للتخصيص.

## التقنيات

- Laravel 12: منطق التطبيق والواجهات الخلفية.
- Inertia.js وReact 19 وTypeScript: واجهة تفاعلية عربية باتجاه RTL.
- Vite: بناء أصول الواجهة.
- Rust وAxum وTokio: محرك استقبال الأحداث.
- PostgreSQL: البيانات العلائقية.
- Redis: التخزين المؤقت والتنسيق.
- ClickHouse: تخزين الأحداث والتحليلات.

## حالة التنفيذ

المشروع في مرحلة التأسيس. يتضمن المستودع واجهة تعريفية، ومعاينة لوحة مراقبة ببيانات توضيحية ثابتة، وتطبيق Laravel/Inertia/React، ومحرك Rust أولياً، ومخطط ClickHouse محلياً.

**تنبيه:** صفحة `/dashboard` تعرض أرقاماً وأحداثاً افتراضية لأغراض العرض فقط. لا تتصل هذه البيانات بمحرك Rust أو ClickHouse، ولا تمثل مستخدمين أو أحداثاً حقيقية. كما أن إدارة الحسابات والمؤسسات والتنبيهات والتحليلات الحية لم تكتمل بعد.

## تشغيل محلي

المتطلبات: PHP 8.2+، Composer 2، Node.js 22+، npm، Rust stable، Docker Compose.

1. استنسخ المستودع:
   `git clone https://github.com/Omar-M-Ahmad/OMA-Pulse.git`
2. ادخل المجلد:
   `cd OMA-Pulse`
3. انسخ إعدادات Laravel:
   `cp .env.example .env`
4. جهز مجلدات Laravel:
   `mkdir -p bootstrap/cache storage/framework/cache storage/framework/sessions storage/framework/views storage/logs`
5. ثبّت اعتماديات PHP:
   `composer install`
6. أنشئ مفتاح التطبيق:
   `php artisan key:generate`
7. ثبّت اعتماديات الواجهة:
   `npm install`
8. شغّل الخدمات المحلية:
   `docker compose up -d postgres redis clickhouse`
9. شغّل Laravel:
   `php artisan serve --host=0.0.0.0 --port=8000`
10. شغّل Vite في نافذة أخرى:
    `npm run dev`
11. افتح `http://localhost:8000`، ثم افتح `http://localhost:8000/dashboard` لمعاينة لوحة المراقبة.

لتشغيل محرك Rust، انسخ `engine/.env.example` إلى `engine/.env`، ثم نفّذ `cargo run` من مجلد `engine` بعد تشغيل ClickHouse.

## معاينة لوحة المراقبة

- الصفحة الرئيسية: `/`
- لوحة المراقبة التجريبية: `/dashboard`
- تتضمن بطاقات مؤشرات، ومخطط حركة أحداث، وتنبيهات، ومصادر بيانات، وجدول أحداث قابل للبحث والتصفية.
- جميع الأرقام ثابتة وموسومة بوضوح بأنها تجريبية.

## الاختبارات

- الواجهة: `npm run lint`، `npm run typecheck`، `npm run build`.
- Laravel: `composer validate`، `php artisan test`.
- Rust: `cargo fmt --all`، `cargo clippy --all-targets --all-features -- -D warnings`، `cargo test`.

## النشر

راجع [دليل النشر على Render](docs/deployment-render.md). يحتوي المستودع على `render.yaml` لمعاينة واجهة بخدمة ويب مجانية واحدة، مرتبطة بالفرع `main`. لا تُنشأ قواعد بيانات مستضافة ضمن هذه المعاينة. لا تعتبرها نظاماً إنتاجياً أو مسار استقبال أحداث فعلياً.

## المصطلحات

راجع [دليل المصطلحات العربية](docs/terminology.md) للحفاظ على اتساق النصوص والمفاهيم داخل المنتج.

راجع [عقد واجهة استقبال الأحداث](docs/api/event-ingestion.md) لمعرفة بنية الطلبات والمصادقة والاستجابات والأخطاء المدعومة حالياً.

صُمّم وطُوّر بواسطة **Omar Ahmad — OMA**.
