export const terminology = {
  product: "نبض",
  dashboard: "لوحة المراقبة",
  events: "الأحداث",
  ingestion: "استقبال الأحداث",
  processing: "معالجة الأحداث",
  realTime: "في الوقت الفعلي",
  anomalyDetection: "اكتشاف الحالات الشاذة",
  alerts: "التنبيهات",
  eventExplorer: "مستكشف الأحداث",
  throughput: "معدل المعالجة",
  latency: "زمن الاستجابة",
  apiKey: "مفتاح واجهة برمجة التطبيقات",
  environment: "بيئة التشغيل",
  auditLog: "سجل التدقيق",
  retry: "إعادة المحاولة",
  projects: "المشاريع",
  settings: "الإعدادات",
  status: "الحالة",
  healthy: "يعمل بصورة طبيعية",
  degraded: "أداء متراجع",
  disconnected: "غير متصل",
  illustrativeData: "بيانات توضيحية"
} as const;

export type TerminologyKey = keyof typeof terminology;