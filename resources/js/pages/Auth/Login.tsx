import { useState, type FormEvent } from 'react';
import { Head, Link } from '@inertiajs/react';
import { Activity, ArrowRight, Check, Copy, Eye, EyeOff, LockKeyhole, Sparkles } from 'lucide-react';
import { api } from '../../lib/api';
import { copyText } from '../../lib/clipboard';

type Props = { demoAccount: { email: string; password: string } };

export default function Login({ demoAccount }: Props) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api('/api/login', { method: 'POST', body: JSON.stringify({ email, password }) });
      window.location.href = '/app';
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'تعذر تسجيل الدخول.');
    } finally {
      setBusy(false);
    }
  }

  function useDemo() {
    setEmail(demoAccount.email);
    setPassword(demoAccount.password);
  }

  async function copyCredentials() {
    const copied = await copyText(`البريد: ${demoAccount.email}\nكلمة المرور: ${demoAccount.password}`);
    setNotice(copied ? 'تم نسخ بيانات الدخول.' : 'تعذر النسخ. يمكنك تحديد البيانات ونسخها يدوياً.');
  }

  return (
    <>
      <Head title="تسجيل الدخول"><meta name="robots" content="noindex,nofollow" /></Head>
      <main className="auth-screen" dir="rtl">
        <Link href="/" className="auth-brand"><span className="brand-mark">ن</span><span><b>نبض</b><small>OMA PULSE</small></span></Link>
        <section className="auth-card">
          <div className="auth-icon"><LockKeyhole /></div>
          <p className="eyebrow">مرحباً بعودتك</p>
          <h1>سجّل الدخول إلى نبض</h1>
          <p className="auth-subtitle">تابع مشاريعك وأحداثك التشغيلية من مكان واحد.</p>
          <div className="demo-login-card">
            <div className="demo-login-title"><Sparkles size={16} /><b>جرّب المنصة فوراً — حساب عرض جاهز</b></div>
            <p>لا تحتاج إلى إنشاء حساب. استخدم بيانات الدخول العامة التالية لاستكشاف لوحة التحكم والأحداث المحاكية.</p>
            <div className="demo-credential"><span>البريد الإلكتروني</span><code>{demoAccount.email}</code></div>
            <div className="demo-credential"><span>كلمة المرور</span><code>{demoAccount.password}</code></div>
            <div className="demo-login-actions">
              <button type="button" className="primary-btn" onClick={useDemo}>استخدام حساب العرض</button>
              <button type="button" className="secondary-btn" onClick={() => void copyCredentials()}><Copy size={15} /> نسخ البيانات</button>
            </div>
            {notice && <small className="copy-feedback" role="status"><Check size={13} />{notice}</small>}
            <small>حساب عام للقراءة فقط — بيانات تجريبية وليست بيانات عميل حقيقي.</small>
          </div>
          <form onSubmit={submit} className="auth-form">
            <label>البريد الإلكتروني<input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@company.com" /></label>
            <label>كلمة المرور<div className="password-wrap"><input type={show ? 'text' : 'password'} autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="••••••••••••" /><button type="button" onClick={() => setShow(!show)} aria-label={show ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}>{show ? <EyeOff size={18} /> : <Eye size={18} />}</button></div></label>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button className="primary-btn full" disabled={busy}>{busy ? 'جارٍ تسجيل الدخول…' : 'تسجيل الدخول'} <ArrowRight size={17} /></button>
          </form>
          <p className="auth-switch">ليس لديك حساب؟ <Link href="/register">أنشئ حساباً مجانياً</Link></p>
        </section>
        <p className="auth-foot"><Activity size={14} /> منصة مراقبة الأحداث التشغيلية</p>
      </main>
    </>
  );
}
