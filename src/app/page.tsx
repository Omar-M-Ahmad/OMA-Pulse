import Link from "next/link";
import { Activity, ArrowLeft, ArrowUpLeft, BellRing, Check, ChevronLeft, CircleDot, Code2, Gauge, Layers3, Radio, ShieldCheck, Waypoints, Zap } from "lucide-react";

const features = [
  { icon: Radio, title: "استقبال موثوق للأحداث", text: "اجمع الأحداث من خدماتك وتطبيقاتك عبر واجهة استقبال مصممة للتعامل مع التدفق المستمر." },
  { icon: Waypoints, title: "معالجة لحظية", text: "تحقق من البيانات ونظّم تدفقها واجمع المؤشرات دون تحميل طبقة التطبيق أعمالاً لا تحتاجها." },
  { icon: Activity, title: "فهم ما يحدث", text: "استكشف الأحداث، راقب الاتجاهات، واكتشف الأنماط غير المعتادة قبل أن تتحول إلى مشكلة." },
  { icon: BellRing, title: "تنبيهات قابلة للتصرف", text: "أنشئ قواعد تنبيه واضحة، وحدد شروطها والجهات التي ينبغي إخطارها." },
  { icon: Gauge, title: "أداء قابل للقياس", text: "راقب معدل المعالجة وزمن الاستجابة، واختبر قدرة المحرك تحت أحمال مختلفة." },
  { icon: ShieldCheck, title: "حوكمة وأمان", text: "نظّم الوصول إلى المشاريع والبيئات، واحتفظ بسجل واضح للأنشطة والتغييرات." }
];

const sampleEvents = [
  { time: "14:32:08.421", name: "payment.completed", source: "billing-api", state: "تمت المعالجة", tone: "green" },
  { time: "14:32:08.106", name: "user.signed_in", source: "identity", state: "تمت المعالجة", tone: "green" },
  { time: "14:32:07.892", name: "queue.backlog", source: "worker-03", state: "تحتاج مراجعة", tone: "orange" }
];

function BrandMark() {
  return <span className="grid size-9 place-items-center rounded-xl border border-orange-500/30 bg-orange-500/10 text-[#ff6a1a]"><Activity size={19} strokeWidth={2.4} /></span>;
}

function DashboardPreview() {
  return (
    <div className="panel orange-glow relative mx-auto w-full max-w-[590px] overflow-hidden rounded-2xl p-4 shadow-2xl sm:p-5">
      <div className="mb-5 flex items-center justify-between border-b border-white/[.07] pb-4">
        <div className="flex items-center gap-3"><BrandMark /><div><p className="text-sm font-bold">نظرة عامة</p><p className="text-[11px] muted">بيئة الإنتاج · المشروع الرئيسي</p></div></div>
        <span className="flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/[.07] px-3 py-1 text-[10px] text-emerald-300"><span className="size-1.5 rounded-full bg-emerald-400" /> النظام يعمل</span>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {[{label:"الأحداث المستقبلة",value:"24,891",sub:"خلال آخر ساعة"},{label:"معدل المعالجة",value:"412",sub:"حدث في الثانية"},{label:"زمن الاستجابة",value:"18 ms",sub:"متوسط المعالجة"}].map((m)=><div key={m.label} className="rounded-xl border border-white/[.06] bg-white/[.025] p-3"><p className="text-[10px] muted">{m.label}</p><p className="mt-2 font-mono text-xl font-semibold tracking-tight">{m.value}</p><p className="mt-1 text-[10px] muted">{m.sub}</p></div>)}
      </div>
      <div className="mt-3 rounded-xl border border-white/[.06] bg-black/20 p-4">
        <div className="mb-4 flex items-center justify-between"><div><p className="text-xs font-semibold">تدفق الأحداث</p><p className="mt-1 text-[10px] muted">نشاط الاستقبال بمرور الوقت</p></div><span className="font-mono text-[10px] text-[#ff9a65]">LIVE PREVIEW</span></div>
        <div className="flex h-24 items-end gap-1.5" aria-label="رسم توضيحي لتدفق الأحداث">
          {[30,42,35,55,46,68,50,62,44,76,58,88,65,72,52,92,70,82,61,74,96,67,80,58,72,90,64,84,70,100,76,88].map((h,i)=><span key={i} className="min-w-0 flex-1 rounded-t-sm bg-gradient-to-t from-[#c94c12] to-[#ff8a4b] opacity-80" style={{height:`${h}%`}} />)}
        </div>
        <div className="mt-2 flex justify-between font-mono text-[9px] text-[#626b77]" dir="ltr"><span>14:00</span><span>14:15</span><span>14:30</span><span>NOW</span></div>
      </div>
      <div className="mt-3 overflow-hidden rounded-xl border border-white/[.06]">
        <div className="flex items-center justify-between border-b border-white/[.06] px-3 py-2.5"><p className="text-xs font-semibold">أحدث الأحداث</p><span className="text-[10px] text-[#ff9a65]">عرض الكل</span></div>
        {sampleEvents.map((event)=><div key={event.name} className="flex items-center justify-between gap-2 border-b border-white/[.04] px-3 py-3 last:border-0"><div className="min-w-0"><p className="truncate font-mono text-[10px]" dir="ltr">{event.name}</p><p className="mt-1 text-[9px] muted">{event.source} · {event.time}</p></div><span className={`shrink-0 text-[9px] ${event.tone==="green"?"text-emerald-300":"text-orange-300"}`}>{event.state}</span></div>)}
      </div>
      <p className="mt-3 text-center text-[10px] text-[#77808b]">معاينة توضيحية — الأرقام والأحداث ليست بيانات تشغيل فعلية</p>
    </div>
  );
}

export default function HomePage() {
  return (
    <main className="overflow-hidden">
      <header className="relative z-10 border-b border-white/[.06]">
        <nav className="shell flex h-[76px] items-center justify-between">
          <Link href="/" className="flex items-center gap-3" aria-label="نبض - الصفحة الرئيسية"><BrandMark /><span className="text-lg font-extrabold tracking-tight">نبض<span className="mr-1 text-[#ff6a1a]">.</span></span><span className="mr-1 border-r border-white/10 pr-3 text-[10px] tracking-[.18em] text-[#8b929c]">OMA</span></Link>
          <div className="hidden items-center gap-8 text-[13px] text-[#aeb4bd] md:flex"><a href="#features" className="transition hover:text-white">المزايا</a><a href="#architecture" className="transition hover:text-white">كيف يعمل</a><a href="#about" className="transition hover:text-white">عن نبض</a></div>
          <Link href="/dashboard" className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[.04] px-4 py-2.5 text-xs font-semibold transition hover:border-[#ff6a1a]/50 hover:bg-[#ff6a1a]/10">استكشف لوحة المراقبة <ArrowUpLeft size={14} /></Link>
        </nav>
      </header>

      <section className="relative">
        <div className="grid-glow pointer-events-none absolute inset-x-0 top-0 h-[650px]" />
        <div className="shell relative grid items-center gap-14 pb-24 pt-20 lg:grid-cols-[.9fr_1.1fr] lg:gap-10 lg:pb-32 lg:pt-28">
          <div>
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-[#ff6a1a]/20 bg-[#ff6a1a]/[.07] px-3 py-1.5 text-[11px] text-[#ff9a65]"><span className="size-1.5 animate-pulse rounded-full bg-[#ff6a1a]" /> رؤية لحظية لما يحدث داخل أنظمتك</div>
            <h1 className="max-w-[620px] text-[clamp(2.7rem,6vw,5.1rem)] leading-[1.22] font-extrabold tracking-tight">كل ما يحدث في أنظمتك، <span className="text-[#ff6a1a]">في نبض واحد.</span></h1>
            <p className="mt-7 max-w-[510px] text-base leading-8 text-[#a0a8b3]">استقبل الأحداث، افهم تدفق البيانات، اكتشف الحالات غير المعتادة، وتصرّف قبل أن تتفاقم المشكلات. منصة واحدة تمنح فريقك رؤية أوضح.</p>
            <div className="mt-9 flex flex-wrap items-center gap-3"><Link href="/dashboard" className="group flex items-center gap-3 rounded-xl bg-[#ff6a1a] px-5 py-3.5 text-sm font-bold text-[#17100b] transition hover:bg-[#ff8544]">استكشف المنتج <ArrowLeft size={16} className="transition group-hover:-translate-x-1" /></Link><a href="#features" className="rounded-xl border border-white/10 px-5 py-3.5 text-sm font-semibold text-[#d2d6dc] transition hover:bg-white/[.04]">اكتشف المزايا</a></div>
            <div className="mt-12 flex flex-wrap gap-x-7 gap-y-3 text-[11px] text-[#7f8894]"><span className="flex items-center gap-2"><Check size={13} className="text-[#ff6a1a]" /> مبني للبيانات المتدفقة</span><span className="flex items-center gap-2"><Check size={13} className="text-[#ff6a1a]" /> قابل للقياس والتوسع</span><span className="flex items-center gap-2"><Check size={13} className="text-[#ff6a1a]" /> تجربة عربية أصيلة</span></div>
          </div>
          <div className="relative"><div className="absolute -inset-10 rounded-full bg-[#ff6a1a]/[.06] blur-3xl" /><DashboardPreview /></div>
        </div>
      </section>

      <section id="features" className="section-space border-t border-white/[.05]">
        <div className="shell"><div className="max-w-xl"><p className="eyebrow">CAPABILITIES / المزايا</p><h2 className="mt-5 text-3xl leading-tight font-bold sm:text-4xl">من تدفق الأحداث إلى <span className="text-[#ff6a1a]">قرارات أوضح.</span></h2><p className="mt-5 leading-8 text-[#929ba6]">أدوات مترابطة تمنحك رؤية تشغيلية متكاملة، من لحظة استقبال الحدث وحتى اتخاذ الإجراء المناسب.</p></div>
          <div className="mt-14 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{features.map((feature,i)=>{const Icon=feature.icon;return <article key={feature.title} className="panel group rounded-2xl p-6 transition duration-300 hover:-translate-y-1 hover:border-[#ff6a1a]/30"><div className="mb-7 flex items-center justify-between"><span className="grid size-11 place-items-center rounded-xl border border-[#ff6a1a]/20 bg-[#ff6a1a]/[.08] text-[#ff8a4b]"><Icon size={20}/></span><span className="font-mono text-[10px] text-[#505965]">0{i+1}</span></div><h3 className="text-lg font-bold">{feature.title}</h3><p className="mt-3 text-sm leading-7 text-[#8f98a4]">{feature.text}</p></article>})}</div>
        </div>
      </section>

      <section id="architecture" className="section-space border-y border-white/[.05] bg-[#0e1115]">
        <div className="shell grid gap-12 lg:grid-cols-[.8fr_1.2fr] lg:items-center"><div><p className="eyebrow">ENGINEERED TO SCALE / هندسة قابلة للتوسع</p><h2 className="mt-5 text-3xl leading-tight font-bold sm:text-4xl">كل تقنية في مكانها الصحيح.</h2><p className="mt-5 leading-8 text-[#929ba6]">بنية متعددة الطبقات تفصل إدارة المنتج عن مسار استقبال الأحداث ومعالجتها، لتبقى كل طبقة مركزة على مهمتها.</p><Link href="/dashboard" className="mt-8 inline-flex items-center gap-2 text-sm font-bold text-[#ff8a4b]">تعرّف على تجربة المنتج <ChevronLeft size={16}/></Link></div>
          <div className="space-y-3">{[{icon:Layers3,name:"Next.js",desc:"واجهة عربية ولوحة مراقبة وتجربة المطوّرين",tag:"واجهة المنتج"},{icon:Code2,name:"Laravel",desc:"الحسابات والمؤسسات والمشاريع والصلاحيات",tag:"إدارة المنصة"},{icon:Zap,name:"Rust",desc:"استقبال الأحداث والتحقق منها ومعالجتها",tag:"محرك الأحداث"},{icon:CircleDot,name:"PostgreSQL · Redis · ClickHouse",desc:"البيانات العلائقية والتنسيق والتحليلات",tag:"طبقة البيانات"}].map((item)=><div key={item.name} className="panel flex items-center gap-4 rounded-xl p-4"><span className="grid size-11 shrink-0 place-items-center rounded-lg bg-white/[.04] text-[#ff8a4b]"><item.icon size={19}/></span><div className="min-w-0 flex-1"><p className="font-mono text-sm font-semibold" dir="ltr">{item.name}</p><p className="mt-1 text-xs text-[#8d96a1]">{item.desc}</p></div><span className="hidden rounded-full border border-white/[.08] px-3 py-1 text-[10px] text-[#a0a8b3] sm:block">{item.tag}</span></div>)}</div>
        </div>
      </section>

      <section id="about" className="section-space"><div className="shell"><div className="panel relative overflow-hidden rounded-3xl p-8 sm:p-12"><div className="absolute -left-16 -top-28 size-72 rounded-full bg-[#ff6a1a]/10 blur-3xl"/><div className="relative max-w-2xl"><p className="eyebrow">OMA / PRODUCT VISION</p><h2 className="mt-5 text-3xl font-bold sm:text-4xl">لا تكتفِ بمعرفة أن هناك مشكلة. <span className="text-[#ff6a1a]">افهم ما يحدث.</span></h2><p className="mt-5 leading-8 text-[#9aa2ad]">نبض مشروع هندسي يهدف إلى جعل مراقبة الأحداث وتحليلها أكثر وضوحاً وموثوقية، مع تجربة عربية من البداية وبنية تقنية مصممة للأداء.</p><Link href="/dashboard" className="mt-8 inline-flex items-center gap-2 rounded-lg bg-white px-5 py-3 text-sm font-bold text-[#111419] transition hover:bg-[#ff6a1a]">الدخول إلى المعاينة <ArrowLeft size={15}/></Link></div></div></div></section>

      <footer className="border-t border-white/[.06] py-8"><div className="shell flex flex-col items-center justify-between gap-4 text-xs text-[#737c88] sm:flex-row"><Link href="/" className="flex items-center gap-2 font-bold text-white"><BrandMark/> نبض <span className="font-mono text-[10px] text-[#ff6a1a]">OMA</span></Link><p>صُمّم وطُوّر بواسطة عمر أحمد · OMA</p><p className="font-mono text-[10px]" dir="ltr">© {new Date().getFullYear()} OMA Pulse</p></div></footer>
    </main>
  );
}