'use client';

/**
 * 30초 마감 기록 (최종 기획서 6장 ⑥). 매출은 선택, 시간대 4칸은 한가함·보통·붐빔을 한 번씩 누르면 끝.
 * 4주가 쌓이면 결과 탭에서 요일·시간대 매출 주기(1차 요약)를 보여 준다. 빠진 날은 포스 파일로 채운다.
 */
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Icon } from '@/components/coach/glyphs';
import { BTN, Panel } from '@/components/coach/ui';
import { STICKY_CTA } from '@/components/ui/Button';
import { CLOSE_CHIPS } from '@/lib/coach/seed';
import { dateLabel, demoToday, recordWeeks, update, useCoach, useMounted, type CloseLog } from '@/lib/coach/state';

const SLOTS: { id: keyof CloseLog['busy']; label: string; sub: string }[] = [
  { id: 'am', label: '오전', sub: '8~11시' },
  { id: 'lunch', label: '점심', sub: '11~14시' },
  { id: 'pm', label: '오후', sub: '14~17시' },
  { id: 'eve', label: '저녁', sub: '17시~마감' },
];
const LEVELS = ['한가함', '보통', '붐빔'] as const;
const LEVEL_TONE = ['bg-soft text-sub', 'bg-accent-soft text-accent', 'bg-accent text-bg'];

export default function ClosePage() {
  const s = useCoach();
  const mounted = useMounted();
  const router = useRouter();
  const today = demoToday(s);
  const existing = s.closeLogs.find((l) => l.day === today && !l.example);
  const [busy, setBusy] = useState<CloseLog['busy']>(existing?.busy ?? { am: 1, lunch: 1, pm: 1, eve: 1 });
  const [sales, setSales] = useState(existing?.sales ? String(existing.sales) : '');
  const [chips, setChips] = useState<string[]>(existing?.chips ?? (existing?.chip ? [existing.chip] : []));
  const [memo, setMemo] = useState(existing?.memo ?? '');
  const [memoOpen, setMemoOpen] = useState(!!existing?.memo);
  // '특별한 일 없음'은 다른 칩과 같이 고를 수 없다
  const toggle = (c: string) => setChips((cur) => (cur.includes(c) ? cur.filter((x) => x !== c) : c === '특별한 일 없음' ? [c] : [...cur.filter((x) => x !== '특별한 일 없음'), c]));
  const [saved, setSaved] = useState(false);

  if (!mounted) return <main className="min-h-dvh" />;

  const save = () => {
    const n = Number(sales.replace(/[^0-9]/g, ''));
    const note = memo.trim();
    const log: CloseLog = { day: today, busy, chips: chips.length ? chips : undefined, memo: note || undefined, sales: n > 0 ? n : undefined };
    update((st) => ({ ...st, closeLogs: [...st.closeLogs.filter((l) => !(l.day === today && !l.example)), log] }));
    setSaved(true);
  };

  if (saved) {
    const days = s.closeLogs.filter((l) => !l.example).length;
    return (
      <main className="coach-fade flex min-h-[80dvh] flex-col items-center justify-center px-2 text-center">
        <div className="coach-pop flex size-20 items-center justify-center rounded-full bg-good text-[34px] text-bg">✓</div>
        <h1 className="mt-5 font-display text-[28px] leading-[1.25]">오늘 기록 <span className="text-accent">끝!</span></h1>
        <p className="mt-2 text-copy text-body"><b className="text-[20px] text-ink tabular-nums">{days}</b>일째 기록이에요. 고생 많으셨어요.</p>
        <Panel className="mt-6 w-full text-left">
          <p className="text-[14px] font-bold">매출 주기 기록 {Math.min(recordWeeks(s), 4)}/4주</p>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-soft"><div className="h-full rounded-full bg-accent" style={{ width: `${Math.max(6, (Math.min(recordWeeks(s), 4) / 4) * 100)}%` }} /></div>
          <p className="mt-2 text-[13px] text-sub">4주가 쌓이면 &ldquo;어느 요일·시간이 비는지&rdquo; 1차 요약을 드려요. 빠진 날은 포스 파일로 채워져요.</p>
        </Panel>
        <Link href="/" className={`${BTN.primary} mt-6 w-full`}>홈으로</Link>
      </main>
    );
  }

  return (
    <main className="flex flex-col gap-3 pb-6">
      <header className="sticky top-0 z-20 -mx-4 flex h-14 items-center gap-2 bg-page/95 px-4 backdrop-blur">
        <button type="button" aria-label="뒤로" onClick={() => router.push('/')} className="-ml-2 flex size-11 items-center justify-center"><Icon name="chevron" className="size-6 rotate-180" /></button>
        <h1 className="flex-1 text-[16px] font-bold">30초 마감 기록</h1>
        <span className="text-[13px] text-sub">{dateLabel(today)}</span>
      </header>

      <div>
        <p className="text-[20px] leading-snug font-bold">오늘 가게는 어땠나요?</p>
        <p className="mt-1 text-[14px] text-sub">시간대마다 한 번씩 눌러 주세요. 안 해도 되는 날은 건너뛰어도 괜찮아요.</p>
      </div>

      <Panel className="coach-rise">
        <p className="text-[15px] font-bold">시간대별 손님</p>
        <ul className="mt-3 flex flex-col gap-2">
          {SLOTS.map((slot) => (
            <li key={slot.id} className="flex items-center gap-3">
              <div className="w-16 shrink-0">
                <p className="text-[15px] font-bold">{slot.label}</p>
                <p className="text-micro text-sub">{slot.sub}</p>
              </div>
              <div className="flex flex-1 gap-1.5" role="radiogroup" aria-label={`${slot.label} 손님`}>
                {LEVELS.map((lv, i) => {
                  const on = busy[slot.id] === i;
                  return (
                    <button key={lv} type="button" role="radio" aria-checked={on} onClick={() => setBusy({ ...busy, [slot.id]: i as 0 | 1 | 2 })}
                      className={`min-h-11 flex-1 rounded-input text-[13px] font-semibold transition active:scale-[.97] ${on ? LEVEL_TONE[i] : 'border border-line bg-bg text-sub'}`}>
                      {lv}
                    </button>
                  );
                })}
              </div>
            </li>
          ))}
        </ul>
      </Panel>

      <Panel className="coach-rise">
        <label htmlFor="sales" className="flex items-center justify-between">
          <span className="text-[15px] font-bold">오늘 매출</span>
          <span className="text-[12px] text-sub">선택 · 포스 파일로 대신해도 돼요</span>
        </label>
        <div className="mt-2 flex items-center gap-2 rounded-input border border-line px-4 focus-within:border-accent">
          <input id="sales" inputMode="numeric" value={sales} onChange={(e) => setSales(e.target.value.replace(/[^0-9]/g, '').slice(0, 9))} placeholder="예: 520000"
            className="min-h-12 w-full min-w-0 flex-1 bg-transparent text-[17px] font-semibold outline-none placeholder:text-off" />
          <span className="text-sub">원</span>
        </div>
      </Panel>

      <Panel className="coach-rise">
        <p className="text-[15px] font-bold">한 줄 메모 <span className="text-[12px] font-normal text-sub">선택 · 여러 개 골라도 돼요</span></p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {CLOSE_CHIPS.map((c) => {
            const on = chips.includes(c);
            return (
              <button key={c} type="button" onClick={() => toggle(c)} aria-pressed={on}
                className={`min-h-10 rounded-full border px-3.5 text-[13px] transition ${on ? 'border-accent bg-accent-soft font-semibold text-accent' : 'border-line bg-bg text-body'}`}>
                {c}
              </button>
            );
          })}
          <button type="button" onClick={() => setMemoOpen(!memoOpen)} aria-expanded={memoOpen}
            className={`min-h-10 rounded-full border border-dashed px-3.5 text-[13px] transition ${memoOpen ? 'border-accent font-semibold text-accent' : 'border-off bg-bg text-body'}`}>
            직접 쓰기
          </button>
        </div>
        {memoOpen && (
          <input value={memo} maxLength={40} onChange={(e) => setMemo(e.target.value)} placeholder="예: 오후에 근처 학교 행사" aria-label="메모 직접 쓰기"
            className="coach-rise mt-2 min-h-12 w-full min-w-0 rounded-input border border-line bg-bg px-4 text-[15px] outline-none focus:border-accent" />
        )}
      </Panel>

      <div className={STICKY_CTA}><button type="button" onClick={save} className={`${BTN.primary} w-full`}>
        {existing ? '기록 고치기' : '기록하기'}
      </button></div>
    </main>
  );
}
