import { useEffect, useState, type FormEvent } from 'react';
import { Boxes, Check, Copy, KeyRound, Pencil, Plus, Trash2, X } from 'lucide-react';
import AppLayout from '../../layouts/AppLayout';
import { api } from '../../lib/api';
import { copyText } from '../../lib/clipboard';

type Project = {
  id: number;
  name: string;
  environment: string;
  is_demo: boolean;
  created_at: string;
  alert_rules_count?: number;
  api_keys?: { id: number; name: string; key_prefix: string }[];
};
type Props = { auth: { user: { name: string; email: string } }; organization: { name: string } | null; isDemo: boolean };

export default function Projects({ auth, organization, isDemo }: Props) {
  const [items, setItems] = useState<Project[]>([]);
  const [name, setName] = useState('');
  const [environment, setEnvironment] = useState('development');
  const [show, setShow] = useState(false);
  const [secret, setSecret] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [editingProjectId, setEditingProjectId] = useState<number | null>(null);

  async function load() {
    try {
      const response = await api<{ data: Project[] }>('/api/projects');
      setItems(response.data);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'تعذر تحميل المشاريع.');
    }
  }

  useEffect(() => { void load(); }, []);

  async function saveProject(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (editingProjectId !== null) {
        const response = await api<{ data: Project }>('/api/projects/' + editingProjectId, {
          method: 'PATCH',
          body: JSON.stringify({ name, environment }),
        });
        setItems((current) => current.map((project) => project.id === editingProjectId ? response.data : project));
        setNotice('تم تحديث بيانات المشروع.');
      } else {
        const response = await api<{ data: Project; secret: string }>('/api/projects', {
          method: 'POST',
          body: JSON.stringify({ name, environment }),
        });
        setSecret(response.secret);
        setItems((current) => [response.data, ...current]);
      }
      setName('');
      setEnvironment('development');
      setEditingProjectId(null);
      setShow(false);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'تعذر حفظ المشروع.');
    } finally {
      setBusy(false);
    }
  }

  function editProject(project: Project) {
    setEditingProjectId(project.id);
    setName(project.name);
    setEnvironment(project.environment);
    setShow(true);
    setError('');
  }

  async function deleteProject(project: Project) {
    if (project.is_demo) return;
    if (!window.confirm(`سيتم حذف مشروع "${project.name}" ومفاتيحه وقواعد التنبيه المرتبطة به. هل تريد المتابعة؟`)) return;
    setDeletingId(project.id);
    setError('');
    try {
      await api(`/api/projects/${project.id}`, { method: 'DELETE' });
      setItems((current) => current.filter((item) => item.id !== project.id));
      setNotice('تم حذف المشروع والموارد المرتبطة به.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'تعذر حذف المشروع.');
    } finally {
      setDeletingId(null);
    }
  }

  async function copySecret() {
    const copied = await copyText(secret);
    setNotice(copied ? 'تم نسخ مفتاح API. احفظه في مدير أسرار آمن.' : 'تعذر نسخ المفتاح؛ حدّد النص وانسخه يدوياً.');
  }

  return (
    <AppLayout title="المشاريع" user={auth.user} organization={organization} isDemo={isDemo}>
      <div className="page-heading">
        <div><p className="eyebrow">إدارة الموارد</p><h1>المشاريع</h1><p>أنشئ مشروعاً لكل تطبيق أو خدمة تريد مراقبتها.</p></div>
        {!isDemo && <button className="primary-btn" onClick={() => { setEditingProjectId(null); setName(''); setEnvironment('development'); setShow(true); }}><Plus size={17} /> مشروع جديد</button>}
      </div>
      {notice && <div className="inline-feedback success" role="status"><Check size={15} />{notice}<button onClick={() => setNotice('')} aria-label="إغلاق الإشعار"><X size={14} /></button></div>}
      {error && <p className="form-error" role="alert">{error}</p>}
      {items.length === 0 ? (
        <div className="empty-panel"><Boxes size={34} /><h2>لا توجد مشاريع بعد</h2><p>ابدأ بإنشاء مشروعك الأول. سيُنشأ له مفتاح API خاص.</p>{!isDemo && <button className="primary-btn" onClick={() => setShow(true)}><Plus size={17} /> إنشاء أول مشروع</button>}</div>
      ) : (
        <div className="project-grid">
          {items.map((project) => (
            <article className="project-card" key={project.id}>
              <div className="project-card-top"><span className="project-icon"><Boxes /></span><span className={`environment-tag ${project.is_demo ? 'demo-project-tag' : ''}`}>{project.is_demo ? 'تجريبي · ' : ''}{project.environment === 'production' ? 'إنتاج' : project.environment === 'staging' ? 'اختبار' : 'تطوير'}</span></div>
              <h2>{project.name}</h2><p>أُنشئ في {new Date(project.created_at).toLocaleDateString('ar')}</p>
              <div className="key-preview"><KeyRound size={15} /><code>{project.api_keys?.[0]?.key_prefix || 'لا يوجد مفتاح نشط'}••••••</code></div>
              <div className="project-card-actions">
                <p className="project-footnote">{project.alert_rules_count ?? 0} قواعد تنبيه</p>
                {!isDemo && !project.is_demo && <div className="project-action-buttons">
                  <button className="icon-action" type="button" onClick={() => editProject(project)} aria-label="تعديل المشروع" title="تعديل المشروع"><Pencil size={16} /></button>
                  <button className="icon-action danger" type="button" disabled={deletingId === project.id} onClick={() => void deleteProject(project)} aria-label="حذف المشروع" title="حذف المشروع"><Trash2 size={16} /></button>
                </div>}
              </div>
            </article>
          ))}
        </div>
      )}

      {show && !isDemo && (
        <div className="modal-backdrop" onClick={() => setShow(false)}>
          <section className="dialog-card" role="dialog" aria-modal="true" aria-labelledby="project-form-title" onClick={(event) => event.stopPropagation()}>
            <div className="dialog-heading"><h2 id="project-form-title">{editingProjectId ? 'تعديل المشروع' : 'إنشاء مشروع'}</h2><button onClick={() => setShow(false)} aria-label="إغلاق"><X /></button></div>
            <form className="auth-form" onSubmit={saveProject}>
              <label>اسم المشروع<input required maxLength={120} value={name} onChange={(event) => setName(event.target.value)} placeholder="مثال: متجر الويب" /></label>
              <label>البيئة<select value={environment} onChange={(event) => setEnvironment(event.target.value)}><option value="development">تطوير</option><option value="staging">اختبار</option><option value="production">إنتاج</option></select></label>
              {error && <p className="form-error">{error}</p>}
              <button className="primary-btn full" disabled={busy}>{busy ? 'جارٍ الحفظ…' : editingProjectId ? 'حفظ التعديلات' : 'إنشاء المشروع'}</button>
            </form>
          </section>
        </div>
      )}

      {secret && (
        <div className="modal-backdrop">
          <section className="dialog-card" role="dialog" aria-modal="true" aria-labelledby="secret-title">
            <div className="dialog-heading"><h2 id="secret-title">احفظ مفتاح API الآن</h2><button onClick={() => setSecret('')} aria-label="إغلاق"><X /></button></div>
            <p className="dialog-copy">لن يظهر المفتاح الكامل مرة أخرى. خزّنه في مدير أسرار آمن، ولا تضعه في كود الواجهة الأمامية.</p>
            <code className="secret-value">{secret}</code>
            <button className="secondary-btn full" onClick={() => void copySecret()}><Copy size={16} /> نسخ المفتاح</button>
            <button className="primary-btn full" onClick={() => setSecret('')}>حفظت المفتاح</button>
            {notice && <p className="copy-feedback" role="status">{notice}</p>}
          </section>
        </div>
      )}
    </AppLayout>
  );
}
