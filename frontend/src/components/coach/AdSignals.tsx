import { AD_FLAGS } from '@/lib/coach/content';

/** 광고 문자 위험 신호 n/5 (Figma 코치). AI가 아닌 규칙(정규식 5가지)으로 찾고, 문자는 이 기기 밖으로 보내지 않는다 */
export function adHits(text: string) {
  return AD_FLAGS.map((f) => ({ ...f, match: text.match(f.re)?.[0] }));
}

export function AdSignals({ text, detail = false }: { text: string; detail?: boolean }) {
  const hits = adHits(text);
  const n = hits.filter((h) => h.match).length;
  const tone = n >= 3 ? 'text-bad' : n >= 1 ? 'text-caution' : 'text-good';
  return (
    <div>
      <div className="flex items-center gap-3">
        <span className={`glyph-num font-display text-[44px] leading-none tabular-nums ${tone}`}>{n}/{AD_FLAGS.length}</span>
        <span className="text-[16px] font-bold">{n === 0 ? '큰 위험 신호는 없어요.' : `위험 신호가 ${n}개예요.`}</span>
      </div>
      <ul className="mt-3 flex flex-col gap-2">
        {hits.map((h) => (
          <li key={h.id} className="flex gap-2.5">
            <span aria-hidden className={`mt-[5px] size-3.5 shrink-0 rounded-full ${h.match ? 'bg-bad' : 'border-[1.5px] border-off'}`} />
            <div className="min-w-0">
              <p className={`text-[15px] ${h.match ? 'text-ink' : 'text-sub'}`}>
                {h.label}
                <span className="sr-only">{h.match ? ' (해당)' : ' (해당 없음)'}</span>
                {detail && h.match && <span className="ml-1.5 rounded-[4px] bg-bad-soft px-1 text-[12px] font-bold text-bad">&ldquo;{h.match}&rdquo;</span>}
              </p>
              {detail && h.match && <p className="mt-0.5 text-[13px] text-body">{h.why}</p>}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
