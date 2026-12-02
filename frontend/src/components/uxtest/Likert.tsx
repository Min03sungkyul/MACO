'use client';

/** 점수 고르기 (SEQ 7점, SUS·AI 5점). 큰 버튼으로 휴대폰에서도 누르기 쉽게 */
export function Likert({ value, onChange, count, labels, name }: {
  value: number | undefined;
  onChange: (v: number) => void;
  count: number;
  labels: string[];
  name: string;
}) {
  return (
    <div role="radiogroup" aria-label={name} className="flex flex-col gap-1">
      <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}>
        {Array.from({ length: count }, (_, i) => i + 1).map((v) => (
          <button key={v} type="button" role="radio" aria-checked={value === v} aria-label={`${v}${labels[v - 1] ? ` ${labels[v - 1]}` : ''}`}
            onClick={() => onChange(v)}
            className={`h-11 rounded-option border-2 text-base font-bold ${value === v ? 'border-accent bg-accent text-bg' : 'border-line bg-bg text-ink'}`}>
            {v}
          </button>
        ))}
      </div>
      <div className="flex justify-between text-[11px] text-sub">
        <span>{labels[0]}</span>
        <span>{labels[count - 1]}</span>
      </div>
    </div>
  );
}

/** 숫자 늘리고 줄이기 (도움 요청·오류 수) */
export function Counter({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm font-semibold">{label}</span>
      <div className="flex items-center gap-2">
        <button type="button" aria-label={`${label} 줄이기`} onClick={() => onChange(Math.max(0, value - 1))} className="size-10 rounded-option border border-line text-lg">−</button>
        <span className="w-6 text-center font-bold">{value}</span>
        <button type="button" aria-label={`${label} 늘리기`} onClick={() => onChange(value + 1)} className="size-10 rounded-option border border-line text-lg">+</button>
      </div>
    </div>
  );
}
