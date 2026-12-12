'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { BTN, Display } from '@/components/coach/ui';
import { CLOSED_DAYS, EXPERIENCES, SEARCH_RESULTS, STORE, TONES, TOOLS, WORRIES, josa, type ToneId } from '@/lib/coach/seed';
import { patch, realToday, update, useCoach } from '@/lib/coach/state';

/**
 * ① 처음 만나기 (최종 기획서 6장, Figma ①~①-6). 한 화면에 질문 하나씩 6단계:
 * 가게 찾기 → 고민 → 마케팅 경험 → 쓰는 도구 → 라스트오더·쉬는 날 → 말투 → 첫 점검.
 * 원가율과 매출은 여기서 묻지 않는다 (처음부터 많이 물으면 그만둔다).
 */
const STEPS = 6;
/** 라스트오더 − / + 한 번에 바뀌는 시간 (분) */
const LAST_ORDER_STEP = 10;

/** 도구·고민 고르기: 목록에 없는 답은 '기타:직접 쓴 말', 도구를 아무것도 안 쓰면 NO_TOOL 하나만 */
const ETC = '기타:';
const NO_TOOL = '아직 아무것도 안 써요';
const WORRY_UNSURE = '아직 잘 모르겠어요';

export default function StartPage() {
  const router = useRouter();
  const s = useCoach();
  const [step, setStep] = useState(-1); // -1 = 환영
  const [q, setQ] = useState<string>(STORE.name);
  const [reading, setReading] = useState(false);

  const p = s.profile;
  const next = () => setStep((n) => n + 1);
  const finish = () => {
    setReading(true);
    update((st) => ({ ...st, onboarded: true, startDay: st.startDay ?? realToday() }));
  };

  if (reading) return <Reading onDone={() => router.replace('/check')} />;

  if (step === -1) {
    return (
      <main className="flex min-h-dvh flex-col pt-14 pb-6">
        <div className="coach-rise flex flex-1 flex-col">
          <span className="w-fit rounded-[10px] bg-accent px-2.5 py-1 font-display text-[18px] text-bg"><span className="glyph-mid">MACO</span></span>
          <Display className="mt-6 text-[34px]">혼자 하던 마케팅,<br />이제 같이 키워요</Display>
          <p className="mt-4 text-[16px] leading-relaxed text-body">마케팅 몰라도 괜찮아요.<br />준비는 같이, 출발은 사장님이 해요.</p>
          <div className="mt-10 overflow-hidden rounded-[20px] bg-deep p-2">
            {[
              ['레디', '손님이 우리 가게를 덜 찾는 이유를 찾아 드려요', 'bg-accent text-bg'],
              ['셋', '이번 주 할 일 하나를 완성품으로 드려요', 'bg-highlight text-ink'],
              ['고', '사장님 손으로 올리고, 결과를 같이 봐요', 'bg-bg text-ink'],
            ].map(([k, t, c], i) => (
              <div key={k} className="coach-rise flex items-center gap-3 rounded-[14px] p-2" style={{ animationDelay: `${150 + i * 120}ms` }}>
                <span className={`flex size-12 shrink-0 items-center justify-center rounded-[12px] font-display text-[18px] ${c}`}><span className="glyph-mid">{k}</span></span>
                <p className="text-[15px] font-semibold text-bg">{t}</p>
              </div>
            ))}
          </div>
        </div>
        <p className="mb-3 text-center text-[12px] text-sub">같이하는 가치성장 · 팀 레디셋</p>
        <button type="button" onClick={next} className={`${BTN.primary} w-full`}>시작하기</button>
      </main>
    );
  }

  const results = SEARCH_RESULTS.filter((r) => q.trim() && (r.name.includes(q.trim()) || r.address.includes(q.trim())));
  const etc = p.tools.find((x) => x.startsWith(ETC));
  const etcOn = !!etc;
  const canNext = [!!p.storeId, !!p.worry && p.worry.trim() !== ETC, !!p.experience, p.tools.length > 0, true, !!p.tone][step];
  const label = ['이 가게가 맞아요', '다음', '다음', p.tools.includes(NO_TOOL) ? '다음' : `${p.tools.length}개 골랐어요`, '다음', '첫 점검 받기'][step];

  return (
    <main className="flex min-h-dvh flex-col pt-5 pb-6">
      <div className="flex h-8 items-center gap-3">
        {step > 0 ? <button type="button" onClick={() => setStep(step - 1)} className="text-[14px] font-bold text-body">이전</button> : null}
        <div className="flex flex-1 gap-1.5" aria-label={`${STEPS}단계 중 ${step + 1}단계`}>
          {Array.from({ length: STEPS }, (_, i) => <span key={i} className={`h-1.5 flex-1 rounded-full transition-colors ${i <= step ? 'bg-accent' : 'bg-off'}`} />)}
        </div>
        <span className="text-[14px] font-semibold text-body tabular-nums">{step + 1} / {STEPS}</span>
      </div>

      <div key={step} className="coach-rise mt-5 flex flex-col">
        {step === 0 && (
          <Q title="우리 가게를 찾아 주세요" sub="가게 이름을 치면 바로 찾아요.">
            <input value={q} onChange={(e) => setQ(e.target.value)} aria-label="가게 이름" placeholder="예: 안양 카페"
              className="min-h-14 rounded-[14px] border-[1.5px] border-line bg-bg px-4 text-[16px] outline-none focus:border-accent" />
            <p className="mt-2.5 text-[13px] text-body">카카오 지도에 등록된 가게에서 찾아요.</p>
            <div className="mt-3 flex flex-col gap-2">
              {results.map((r) => (
                <button key={r.id} type="button" onClick={() => patch.profile({ storeId: r.id })} aria-pressed={p.storeId === r.id}
                  className={`rounded-[16px] border-[1.5px] bg-bg p-4 text-left transition ${p.storeId === r.id ? 'border-accent' : 'border-line'}`}>
                  <p className="text-[16px] font-bold">{r.name}</p>
                  <p className="mt-1 text-[15px] text-body">{r.id === 'breadtalk' ? `인천 부평구 · ${STORE.near}` : r.address}</p>
                  <p className="mt-1 text-[13px] text-sub">{r.category}{r.id === 'breadtalk' && ` · 리뷰 ${STORE.reviews.toLocaleString()}`}</p>
                </button>
              ))}
              {!results.length && <p className="rounded-[16px] bg-bg p-4 text-[14px] text-sub">찾는 가게가 없어요. 이름을 다시 확인해 주세요.</p>}
            </div>
          </Q>
        )}

        {step === 1 && (
          <Q title="마케팅, 어디서 가장 막혀요?" sub="하나만 골라 주세요. 코치가 거기부터 도와요.">
            {WORRIES.map((w) => <Choice key={w} on={p.worry === w} onClick={() => patch.profile({ worry: w })}>{w}</Choice>)}
            <Choice on={p.worry === WORRY_UNSURE} sub="괜찮아요. 점검 결과로 가장 급한 것부터 알려 드려요." onClick={() => patch.profile({ worry: WORRY_UNSURE })}>{WORRY_UNSURE}</Choice>
            <Choice on={p.worry.startsWith(ETC)} onClick={() => patch.profile({ worry: p.worry.startsWith(ETC) ? '' : ETC })}>기타 (직접 쓰기)</Choice>
            {p.worry.startsWith(ETC) && (
              <input value={p.worry.slice(ETC.length)} maxLength={40} aria-label="고민 직접 쓰기" placeholder="예: 배달 주문이 줄었어요" autoFocus
                onChange={(e) => patch.profile({ worry: ETC + e.target.value })}
                className="coach-rise min-h-13 w-full min-w-0 rounded-[16px] border-[1.5px] border-off bg-bg px-4 text-[16px] outline-none focus:border-accent" />
            )}
          </Q>
        )}

        {step === 2 && (
          <Q title="마케팅은 얼마나 해 보셨어요?">
            {EXPERIENCES.map((e) => <Choice key={e.id} on={p.experience === e.id} sub={e.sub} onClick={() => patch.profile({ experience: e.id })}>{e.label}</Choice>)}
            {p.experience && (
              <div className="coach-fade rounded-[16px] bg-highlight-soft p-4">
                <p className="text-[15px] font-bold">1단계 초급부터 시작해요</p>
                <p className="mt-1 text-[14px] leading-relaxed text-body">우리 가게 점검 결과로 고른 이번 주 할 일 하나를 완성품으로 드려요.{p.experience === 'self' && ' 해 본 코스는 확인 질문 하나로 건너뛸 수 있어요.'}</p>
              </div>
            )}
          </Q>
        )}

        {step === 3 && (
          <Q title="지금 쓰는 도구를 모두 골라 주세요" sub="여러 개 골라도 돼요. 아무것도 안 쓰면 맨 아래를 골라 주세요.">
            {TOOLS.map((t) => {
              const on = p.tools.includes(t);
              return <Choice key={t} on={on} check onClick={() => patch.profile({ tools: on ? p.tools.filter((x) => x !== t) : [...p.tools.filter((x) => x !== NO_TOOL), t] })}>{t}</Choice>;
            })}
            <Choice on={etcOn} check onClick={() => patch.profile({ tools: etcOn ? p.tools.filter((x) => !x.startsWith(ETC)) : [...p.tools.filter((x) => x !== NO_TOOL), ETC] })}>기타 (직접 쓰기)</Choice>
            {etcOn && (
              <input value={etc?.slice(ETC.length) ?? ''} maxLength={20} aria-label="기타 도구 이름" placeholder="예: 배달의민족, 블로그"
                onChange={(e) => patch.profile({ tools: [...p.tools.filter((x) => !x.startsWith(ETC)), ETC + e.target.value] })}
                className="coach-rise min-h-13 w-full min-w-0 rounded-[16px] border-[1.5px] border-off bg-bg px-4 text-[16px] outline-none focus:border-accent" />
            )}
            <Choice on={p.tools.includes(NO_TOOL)} check onClick={() => patch.profile({ tools: p.tools.includes(NO_TOOL) ? [] : [NO_TOOL] })}>{NO_TOOL}</Choice>
          </Q>
        )}

        {step === 4 && (
          <Q title="라스트오더와 쉬는 날을 확인해 주세요">
            <div className="rounded-[20px] bg-bg p-5">
              <p className="text-[14px] font-bold">라스트오더</p>
              <div className="mt-3 flex items-center justify-center gap-4">
                <button type="button" aria-label="10분 앞당기기" onClick={() => patch.profile({ lastOrder: shift(p.lastOrder, -LAST_ORDER_STEP) })} className="flex size-12 items-center justify-center rounded-[12px] border-[1.5px] border-off text-2xl font-bold">−</button>
                <span className="glyph-num min-w-[128px] text-center font-display text-[44px] tabular-nums">{p.lastOrder}</span>
                <button type="button" aria-label="10분 늦추기" onClick={() => patch.profile({ lastOrder: shift(p.lastOrder, LAST_ORDER_STEP) })} className="flex size-12 items-center justify-center rounded-[12px] border-[1.5px] border-off text-2xl font-bold">+</button>
              </div>
              <p className="mt-3 text-center text-[13px] text-body">네이버 플레이스에 적힌 시간으로 채웠어요.</p>
            </div>
            <div className="rounded-[20px] bg-bg p-5">
              <p className="text-[14px] font-bold">쉬는 날</p>
              <div className="mt-3 grid grid-cols-4 gap-2">
                {CLOSED_DAYS.map((d) => (
                  <button key={d} type="button" onClick={() => patch.profile({ closedDay: d })} aria-pressed={p.closedDay === d}
                    className={`flex h-11 items-center justify-center rounded-full border-[1.5px] text-[14px] font-bold transition ${p.closedDay === d ? 'border-accent bg-accent text-bg' : 'border-off bg-bg'}`}>
                    {d}
                  </button>
                ))}
              </div>
            </div>
          </Q>
        )}

        {step === 5 && (
          <Q title="가게 말투를 하나 골라 주세요" sub="모든 초안이 이 말투로 이어져요.">
            {TONES.map((t) => (
              <button key={t.id} type="button" onClick={() => patch.profile({ tone: t.id as ToneId })} aria-pressed={p.tone === t.id}
                className={`rounded-[16px] border-[1.5px] bg-bg p-4 text-left transition ${p.tone === t.id ? 'border-accent' : 'border-line'}`}>
                <p className="text-[16px] font-bold">{t.label}</p>
                <p className="mt-1.5 text-[15px] text-body">&ldquo;{t.sample}&rdquo;</p>
              </button>
            ))}
            <p className="text-[13px] text-body">매출이나 원가는 지금 묻지 않아요.</p>
          </Q>
        )}
      </div>

      <button type="button" disabled={!canNext} onClick={step === STEPS - 1 ? finish : next} className={`${BTN.primary} mt-5 w-full`}>
        {label}
      </button>
    </main>
  );
}

function Q({ title, sub, children }: { title: string; sub?: string; children: ReactNode }) {
  return (
    <>
      <Display className="text-[27px]">{title}</Display>
      {sub && <p className="mt-2.5 text-[15px] text-body">{sub}</p>}
      <div className="mt-4 flex flex-col gap-3">{children}</div>
    </>
  );
}

function Choice({ on, check, sub, onClick, children }: { on: boolean; check?: boolean; sub?: string; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on}
      className={`flex min-h-[60px] items-center gap-3.5 rounded-[16px] border-[1.5px] bg-bg px-4 py-3 text-left transition active:scale-[.99] ${on ? 'border-accent' : 'border-line'}`}>
      {check ? (
        <span className={`flex size-6 shrink-0 items-center justify-center rounded-[6px] border-[1.5px] text-[13px] ${on ? 'border-accent bg-accent text-bg' : 'border-off'}`}>{on ? '✓' : ''}</span>
      ) : (
        <span className={`flex size-6 shrink-0 items-center justify-center rounded-full border-[1.5px] ${on ? 'border-accent bg-accent' : 'border-off'}`}>{on && <span className="size-2.5 rounded-full bg-bg" />}</span>
      )}
      <span>
        <span className="block text-[16px] font-bold">{children}</span>
        {sub && <span className="mt-0.5 block text-[13px] text-sub">{sub}</span>}
      </span>
    </button>
  );
}

function shift(hhmm: string, min: number) {
  const [h, m] = hhmm.split(':').map(Number);
  const t = Math.min(23 * 60 + 50, Math.max(17 * 60, h * 60 + m + min));
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
}

/** 첫 점검 읽는 중 (시연은 3초) */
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
        <span className="relative flex size-20 items-center justify-center rounded-full bg-accent font-display text-[20px] text-bg"><span className="glyph-mid">레디</span></span>
      </div>
      <Display as="p" className="text-center text-[24px]">{josa(STORE.name, '을', '를')} 점검하고 있어요</Display>
      <ul className="mx-auto flex w-full max-w-xs flex-col gap-3">
        {lines.map((l, i) => (
          <li key={l} className={`flex items-center gap-3 text-[15px] transition ${i < n ? 'text-ink' : 'text-off'}`}>
            <span className={`flex size-6 items-center justify-center rounded-full text-[12px] ${i < n ? 'bg-good text-bg' : 'bg-bg'}`}>{i < n ? '✓' : ''}</span>{l}
          </li>
        ))}
      </ul>
    </main>
  );
}
