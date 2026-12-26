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
- PostgreSQL على Neon: الحسابات ومساحات العمل والمشاريع ومفاتيح API والجلسات وقواعد التنبيه.
- Redis: التخزين المؤقت والتنسيق (غير منشور حالياً).
- ClickHouse: تخزين الأحداث والتحليلات (غير منشور حالياً).

## حالة التنفيذ

يتضمن المستودع واجهة تعريفية، ومساحة تجربة تفاعلية محلية، ومحرك Rust أولياً، ومخطط ClickHouse، وطبقة تحكم خادمية للحسابات ومساحات العمل والمشاريع ومفاتيح API وقواعد التنبيه. PostgreSQL متصل على Neon Free، وتُخزّن جلسات المستخدمين في قاعدة البيانات.

**حدود النسخة الحالية:** مساحة التجربة المحلية تستخدم \`/demo\` و\`localStorage\` وبيانات توضيحية؛ أما \`/dashboard\` فيحوّل المستخدم إلى مساحة التطبيق بعد تسجيل الدخول. استقبال الأحداث متعدد المشاريع وربط مفاتيح المشاريع بمحرك Rust وتقييم قواعد التنبيه وإرسال الإشعارات لم تكتمل بعد.

## تشغيل محلي

المتطلبات: PHP 8.2+، Composer 2، Node.js 22+، npm، Rust stable، Docker Compose.

1. استنسخ المستودع: \`git clone https://github.com/Omar-M-Ahmad/OMA-Pulse.git\`
2. ادخل المجلد: \`cd OMA-Pulse\`
3. انسخ إعدادات Laravel: \`cp .env.example .env\`
4. جهز مجلدات Laravel: \`mkdir -p bootstrap/cache storage/framework/cache storage/framework/sessions storage/framework/views storage/logs\`
5. ثبّت اعتماديات PHP: \`composer install\`
6. أنشئ مفتاح التطبيق: \`php artisan key:generate\`
7. ثبّت اعتماديات الواجهة: \`npm install\`
8. شغّل الخدمات المحلية: \`docker compose up -d postgres redis clickhouse\`
9. نفّذ ترحيلات قاعدة البيانات: \`php artisan migrate\`
10. شغّل Laravel: \`php artisan serve --host=0.0.0.0 --port=8000\`
11. شغّل Vite في نافذة أخرى: \`npm run dev\`
12. افتح \`http://localhost:8000\` ثم \`/demo\` للمعاينة.

## واجهات API الخادمية

تستخدم \`/api/*\` جلسة Laravel وCSRF، وليست مفاتيح API للمطورين. راجع \`docs/architecture/control-plane.md\` للمسارات ونموذج الأمان.

لتشغيل محرك Rust، انسخ \`engine/.env.example\` إلى \`engine/.env\`، ثم نفّذ \`cargo run\` من مجلد \`engine\` بعد تشغيل ClickHouse.

## الاختبارات

- الواجهة: \`npm run lint\`، \`npm run typecheck\`، \`npm run build\`.
- Laravel: \`composer validate\`، \`php artisan test\`.
- Rust: \`cargo fmt --all\`، \`cargo clippy --all-targets --all-features -- -D warnings\`، \`cargo test\`.

## النشر

راجع \`docs/deployment-render.md\`. معاينة Render تستخدم خطة Free مع PostgreSQL دائم على Neon Free. سر الاتصال يضاف إلى Render كمتغير \`DB_URL\` ولا يُحفظ في Git. حدود الخطة المجانية لا تمثل ضماناً لتوفر إنتاجي أو سعة تجارية.

## المصطلحات

راجع \`docs/terminology.md\` للحفاظ على اتساق النصوص والمفاهيم داخل المنتج.
راجع \`docs/api/event-ingestion.md\` لمعرفة عقد محرك Rust الحالي.

صُمّم وطُوّر بواسطة **Omar Ahmad — OMA**.
