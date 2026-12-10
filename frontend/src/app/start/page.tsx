'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Chip, Panel, StepDots } from '@/components/coach/ui';
import { CLOSED_DAYS, EXPERIENCES, SEARCH_RESULTS, STORE, TONES, TOOLS, WORRIES, josa, type ToneId } from '@/lib/coach/seed';
import { patch, update, useCoach } from '@/lib/coach/state';

/**
 * ① 처음 만나기 (최종 기획서 6장). 가게 찾기 → 고민·경험 → 도구·영업 시간 → 가게 말투 → 첫 점검.
 * 원가율과 매출은 여기서 묻지 않는다 (처음부터 많이 물으면 그만둔다).
 */
const STEPS = 4;

export default function StartPage() {
  const router = useRouter();
  const s = useCoach();
  const [step, setStep] = useState(-1); // -1 = 환영
  const [q, setQ] = useState('');
  const [reading, setReading] = useState(false);

  const p = s.profile;
  const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const next = () => setStep((n) => n + 1);

  const finish = () => {
    setReading(true);
    update((st) => ({ ...st, onboarded: true }));
  };

  if (reading) return <Reading onDone={() => router.replace('/check')} />;

  if (step === -1) {
    return (
      <main className="flex min-h-dvh flex-col pt-14 pb-6">
        <div className="coach-rise flex flex-1 flex-col">
          <span className="w-fit rounded-[10px] bg-accent px-2 py-1 text-[15px] font-black text-bg">MACO</span>
          <h1 className="mt-6 text-[30px] leading-[1.3] font-bold">혼자 하던 마케팅,<br />이제 같이 키워요</h1>
          <p className="mt-4 text-[16px] leading-relaxed text-body">마케팅 몰라도 괜찮아요.<br />준비는 같이, 출발은 사장님이 해요.</p>
          <div className="mt-10 flex flex-col gap-3">
            {[
              ['레디', '우리 가게 숫자로 빈칸을 찾아요', 'bg-accent-soft text-accent'],
              ['셋', '이번 주 할 일 하나를 완성품으로 드려요', 'bg-warm text-achieve-text'],
              ['고', '사장님 손으로 올리고, 결과를 같이 봐요', 'bg-good-soft text-good'],
            ].map(([k, t, c], i) => (
              <div key={k} className="coach-rise flex items-center gap-3" style={{ animationDelay: `${150 + i * 120}ms` }}>
                <span className={`flex size-11 shrink-0 items-center justify-center rounded-[14px] text-[15px] font-black ${c}`}>{k}</span>
                <p className="text-[15px] font-semibold">{t}</p>
              </div>
            ))}
          </div>
        </div>
        <p className="mb-3 text-center text-[12px] text-sub">같이하는 가치성장 · 팀 레디셋</p>
        <button type="button" onClick={next} className="min-h-14 w-full rounded-button bg-accent text-[17px] font-bold text-bg active:scale-[.98]">시작하기</button>
      </main>
    );
  }

  const results = SEARCH_RESULTS.filter((r) => !q.trim() || r.name.includes(q.trim()) || r.address.includes(q.trim()));
  const canNext = [!!p.storeId, !!p.worry && p.experience.length > 0, true, !!p.tone][step];

  return (
    <main className="flex min-h-dvh flex-col pb-6">
      <header className="flex h-14 items-center justify-between">
        <button type="button" aria-label="뒤로" onClick={() => setStep((n) => n - 1)} className="-ml-2 flex size-10 items-center justify-center text-2xl">‹</button>
        <StepDots total={STEPS} at={step} />
        <span className="w-10 text-right text-[12px] text-sub">{step + 1}/{STEPS}</span>
      </header>

      <div key={step} className="coach-rise flex flex-1 flex-col gap-4">
        {step === 0 && (
          <>
            <h1 className="text-[24px] leading-snug font-bold">우리 가게를 찾아 주세요</h1>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="가게 이름 (예: 브레드톡)" aria-label="가게 이름"
              className="min-h-13 rounded-[14px] border border-line bg-bg px-4 outline-none focus:border-accent" />
            <ul className="flex flex-col gap-2">
              {results.map((r) => (
                <li key={r.id}>
                  <button type="button" onClick={() => patch.profile({ storeId: r.id })} aria-pressed={p.storeId === r.id}
                    className={`flex w-full items-center gap-3 rounded-[16px] border bg-bg p-4 text-left transition ${p.storeId === r.id ? 'border-accent ring-2 ring-accent/20' : 'border-line'}`}>
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-warm text-lg" aria-hidden>🍞</span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-bold">{r.name}</span>
                      <span className="block truncate text-[13px] text-sub">{r.category} · {r.address}</span>
                    </span>
                    {p.storeId === r.id && <span className="text-accent">✓</span>}
                  </button>
                </li>
              ))}
            </ul>
            <p className="text-[12px] text-sub">카카오 로컬 검색으로 찾아요. 사장님 비밀번호는 받지 않아요.</p>
          </>
        )}

        {step === 1 && (
          <>
            <h1 className="text-[24px] leading-snug font-bold">요즘 가장 신경 쓰이는 것<br />하나만 골라 주세요</h1>
            <div className="flex flex-wrap gap-2">
              {WORRIES.map((w) => <Chip key={w} on={p.worry === w} onClick={() => patch.profile({ worry: w })}>{w}</Chip>)}
            </div>
            <h2 className="mt-4 text-[17px] font-bold">해 본 마케팅을 모두 골라 주세요</h2>
            <div className="flex flex-wrap gap-2">
              {EXPERIENCES.map((w) => <Chip key={w} on={p.experience.includes(w)} onClick={() => patch.profile({ experience: toggle(p.experience, w) })}>{w}</Chip>)}
            </div>
            {p.experience.length > 0 && <p className="coach-fade rounded-[12px] bg-accent-soft px-4 py-3 text-[14px] text-accent">1단계(베스트 1안)부터 같이 시작해요. 해 본 건 건너뛸 수 있어요.</p>}
          </>
        )}

        {step === 2 && (
          <>
            <h1 className="text-[24px] leading-snug font-bold">지금 쓰는 도구와<br />영업 시간을 알려 주세요</h1>
            <div className="flex flex-wrap gap-2">
              {TOOLS.map((w) => <Chip key={w} on={p.tools.includes(w)} onClick={() => patch.profile({ tools: toggle(p.tools, w) })}>{w}</Chip>)}
            </div>
            <Panel className="mt-2 flex flex-col gap-3">
              <label className="flex items-center justify-between gap-3 text-[15px] font-semibold">
                라스트오더
                <input type="time" value={p.lastOrder} onChange={(e) => patch.profile({ lastOrder: e.target.value })} className="rounded-[10px] border border-line px-3 py-2" />
              </label>
              <p className="-mt-1 text-[12px] text-sub">플레이스에 적힌 {STORE.lastOrder}을 가져왔어요. 마감 기록 카드가 이 시간에 떠요.</p>
              <div>
                <p className="mb-2 text-[15px] font-semibold">쉬는 날</p>
                <div className="flex flex-wrap gap-1.5">
                  {CLOSED_DAYS.map((d) => (
                    <button key={d} type="button" onClick={() => patch.profile({ closedDay: d })} aria-pressed={p.closedDay === d}
                      className={`min-h-9 rounded-full px-3 text-[14px] ${p.closedDay === d ? 'bg-ink font-semibold text-bg' : 'bg-soft text-body'}`}>{d}</button>
                  ))}
                </div>
              </div>
            </Panel>
          </>
        )}

        {step === 3 && (
          <>
            <h1 className="text-[24px] leading-snug font-bold">우리 가게 말투를 골라 주세요</h1>
            <p className="-mt-2 text-[14px] text-sub">모든 문구 초안이 이 말투로 만들어져요. 나중에 바꿀 수 있어요.</p>
            <div className="flex flex-col gap-2">
              {TONES.map((t) => (
                <button key={t.id} type="button" onClick={() => patch.profile({ tone: t.id as ToneId })} aria-pressed={p.tone === t.id}
                  className={`rounded-[16px] border bg-bg p-4 text-left transition ${p.tone === t.id ? 'border-accent ring-2 ring-accent/20' : 'border-line'}`}>
                  <span className="flex items-center justify-between font-bold">{t.label}{p.tone === t.id && <span className="text-accent">✓</span>}</span>
                  <span className="mt-1.5 block rounded-[10px] bg-soft px-3 py-2 text-[14px] text-body">&ldquo;{t.sample}&rdquo;</span>
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      <button type="button" disabled={!canNext} onClick={step === STEPS - 1 ? finish : next}
        className="mt-6 min-h-14 w-full rounded-button bg-accent text-[17px] font-bold text-bg transition active:scale-[.98] disabled:bg-off">
        {step === STEPS - 1 ? '우리 가게 점검 시작' : '다음'}
      </button>
    </main>
  );
}

/** 첫 점검 읽는 중 (자동 30초 → 시연은 3초) */
function Reading({ onDone }: { onDone: () => void }) {
  const lines = ['플레이스 공개 정보 읽는 중', '반경 300m 상권 확인 중', '검색어 흐름 확인 중'];
  const [n, setN] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setN((x) => x + 1), 900);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (n > lines.length) onDone();
  }, [n, lines.length, onDone]);
  return (
    <main className="flex min-h-dvh flex-col justify-center gap-6 pb-20">
      <div className="relative mx-auto flex size-24 items-center justify-center">
        <span className="coach-ping absolute inset-0 rounded-full bg-accent/30" />
        <span className="relative flex size-20 items-center justify-center rounded-full bg-accent text-3xl text-bg">🔍</span>
      </div>
      <h1 className="text-center text-[22px] font-bold">{josa(STORE.name, '을', '를')} 점검하고 있어요</h1>
      <ul className="mx-auto flex w-full max-w-xs flex-col gap-3">
        {lines.map((l, i) => (
          <li key={l} className={`flex items-center gap-3 text-[15px] transition ${i < n ? 'text-ink' : 'text-off'}`}>
            <span className={`flex size-6 items-center justify-center rounded-full text-[12px] ${i < n ? 'bg-good text-bg' : 'bg-soft'}`}>{i < n ? '✓' : ''}</span>{l}
          </li>
        ))}
      </ul>
    </main>
  );
}
