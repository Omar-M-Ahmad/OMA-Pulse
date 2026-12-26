import { useEffect, useState, type FormEvent } from 'react';
import { Link } from '@inertiajs/react';
import { Activity, Bell, Check, Copy, Pencil, Plus, RadioTower, Settings, ShieldCheck, Trash2, X } from 'lucide-react';
import AppLayout from '../../layouts/AppLayout';
import { api } from '../../lib/api';
import { copyText } from '../../lib/clipboard';

type User = { id: number; name: string; email: string };
type Project = {
  id: number;
  name: string;
  environment: string;
  is_demo: boolean;
  created_at: string;
  api_keys?: { id: number; name: string; key_prefix: string; last_used_at: string | null; created_at: string }[];
};
type Rule = {
  id: number;
  project_id: number;
  name: string;
  event_name: string;
  threshold: number;
  window_minutes: number;
  enabled: boolean;
  created_at: string;
};
type Props = {
  auth: { user: User };
  organization: { name: string } | null;
  isDemo: boolean;
  kind: 'events' | 'alerts' | 'settings';
};
type Event = {
  id: number | string;
  event_name: string;
  severity: string;
  source: string;
  message: string;
  occurred_at: string;
  received_at?: string;
  is_simulated: boolean;
  project_name?: string;
};
type Incident = { id: number; event_name: string; threshold: number; observed_count: number; triggered_at: string; acknowledged_at: string | null; project_name: string; rule_name: string };

const environmentLabels: Record<string, string> = {
  production: 'إنتاج',
  staging: 'اختبار',
  development: 'تطوير',
};

export default function Placeholder({ auth, organization, isDemo, kind }: Props) {
  const [events, setEvents] = useState<Event[]>([]);
  const [realEvents, setRealEvents] = useState<Event[]>([]);
  const [realTotal, setRealTotal] = useState(0);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [available, setAvailable] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);
  const [rules, setRules] = useState<Rule[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingRuleId, setEditingRuleId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [selectedProject, setSelectedProject] = useState<number | null>(null);
  const [form, setForm] = useState({ name: '', event_name: '', threshold: '5', window_minutes: '10' });
  const [profile, setProfile] = useState({ name: auth.user.name, email: auth.user.email });
  const [workspaceName, setWorkspaceName] = useState(organization?.name || '');
  const [rotatedSecret, setRotatedSecret] = useState<{ projectName: string; secret: string } | null>(null);

  async function loadEvents() {
    const [liveResponse, demoResponse] = await Promise.all([
      api<{ data: Event[]; meta: { total: number } }>('/api/events'),
      api<{ available: boolean; data: Event[] }>('/api/demo/events'),
    ]);
    setRealEvents(liveResponse.data);
    setRealTotal(liveResponse.meta.total);
    setAvailable(demoResponse.available);
    setEvents(demoResponse.data);
  }

  async function loadProjects() {
    const response = await api<{ data: Project[] }>('/api/projects');
    setProjects(response.data);
    const liveProjects = response.data.filter((project) => !project.is_demo);
    setSelectedProject((current) => current && liveProjects.some((project) => project.id === current)
      ? current
      : liveProjects[0]?.id ?? null);
    const ruleGroups = await Promise.all(
      liveProjects.map(async (project) => {
        const result = await api<{ data: Rule[] }>(`/api/projects/${project.id}/alert-rules`);
        return result.data;
      }),
    );
    setRules(ruleGroups.flat());
    if (kind === 'alerts') {
      const result = await api<{ data: Incident[] }>('/api/alerts/incidents');
      setIncidents(result.data);
    }
  }

  async function refresh(silent = false) {
    if (!silent) setLoading(true);
    setError('');
    try {
      if (kind === 'events') await loadEvents();
      if (kind === 'alerts' || kind === 'settings') await loadProjects();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'تعذر تحميل بيانات الصفحة.');
    } finally {
      if (!silent) setLoading(false);
    }
  }

  useEffect(() => {
    void refresh();
    const interval = window.setInterval(() => void refresh(true), 15000);
    return () => window.clearInterval(interval);
  }, [kind]);

  async function createRule(event: FormEvent) {
    event.preventDefault();
    if (!selectedProject) return;
    setBusy(true);
    setError('');
    try {
      await api(editingRuleId
        ? `/api/projects/${selectedProject}/alert-rules/${editingRuleId}`
        : `/api/projects/${selectedProject}/alert-rules`, {
        method: editingRuleId ? 'PATCH' : 'POST',
        body: JSON.stringify({
          ...form,
          threshold: Number(form.threshold),
          window_minutes: Number(form.window_minutes),
        }),
      });
      setShowForm(false);
      setEditingRuleId(null);
      setForm({ name: '', event_name: '', threshold: '5', window_minutes: '10' });
      setNotice(editingRuleId ? 'تم تحديث قاعدة التنبيه.' : 'تم إنشاء قاعدة التنبيه وحفظها.');
      await loadProjects();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'تعذر إنشاء قاعدة التنبيه.');
    } finally {
      setBusy(false);
    }
  }

  function editRule(rule: Rule) {
    setEditingRuleId(rule.id);
    setSelectedProject(rule.project_id);
    setForm({ name: rule.name, event_name: rule.event_name, threshold: String(rule.threshold), window_minutes: String(rule.window_minutes) });
    setShowForm(true);
    setError('');
  }

  async function toggleRule(rule: Rule) {
    setError('');
    try {
      await api(`/api/projects/${rule.project_id}/alert-rules/${rule.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ enabled: !rule.enabled }),
      });
      setRules((current) => current.map((item) => item.id === rule.id ? { ...item, enabled: !item.enabled } : item));
      setNotice('تم تحديث حالة قاعدة التنبيه.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'تعذر تحديث قاعدة التنبيه.');
    }
  }

  async function acknowledgeIncident(incident: Incident) {
    try {
      await api(`/api/alerts/incidents/${incident.id}/acknowledge`, { method: 'POST', body: '{}' });
      setIncidents((current) => current.map((item) => item.id === incident.id
        ? { ...item, acknowledged_at: new Date().toISOString() }
        : item));
      setNotice('تم تأكيد استلام التنبيه.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'تعذر تأكيد التنبيه.');
    }
  }

  async function deleteRule(rule: Rule) {
    if (!window.confirm(`هل تريد حذف قاعدة "${rule.name}"؟`)) return;
    setError('');
    try {
      await api(`/api/projects/${rule.project_id}/alert-rules/${rule.id}`, { method: 'DELETE' });
      setRules((current) => current.filter((item) => item.id !== rule.id));
      setNotice('تم حذف قاعدة التنبيه.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'تعذر حذف قاعدة التنبيه.');
    }
  }

  async function saveProfile(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api('/api/settings/profile', { method: 'PATCH', body: JSON.stringify(profile) });
      setNotice('تم حفظ بيانات الحساب في قاعدة البيانات.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'تعذر تحديث بيانات الحساب.');
    } finally {
      setBusy(false);
    }
  }

  async function saveWorkspace(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api('/api/settings/organization', { method: 'PATCH', body: JSON.stringify({ name: workspaceName }) });
      setNotice('تم حفظ اسم مساحة العمل.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'تعذر تحديث مساحة العمل.');
    } finally {
      setBusy(false);
    }
  }

  async function rotateProjectKey(project: Project) {
    if (!window.confirm('سيتم إلغاء مفتاح API الحالي فوراً. هل تريد إنشاء مفتاح بديل؟')) return;
    setError('');
    try {
      const response = await api<{ secret: string }>('/api/projects/' + project.id + '/keys/rotate', {
        method: 'POST',
        body: '{}',
      });
      setRotatedSecret({ projectName: project.name, secret: response.secret });
      setNotice('تم تدوير مفتاح API. حدّثه في التطبيق المتصل قبل إغلاق هذه النافذة.');
      await loadProjects();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'تعذر تدوير مفتاح API.');
    }
  }

  async function copy(value: string, label: string) {
    const success = await copyText(value);
    setNotice(success ? `تم نسخ ${label} إلى الحافظة.` : 'تعذر النسخ. تحقق من صلاحية الحافظة في المتصفح.');
  }

  const config = {
    events: { title: 'الأحداث', description: 'سجل الأحداث الحقيقية وبيانات المحاكاة في مسارين منفصلين.', icon: RadioTower },
    alerts: { title: 'التنبيهات', description: 'قواعد التنبيه المحفوظة في مشاريع مساحة العمل.', icon: Bell },
    settings: { title: 'الإعدادات', description: 'بيانات الحساب ومساحة العمل ومعلومات الربط.', icon: Settings },
  }[kind];
  const Icon = config.icon;

  return (
    <AppLayout title={config.title} user={kind === 'settings' ? { ...auth.user, ...profile } : auth.user} organization={kind === 'settings' && organization ? { ...organization, name: workspaceName } : organization} isDemo={isDemo}>
      <div className="page-heading">
        <div>
          <p className="eyebrow">مساحة العمل</p>
          <h1>{config.title}</h1>
          <p>{config.description}</p>
        </div>
        {kind === 'alerts' && !isDemo && (
          <button className="primary-btn" onClick={() => { setEditingRuleId(null); setForm({ name: '', event_name: '', threshold: '5', window_minutes: '10' }); setShowForm(true); }} disabled={!projects.some((project) => !project.is_demo)}>
            <Plus size={17} /> قاعدة تنبيه جديدة
          </button>
        )}
      </div>

      {notice && <div className="inline-feedback success" role="status"><Check size={15} />{notice}<button onClick={() => setNotice('')} aria-label="إغلاق الإشعار"><X size={14} /></button></div>}
      {error && <p className="form-error" role="alert">{error}</p>}

      {loading ? (
        <div className="empty-panel"><Activity size={28} /><h2>جارٍ تحميل البيانات</h2><p>يتم جلب البيانات المحفوظة لمساحة العمل.</p></div>
      ) : kind === 'events' ? (
        <>
          <section className="demo-data-panel">
            <div className="section-heading"><div><h2>الأحداث الحقيقية</h2><p>الأحداث الواردة من مفاتيح API الخاصة بمشاريعك.</p></div><span className="rule-status is-enabled">LIVE · {realTotal.toLocaleString('ar')}</span></div>
            {realEvents.length === 0 ? (
              <div className="empty-panel"><RadioTower size={30} /><h2>لم تصل أحداث حقيقية بعد</h2><p>أنشئ مشروعاً واستخدم مفتاح API لإرسال أول حدث.</p><Link href="/app/projects" className="text-link">إدارة المشاريع ومفاتيح API</Link></div>
            ) : (
              <div className="event-list">
                {realEvents.map((event) => (
                  <article className="event-row" key={event.id}>
                    <span className={`severity-dot ${event.severity}`} />
                    <div className="event-main"><b>{event.event_name}</b><small>{event.message}{event.project_name ? ' · ' + event.project_name : ''}</small></div>
                    <span className="event-source">{event.source}</span>
                    <time>{new Date(event.received_at || event.occurred_at).toLocaleString('ar')}</time>
                    <span className="rule-status is-enabled">حقيقي</span>
                  </article>
                ))}
              </div>
            )}
          </section>
          {available && (
            <section className="demo-data-panel">
              <div className="section-heading"><div><h2>أحداث العرض التجريبي</h2><p>بيانات محاكاة منفصلة تماماً عن الأحداث الحقيقية.</p></div><span className="demo-tag">SIMULATED</span></div>
              <div className="event-list">
                {events.map((event) => (
                  <article className="event-row" key={event.id}>
                    <span className={`severity-dot ${event.severity}`} />
                    <div className="event-main"><b>{event.event_name}</b><small>{event.message}{event.project_name ? ' · ' + event.project_name : ''}</small></div>
                    <span className="event-source">{event.source}</span>
                    <time>{new Date(event.occurred_at).toLocaleString('ar')}</time>
                    <span className="simulated-label">محاكاة</span>
                  </article>
                ))}
              </div>
            </section>
          )}
        </>
      ) : kind === 'alerts' ? (
        <>
          <div className="demo-ribbon">
            <span><ShieldCheck size={15} /> {isDemo ? 'قواعد عرض تجريبية' : 'قواعد محفوظة'}</span>
            <small>{isDemo ? 'هذا الحساب للعرض فقط؛ قواعده توضيحية ولا تستقبل أحداثاً فعلية.' : 'تُقيّم القواعد عند استقبال الأحداث الحقيقية، وتظهر الحوادث الناتجة هنا.'}</small>
          </div>
          {rules.length === 0 ? (
            <div className="empty-panel"><Bell size={34} /><h2>لا توجد قواعد تنبيه</h2><p>أنشئ أول قاعدة لتحديد اسم الحدث والحد العددي والفترة الزمنية.</p></div>
          ) : (
            <div className="rules-grid">
              {rules.map((rule) => {
                const project = projects.find((item) => item.id === rule.project_id);
                return (
                  <article className="rule-card" key={rule.id}>
                    <div className="rule-card-head">
                      <span className="project-icon"><Bell size={19} /></span>
                      <span className={`rule-status ${rule.enabled ? 'is-enabled' : 'is-disabled'}`}>{rule.enabled ? 'مفعّلة' : 'متوقفة'}</span>
                    </div>
                    <h2>{rule.name}</h2>
                    <code className="rule-event">{rule.event_name}</code>
                    <div className="rule-meta">
                      <span><b>{rule.threshold}</b> مرات</span>
                      <span>خلال <b>{rule.window_minutes}</b> دقيقة</span>
                    </div>
                    <p className="rule-project">المشروع: {project?.name || 'مشروع غير معروف'}</p>
                    {!isDemo && (
                      <div className="rule-actions">
                        <button className="secondary-btn" onClick={() => editRule(rule)}><Pencil size={14} /> تعديل</button>
                        <button className="secondary-btn" onClick={() => void toggleRule(rule)}>{rule.enabled ? 'إيقاف القاعدة' : 'تفعيل القاعدة'}</button>
                        <button className="icon-action danger" onClick={() => void deleteRule(rule)} aria-label={`حذف ${rule.name}`}><Trash2 size={16} /></button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
          <section className="settings-section">
            <div className="section-heading"><div><h2>التنبيهات الناتجة</h2><p>تُنشأ تلقائياً عندما يتجاوز الحدث الحد المحدد ضمن نافذة زمنية ثابتة.</p></div><span className={incidents.some((item) => !item.acknowledged_at) ? 'rule-status is-enabled' : 'rule-status is-disabled'}>{incidents.filter((item) => !item.acknowledged_at).length} مفتوح</span></div>
            {incidents.length === 0 ? (
              <div className="empty-panel"><Bell size={28} /><h2>لا توجد تنبيهات ناتجة بعد</h2><p>ستظهر الحوادث هنا فور تحقق إحدى قواعد التنبيه على الأحداث الحقيقية.</p></div>
            ) : (
              <div className="event-list">
                {incidents.map((incident) => (
                  <article className="event-row" key={incident.id}>
                    <span className={`severity-dot ${incident.acknowledged_at ? 'info' : 'critical'}`} />
                    <div className="event-main"><b>{incident.rule_name}</b><small>{incident.event_name} · {incident.project_name} · {incident.observed_count} / {incident.threshold}</small></div>
                    <time>{new Date(incident.triggered_at).toLocaleString('ar')}</time>
                    {incident.acknowledged_at ? <span className="rule-status is-disabled">تم الاستلام</span> : <button className="secondary-btn" onClick={() => void acknowledgeIncident(incident)}>تأكيد الاستلام</button>}
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      ) : (
        <>
          <div className="demo-ribbon"><span><ShieldCheck size={15} /> {isDemo ? 'بيانات حساب العرض' : 'بيانات الحساب الفعلية'}</span><small>{isDemo ? 'حساب عام للقراءة فقط.' : 'هذه المعلومات مأخوذة من جلسة المستخدم وقاعدة البيانات.'}</small></div>
          <section className="settings-section">
            <div className="section-heading"><div><h2>بيانات الحساب</h2><p>عدّل الاسم والبريد الإلكتروني واحفظ التغييرات في قاعدة البيانات.</p></div></div>
            <form className="settings-edit-form" onSubmit={saveProfile}>
              <div className="settings-edit-grid">
                <label>الاسم الكامل<input required maxLength={120} value={profile.name} disabled={isDemo || busy} onChange={(event) => setProfile({ ...profile, name: event.target.value })} /></label>
                <label>البريد الإلكتروني<input required type="email" maxLength={255} dir="ltr" value={profile.email} disabled={isDemo || busy} onChange={(event) => setProfile({ ...profile, email: event.target.value })} /></label>
              </div>
              <button className="primary-btn" type="submit" disabled={isDemo || busy}>{busy ? 'جارٍ الحفظ…' : 'حفظ بيانات الحساب'}</button>
            </form>
          </section>
          <section className="settings-section">
            <div className="section-heading"><div><h2>مساحة العمل</h2><p>غيّر الاسم الظاهر في قائمة التنقل وباقي أجزاء لوحة التحكم.</p></div></div>
            <form className="settings-edit-form" onSubmit={saveWorkspace}>
              <label>اسم مساحة العمل<input required maxLength={120} value={workspaceName} disabled={isDemo || busy} onChange={(event) => setWorkspaceName(event.target.value)} /></label>
              <button className="primary-btn" type="submit" disabled={isDemo || busy}>{busy ? 'جارٍ الحفظ…' : 'حفظ مساحة العمل'}</button>
            </form>
          </section>
          <section className="settings-section">
            <div className="section-heading">
              <div><h2>المشاريع ومفاتيح API</h2><p>إضافة المشاريع تتم من صفحة المشاريع. يمكنك تدوير مفاتيح API من هنا.</p></div>
              {!isDemo && <Link href="/app/projects" className="secondary-btn"><Plus size={14} /> إدارة المشاريع</Link>}
            </div>
            {projects.length === 0 ? <div className="empty-panel"><Settings size={28} /><h2>لا توجد مشاريع</h2><p>انتقل إلى صفحة المشاريع لإنشاء مشروعك الأول.</p></div> : (
              <div className="settings-project-list">
                {projects.map((project) => (
                  <article className="settings-project" key={project.id}>
                    <div><b>{project.name}</b><small>{project.is_demo ? 'بيانات محاكاة' : 'مشروع فعلي'} · {environmentLabels[project.environment] || project.environment} · #{project.id}</small></div>
                    <div className="settings-key-list">
                      {(project.api_keys || []).map((key) => (
                        <div className="settings-key" key={key.id}>
                          <code>{key.key_prefix}••••••</code>
                          <span>{key.name}</span>
                          <button type="button" onClick={() => void copy(key.key_prefix, 'بادئة مفتاح API')}><Copy size={13} /> نسخ البادئة</button>
                        </div>
                      ))}
                      {(!project.api_keys || project.api_keys.length === 0) && <small>لا يوجد مفتاح API نشط.</small>}
                      {!isDemo && !project.is_demo && <button className="secondary-btn key-rotate-btn" type="button" onClick={() => void rotateProjectKey(project)}><ShieldCheck size={14} /> تدوير مفتاح API</button>}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
          {isDemo && <div className="notice-panel"><ShieldCheck size={18} /><p><b>حساب العرض للقراءة فقط:</b> يمكنك استعراض البيانات ونسخ المعلومات، لكن إنشاء المشاريع وتعديل الحساب أو مساحة العمل وتدوير المفاتيح يتطلب حساباً شخصياً.</p></div>}
          <div className="notice-panel"><ShieldCheck size={18} /><p><b>حماية المفاتيح:</b> يخزّن النظام بصمة SHA-256 للمفتاح ولا يعيد إظهار قيمته الكاملة. لا تشارك المفاتيح في المتصفح أو المستودع.</p></div>
        </>
      )}


      {rotatedSecret && (
        <div className="modal-backdrop">
          <section className="dialog-card" role="dialog" aria-modal="true" aria-labelledby="rotated-secret-title">
            <div className="dialog-heading"><h2 id="rotated-secret-title">مفتاح API جديد</h2><button onClick={() => setRotatedSecret(null)} aria-label="إغلاق"><X /></button></div>
            <p className="dialog-copy">المشروع: {rotatedSecret.projectName}. تم إلغاء المفتاح السابق. انسخ المفتاح الجديد وحدّثه في خادمك الآن؛ لن يظهر مرة أخرى.</p>
            <code className="secret-value">{rotatedSecret.secret}</code>
            <button className="secondary-btn full" onClick={() => void copy(rotatedSecret.secret, 'مفتاح API الجديد')}><Copy size={16} /> نسخ المفتاح الجديد</button>
            <button className="primary-btn full" onClick={() => setRotatedSecret(null)}>تم حفظ المفتاح</button>
          </section>
        </div>
      )}

      {showForm && kind === 'alerts' && !isDemo && (
        <div className="modal-backdrop" onClick={() => setShowForm(false)}>
          <section className="dialog-card" role="dialog" aria-modal="true" aria-labelledby="rule-form-title" onClick={(event) => event.stopPropagation()}>
            <div className="dialog-heading"><h2 id="rule-form-title">{editingRuleId ? 'تعديل قاعدة التنبيه' : 'إنشاء قاعدة تنبيه'}</h2><button onClick={() => setShowForm(false)} aria-label="إغلاق"><X /></button></div>
            <form className="auth-form" onSubmit={createRule}>
              <label>المشروع<select required value={selectedProject ?? ''} onChange={(event) => setSelectedProject(Number(event.target.value))}>{projects.filter((project) => !project.is_demo).map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}</select></label>
              <label>اسم القاعدة<input required maxLength={120} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="مثال: ارتفاع أخطاء الدفع" /></label>
              <label>اسم الحدث<input required maxLength={160} value={form.event_name} onChange={(event) => setForm({ ...form, event_name: event.target.value })} placeholder="payment.failed" dir="ltr" /></label>
              <div className="form-two-columns">
                <label>الحد العددي<input required type="number" min="1" max="1000000" value={form.threshold} onChange={(event) => setForm({ ...form, threshold: event.target.value })} /></label>
                <label>الفترة بالدقائق<input required type="number" min="1" max="1440" value={form.window_minutes} onChange={(event) => setForm({ ...form, window_minutes: event.target.value })} /></label>
              </div>
              {error && <p className="form-error" role="alert">{error}</p>}
              <button className="primary-btn full" disabled={busy || !selectedProject}>{busy ? 'جارٍ الحفظ…' : editingRuleId ? 'حفظ التعديلات' : 'حفظ قاعدة التنبيه'}</button>
            </form>
          </section>
        </div>
      )}
    </AppLayout>
  );
}
