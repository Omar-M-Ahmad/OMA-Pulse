# النشر على Render

يتطلب النشر الكامل خدمات منفصلة:

| الخدمة | إعداد Render |
|---|---|
| Laravel | Web Service، Docker، جذر المستودع |
| Rust Engine | Web Service، Docker، Root Directory = engine |
| PostgreSQL | Managed Database |
| Redis | خدمة مُدارة عند الحاجة |
| ClickHouse | خدمة مُدارة أو مستضافة مستقلاً |

## Laravel

اربط المستودع واختر main، ثم Dockerfile في الجذر. أضف APP_KEY وبيانات PostgreSQL ومتغيرات الإنتاج، واجعل APP_DEBUG=false. استخدم /up لفحص صحة التطبيق.

## محرك Rust

أنشئ Web Service من المستودع نفسه واضبط Root Directory على engine. استخدم Dockerfile داخل مجلد المحرك، وأضف INGESTION_API_KEY عشوائياً وسرياً وCLICKHOUSE_URL وCLICKHOUSE_DATABASE.

لا تستخدم قرصاً مؤقتاً لبيانات ClickHouse التي تتطلب الاستمرارية. فعّل النسخ الاحتياطية، ولا تجعل منافذ قواعد البيانات متاحة للعامة دون ضوابط شبكة ومصادقة.

هذه وثيقة إعداد وليست دليلاً على نشر خدمات Render؛ لم تُنشأ موارد أو أسرار نشر تلقائياً.
