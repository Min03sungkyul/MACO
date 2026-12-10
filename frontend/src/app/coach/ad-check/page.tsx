'use client';

/**
 * 광고 문자 감별 (최종 기획서 9장). AI가 아닌 규칙(정규식 5가지)으로 위험 신호를 찾는다.
 * 문자는 이 기기에서만 검사하고 어디에도 보내지 않는다.
 */
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { Panel } from '@/components/coach/ui';
import { AD_FLAGS, AD_SAMPLES } from '@/lib/coach/content';

export default function AdCheckPage() {
  const router = useRouter();
  const [text, setText] = useState('');
  const [checked, setChecked] = useState(false);
  const hits = useMemo(() => AD_FLAGS.map((f) => ({ ...f, match: text.match(f.re)?.[0] })), [text]);
  const n = hits.filter((h) => h.match).length;
  const verdict = n >= 3 ? { tone: 'bg-bad text-bg', t: '위험해요 · 받지 마세요', d: '위험 신호가 여러 개예요. 전화를 끊고 차단해도 괜찮아요.' }
    : n >= 1 ? { tone: 'bg-caution-soft text-caution', t: '조심하세요', d: '계약 전에 아래 신호를 꼭 물어보세요. 서두를 필요 없어요.' }
    : { tone: 'bg-good-soft text-good', t: '큰 위험 신호는 없어요', d: '그래도 효과를 어떻게 재는지(숫자로) 먼저 물어보세요.' };

  return (
    <main className="flex flex-col gap-3 pb-6">
      <header className="sticky top-0 z-20 -mx-4 flex h-14 items-center gap-2 bg-page/95 px-4 backdrop-blur">
        <button type="button" aria-label="뒤로" onClick={() => router.push('/coach')} className="-ml-2 flex size-10 items-center justify-center text-2xl">‹</button>
        <h1 className="flex-1 text-[16px] font-bold">광고 문자 감별</h1>
      </header>

      <div className="px-1">
        <p className="text-[20px] leading-snug font-bold">받은 문자를 붙여 넣어 주세요</p>
        <p className="mt-1 text-[14px] text-sub">이 휴대폰 안에서만 확인하고 어디에도 보내지 않아요.</p>
      </div>

      <Panel className="p-3">
        <textarea value={text} onChange={(e) => { setText(e.target.value.slice(0, 1000)); setChecked(false); }} rows={6} placeholder="예: [네이버 공식 협력사] 사장님, 플레이스 상위노출 1위 보장…"
          className="w-full resize-none rounded-[12px] bg-soft p-3 text-[15px] leading-relaxed outline-none placeholder:text-sub focus:ring-2 focus:ring-accent/40" />
        <div className="mt-2 flex flex-wrap gap-1.5">
          <span className="self-center text-[12px] text-sub">예시로 해 보기:</span>
          {AD_SAMPLES.map((t, i) => (
            <button key={t} type="button" onClick={() => { setText(t); setChecked(true); }} className="rounded-full bg-soft px-3 py-1.5 text-[12px] font-semibold">문자 {i + 1}</button>
          ))}
        </div>
      </Panel>

      <button type="button" disabled={!text.trim()} onClick={() => setChecked(true)} className="min-h-13 rounded-button bg-accent text-[16px] font-bold text-bg disabled:bg-off">확인하기</button>

      {checked && text.trim() && (
        <>
          <Panel className={`coach-pop ${verdict.tone}`}>
            <p className="text-[13px] font-bold opacity-80">위험 신호 {n}/{AD_FLAGS.length}</p>
            <p className="mt-0.5 text-[20px] font-bold">{verdict.t}</p>
            <p className="mt-1 text-[14px] opacity-90">{verdict.d}</p>
          </Panel>
          <Panel className="coach-rise p-2">
            <ul className="divide-y divide-line">
              {hits.map((h) => (
                <li key={h.id} className="flex gap-3 px-3 py-3">
                  <span className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-[12px] font-bold ${h.match ? 'bg-bad text-bg' : 'bg-soft text-sub'}`}>{h.match ? '!' : '✓'}</span>
                  <div className="min-w-0">
                    <p className={`text-[15px] font-semibold ${h.match ? '' : 'text-sub'}`}>{h.label}{h.match && <span className="ml-1.5 rounded-[4px] bg-bad-soft px-1 text-[12px] font-bold text-bad">&ldquo;{h.match}&rdquo;</span>}</p>
                    {h.match && <p className="mt-0.5 text-[13px] text-body">{h.why}</p>}
                  </div>
                </li>
              ))}
            </ul>
          </Panel>
          <Panel tone="soft">
            <p className="text-[14px] font-bold">계약 전에 물어볼 3가지</p>
            <ol className="mt-2 flex list-decimal flex-col gap-1 pl-5 text-[14px] text-body">
              <li>효과를 어떤 숫자로 보여 주나요?</li>
              <li>한 달만 해 보고 그만둘 수 있나요?</li>
              <li>돈은 결과를 보고 내도 되나요?</li>
            </ol>
          </Panel>
        </>
      )}
    </main>
  );
}
