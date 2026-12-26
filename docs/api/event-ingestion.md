# استقبال الأحداث الحقيقية — API v1

**المسار العام:** `POST /api/ingest/v1/events`  
**المعالجة المنشورة:** Nginx edge → Rust/Axum → PostgreSQL (مسار Laravel proxy متاح للتشغيل المحلي فقط)  
**النطاق:** Server-to-server؛ لا ترسل مفاتيح المشروع من متصفح المستخدم.

## المصادقة

أرسل مفتاح API الذي أنشأه المشروع في صفحة المشاريع:

```http
Authorization: Bearer pulse_live_<project-secret>
Content-Type: application/json
Idempotency-Key: <unique-request-id>
```

- يخزن التطبيق SHA-256 للمفتاح فقط، ولا يخزن قيمته الصريحة.
- يتحقق Rust من البصمة في `project_api_keys`، ويرفض المفتاح الملغى أو التابع لمشروع محاكاة.
- تدوير المفتاح يبطل المفتاح السابق فوراً.
- لا تضع المفتاح في الواجهة الأمامية أو المستودع أو سجلات التطبيق.

## جسم الطلب

```json
{
  "event_name": "payment.failed",
  "source": "checkout-api",
  "severity": "error",
  "occurred_at": "2026-12-26T10:30:00Z",
  "attributes": {
    "order_id": "ord_123",
    "message": "Payment gateway timeout",
    "provider": "example-payments"
  }
}
```

| الحقل | النوع | القواعد |
|---|---|---|
| `event_name` | string | مطلوب، 1–160 بايت |
| `source` | string | مطلوب، 1–120 بايت |
| `severity` | string | `info` أو `warning` أو `error` أو `critical`؛ الافتراضي `info` |
| `occurred_at` | RFC 3339 | مطلوب، مع منطقة زمنية واضحة |
| `attributes` | object | اختياري؛ الافتراضي كائن فارغ |

الحد الأقصى الافتراضي لحجم الطلب 65,536 بايت. الحد المطبق على Nginx هو 120 طلباً في الدقيقة لكل عنوان IP، إضافة إلى حد حجم جسم الطلب في Rust.

## الاستجابة

عند الحفظ الناجح يعيد المحرك `202 Accepted`:

```json
{
  "accepted": true,
  "duplicate": false,
  "event_id": "9f2c6d4c-12a5-4db5-9c76-04c6425e6e1a",
  "received_at": "2026-12-26T10:30:01Z",
  "triggered_alerts": 1
}
```

عند إرسال `Idempotency-Key` نفسه للمشروع نفسه، يعاد معرف الحدث السابق مع `duplicate: true` ولا يُعاد تقييم التنبيهات. احتفظ بالمفتاح نفسه عند إعادة المحاولة بعد timeout.

## دورة الحدث

1. يمر الطلب عبر Nginx مباشرة إلى محرك Rust الداخلي؛ لا يمر كل حدث عبر Laravel في النشر.
2. يحسب Rust SHA-256 للمفتاح ويتحقق من صلاحيته وملكية المشروع.
3. يحفظ الحدث في جدول `events` داخل PostgreSQL.
4. ضمن المعاملة نفسها، يقيّم قواعد التنبيه النشطة المطابقة لاسم الحدث.
5. عند تجاوز الحد داخل نافذة زمنية ثابتة UTC، ينشئ حادثة واحدة لكل قاعدة ونافذة.
6. يعيد `202` بعد نجاح حفظ الحدث وتقييم القواعد معاً.
7. تظهر الأحداث والحوادث في لوحة التحكم، وتُحدّث الواجهة تلقائياً كل 15 ثانية.

لا يعاد نجاح إذا فشل الحفظ أو تقييم التنبيه؛ أعد المحاولة باستخدام Idempotency-Key نفسه.

## فحص جاهزية المحرك

يمكن فحص اتصال محرك Rust بقاعدة البيانات عبر `GET /api/ingest/readyz`. يعيد `200` عندما ينجح استعلام PostgreSQL، و`503` عندما يتعذر الاتصال. لا يعرض بيانات اعتماد أو معلومات مشروع.

## رموز الأخطاء

| HTTP | الرمز | المعنى |
|---|---|---|
| `400` | `invalid_idempotency_key` | مفتاح تكرار فارغ أو أطول من 128 حرفاً |
| `401` | `unauthorized` | مفتاح مشروع غير صالح أو ملغى |
| `413` | — | تجاوز حجم الطلب |
| `429` | — | تجاوز حد الطلبات حسب عنوان IP |
| `422` | `invalid_event` | بيانات الحدث غير صالحة |
| `503` | `database_unavailable` / `persistence_failed` | تعذر التحقق أو التخزين |

## مثال curl

```bash
curl --fail-with-body \
  --request POST \
  --url "https://oma-pulse-preview-mcem.onrender.com/api/ingest/v1/events" \
  --header "Authorization: Bearer ${PULSE_PROJECT_API_KEY}" \
  --header "Idempotency-Key: checkout-ord-123-payment-failed" \
  --header "Content-Type: application/json" \
  --data '{
    "event_name": "payment.failed",
    "source": "checkout-api",
    "severity": "error",
    "occurred_at": "2026-12-26T10:30:00Z",
    "attributes": {"order_id": "ord_123", "message": "Payment gateway timeout"}
  }'
```

## مثال Node.js

```js
const response = await fetch(
  "https://oma-pulse-preview-mcem.onrender.com/api/ingest/v1/events",
  {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.PULSE_PROJECT_API_KEY}`,
      "Content-Type": "application/json",
      "Idempotency-Key": crypto.randomUUID(),
    },
    body: JSON.stringify({
      event_name: "user.signed_in",
      source: "identity-api",
      severity: "info",
      occurred_at: new Date().toISOString(),
      attributes: { method: "password" },
    }),
  },
);

if (!response.ok) throw new Error(`Pulse ingestion failed: ${response.status}`);
const result = await response.json();
```

استخدم المفتاح من متغير بيئة في الخادم، ولا تطبع الترويسات أو الأسرار في السجلات.

## حدود النسخة المنشورة

- PostgreSQL هو مخزن الأحداث الفعلي حالياً، لتجنب إضافة خدمة مدفوعة.
- ClickHouse موجود في البنية المحلية كخيار تحليلي مستقبلي، وليس ضمن مسار التخزين المنشور.
- التنبيهات الحالية حوادث داخل التطبيق؛ البريد وSlack وWebhooks لم تُربط بعد.
- نوافذ التنبيه ثابتة ومحاذاة إلى UTC، وليست sliding windows.
- تحديد المعدل حالياً حسب IP على Laravel، وليس موزعاً حسب مفتاح المشروع.
- لا توجد طوابير دائمة لإعادة المحاولة أو تسليم خارجي للإشعارات.
