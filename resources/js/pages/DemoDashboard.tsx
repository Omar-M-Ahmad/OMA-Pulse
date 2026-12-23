import { useMemo, useState } from 'react';
import { Head } from '@inertiajs/react';
import {
  Activity, AlertTriangle, ArrowDownToLine, ArrowLeft, Bell, ChevronDown,
  CircleHelp, Clock3, Command, Database, ExternalLink, Filter, Gauge,
  LayoutDashboard, Radio, Search, Server, Settings2, ShieldCheck, Waves, Zap,
} from 'lucide-react';
import MetricCard from '../components/MetricCard';
import TrafficChart from '../components/TrafficChart';
import { demoAlerts, demoEvents, demoMetrics, demoSources, trafficSeries } from '../data/demo-dashboard';

const navGroups = [
  { title: 'مساحة العمل', items: [{ label: 'نظرة عامة', icon: LayoutDashboard, active: true }, { label: 'مستكشف الأحداث', icon: Activity }, { label: 'التنبيهات', icon: Bell, count: '3' }] },
  { title: 'الإدارة', items: [{ label: 'المشاريع', icon: Server }, { label: 'مصادر البيانات', icon: Radio }, { label: 'التكاملات', icon: Zap }] },
];

export default function DemoDashboard() {
  const [range, setRange] = useState<keyof typeof trafficSeries>('24 ساعة');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('الكل');
  const filteredEvents = useMemo(() => demoEvents.filter((event) => {
    const matchesQuery = `${event.name} ${event.source} ${event.id}`.toLowerCase().includes(query.toLowerCase());
    const matchesFilter = filter === 'الكل' || event.status === filter;
    return matchesQuery && matchesFilter;
  }), [query, filter]);

  return (
    <>
      <Head title="لوحة المراقبة التجريبية">
        <meta name="robots" content="noindex,nofollow"/>
        <meta name="description" content="معاينة توضيحية للوحة مراقبة نبض."/>
      </Head>
      <div className="min-h-screen bg-[#0E1013] text-slate-100 lg:flex" dir="rtl">
        <aside className="hidden w-[250px] shrink-0 border-l border-white/[0.07] bg-[#11151A] px-5 py-6 lg:flex lg:flex-col">
          <a href="/" className="flex items-center gap-3 px-2" aria-label="العودة إلى الصفحة الرئيسية">
            <span className="grid size-10 place-items-center rounded-xl bg-[#F5C542] text-xl font-black text-[#171717]">ن</span>
            <span><strong className="block text-lg">نبض</strong><small className="font-mono text-[10px] tracking-[.2em] text-slate-500">OMA PULSE</small></span>
          </a>
          <div className="mt-9 rounded-xl border border-white/[0.07] bg-white/[0.025] p-3">
            <div className="flex items-center gap-2"><span className="grid size-8 place-items-center rounded-lg bg-[#F5C542]/10 text-[#F5C542]"><Command size={15}/></span><span className="min-w-0 flex-1"><strong className="block truncate text-xs">مساحة عمر التجريبية</strong><small className="text-[10px] text-slate-500">الخطة المجانية · بيئة عرض</small></span><ChevronDown size={14} className="text-slate-500"/></div>
          </div>
          <nav className="mt-8 space-y-7">
            {navGroups.map((group) => <div key={group.title}><p className="mb-3 px-3 text-[10px] font-bold text-slate-600">{group.title}</p><div className="space-y-1">{group.items.map(({ label, icon: Icon, active, count }) => <a key={label} href={label === 'نظرة عامة' ? '#overview' : '#events'} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs transition ${active ? 'bg-[#F5C542]/10 font-bold text-[#F5C542]' : 'text-slate-400 hover:bg-white/5 hover:text-white'}`}><Icon size={16}/><span className="flex-1">{label}</span>{count && <span className="rounded-md bg-rose-400/10 px-1.5 py-0.5 text-[10px] text-rose-300">{count}</span>}</a>)}</div></div>)}
          </nav>
          <div className="mt-auto space-y-1 border-t border-white/[0.07] pt-5"><a href="#sources" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs text-slate-400 hover:bg-white/5"><Settings2 size={16}/> الإعدادات</a><a href="https://github.com/Omar-M-Ahmad/OMA-Pulse" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs text-slate-400 hover:bg-white/5"><CircleHelp size={16}/> توثيق المشروع <ExternalLink size={12}/></a></div>
        </aside>

        <main id="overview" className="min-w-0 flex-1">
          <header className="sticky top-0 z-10 border-b border-white/[0.07] bg-[#0E1013]/90 px-5 py-4 backdrop-blur-xl sm:px-8">
            <div className="mx-auto flex max-w-[1500px] items-center justify-between gap-4">
              <div className="flex items-center gap-3"><a href="/" className="grid size-9 place-items-center rounded-lg bg-[#F5C542] font-black text-[#171717] lg:hidden">ن</a><div><div className="flex items-center gap-2"><p className="text-sm font-bold">نظرة عامة</p><span className="rounded-md border border-white/10 px-2 py-0.5 text-[10px] text-slate-500">المشروع الافتراضي</span></div><p className="mt-1 text-[10px] text-slate-500">آخر تحديث توضيحي: منذ لحظات</p></div></div>
              <div className="flex items-center gap-2 sm:gap-3"><span className="hidden items-center gap-2 rounded-lg border border-white/[0.08] px-3 py-2 text-[11px] text-slate-400 sm:flex"><Search size={13}/> ابحث في نبض <kbd className="rounded bg-white/5 px-1.5 py-0.5 font-mono text-[9px]">⌘ K</kbd></span><button type="button" aria-label="التنبيهات" className="relative grid size-9 place-items-center rounded-lg border border-white/[0.08] text-slate-400"><Bell size={16}/><span className="absolute right-2 top-2 size-1.5 rounded-full bg-rose-400"/></button><span className="grid size-9 place-items-center rounded-full border border-[#F5C542]/30 bg-[#F5C542]/10 text-xs font-bold text-[#F5C542]">ع</span></div>
            </div>
          </header>

          <div className="mx-auto max-w-[1500px] space-y-6 px-5 py-7 sm:px-8 sm:py-9">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div><div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#F5C542]/20 bg-[#F5C542]/[0.07] px-3 py-1.5 text-[10px] font-bold text-[#F5C542]"><Waves size={13}/> معاينة تفاعلية</div><h1 className="text-2xl font-black sm:text-3xl">مرحباً بك في نبض</h1><p className="mt-2 text-sm text-slate-400">هذه صورة تشغيلية توضيحية لما ستراه عند ربط مشاريعك ومصادر الأحداث.</p></div>
              <div className="flex flex-wrap items-center gap-2"><button type="button" className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2.5 text-xs text-slate-300 hover:bg-white/5"><Filter size={14}/> تصفية</button><button type="button" className="inline-flex items-center gap-2 rounded-xl bg-[#F5C542] px-4 py-2.5 text-xs font-bold text-[#171717] hover:bg-[#ffdc72]"><ArrowDownToLine size={14}/> تصدير التقرير</button></div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border border-amber-400/20 bg-amber-400/[0.06] p-4"><span className="mt-0.5 text-amber-300"><AlertTriangle size={17}/></span><div className="min-w-0"><p className="text-xs font-bold text-amber-200">بيانات تجريبية — ليست بيانات تشغيل فعلية</p><p className="mt-1 text-[11px] leading-6 text-amber-100/60">الأرقام والأحداث والتنبيهات المعروضة مولّدة لأغراض العرض فقط. لم يتم ربط هذه اللوحة بعد بمحرك Rust أو قاعدة ClickHouse، ولا تمثل نشاط مستخدمين حقيقيين.</p></div></div>

            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{demoMetrics.map((metric) => <MetricCard key={metric.label} {...metric}/>)}</section>

            <section className="grid gap-5 xl:grid-cols-[1.65fr_1fr]">
              <article className="rounded-2xl border border-white/[0.07] bg-[#15191F] p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-sm font-bold">حركة الأحداث</h2><p className="mt-1 text-[11px] text-slate-500">عدد الأحداث المستقبلة خلال الفترة المحددة</p></div><div className="flex rounded-lg border border-white/[0.07] bg-[#101419] p-1">{(Object.keys(trafficSeries) as (keyof typeof trafficSeries)[]).map((item) => <button key={item} type="button" onClick={() => setRange(item)} className={`rounded-md px-3 py-1.5 text-[10px] transition ${range === item ? 'bg-[#F5C542] font-bold text-[#171717]' : 'text-slate-400 hover:text-white'}`}>{item}</button>)}</div></div>
                <div className="mt-5 flex items-end gap-3"><strong className="font-mono text-3xl">128,430</strong><span className="mb-1 text-[11px] text-emerald-400">↑ 12.8%</span></div>
                <TrafficChart values={trafficSeries[range]}/>
              </article>
              <article className="rounded-2xl border border-white/[0.07] bg-[#15191F] p-5 sm:p-6">
                <div className="flex items-center justify-between"><div><h2 className="text-sm font-bold">التنبيهات النشطة</h2><p className="mt-1 text-[11px] text-slate-500">حالات تتطلب المراجعة</p></div><span className="rounded-lg bg-rose-400/10 px-2.5 py-1 text-xs font-bold text-rose-300">03</span></div>
                <div className="mt-5 space-y-4">{demoAlerts.map((alert) => <div key={alert.title} className="flex gap-3 border-b border-white/[0.06] pb-4 last:border-0 last:pb-0"><span className={`mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg ${alert.level === 'critical' ? 'bg-rose-400/10 text-rose-300' : 'bg-amber-300/10 text-amber-300'}`}><AlertTriangle size={15}/></span><div className="min-w-0 flex-1"><p className="text-xs font-semibold leading-5 text-slate-200">{alert.title}</p><p className="mt-1 font-mono text-[10px] text-slate-500">{alert.source}</p><p className="mt-2 text-[10px] text-slate-400">{alert.detail}</p><p className="mt-2 text-[10px] text-slate-600">{alert.time}</p></div></div>)}</div>
                <a href="#events" className="mt-5 flex items-center justify-center gap-2 rounded-lg border border-white/[0.08] py-2.5 text-[11px] text-slate-400 hover:bg-white/5">عرض سجل الأحداث <ArrowLeft size={13}/></a>
              </article>
            </section>

            <section id="events" className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#15191F]">
              <div className="flex flex-col justify-between gap-4 border-b border-white/[0.07] p-5 sm:flex-row sm:items-center sm:px-6"><div><h2 className="text-sm font-bold">أحدث الأحداث</h2><p className="mt-1 text-[11px] text-slate-500">سجل توضيحي لأحداث واردة من مصادر مختلفة</p></div><div className="flex flex-wrap gap-2"><label className="flex items-center gap-2 rounded-lg border border-white/[0.08] px-3 py-2"><Search size={13} className="text-slate-500"/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="ابحث عن حدث أو مصدر..." className="w-40 bg-transparent text-[11px] text-white outline-none placeholder:text-slate-600 sm:w-52"/></label><select value={filter} onChange={(event) => setFilter(event.target.value)} aria-label="تصفية حالة الحدث" className="rounded-lg border border-white/[0.08] bg-[#101419] px-3 py-2 text-[11px] text-slate-300 outline-none"><option>الكل</option><option>نجح</option><option>تحذير</option><option>فشل</option></select></div></div>
              <div className="overflow-x-auto"><table className="w-full min-w-[720px] text-right"><thead className="bg-white/[0.02] text-[10px] text-slate-500"><tr>{['معرّف الحدث','اسم الحدث','المصدر','البيئة','الحالة','زمن المعالجة','وقت الاستقبال'].map((heading) => <th key={heading} className="px-5 py-3 font-medium">{heading}</th>)}</tr></thead><tbody className="divide-y divide-white/[0.05]">{filteredEvents.map((event) => <tr key={event.id} className="transition hover:bg-white/[0.02]"><td className="px-5 py-4 font-mono text-[10px] text-slate-500">{event.id}</td><td className="px-5 py-4 font-mono text-[11px] text-slate-200">{event.name}</td><td className="px-5 py-4 font-mono text-[10px] text-slate-400">{event.source}</td><td className="px-5 py-4 text-[10px] text-slate-400">{event.environment}</td><td className="px-5 py-4"><span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[10px] ${event.status === 'نجح' ? 'bg-emerald-400/10 text-emerald-300' : event.status === 'فشل' ? 'bg-rose-400/10 text-rose-300' : 'bg-amber-300/10 text-amber-200'}`}><span className="size-1.5 rounded-full bg-current"/>{event.status}</span></td><td className="px-5 py-4 font-mono text-[10px] text-slate-400">{event.latency} ms</td><td className="px-5 py-4 text-[10px] text-slate-500">{event.time}</td></tr>)}</tbody></table>{filteredEvents.length === 0 && <p className="p-8 text-center text-xs text-slate-500">لا توجد أحداث تطابق البحث.</p>}</div>
              <div className="flex items-center justify-between border-t border-white/[0.06] px-5 py-3 text-[10px] text-slate-500"><span>عرض {filteredEvents.length} من {demoEvents.length} أحداث تجريبية</span><span>بيانات ثابتة للمعاينة</span></div>
            </section>

            <section id="sources" className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
              <article className="rounded-2xl border border-white/[0.07] bg-[#15191F] p-5 sm:p-6"><div className="flex items-center justify-between"><div><h2 className="text-sm font-bold">مصادر البيانات</h2><p className="mt-1 text-[11px] text-slate-500">خدمات مرتبطة بالمشروع الافتراضي</p></div><span className="text-[10px] text-emerald-400">4 مصادر سليمة</span></div><div className="mt-4 grid gap-3 sm:grid-cols-2">{demoSources.map((source) => <div key={source.name} className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-[#101419] p-3"><span className="grid size-9 place-items-center rounded-lg bg-emerald-400/10 text-emerald-300"><Database size={16}/></span><span className="min-w-0 flex-1"><strong className="block truncate font-mono text-[11px]">{source.name}</strong><small className="mt-1 block text-[10px] text-slate-500">{source.detail}</small></span><span className="text-left"><strong className="block font-mono text-[11px]">{source.events}</strong><small className="mt-1 block text-[9px] text-emerald-400">{source.status}</small></span></div>)}</div></article>
              <article className="rounded-2xl border border-white/[0.07] bg-[#15191F] p-5 sm:p-6"><div className="flex items-center gap-2"><Gauge size={16} className="text-[#F5C542]"/><h2 className="text-sm font-bold">صحة المنظومة</h2></div><div className="mt-5 flex items-center gap-3"><span className="grid size-11 place-items-center rounded-full bg-emerald-400/10 text-emerald-300"><ShieldCheck size={21}/></span><div><p className="text-sm font-bold text-emerald-300">جميع الأنظمة مستقرة</p><p className="mt-1 text-[10px] text-slate-500">حالة توضيحية وليست فحصاً مباشراً للخدمات</p></div></div><div className="mt-5 space-y-3">{[{label:'محرك استقبال الأحداث',value:'جاهز للربط'},{label:'قاعدة التحليلات',value:'جاهزة للربط'},{label:'قناة التحديثات الفورية',value:'قيد التطوير'}].map((item) => <div key={item.label} className="flex items-center justify-between border-b border-white/[0.06] pb-3 last:border-0 last:pb-0"><span className="text-[11px] text-slate-400">{item.label}</span><span className="text-[10px] text-slate-500">{item.value}</span></div>)}</div></article>
            </section>
            <footer className="flex flex-wrap justify-between gap-2 border-t border-white/[0.07] py-5 text-[10px] text-slate-600"><span>نبض · OMA Pulse — معاينة واجهة غير متصلة ببيانات تشغيل</span><span className="flex items-center gap-1"><Clock3 size={11}/> جميع الأرقام افتراضية</span></footer>
          </div>
        </main>
      </div>
    </>
  );
}
