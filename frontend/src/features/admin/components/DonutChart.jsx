// Donut SVG 160x160 sesuai Figma (cincin tebal, angka total di tengah).
export default function DonutChart({ segments, total, label }) {
  const size = 160, stroke = 18, r = (size - stroke) / 2, c = 2 * Math.PI * r;
  let offset = 0;
  const sum = segments.reduce((a, s) => a + s.value, 0);
  return (
    <div className="relative size-[160px] shrink-0">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${label}: ${total}`} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#f0e7db" strokeWidth={stroke} />
        {sum > 0 && segments.map((s) => {
          const len = (s.value / sum) * c;
          const el = (
            <circle key={s.label} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={s.color} strokeWidth={stroke}
              strokeDasharray={`${len} ${c - len}`} strokeDashoffset={-offset} />
          );
          offset += len;
          return el;
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[32px] font-semibold leading-8 tracking-[-0.48px] text-[#361f1a]">{total}</span>
        <span className="pt-1 text-[11px] font-medium leading-[14px] tracking-[0.33px] text-[#504442]">{label}</span>
      </div>
    </div>
  );
}
