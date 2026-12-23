import { ArrowDownLeft, ArrowUpLeft, Minus } from 'lucide-react';

type Props = {
  label: string;
  value: string;
  change: string;
  note: string;
  tone: 'yellow' | 'green' | 'blue' | 'red';
  points: string;
};

const tones = {
  yellow: { text: 'text-[#F5C542]', line: '#F5C542', wash: 'bg-[#F5C542]/10' },
  green: { text: 'text-emerald-400', line: '#34D399', wash: 'bg-emerald-400/10' },
  blue: { text: 'text-sky-400', line: '#38BDF8', wash: 'bg-sky-400/10' },
  red: { text: 'text-rose-400', line: '#FB7185', wash: 'bg-rose-400/10' },
};

export default function MetricCard({ label, value, change, note, tone, points }: Props) {
  const style = tones[tone];
  const negative = change.startsWith('-');
  const neutral = !change.startsWith('+') && !negative;

  return (
    <article className="rounded-2xl border border-white/[0.07] bg-[#15191F] p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-slate-400">{label}</p>
        <span className={`grid size-8 place-items-center rounded-lg ${style.wash}`}>
          <svg viewBox="0 0 100 34" className="h-5 w-7" role="img" aria-label="مخطط اتجاه توضيحي">
            <polyline points={points} fill="none" stroke={style.line} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </div>
      <div className="mt-5 flex flex-wrap items-end justify-between gap-2">
        <strong className="font-mono text-3xl font-bold tracking-tight text-white">{value}</strong>
        <span className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-semibold ${style.wash} ${style.text}`}>
          {neutral ? <Minus size={12}/> : negative ? <ArrowDownLeft size={12}/> : <ArrowUpLeft size={12}/>}
          {change}
        </span>
      </div>
      <p className="mt-2 text-xs text-slate-500">{note}</p>
    </article>
  );
}
