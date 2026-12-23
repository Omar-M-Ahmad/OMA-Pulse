import type { Metadata } from "next";
import Link from "next/link";
import { Activity, ArrowDownRight, ArrowRight, Bell, CheckCircle2, ChevronDown, CircleHelp, Clock3, Command, Database, Filter, LayoutDashboard, Search, Settings2, ShieldAlert, Signal, SlidersHorizontal, Workflow } from "lucide-react";

export const metadata: Metadata = {
  title: "لوحة المراقبة",
  description: "معاينة توضيحية للوحة مراقبة الأحداث في نبض."
};

const metrics = [
  { label: "الأحداث المستقبلة", value: "24,891", detail: "خلال آخر ساعة", icon: Activity, change: "+12.8%" },
  { label: "معدل المعالجة", value: "412", detail: "حدث في الثانية", icon: Workflow, change: "+4.2%" },
  { label: "زمن الاستجابة", value: "18 ms", detail: "متوسط آخر ساعة", icon: Clock3, change: "-2.1%" },
  { label: "التنبيهات النشطة", value: "03", detail: "تحتاج إلى مراجعة", icon: Bell, change: "2 مرتفعة" }
];

const events = [
  { id: "evt_8f21a", type: "payment.completed", source: "billing-api", time: "14:32:08.421", status: "تمت المعالجة", kind: "success" },
  { id: "evt_8f219", type: "user.signed_in", source: "identity-service", time: "14:32:08.106", status: "تمت المعالجة", kind: "success" },
  { id: "evt_8f218", type: "queue.backlog", source: "worker-03", time: "14:32:07.892", status: "تحتاج مراجعة", kind: "warning" },
  { id: "evt_8f217", type: "invoice.created", source: "billing-api", time: "14:32:07.554", status: "تمت المعالجة", kind: "success" },
  { id: "evt_8f216", type: "cache.miss", source: "edge-cache", time: "14:32:06.991", status: "تمت المعالجة", kind: "success" }
];

const navItems = [
  { label: "نظرة عامة", icon: LayoutDashboard, active: true },
  { label: "مستكشف الأحداث", icon: Database, active: false },
  { label: "التنبيهات", icon: Bell, active: false },
  { label: "قواعد الكشف", icon: ShieldAlert, active: false },
  { label: "الإعدادات", icon: Settings2, active: false }
];

export default function DashboardPage() {
  return (
    <main className="min-h-screen bg-[#0b0d10]">
      <header className="sticky top-0 z-20 border-b border-white/[.07] bg-[#0b0d10]/90 backdrop-blur-xl">
        <div className="mx-auto flex h-[68px] max-w-[1440px] items-center justify-between px-4 sm:px-7">
          <div className="flex items-center gap-3"><Link href="/" className="grid size-9 place-items-center rounded-xl border border-[#ff6a1a]/30 bg-[#ff6a1a]/10 text-[#ff6a1a]"><Activity size={19}/></Link><span className="text-base font-extrabold">نبض</span><span className="hidden border-r border-white/10 pr-3 text-[10px] text-[#7f8894] sm:block">مساحة العمل</span></div>
          <div className="flex items-center gap-2"><span className="hidden rounded-lg border border-white/[.08] px-3 py-2 text-[11px] text-[#89919d] sm:block">المؤسسة التجريبية</span><button className="grid size-9 place-items-center rounded-lg border border-white/[.08] text-[#aab1bb]" aria-label="المساعدة"><CircleHelp size={17}/></button><div className="grid size-9 place-items-center rounded-full bg-[#242a32] text-xs font-bold text-white">ع</div></div>
        </div>
      </header>
      <div className="mx-auto grid max-w-[1440px] lg:grid-cols-[220px_1fr]">
        <aside className="hidden min-h-[calc(100vh-68px)] border-l border-white/[.06] p-4 lg:block">
          <div className="mb-6 rounded-xl border border-white/[.07] bg-white/[.025] p-3"><p className="text-[10px] text-[#77818e]">المشروع الحالي</p><div className="mt-2 flex items-center justify-between"><span className="text-xs font-bold">منصة التجارة</span><ChevronDown size={14} className="text-[#7f8894]"/></div><p className="mt-1 font-mono text-[9px] text-[#69727e]" dir="ltr">prj_demo_01</p></div>
          <p className="mb-3 px-2 text-[10px] font-semibold text-[#66707c]">مساحة العمل</p>
          <nav className="space-y-1">{navItems.map(item=><div key={item.label} className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-xs ${item.active?"border border-[#ff6a1a]/15 bg-[#ff6a1a]/[.08] font-bold text-[#ff9a65]":"text-[#929ba6]"}`}><item.icon size={16}/>{item.label}</div>)}</nav>
          <div className="mt-10 rounded-xl border border-white/[.06] p-3"><div className="flex items-center gap-2 text-[11px] text-[#aeb5bf]"><Signal size={14} className="text-emerald-400"/> حالة المحرك</div><p className="mt-3 text-xs font-bold text-emerald-300">يعمل بصورة طبيعية</p><p className="mt-1 text-[10px] text-[#6f7985]">جميع الخدمات متاحة</p></div>
          <Link href="/" className="mt-6 flex items-center gap-2 px-3 text-[11px] text-[#737d89] hover:text-white"><ArrowRight size={14}/> العودة إلى الموقع</Link>
        </aside>
        <section className="min-w-0 px-4 py-7 sm:px-7 lg:py-9">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><div className="mb-2 flex items-center gap-2 text-[10px] text-[#7c8793]"><span>المشاريع</span><span>/</span><span>منصة التجارة</span></div><h1 className="text-2xl font-extrabold sm:text-3xl">نظرة عامة</h1><p className="mt-2 text-xs text-[#89929e]">تابع تدفق الأحداث وحالة أنظمتك من مكان واحد.</p></div><div className="flex items-center gap-2"><span className="rounded-lg border border-white/[.08] px-3 py-2 text-[10px] text-[#aab2bd]">آخر 60 دقيقة <ChevronDown size={12} className="mr-2 inline"/></span><span className="flex items-center gap-2 rounded-lg border border-emerald-400/20 bg-emerald-400/[.06] px-3 py-2 text-[10px] text-emerald-300"><span className="size-1.5 rounded-full bg-emerald-400"/> مباشر</span></div></div>
          <div className="mb-6 flex items-start gap-3 rounded-xl border border-[#ff6a1a]/20 bg-[#ff6a1a]/[.06] p-4"><span className="mt-0.5 text-[#ff9a65]"><Command size={17}/></span><div><p className="text-xs font-bold text-[#ffbd9b]">هذه معاينة للواجهة وليست لوحة تشغيل متصلة</p><p className="mt-1 text-[11px] leading-6 text-[#a5a0a0]">الأرقام والأحداث المعروضة بيانات توضيحية ثابتة. لم يتم ربط الواجهة بعد بخدمات الاستقبال أو قواعد البيانات.</p></div></div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{metrics.map((metric,i)=><article key={metric.label} className="rounded-xl border border-white/[.07] bg-[#111419] p-4"><div className="flex items-center justify-between"><span className="text-[11px] text-[#89929e]">{metric.label}</span><metric.icon size={16} className="text-[#ff8a4b]"/></div><p className="mt-4 font-mono text-2xl font-semibold tracking-tight" dir="ltr">{metric.value}</p><div className="mt-2 flex items-center justify-between gap-2"><span className="text-[10px] text-[#707a86]">{metric.detail}</span><span className={`text-[10px] ${i===3?"text-orange-300":"text-emerald-300"}`}>{metric.change}</span></div></article>)}</div>
          <div className="mt-4 grid gap-4 xl:grid-cols-[1.5fr_1fr]">
            <article className="rounded-xl border border-white/[.07] bg-[#111419] p-5"><div className="flex items-center justify-between"><div><h2 className="text-sm font-bold">حركة استقبال الأحداث</h2><p className="mt-1 text-[10px] text-[#7f8995]">عدد الأحداث المستقبلة خلال الساعة الماضية</p></div><SlidersHorizontal size={16} className="text-[#7f8995]"/></div><div className="mt-8 flex h-40 items-end gap-1.5 sm:gap-2" aria-label="رسم توضيحي لحركة استقبال الأحداث">{[32,38,35,48,44,56,42,62,50,72,58,66,47,76,61,82,67,73,55,88,70,79,63,92,74,84,67,96,78,86,69,100,81,91,72,85].map((h,i)=><div key={i} className="min-w-0 flex-1 rounded-t-sm bg-gradient-to-t from-[#9e3e13] to-[#ff8648] opacity-80" style={{height:`${h}%`}}/>)}</div><div className="mt-3 flex justify-between font-mono text-[9px] text-[#606a76]" dir="ltr"><span>13:30</span><span>13:45</span><span>14:00</span><span>14:15</span><span>14:30</span></div></article>
            <article className="rounded-xl border border-white/[.07] bg-[#111419] p-5"><h2 className="text-sm font-bold">توزيع الأحداث</h2><p className="mt-1 text-[10px] text-[#7f8995]">حسب نتيجة المعالجة</p><div className="mt-7 flex items-center justify-center"><div className="relative grid size-36 place-items-center rounded-full" style={{background:"conic-gradient(#4bd5a0 0 82%, #ff9a4b 82% 94%, #536070 94% 100%)"}}><div className="grid size-24 place-items-center rounded-full bg-[#111419]"><div className="text-center"><p className="font-mono text-xl font-semibold">24.8k</p><p className="text-[9px] text-[#7f8995]">إجمالي الأحداث</p></div></div></div></div><div className="mt-6 space-y-3">{[{label:"تمت المعالجة",value:"82%",color:"bg-emerald-400"},{label:"تحتاج مراجعة",value:"12%",color:"bg-orange-300"},{label:"أخرى",value:"6%",color:"bg-slate-500"}].map(x=><div key={x.label} className="flex items-center justify-between text-[10px]"><span className="flex items-center gap-2 text-[#a3abb5]"><span className={`size-2 rounded-sm ${x.color}`}/>{x.label}</span><span className="font-mono text-[#c7cdd4]">{x.value}</span></div>)}</div></article>
          </div>
          <article className="mt-4 overflow-hidden rounded-xl border border-white/[.07] bg-[#111419]"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[.06] p-5"><div><h2 className="text-sm font-bold">أحدث الأحداث</h2><p className="mt-1 text-[10px] text-[#7f8995]">آخر الأحداث التي وصلت إلى المشروع</p></div><div className="flex gap-2"><button className="flex items-center gap-2 rounded-lg border border-white/[.08] px-3 py-2 text-[10px] text-[#aab2bd]"><Filter size={13}/> تصفية</button><button className="grid size-8 place-items-center rounded-lg border border-white/[.08] text-[#aab2bd]" aria-label="بحث"><Search size={14}/></button></div></div>
            <div className="overflow-x-auto"><table className="w-full min-w-[620px] text-right"><thead><tr className="border-b border-white/[.05] text-[10px] text-[#727d89]"><th className="px-5 py-3 font-medium">نوع الحدث</th><th className="px-5 py-3 font-medium">المصدر</th><th className="px-5 py-3 font-medium">وقت الاستقبال</th><th className="px-5 py-3 font-medium">الحالة</th><th className="px-5 py-3 font-medium">المعرّف</th></tr></thead><tbody>{events.map(event=><tr key={event.id} className="border-b border-white/[.04] last:border-0"><td className="px-5 py-4 font-mono text-[10px] text-[#d5dae0]" dir="ltr">{event.type}</td><td className="px-5 py-4 font-mono text-[10px] text-[#9aa3ae]" dir="ltr">{event.source}</td><td className="px-5 py-4 font-mono text-[10px] text-[#89929e]" dir="ltr">{event.time}</td><td className="px-5 py-4"><span className={`inline-flex items-center gap-1.5 text-[10px] ${event.kind==="success"?"text-emerald-300":"text-orange-300"}`}>{event.kind==="success"?<CheckCircle2 size={12}/>:<ShieldAlert size={12}/>} {event.status}</span></td><td className="px-5 py-4 font-mono text-[9px] text-[#697480]" dir="ltr">{event.id}</td></tr>)}</tbody></table></div>
          </article>
          <p className="mt-6 text-center text-[10px] text-[#606a76]">نبض · واجهة أولية قيد التطوير · جميع البيانات المعروضة توضيحية</p>
        </section>
      </div>
    </main>
  );
}