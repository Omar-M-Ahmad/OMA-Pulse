import { useState } from 'react';
import type { ReactNode } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { Bell, Boxes, ChevronDown, CircleHelp, Command, LayoutDashboard, LogOut, Menu, RadioTower, Settings } from 'lucide-react';
import { api } from '../lib/api';
type Props = { title: string; user: { name: string; email: string }; organization?: { name: string } | null; isDemo?: boolean; children: ReactNode };
const nav = [
  { href: '/app', label: 'نظرة عامة', icon: LayoutDashboard, exact: true },
  { href: '/app/projects', label: 'المشاريع', icon: Boxes },
  { href: '/app/events', label: 'الأحداث', icon: RadioTower },
  { href: '/app/alerts', label: 'التنبيهات', icon: Bell },
  { href: '/app/settings', label: 'الإعدادات', icon: Settings },
];
export default function AppLayout({ title, user, organization, isDemo = false, children }: Props) {
  const [open, setOpen] = useState(false);
  async function logout() { try { await api('/api/logout', { method: 'POST', body: '{}' }); router.visit('/'); } catch { window.location.href = '/'; } }
  return <><Head title={title}><meta name="robots" content="noindex,nofollow" /></Head><div className="app-shell" dir="rtl">
    {open && <button className="mobile-scrim" aria-label="إغلاق القائمة" onClick={()=>setOpen(false)}/>}
    <aside className={`app-sidebar ${open?'is-open':''}`}>
      <Link href="/" className="brand-lockup"><span className="brand-mark">ن</span><span><b>نبض</b><small>OMA PULSE</small></span></Link>
      <div className="workspace-switch"><span className="workspace-avatar">{(organization?.name || 'م')[0]}</span><span><small>مساحة العمل</small><b>{organization?.name || 'مساحتي'}</b></span><ChevronDown size={15}/></div>
      <p className="nav-caption">مساحة العمل</p>
      <nav className="side-nav" aria-label="التنقل الرئيسي">{nav.map(item=><Link key={item.href} href={item.href} onClick={()=>setOpen(false)} className={`nav-link ${(item.exact?window.location.pathname===item.href:window.location.pathname.startsWith(item.href))?'active':''}`}><item.icon size={18}/><span>{item.label}</span></Link>)}</nav>
      <div className="sidebar-bottom"><div className="help-card"><CircleHelp size={18}/><b>تحتاج إلى مساعدة؟</b><small>راجع دليل البدء والتكامل.</small><a href="https://github.com/Omar-M-Ahmad/OMA-Pulse">مركز التوثيق ↗</a></div><div className="profile-row"><span className="profile-avatar">{user.name?.[0] || 'م'}</span><span className="profile-meta"><b>{user.name}</b><small>{user.email}</small></span><button title="تسجيل الخروج" onClick={logout}><LogOut size={17}/></button></div></div>
    </aside>
    <div className="app-main"><header className="app-topbar"><button className="mobile-menu" aria-label="فتح القائمة" onClick={()=>setOpen(true)}><Menu/></button><div className="topbar-title"><Command size={17}/><span>{title}</span></div><div className="topbar-user"><span className="status-dot"/> مساحة العمل نشطة <span className="profile-avatar small">{user.name?.[0] || 'م'}</span></div></header><main className="app-content">{isDemo && <div className="demo-ribbon"><span>حساب عرض للقراءة فقط</span><small>كل البيانات محاكاة. أنشئ حسابك الخاص لإدارة مشاريعك.</small></div>}{children}</main></div>
  </div></>;
}
