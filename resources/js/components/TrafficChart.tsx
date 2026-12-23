type Props = { values: number[] };

export default function TrafficChart({ values }: Props) {
  const width = 640;
  const height = 190;
  const max = Math.max(...values) + 8;
  const points = values.map((value, index) => {
    const x = (index / (values.length - 1)) * width;
    const y = height - (value / max) * (height - 18) - 8;
    return [x, y] as const;
  });
  const line = points.map(([x, y]) => `${x},${y}`).join(' ');
  const area = `0,${height} ${line} ${width},${height}`;

  return (
    <div className="mt-5">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-48 w-full overflow-visible" role="img" aria-label="مخطط توضيحي لحجم الأحداث">
        <defs>
          <linearGradient id="traffic-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#F5C542" stopOpacity=".25"/>
            <stop offset="100%" stopColor="#F5C542" stopOpacity="0"/>
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75, 1].map((ratio) => <line key={ratio} x1="0" x2={width} y1={height * ratio} y2={height * ratio} stroke="white" strokeOpacity=".07" strokeDasharray="4 6"/>)}
        <polygon points={area} fill="url(#traffic-fill)"/>
        <polyline points={line} fill="none" stroke="#F5C542" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
        {points.map(([x, y], index) => <circle key={index} cx={x} cy={y} r="3.5" fill="#F5C542" stroke="#15191F" strokeWidth="2"/>)}
      </svg>
      <div className="flex justify-between text-[10px] text-slate-500"><span>00:00</span><span>04:00</span><span>08:00</span><span>12:00</span><span>16:00</span><span>الآن</span></div>
    </div>
  );
}
