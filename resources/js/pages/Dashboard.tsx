import { Head } from '@inertiajs/react';
import { Activity, ArrowUpLeft, RadioTower, ShieldCheck, Waves } from 'lucide-react';

const features = [
  { icon: RadioTower, title: 'استقبال موثوق', description: 'نقطة استقبال مستقلة تتحقق من بنية الحدث ومفتاح الوصول قبل تمريره إلى التخزين التحليلي.' },
  { icon: Activity, title: 'معالجة عالية الكفاءة', description: 'محرك مبني بلغة Rust ومهيأ لمعالجة الطلبات المتزامنة مع حدود واضحة لحجم البيانات.' },
  { icon: ShieldCheck, title: 'الأمان أولاً', description: 'فصل مسؤوليات التطبيق والمحرك والتحقق من المدخلات وعدم كشف الأسرار في الواجهة.' },
];

export default function Dashboard() {
  return (
    <>
      <Head title="الرئيسية">
        <meta name="description" content="نبض — منصة عربية لمراقبة الأحداث التشغيلية وتحليلها."/>
      </Head>
      <main className="min-h-screen">
        <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 lg:py-12">
          <header className="flex items-center justify-between border-b border-white/10 pb-6">
            <a href="/" className="flex items-center gap-3" aria-label="نبض، الصفحة الرئيسية">
              <span className="grid size-11 place-items-center rounded-xl bg-[#F5C542] text-xl font-black text-[#171717]">ن</span>
              <span><strong className="block text-lg">نبض</strong><small className="text-xs text-slate-400">OMA PULSE</small></span>
            </a>
            <div className="flex items-center gap-3"><a href="/dashboard" className="rounded-xl bg-[#F5C542] px-4 py-2.5 text-xs font-bold text-[#171717] hover:bg-[#ffdc72]">ابدأ تجربة المنتج <ArrowUpLeft className="mr-1 inline" size={14}/></a><span className="hidden rounded-full border border-[#F5C542]/30 bg-[#F5C542]/10 px-3 py-1.5 text-xs text-[#F5C542] sm:inline">تجربة تفاعلية</span></div>
          </header>
          <section className="grid gap-10 py-14 lg:grid-cols-[1.15fr_.85fr] lg:items-center lg:py-20">
            <div>
              <p className="mb-4 flex items-center gap-2 text-sm font-bold text-[#F5C542]"><Waves size={17}/> راقب الأحداث، أنشئ مشروعاً، وجرّب التنبيهات بنفسك.</p>
              <h1 className="max-w-3xl text-4xl font-black leading-[1.4] sm:text-5xl lg:text-6xl">افهم ما يحدث في أنظمتك، <span className="text-[#F5C542]">لحظة بلحظة.</span></h1>
              <p className="mt-6 max-w-2xl text-base leading-8 text-slate-300 sm:text-lg">نبض منصة لمراقبة الأحداث التشغيلية. تجمع الأحداث من خدماتك وتجهزها للتحليل، لتساعد فريقك على اكتشاف المشكلات وفهمها والاستجابة لها مبكراً.</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <a href="/dashboard" className="inline-flex items-center gap-2 rounded-xl bg-[#F5C542] px-5 py-3 font-bold text-[#171717] hover:bg-[#ffdc72]">جرّب نبض بنفسك <ArrowUpLeft size={18}/></a>
                <a href="#كيف-يعمل" className="rounded-xl border border-white/15 px-5 py-3 font-semibold text-slate-200 hover:bg-white/5">كيف يعمل نبض؟</a>
                <a href="https://github.com/Omar-M-Ahmad/OMA-Pulse" className="rounded-xl border border-white/15 px-5 py-3 font-semibold text-slate-200 hover:bg-white/5">مستودع المشروع</a>
              </div>
            </div>
            <div className="rounded-3xl border border-white/10 bg-[#15191F] p-6 shadow-2xl shadow-black/30">
              <div className="flex items-center justify-between border-b border-white/10 pb-5"><div><p className="font-bold">مسار استقبال الأحداث</p><p className="mt-1 text-xs text-slate-400">تصور معماري — ليس بيانات تشغيل</p></div><Activity className="text-[#F5C542]"/></div>
              <div className="space-y-3 py-6">
                {[['01', 'تطبيقك أو خدمتك', 'إرسال الحدث'], ['02', 'محرك Rust', 'التحقق والاستقبال'], ['03', 'ClickHouse', 'التخزين التحليلي']].map(([number, title, detail]) => (
                  <div key={number} className="flex items-center gap-4 rounded-2xl border border-white/10 bg-[#0E1013] p-4"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#F5C542]/10 font-mono text-sm text-[#F5C542]">{number}</span><div><p className="font-semibold">{title}</p><p className="mt-1 text-xs text-slate-400">{detail}</p></div></div>
                ))}
              </div>
              <p className="text-xs leading-6 text-slate-500">هذا الرسم يشرح المسار المستهدف ولا يعرض إحصاءات أو أحداثاً حقيقية.</p>
            </div>
          </section>
          <section id="كيف-يعمل" className="border-t border-white/10 py-14">
            <div className="max-w-2xl"><p className="text-sm font-bold text-[#F5C542]">لماذا نبض؟</p><h2 className="mt-3 text-3xl font-black">من أحداث متفرقة إلى فهم تشغيلي</h2><p className="mt-4 leading-8 text-slate-400">عندما تتوزع الأحداث بين خدمات متعددة، يصبح تتبع المشكلات أبطأ. يوحد نبض مسار استقبالها ويضع أساساً للتحليل والتنبيه.</p></div>
            <div className="mt-8 grid gap-4 md:grid-cols-3">{features.map(({ icon: Icon, title, description }) => <article key={title} className="rounded-2xl border border-white/10 bg-[#15191F] p-6"><span className="grid size-11 place-items-center rounded-xl bg-[#F5C542]/10 text-[#F5C542]"><Icon size={21}/></span><h3 className="mt-5 text-lg font-bold">{title}</h3><p className="mt-3 text-sm leading-7 text-slate-400">{description}</p></article>)}</div>
          </section>
          <footer className="flex flex-wrap justify-between gap-3 border-t border-white/10 py-6 text-xs text-slate-500"><span>نبض — منصة مراقبة الأحداث وتحليلها</span><span>صُمّم وطُوّر بواسطة Omar Ahmad · OMA</span></footer>
        </div>
      </main>
    </>
  );
}
