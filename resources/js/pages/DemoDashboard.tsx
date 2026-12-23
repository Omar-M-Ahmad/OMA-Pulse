import { useEffect, useMemo, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { Head } from '@inertiajs/react';
import {
  Activity, AlertTriangle, ArrowDownToLine, ArrowLeft, Bell, Check, CheckCircle2,
  ChevronDown, CircleHelp, Code2, Copy, Database, ExternalLink, LayoutDashboard,
  Plus, Search, Server, Settings2, ShieldCheck, Trash2, Waves, X, Zap,
} from 'lucide-react';
import MetricCard from '../components/MetricCard';
import TrafficChart from '../components/TrafficChart';
import { demoAlerts, demoEvents, demoMetrics, demoSources, trafficSeries } from '../data/demo-dashboard';

type View = 'overview' | 'projects' | 'events' | 'rules';
type Project = { id: string; name: string; environment: string; key: string; createdAt: string };
type EventItem = { id: string; name: string; source: string; environment: string; status: 'نجح' | 'تحذير' | 'فشل'; latency: number; time: string; createdAt: number };
type Rule = { id: string; name: string; eventName: string; threshold: number; enabled: boolean };

const STORAGE_KEY = 'oma-pulse-sandbox-v1';
const initialEvents: EventItem[] = demoEvents.map((event) => ({ ...event, createdAt: Date.now() }));
const initialRules: Rule[] = [
  { id: 'rule-1', name: 'مراقبة فشل تسجيل الدخول', eventName: 'auth.login.failed', threshold: 10, enabled: true },
  { id: 'rule-2', name: 'بطء بوابة الدفع', eventName: 'payment.authorization.failed', threshold: 5, enabled: true },
];

function makeId(prefix: string) {
  return prefix + '_' + (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID().replaceAll('-', '').slice(0, 10) : Math.random().toString(36).slice(2, 12));
}

function downloadCsv(events: EventItem[]) {
  const rows = [
    ['معرّف الحدث', 'اسم الحدث', 'المصدر', 'البيئة', 'الحالة', 'زمن المعالجة', 'وقت الإضافة'],
    ...events.map((event) => [event.id, event.name, event.source, event.environment, event.status, String(event.latency), new Date(event.createdAt).toISOString()]),
  ];
  const csv = '\uFEFF' + rows.map((row) => row.map((cell) => '"' + cell.replaceAll('"', '""') + '"').join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'oma-pulse-events.csv';
  link.click();
  URL.revokeObjectURL(url);
}

export default function DemoDashboard() {
  const [view, setView] = useState<View>('overview');
  const [range, setRange] = useState<keyof typeof trafficSeries>('24 ساعة');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('الكل');
  const [projects, setProjects] = useState<Project[]>([]);
  const [events, setEvents] = useState<EventItem[]>(initialEvents);
  const [rules, setRules] = useState<Rule[]>(initialRules);
  const [hydrated, setHydrated] = useState(false);
  const [showProjectForm, setShowProjectForm] = useState(false);
  const [showEventForm, setShowEventForm] = useState(false);
  const [showRuleForm, setShowRuleForm] = useState(false);
  const [newKey, setNewKey] = useState('');
  const [toast, setToast] = useState('');
  const [projectName, setProjectName] = useState('');
  const [environment, setEnvironment] = useState('الإنتاج');
  const [eventName, setEventName] = useState('checkout.completed');
  const [eventSource, setEventSource] = useState('my-application');
  const [ruleName, setRuleName] = useState('');
  const [ruleEvent, setRuleEvent] = useState('auth.login.failed');
  const [ruleThreshold, setRuleThreshold] = useState('10');

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as { projects?: Project[]; events?: EventItem[]; rules?: Rule[] };
        if (Array.isArray(parsed.projects)) setProjects(parsed.projects);
        if (Array.isArray(parsed.events)) setEvents(parsed.events);
        if (Array.isArray(parsed.rules)) setRules(parsed.rules);
      }
    } catch {
      setToast('تعذر قراءة بيانات التجربة المحفوظة؛ يمكنك إعادة ضبط مساحة التجربة.');
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ projects, events, rules }));
    } catch {
      setToast('مساحة التخزين في المتصفح ممتلئة؛ صدّر بياناتك قبل المتابعة.');
    }
  }, [projects, events, rules, hydrated]);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(''), 3200);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  const filteredEvents = useMemo(() => events.filter((event) => {
    const matchesQuery = `${event.name} ${event.source} ${event.id}`.toLowerCase().includes(query.toLowerCase());
    const matchesFilter = filter === 'الكل' || event.status === filter;
    return matchesQuery && matchesFilter;
  }), [events, query, filter]);

  const metricCards = useMemo(() => {
    const successful = events.filter((event) => event.status === 'نجح').length;
    const failed = events.filter((event) => event.status === 'فشل').length;
    return demoMetrics.map((metric, index) => {
      if (index === 0) return { ...metric, value: events.length.toLocaleString('en-US'), change: 'ضمن مساحة التجربة', note: 'أحداث العرض والتجربة الحالية' };
      if (index === 1) return { ...metric, value: events.length ? ((successful / events.length) * 100).toFixed(1) + '%' : '—', change: 'محسوب محلياً', note: 'نسبة الأحداث الناجحة في هذه التجربة' };
      if (index === 2) return { ...metric, value: events.length ? Math.round(events.reduce((sum, event) => sum + event.latency, 0) / events.length) + ' ms' : '—', change: 'متوسط محلي', note: 'زمن محاكاة وليس قياساً للمحرك' };
      return { ...metric, value: String(failed + demoAlerts.length).padStart(2, '0'), change: 'تجريبي', note: 'تنبيهات العرض والأحداث الفاشلة' };
    });
  }, [events]);

  function createProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = projectName.trim();
    if (!name) return;
    const key = 'pulse_demo_' + makeId('key');
    setProjects((current) => [{ id: makeId('prj'), name, environment, key, createdAt: new Date().toLocaleDateString('ar') }, ...current]);
    setNewKey(key);
    setProjectName('');
    setShowProjectForm(false);
    setView('projects');
    setToast('تم إنشاء المشروع داخل مساحة التجربة على هذا الجهاز.');
  }

  function sendEvent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = eventName.trim();
    const source = eventSource.trim();
    if (!name || !source) return;
    const item: EventItem = {
      id: makeId('evt'),
      name,
      source,
      environment: 'التجربة',
      status: name.includes('failed') || name.includes('error') ? 'تحذير' : 'نجح',
      latency: Math.floor(18 + Math.random() * 85),
      time: 'الآن',
      createdAt: Date.now(),
    };
    setEvents((current) => [item, ...current]);
    setShowEventForm(false);
    setView('events');
    setToast('أُضيف الحدث التجريبي إلى سجل هذه المساحة.');
  }

  function createRule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = ruleName.trim();
    const threshold = Number(ruleThreshold);
    if (!name || !Number.isFinite(threshold) || threshold < 1) return;
    setRules((current) => [{ id: makeId('rule'), name, eventName: ruleEvent, threshold, enabled: true }, ...current]);
    setRuleName('');
    setShowRuleForm(false);
    setView('rules');
    setToast('تم حفظ قاعدة التنبيه محلياً.');
  }

  function resetSandbox() {
    if (!window.confirm('هل تريد حذف المشاريع والأحداث والقواعد التي أنشأتها في هذه التجربة؟')) return;
    setProjects([]);
    setEvents(initialEvents);
    setRules(initialRules);
    setNewKey('');
    setToast('أُعيدت مساحة التجربة إلى حالتها الأولية.');
  }

  const navItems: { id: View; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', label: 'نظرة عامة', icon: LayoutDashboard },
    { id: 'projects', label: 'المشاريع', icon: Server },
    { id: 'events', label: 'مستكشف الأحداث', icon: Activity },
    { id: 'rules', label: 'قواعد التنبيه', icon: Bell },
  ];

  return (
    <>
      <Head title="مساحة التجربة التفاعلية">
        <meta name="robots" content="noindex,nofollow"/>
        <meta name="description" content="جرّب إنشاء مشروع وإرسال أحداث تجريبية وإدارة قواعد التنبيه في مساحة نبض التفاعلية."/>
      </Head>
      <div className="min-h-screen bg-[#0E1013] text-slate-100 lg:flex" dir="rtl">
        <aside className="hidden w-[250px] shrink-0 border-l border-white/[0.07] bg-[#11151A] px-5 py-6 lg:flex lg:flex-col">
          <a href="/" className="flex items-center gap-3 px-2" aria-label="العودة إلى الصفحة الرئيسية">
            <span className="grid size-10 place-items-center rounded-xl bg-[#F5C542] text-xl font-black text-[#171717]">ن</span>
            <span><strong className="block text-lg">نبض</strong><small className="font-mono text-[10px] tracking-[.2em] text-slate-500">OMA PULSE</small></span>
          </a>
          <div className="mt-9 rounded-xl border border-white/[0.07] bg-white/[0.025] p-3">
            <div className="flex items-center gap-2"><span className="grid size-8 place-items-center rounded-lg bg-[#F5C542]/10 text-[#F5C542]"><Code2 size={15}/></span><span className="min-w-0 flex-1"><strong className="block truncate text-xs">مساحة التجربة</strong><small className="text-[10px] text-slate-500">بيئة محلية · بيانات تجريبية</small></span><ChevronDown size={14} className="text-slate-500"/></div>
          </div>
          <nav className="mt-8 space-y-1">
            <p className="mb-3 px-3 text-[10px] font-bold text-slate-600">مساحة العمل</p>
            {navItems.map(({ id, label, icon: Icon }) => <button key={id} type="button" onClick={() => setView(id)} className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-right text-xs transition ${view === id ? 'bg-[#F5C542]/10 font-bold text-[#F5C542]' : 'text-slate-400 hover:bg-white/5 hover:text-white'}`}><Icon size={16}/><span className="flex-1">{label}</span>{id === 'events' && <span className="font-mono text-[10px]">{events.length}</span>}</button>)}
          </nav>
          <div className="mt-auto space-y-1 border-t border-white/[0.07] pt-5">
            <button type="button" onClick={resetSandbox} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-xs text-slate-400 hover:bg-white/5"><Settings2 size={16}/> إعادة ضبط التجربة</button>
            <a href="https://github.com/Omar-M-Ahmad/OMA-Pulse" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs text-slate-400 hover:bg-white/5"><CircleHelp size={16}/> توثيق المشروع <ExternalLink size={12}/></a>
          </div>
        </aside>

        <main className="min-w-0 flex-1">
          <header className="sticky top-0 z-20 border-b border-white/[0.07] bg-[#0E1013]/90 px-5 py-4 backdrop-blur-xl sm:px-8">
            <div className="mx-auto flex max-w-[1500px] items-center justify-between gap-4">
              <div className="flex items-center gap-3"><a href="/" className="grid size-9 place-items-center rounded-lg bg-[#F5C542] font-black text-[#171717] lg:hidden">ن</a><div><div className="flex items-center gap-2"><p className="text-sm font-bold">{navItems.find((item) => item.id === view)?.label}</p><span className="rounded-md border border-white/10 px-2 py-0.5 text-[10px] text-slate-500">وضع التجربة</span></div><p className="mt-1 text-[10px] text-slate-500">التغييرات تحفظ محلياً في هذا المتصفح</p></div></div>
              <div className="flex items-center gap-2"><button type="button" onClick={() => setShowEventForm(true)} className="inline-flex items-center gap-2 rounded-lg bg-[#F5C542] px-3 py-2.5 text-[11px] font-bold text-[#171717] hover:bg-[#ffdc72]"><Plus size={14}/> إرسال حدث تجريبي</button><span className="grid size-9 place-items-center rounded-full border border-[#F5C542]/30 bg-[#F5C542]/10 text-xs font-bold text-[#F5C542]">ع</span></div>
            </div>
          </header>

          <div className="mx-auto max-w-[1500px] space-y-6 px-5 py-7 sm:px-8 sm:py-9">
            <div className="flex items-start gap-3 rounded-2xl border border-amber-400/20 bg-amber-400/[0.06] p-4"><AlertTriangle size={17} className="mt-0.5 shrink-0 text-amber-300"/><div className="min-w-0"><p className="text-xs font-bold text-amber-200">مساحة تجربة تفاعلية — ليست حساباً إنتاجياً</p><p className="mt-1 text-[11px] leading-6 text-amber-100/60">يمكنك إنشاء مشاريع وأحداث وقواعد تنبيه وتجربة التصفية والتصدير. تُحفظ البيانات في متصفحك فقط؛ لا تُرسل إلى خادم نبض، ومفاتيح المشاريع هنا تجريبية ولا تعمل مع محرك Rust.</p></div></div>

            {view === 'overview' && <>
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#F5C542]/20 bg-[#F5C542]/[0.07] px-3 py-1.5 text-[10px] font-bold text-[#F5C542]"><Waves size={13}/> مساحة عمل قابلة للتجربة</div><h1 className="text-2xl font-black sm:text-3xl">مرحباً بك في نبض</h1><p className="mt-2 text-sm text-slate-400">أنشئ مشروعك، أرسل أول حدث، وجرّب إدارة التنبيهات.</p></div><div className="flex flex-wrap gap-2"><button type="button" onClick={() => setShowProjectForm(true)} className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2.5 text-xs text-slate-200 hover:bg-white/5"><Plus size={14}/> مشروع جديد</button><button type="button" onClick={() => setShowEventForm(true)} className="inline-flex items-center gap-2 rounded-xl bg-[#F5C542] px-4 py-2.5 text-xs font-bold text-[#171717] hover:bg-[#ffdc72]"><Zap size={14}/> أرسل حدثاً</button></div></div>
              <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{metricCards.map((metric) => <MetricCard key={metric.label} {...metric}/>)}</section>
              <section className="grid gap-5 xl:grid-cols-[1.65fr_1fr]">
                <article className="rounded-2xl border border-white/[0.07] bg-[#15191F] p-5 sm:p-6"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-sm font-bold">حركة الأحداث</h2><p className="mt-1 text-[11px] text-slate-500">بيانات الرسم توضيحية وليست قياساً مباشراً</p></div><div className="flex rounded-lg border border-white/[0.07] bg-[#101419] p-1">{(Object.keys(trafficSeries) as (keyof typeof trafficSeries)[]).map((item) => <button key={item} type="button" onClick={() => setRange(item)} className={`rounded-md px-3 py-1.5 text-[10px] transition ${range === item ? 'bg-[#F5C542] font-bold text-[#171717]' : 'text-slate-400 hover:text-white'}`}>{item}</button>)}</div></div><TrafficChart values={trafficSeries[range]}/></article>
                <article className="rounded-2xl border border-white/[0.07] bg-[#15191F] p-5 sm:p-6"><div className="flex items-center justify-between"><div><h2 className="text-sm font-bold">ابدأ من هنا</h2><p className="mt-1 text-[11px] text-slate-500">ثلاث خطوات لتجربة المنتج</p></div><CheckCircle2 size={18} className="text-[#F5C542]"/></div><div className="mt-5 space-y-3">{[{done:projects.length>0,label:'أنشئ مشروعاً',action:()=>setShowProjectForm(true)},{done:events.length>demoEvents.length,label:'أرسل أول حدث',action:()=>setShowEventForm(true)},{done:rules.length>initialRules.length,label:'أضف قاعدة تنبيه',action:()=>setShowRuleForm(true)}].map((step,index)=><button key={step.label} type="button" onClick={step.action} className="flex w-full items-center gap-3 rounded-xl border border-white/[0.06] bg-[#101419] p-3 text-right hover:border-[#F5C542]/30"><span className={`grid size-8 place-items-center rounded-lg text-xs ${step.done?'bg-emerald-400/10 text-emerald-300':'bg-[#F5C542]/10 text-[#F5C542]'}`}>{step.done?<Check size={15}/>:index+1}</span><span className="flex-1 text-xs font-semibold">{step.label}</span><ArrowLeft size={14} className="text-slate-500"/></button>)}</div></article>
              </section>
              <section className="rounded-2xl border border-white/[0.07] bg-[#15191F] p-5 sm:p-6"><div className="mb-4 flex items-center justify-between"><div><h2 className="text-sm font-bold">أحدث الأحداث</h2><p className="mt-1 text-[11px] text-slate-500">الأحداث المضافة في مساحة التجربة</p></div><button type="button" onClick={()=>setView('events')} className="text-[11px] text-[#F5C542] hover:underline">فتح المستكشف</button></div><EventList events={events.slice(0,5)}/></section>
            </>}

            {view === 'projects' && <section className="space-y-5"><div className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-2xl font-black">مشاريعك</h1><p className="mt-2 text-sm text-slate-400">أنشئ مساحات منفصلة لتجربة مصادر الأحداث.</p></div><button type="button" onClick={()=>setShowProjectForm(true)} className="inline-flex items-center gap-2 rounded-xl bg-[#F5C542] px-4 py-2.5 text-xs font-bold text-[#171717]"><Plus size={14}/> إنشاء مشروع</button></div>{projects.length===0?<EmptyState title="لا توجد مشاريع بعد" description="أنشئ مشروعك الأول لتظهر هنا تفاصيله ومفتاحه التجريبي." action="إنشاء أول مشروع" onAction={()=>setShowProjectForm(true)}/>:<div className="grid gap-4 md:grid-cols-2">{projects.map((project)=><article key={project.id} className="rounded-2xl border border-white/[0.07] bg-[#15191F] p-5"><div className="flex items-start justify-between"><span className="grid size-10 place-items-center rounded-xl bg-[#F5C542]/10 text-[#F5C542]"><Server size={18}/></span><span className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-2.5 py-1 text-[10px] text-emerald-300">مشروع تجريبي</span></div><h2 className="mt-4 text-base font-bold">{project.name}</h2><p className="mt-1 text-[11px] text-slate-500">البيئة: {project.environment} · أُنشئ في {project.createdAt}</p><div className="mt-5 rounded-xl border border-white/[0.06] bg-[#101419] p-3"><p className="mb-2 text-[10px] text-slate-500">مفتاح تجريبي — لا يعمل مع المحرك</p><div className="flex items-center gap-2"><code className="min-w-0 flex-1 truncate font-mono text-[10px] text-slate-300">{project.key}</code><button type="button" onClick={()=>{void navigator.clipboard?.writeText(project.key);setToast('نُسخ المفتاح التجريبي.')}} aria-label="نسخ المفتاح" className="rounded-lg p-2 text-slate-400 hover:bg-white/5"><Copy size={14}/></button></div></div></article>)}</div>}</section>}

            {view === 'events' && <section className="space-y-5"><div className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-2xl font-black">مستكشف الأحداث</h1><p className="mt-2 text-sm text-slate-400">ابحث في الأحداث التجريبية وصفّها ثم صدّر النتائج.</p></div><div className="flex gap-2"><button type="button" onClick={()=>downloadCsv(filteredEvents)} className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2.5 text-xs hover:bg-white/5"><ArrowDownToLine size={14}/> تصدير CSV</button><button type="button" onClick={()=>setShowEventForm(true)} className="inline-flex items-center gap-2 rounded-xl bg-[#F5C542] px-4 py-2.5 text-xs font-bold text-[#171717]"><Plus size={14}/> إرسال حدث</button></div></div><div className="flex flex-wrap gap-2 rounded-2xl border border-white/[0.07] bg-[#15191F] p-4"><label className="flex min-w-[220px] flex-1 items-center gap-2 rounded-lg border border-white/[0.08] px-3 py-2"><Search size={14} className="text-slate-500"/><input value={query} onChange={(event)=>setQuery(event.target.value)} placeholder="ابحث بالاسم أو المصدر أو المعرّف" className="w-full bg-transparent text-xs outline-none placeholder:text-slate-600"/></label><select value={filter} onChange={(event)=>setFilter(event.target.value)} aria-label="تصفية حالة الحدث" className="rounded-lg border border-white/[0.08] bg-[#101419] px-3 py-2 text-xs text-slate-300 outline-none"><option>الكل</option><option>نجح</option><option>تحذير</option><option>فشل</option></select></div><div className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#15191F]"><EventList events={filteredEvents}/><div className="border-t border-white/[0.06] px-5 py-3 text-[10px] text-slate-500">عرض {filteredEvents.length} من {events.length} أحداث محفوظة محلياً</div></div></section>}

            {view === 'rules' && <section className="space-y-5"><div className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-2xl font-black">قواعد التنبيه</h1><p className="mt-2 text-sm text-slate-400">أنشئ قواعد توضيحية وحدد متى تحتاج إلى مراجعة.</p></div><button type="button" onClick={()=>setShowRuleForm(true)} className="inline-flex items-center gap-2 rounded-xl bg-[#F5C542] px-4 py-2.5 text-xs font-bold text-[#171717]"><Plus size={14}/> قاعدة جديدة</button></div>{rules.length===0?<EmptyState title="لا توجد قواعد تنبيه" description="أضف قاعدة لتجربة إدارة التنبيهات." action="إنشاء قاعدة" onAction={()=>setShowRuleForm(true)}/>:<div className="space-y-3">{rules.map((rule)=><article key={rule.id} className="flex flex-wrap items-center gap-4 rounded-2xl border border-white/[0.07] bg-[#15191F] p-5"><span className="grid size-10 place-items-center rounded-xl bg-amber-300/10 text-amber-300"><Bell size={18}/></span><div className="min-w-0 flex-1"><h2 className="text-sm font-bold">{rule.name}</h2><p className="mt-1 font-mono text-[10px] text-slate-500">{rule.eventName} · الحد: {rule.threshold}</p></div><button type="button" onClick={()=>setRules((current)=>current.map((item)=>item.id===rule.id?{...item,enabled:!item.enabled}:item))} className={`rounded-full px-3 py-1.5 text-[10px] ${rule.enabled?'bg-emerald-400/10 text-emerald-300':'bg-white/5 text-slate-400'}`}>{rule.enabled?'مفعّلة':'متوقفة'}</button><button type="button" onClick={()=>setRules((current)=>current.filter((item)=>item.id!==rule.id))} aria-label="حذف القاعدة" className="rounded-lg p-2 text-slate-500 hover:bg-rose-400/10 hover:text-rose-300"><Trash2 size={15}/></button></article>)}</div>}<p className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-4 text-[11px] leading-6 text-slate-500">هذه القواعد قابلة للإدارة داخل تجربة المتصفح، لكنها لا تراقب تدفقاً حقيقياً ولا ترسل إشعارات فعلية حتى ربطها بخدمة التنبيهات الخلفية.</p></section>}

            <footer className="flex flex-wrap justify-between gap-2 border-t border-white/[0.07] py-5 text-[10px] text-slate-600"><span>نبض · OMA Pulse — بيئة تجربة محلية</span><span className="flex items-center gap-1"><ShieldCheck size={11}/> لا يتم إرسال بياناتك إلى خادم</span></footer>
          </div>
        </main>
      </div>

      {toast && <div role="status" className="fixed bottom-5 left-5 z-50 flex max-w-sm items-center gap-2 rounded-xl border border-emerald-400/20 bg-[#15191F] px-4 py-3 text-xs text-emerald-200 shadow-2xl"><CheckCircle2 size={16}/>{toast}</div>}
      {newKey && <Modal title="تم إنشاء المشروع" onClose={()=>setNewKey('')}><div className="space-y-4"><p className="text-xs leading-6 text-slate-400">هذا مفتاح تجريبي للعرض فقط. لن يقبل محرك Rust هذا المفتاح، ولا تستخدمه في أي تطبيق حقيقي.</p><div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#0E1013] p-3"><code className="min-w-0 flex-1 break-all font-mono text-xs text-[#F5C542]">{newKey}</code><button type="button" onClick={()=>{void navigator.clipboard?.writeText(newKey);setToast('نُسخ المفتاح التجريبي.')}} className="rounded-lg p-2 text-slate-400 hover:bg-white/5"><Copy size={15}/></button></div><button type="button" onClick={()=>setNewKey('')} className="w-full rounded-xl bg-[#F5C542] px-4 py-3 text-xs font-bold text-[#171717]">فهمت</button></div></Modal>}
      {showProjectForm && <Modal title="إنشاء مشروع" onClose={()=>setShowProjectForm(false)}><form onSubmit={createProject} className="space-y-4"><Field label="اسم المشروع"><input required maxLength={80} value={projectName} onChange={(event)=>setProjectName(event.target.value)} placeholder="مثال: متجر إلكتروني" className="w-full rounded-xl border border-white/10 bg-[#0E1013] px-3 py-3 text-sm outline-none focus:border-[#F5C542]/50"/></Field><Field label="البيئة"><select value={environment} onChange={(event)=>setEnvironment(event.target.value)} className="w-full rounded-xl border border-white/10 bg-[#0E1013] px-3 py-3 text-sm outline-none"><option>الإنتاج</option><option>الاختبار</option><option>التطوير</option></select></Field><p className="text-[10px] leading-5 text-slate-500">سيُنشأ المشروع داخل المتصفح، مع مفتاح تجريبي غير متصل بالمحرك.</p><button className="w-full rounded-xl bg-[#F5C542] px-4 py-3 text-xs font-bold text-[#171717]">إنشاء المشروع</button></form></Modal>}
      {showEventForm && <Modal title="إرسال حدث تجريبي" onClose={()=>setShowEventForm(false)}><form onSubmit={sendEvent} className="space-y-4"><Field label="اسم الحدث"><input required maxLength={160} value={eventName} onChange={(event)=>setEventName(event.target.value)} placeholder="order.created" className="w-full rounded-xl border border-white/10 bg-[#0E1013] px-3 py-3 font-mono text-xs outline-none focus:border-[#F5C542]/50"/></Field><Field label="المصدر"><input required maxLength={120} value={eventSource} onChange={(event)=>setEventSource(event.target.value)} placeholder="store-api" className="w-full rounded-xl border border-white/10 bg-[#0E1013] px-3 py-3 font-mono text-xs outline-none focus:border-[#F5C542]/50"/></Field><p className="text-[10px] leading-5 text-slate-500">سيُضاف الحدث إلى سجل هذه التجربة فقط. حالة الحدث وزمنه محاكاة محلية.</p><button className="w-full rounded-xl bg-[#F5C542] px-4 py-3 text-xs font-bold text-[#171717]">إضافة الحدث إلى السجل</button></form></Modal>}
      {showRuleForm && <Modal title="إنشاء قاعدة تنبيه" onClose={()=>setShowRuleForm(false)}><form onSubmit={createRule} className="space-y-4"><Field label="اسم القاعدة"><input required maxLength={80} value={ruleName} onChange={(event)=>setRuleName(event.target.value)} placeholder="ارتفاع معدل الأخطاء" className="w-full rounded-xl border border-white/10 bg-[#0E1013] px-3 py-3 text-sm outline-none focus:border-[#F5C542]/50"/></Field><Field label="اسم الحدث"><input required value={ruleEvent} onChange={(event)=>setRuleEvent(event.target.value)} className="w-full rounded-xl border border-white/10 bg-[#0E1013] px-3 py-3 font-mono text-xs outline-none"/></Field><Field label="حد التفعيل التوضيحي"><input required min="1" type="number" value={ruleThreshold} onChange={(event)=>setRuleThreshold(event.target.value)} className="w-full rounded-xl border border-white/10 bg-[#0E1013] px-3 py-3 text-sm outline-none"/></Field><button className="w-full rounded-xl bg-[#F5C542] px-4 py-3 text-xs font-bold text-[#171717]">حفظ القاعدة</button></form></Modal>}
    </>
  );
}

function EventList({ events }: { events: EventItem[] }) {
  if (events.length === 0) return <p className="p-10 text-center text-xs text-slate-500">لا توجد أحداث تطابق الاختيار.</p>;
  return <div className="overflow-x-auto"><table className="w-full min-w-[680px] text-right"><thead className="bg-white/[0.02] text-[10px] text-slate-500"><tr>{['معرّف الحدث','اسم الحدث','المصدر','البيئة','الحالة','زمن المعالجة'].map((heading)=><th key={heading} className="px-5 py-3 font-medium">{heading}</th>)}</tr></thead><tbody className="divide-y divide-white/[0.05]">{events.map((event)=><tr key={event.id} className="transition hover:bg-white/[0.02]"><td className="px-5 py-4 font-mono text-[10px] text-slate-500">{event.id}</td><td className="px-5 py-4 font-mono text-[11px] text-slate-200">{event.name}</td><td className="px-5 py-4 font-mono text-[10px] text-slate-400">{event.source}</td><td className="px-5 py-4 text-[10px] text-slate-400">{event.environment}</td><td className="px-5 py-4"><span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[10px] ${event.status==='نجح'?'bg-emerald-400/10 text-emerald-300':event.status==='فشل'?'bg-rose-400/10 text-rose-300':'bg-amber-300/10 text-amber-200'}`}><span className="size-1.5 rounded-full bg-current"/>{event.status}</span></td><td className="px-5 py-4 font-mono text-[10px] text-slate-400">{event.latency} ms</td></tr>)}</tbody></table></div>;
}

function EmptyState({ title, description, action, onAction }: { title: string; description: string; action: string; onAction: () => void }) {
  return <div className="rounded-2xl border border-dashed border-white/10 bg-[#15191F] px-5 py-14 text-center"><Database size={24} className="mx-auto text-slate-500"/><h2 className="mt-4 text-sm font-bold">{title}</h2><p className="mt-2 text-xs text-slate-500">{description}</p><button type="button" onClick={onAction} className="mt-5 rounded-xl bg-[#F5C542] px-4 py-2.5 text-xs font-bold text-[#171717]">{action}</button></div>;
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block space-y-2"><span className="block text-xs font-semibold text-slate-300">{label}</span>{children}</label>;
}

function Modal({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  return <div role="presentation" onMouseDown={(event)=>{if(event.target===event.currentTarget)onClose();}} className="fixed inset-0 z-40 grid place-items-center bg-black/70 p-4 backdrop-blur-sm"><section role="dialog" aria-modal="true" aria-label={title} className="w-full max-w-md rounded-2xl border border-white/10 bg-[#15191F] p-5 shadow-2xl"><div className="mb-5 flex items-center justify-between"><h2 className="text-base font-bold">{title}</h2><button type="button" onClick={onClose} aria-label="إغلاق" className="rounded-lg p-2 text-slate-400 hover:bg-white/5"><X size={16}/></button></div>{children}</section></div>;
}
