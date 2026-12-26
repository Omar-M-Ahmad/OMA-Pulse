import { useEffect, useState } from 'react';
import { Link } from '@inertiajs/react';
import { Activity, ArrowLeft, Bell, Boxes, CirclePlus, Code2, RadioTower, ShieldCheck, TriangleAlert } from 'lucide-react';
import AppLayout from '../../layouts/AppLayout';
import { api } from '../../lib/api';

type Props = { auth: { user: { name: string; email: string } }; organization: { name: string } | null; isDemo: boolean };
type EventItem = { id: string | number; event_name: string; severity: string; source: string; message: string; occurred_at: string; received_at?: string; project_name?: string; is_simulated?: boolean };
type Metrics = { projects: number; total: number; errors: number; critical: number; warnings: number; sources: number; alerts: number };
type Overview = { data: { metrics: Metrics; timeline: { hour: string; total: number }[]; recent_events: EventItem[] } };
type DemoOverview = { available: boolean; data: { metrics: Metrics; timeline: { hour: string; total: number }[]; recent_events: EventItem[] } | null };

export default function Dashboard({ auth, organization, isDemo }: Props) {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [demo, setDemo] = useState<DemoOverview | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  async function load() {
    try {
      const liveResult = await api<Overview>('/api/overview');
      setOverview(liveResult);
      try {
        setDemo(await api<DemoOverview>('/api/demo/overview'));
      } catch {
        setDemo(null);
      }
      setError('');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'تعذر تحميل بيانات لوحة التحكم.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    const interval = window.setInterval(() => void load(), 15000);
    return () => window.clearInterval(interval);
  }, []);

  const metrics = overview?.data.metrics;
  const simulated = demo?.data;

  return (
    <AppLayout title="نظرة عامة" user={auth.user} organization={organization} isDemo={isDemo}>
      <div className="page-heading">
        <div><p className="eyebrow">مساحة العمل</p><h1>مرحباً، {auth.user.name.split(' ')[0]}</h1><p>مؤشرات الأحداث الحقيقية والتنبيهات الواردة إلى مشاريعك.</p></div>
        <Link href="/app/projects" className="primary-btn"><CirclePlus size={17} /> إدارة المشاريع</Link>
      </div>

      {error && <p className="form-error" role="alert">{error}</p>}
      {loading && !overview ? (
        <div className="empty-panel"><Activity size={28} /><h2>جارٍ تحميل المؤشرات</h2><p>نتصل بقاعدة بيانات الأحداث ومساحة العمل.</p></div>
      ) : metrics && (
        <>
          <div className="demo-data-panel">
            <div className="section-heading"><div><h2>البيانات الحقيقية</h2><p>تُحتسب من الأحداث التي وصلت عبر مفاتيح مشاريعك.</p></div><span className="rule-status is-enabled">LIVE</span></div>
            <div className="metric-grid">
              {[
                { label: 'إجمالي الأحداث', value: metrics.total, icon: Activity },
                { label: 'أخطاء', value: metrics.errors, icon: TriangleAlert },
                { label: 'تحذيرات', value: metrics.warnings, icon: Bell },
                { label: 'مصادر الأحداث', value: metrics.sources, icon: RadioTower },
                { label: 'تنبيهات مفتوحة', value: metrics.alerts, icon: ShieldCheck },
              ].map(({ label, value, icon: Icon }) => (
                <article className="metric-tile" key={label}><div><span>{label}</span><Icon size={18} /></div><strong>{value.toLocaleString('ar')}</strong><small>من بيانات مشاريعك الحقيقية</small></article>
              ))}
            </div>
            {metrics.total === 0 && <div className="inline-feedback"><Code2 size={16} /> لم تصل أحداث حقيقية بعد. أنشئ مشروعاً واستخدم مفتاحه لإرسال أول حدث.</div>}
          </div>

          <section className="demo-data-panel">
            <div className="section-heading"><div><h2>أحدث الأحداث الحقيقية</h2><p>آخر الأحداث المسجلة من تطبيقاتك.</p></div><Link className="text-link" href="/app/events">سجل الأحداث <ArrowLeft size={15} /></Link></div>
            {overview.data.recent_events.length === 0 ? (
              <div className="empty-panel"><RadioTower size={28} /><h2>بانتظار أول حدث</h2><p>بعد إرسال حدث باستخدام مفتاح API سيظهر هنا تلقائياً.</p><Link className="text-link" href="/app/projects">عرض المشاريع ومفاتيح الربط <ArrowLeft size={14} /></Link></div>
            ) : (
              <div className="event-list">{overview.data.recent_events.map((event) => (
                <article className="event-row" key={event.id}><span className={`severity-dot ${event.severity}`} /><div className="event-main"><b>{event.event_name}</b><small>{event.message} · {event.project_name}</small></div><span className="event-source">{event.source}</span><time>{new Date(event.received_at || event.occurred_at).toLocaleTimeString('ar', { hour: '2-digit', minute: '2-digit' })}</time><span className="rule-status is-enabled">حقيقي</span></article>
              ))}</div>
            )}
          </section>

          {simulated && (
            <section className="demo-data-panel">
              <div className="section-heading"><div><h2>بيئة العرض التجريبية</h2><p>بيانات منفصلة لتجربة واجهة نبض. لا تدخل في مؤشرات الأحداث الحقيقية.</p></div><span className="demo-tag">SIMULATED</span></div>
              <div className="metric-grid">
                <article className="metric-tile"><div><span>مشاريع العرض</span><Boxes size={18} /></div><strong>{simulated.metrics.projects.toLocaleString('ar')}</strong><small>مشاريع محاكاة</small></article>
                <article className="metric-tile"><div><span>أحداث العرض</span><Activity size={18} /></div><strong>{simulated.metrics.total.toLocaleString('ar')}</strong><small>أحداث مولّدة</small></article>
                <article className="metric-tile"><div><span>قواعد العرض</span><Bell size={18} /></div><strong>{simulated.metrics.alerts.toLocaleString('ar')}</strong><small>قواعد توضيحية</small></article>
              </div>
              <div className="event-list">{simulated.recent_events.slice(0, 4).map((event) => (
                <article className="event-row" key={event.id}><span className={`severity-dot ${event.severity}`} /><div className="event-main"><b>{event.event_name}</b><small>{event.message}</small></div><span className="event-source">{event.source}</span><span className="simulated-label">محاكاة</span></article>
              ))}</div>
              <p className="copy-feedback"><Link href="/app/events" className="text-link">عرض سجل الأحداث <ArrowLeft size={14} /></Link></p>
            </section>
          )}
        </>
      )}

      <div className="section-heading"><div><h2>مسار البدء</h2><p>اربط تطبيقك وابدأ استقبال الأحداث الحقيقية.</p></div></div>
      <div className="onboarding-grid">
        <article className="onboarding-card"><span className="step-number">01</span><Boxes /><h3>أنشئ مشروعاً</h3><p>افصل كل تطبيق أو خدمة تريد مراقبتها.</p><Link href="/app/projects">إدارة المشاريع <ArrowLeft size={14} /></Link></article>
        <article className="onboarding-card"><span className="step-number">02</span><ShieldCheck /><h3>احفظ مفتاح API</h3><p>المفتاح خاص بالمشروع ويظهر كاملاً مرة واحدة.</p><Link href="/app/projects">مفاتيح المشاريع <ArrowLeft size={14} /></Link></article>
        <article className="onboarding-card"><span className="step-number">03</span><Code2 /><h3>أرسل الأحداث</h3><p>استخدم واجهة الاستقبال الآمنة من الخادم إلى الخادم.</p><Link href="https://github.com/Omar-M-Ahmad/OMA-Pulse/blob/main/docs/api/event-ingestion.md">دليل التكامل <ArrowLeft size={14} /></Link></article>
        <article className="onboarding-card"><span className="step-number">04</span><Bell /><h3>راقب التنبيهات</h3><p>تُقيّم القواعد عند وصول الأحداث وتُنشأ تنبيهات داخل المنصة.</p><Link href="/app/alerts">قواعد التنبيه <ArrowLeft size={14} /></Link></article>
      </div>
    </AppLayout>
  );
}
