'use client';

/**
 * 광고 문자 감별 (기획서 9장, Figma 코치). AI가 아닌 규칙(정규식 5가지)으로 위험 신호를 찾는다.
 * 문자는 이 기기에서만 검사하고 어디에도 보내지 않는다.
 */
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AdSignals, adHits } from '@/components/coach/AdSignals';
import { BTN, Display, Panel } from '@/components/coach/ui';
import { AD_SAMPLES } from '@/lib/coach/content';

export default function AdCheckPage() {
  const router = useRouter();
  const [text, setText] = useState('');
  const [checked, setChecked] = useState(false);
  const n = adHits(text).filter((h) => h.match).length;
  const verdict = n >= 3 ? '위험해요. 전화를 끊고 차단해도 괜찮아요.'
    : n >= 1 ? '조심하세요. 계약 전에 아래 질문을 꼭 해 보세요. 서두를 필요 없어요.'
    : '큰 위험 신호는 없어요. 그래도 효과를 어떤 숫자로 보여 주는지 먼저 물어보세요.';

  return (
    <main className="flex flex-col gap-3 pb-6">
      <header className="flex h-14 items-center gap-1">
        <button type="button" aria-label="뒤로" onClick={() => router.push('/coach')} className="-ml-2 flex size-10 items-center justify-center text-[24px]">‹</button>
        <h1 className="text-[20px] font-extrabold">광고 문자 감별</h1>
      </header>

      <div className="px-1">
        <Display as="p" className="text-[24px]">받은 문자를 붙여 넣어 주세요</Display>
        <p className="mt-1 text-[14px] text-sub">이 휴대폰 안에서만 확인하고 어디에도 보내지 않아요.</p>
      </div>

      <Panel className="p-3">
        <label htmlFor="ad-text" className="sr-only">받은 광고 문자</label>
        <textarea id="ad-text" value={text} onChange={(e) => { setText(e.target.value.slice(0, 1000)); setChecked(false); }} rows={5} placeholder="예: [네이버 공식 협력사] 사장님, 플레이스 상위노출 1위 보장…"
          className="w-full resize-none rounded-[12px] bg-soft p-3 text-[15px] leading-relaxed outline-none placeholder:text-sub focus:ring-2 focus:ring-accent/40" />
        <div className="mt-2 flex flex-wrap gap-1.5">
          <span className="self-center text-[12px] text-sub">예시로 해 보기:</span>
          {AD_SAMPLES.map((t, i) => (
            <button key={t} type="button" onClick={() => { setText(t); setChecked(true); }} className={BTN.pill}>문자 {i + 1}</button>
          ))}
        </div>
      </Panel>

      <button type="button" disabled={!text.trim()} onClick={() => setChecked(true)} className={BTN.primary}>확인하기</button>

      {checked && text.trim() && (
        <>
          <Panel className="coach-pop">
            <AdSignals text={text} detail />
            <p className={`mt-4 rounded-[12px] px-4 py-3 text-[14px] font-semibold ${n >= 3 ? 'bg-bad-soft text-bad' : n >= 1 ? 'bg-highlight-soft text-ink' : 'bg-good-soft text-good'}`}>{verdict}</p>
          </Panel>
          <Panel tone="soft">
            <p className="text-[15px] font-bold">계약 전에 물어볼 3가지</p>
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
