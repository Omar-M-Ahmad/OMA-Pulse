export type DemoEvent = {
  id: string;
  name: string;
  source: string;
  environment: string;
  status: 'نجح' | 'تحذير' | 'فشل';
  latency: number;
  time: string;
};

export const demoMetrics = [
  { label: 'الأحداث المستقبلة', value: '128,430', change: '+12.8%', note: 'مقارنة بالفترة السابقة', tone: 'yellow' as const, points: '0,28 12,24 24,26 36,16 48,19 60,11 72,14 84,5 96,8' },
  { label: 'معدل النجاح', value: '98.72%', change: '+0.6%', note: 'من إجمالي الأحداث', tone: 'green' as const, points: '0,22 12,20 24,21 36,14 48,16 60,10 72,12 84,6 96,4' },
  { label: 'متوسط زمن الاستجابة', value: '42 ms', change: '-8.3%', note: 'زمن المعالجة الوسيط', tone: 'blue' as const, points: '0,7 12,12 24,10 36,18 48,15 60,22 72,17 84,24 96,20' },
  { label: 'التنبيهات النشطة', value: '03', change: 'تنبيهان جديدان', note: 'تحتاج إلى مراجعة', tone: 'red' as const, points: '0,24 12,18 24,22 36,8 48,14 60,5 72,12 84,7 96,2' },
];

export const demoEvents: DemoEvent[] = [
  { id: 'evt_8f2a91', name: 'checkout.completed', source: 'store-api', environment: 'الإنتاج', status: 'نجح', latency: 38, time: 'منذ 12 ثانية' },
  { id: 'evt_8f2a90', name: 'user.session.created', source: 'identity-service', environment: 'الإنتاج', status: 'نجح', latency: 24, time: 'منذ 28 ثانية' },
  { id: 'evt_8f2a8f', name: 'payment.authorization.failed', source: 'payment-gateway', environment: 'الإنتاج', status: 'تحذير', latency: 184, time: 'منذ دقيقة' },
  { id: 'evt_8f2a8e', name: 'inventory.stock.updated', source: 'inventory-worker', environment: 'الإنتاج', status: 'نجح', latency: 31, time: 'منذ دقيقتين' },
  { id: 'evt_8f2a8d', name: 'auth.login.failed', source: 'identity-service', environment: 'الإنتاج', status: 'فشل', latency: 12, time: 'منذ 3 دقائق' },
  { id: 'evt_8f2a8c', name: 'order.created', source: 'store-api', environment: 'الاختبار', status: 'نجح', latency: 46, time: 'منذ 4 دقائق' },
  { id: 'evt_8f2a8b', name: 'notification.email.queued', source: 'notification-worker', environment: 'الإنتاج', status: 'نجح', latency: 19, time: 'منذ 5 دقائق' },
];

export const trafficSeries = {
  'ساعة': [18, 22, 19, 27, 24, 32, 29, 38, 35, 43, 39, 48],
  '24 ساعة': [22, 18, 25, 31, 27, 35, 32, 41, 37, 46, 42, 53],
  '7 أيام': [14, 20, 17, 26, 23, 34, 30, 39, 36, 45, 42, 58],
};

export const demoAlerts = [
  { level: 'critical' as const, title: 'ارتفاع محاولات تسجيل الدخول الفاشلة', source: 'identity-service', detail: 'تجاوز المعدل المعتاد بنسبة 34%', time: 'منذ 4 دقائق' },
  { level: 'warning' as const, title: 'تراجع أداء بوابة الدفع', source: 'payment-gateway', detail: 'متوسط الاستجابة أعلى من الحد المحدد', time: 'منذ 11 دقيقة' },
  { level: 'warning' as const, title: 'تأخر معالجة الإشعارات', source: 'notification-worker', detail: 'تراكم مؤقت في قائمة الانتظار', time: 'منذ 18 دقيقة' },
];

export const demoSources = [
  { name: 'store-api', detail: 'واجهة المتجر', events: '54,210', status: 'متصل' },
  { name: 'identity-service', detail: 'خدمة الهوية', events: '31,804', status: 'متصل' },
  { name: 'payment-gateway', detail: 'بوابة الدفع', events: '24,116', status: 'متصل' },
  { name: 'inventory-worker', detail: 'معالجة المخزون', events: '18,300', status: 'متصل' },
];
