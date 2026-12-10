'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Eyebrow, Ex, Panel, SectionTitle, Sheet, Term } from '@/components/coach/ui';
import { LEVEL2_OPTIONS, MISSIONS, XMAS } from '@/lib/coach/seed';
import { canLevelUp, dDay, update, useCoach } from '@/lib/coach/state';

/**
 * ③ 미션 탭 (최종 기획서 6장 ③, 4장 성장 3단계). 초급은 베스트 1안 하나만 크게,
 * [이걸로 할게요] / [다른 거 보기](다른 안 1개). 2단계는 잠금 카드로 미리 보여 준다.
 */
export default function MissionPage() {
  const s = useCoach();
  const router = useRouter();
  const [alt, setAlt] = useState(false);
  const [other, setOther] = useState<string | null>(null);
  const level2 = canLevelUp(s);
  const d = dDay(s, XMAS.deadline);

  const accept = () => {
    update((st) => ({ ...st, check: { ...st.check, seen: true }, mission: { ...st.mission, accepted: true, restWeek: false } }));
    router.push('/mission/xmas');
  };

  return (
    <main className="flex flex-col gap-3 pt-3">
      <header className="flex h-12 items-center justify-between">
        <h1 className="text-[20px] font-bold">미션</h1>
        <span className="rounded-full bg-bg px-3 py-1 text-[12px] font-bold text-accent shadow-[0_1px_3px_rgb(0_0_0/0.06)]">{level2 ? '2단계 · 핵심 조건 고르기' : '1단계 · 베스트 1안'}</span>
      </header>

      {/* 우리 가게 지금 */}
      <div className="coach-rise px-1">
        <p className="text-[13px] font-bold text-sub">우리 가게 지금</p>
        <p className="mt-1 text-[16px] leading-relaxed">{XMAS.now}</p>
      </div>

      {/* 베스트 1안 */}
      <Panel className="coach-rise relative overflow-hidden ring-2 ring-accent">
        <div className="flex items-center justify-between">
          <Eyebrow tone="accent">셋 · 이번 주 베스트 1안</Eyebrow>
          <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[12px] font-bold text-accent">{d > 0 ? `마감 D-${d}` : '마감'}</span>
        </div>
        <h2 className="mt-2 text-[22px] leading-snug font-bold">크리스마스 케이크<br />사전예약 캠페인</h2>
        <p className="mt-1 text-[14px] text-sub">한정 {XMAS.limit}개 · {XMAS.deadlineLabel} <Ex label="품목·수량 확인 전" /></p>

        <p className="mt-5 text-[13px] font-bold text-ink">왜 지금 1순위인가요?</p>
        <ol className="mt-2 flex flex-col gap-2.5">
          {XMAS.why.map((w, i) => (
            <li key={w.title} className="flex gap-3">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-accent text-[12px] font-bold text-bg">{i + 1}</span>
              <p className="text-[15px] leading-relaxed"><b>{w.title}</b> · {w.body}{w.tag && <Ex label={w.tag} />}</p>
            </li>
          ))}
        </ol>

        <div className="mt-5 rounded-[14px] bg-warm p-4">
          <p className="text-[12px] font-bold text-achieve-text">오늘 배우는 마케팅 원리</p>
          <p className="mt-1 text-[15px] leading-relaxed"><Term t={XMAS.principle.term} /> = {XMAS.principle.body}</p>
        </div>

        {s.mission.accepted ? (
          <Link href="/mission/xmas" className="mt-5 flex min-h-14 w-full items-center justify-center rounded-button bg-accent text-[17px] font-bold text-bg">
            {s.mission.done ? '완성품 다시 보기' : '이어서 하기'}
          </Link>
        ) : (
          <div className="mt-5 flex flex-col gap-2">
            <button type="button" onClick={accept} className="min-h-14 w-full rounded-button bg-accent text-[17px] font-bold text-bg active:scale-[.98]">이걸로 할게요</button>
            <button type="button" onClick={() => setAlt(true)} className="min-h-11 w-full rounded-button text-[14px] font-semibold text-sub">다른 거 보기</button>
          </div>
        )}
      </Panel>

      {/* 2단계 */}
      <SectionTitle>다음 단계</SectionTitle>
      {level2 ? <Level2 /> : (
        <Panel tone="soft" className="coach-rise relative shadow-none">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-full bg-bg text-lg" aria-hidden>🔒</span>
            <div>
              <p className="text-[15px] font-bold">2단계 · 핵심 조건 직접 고르기</p>
              <p className="text-[13px] text-sub">기본기 4칸이 &lsquo;혼자 함&rsquo;이 되면 열려요</p>
            </div>
          </div>
          <p className="mt-3 rounded-[12px] bg-bg px-3 py-2 text-[13px] text-body">예: &ldquo;할인 대신 우유식빵 시식으로 해 볼까요?&rdquo; 혜택 조건을 사장님이 골라요.</p>
        </Panel>
      )}

      {/* 나머지 미션 */}
      <SectionTitle right={<span className="text-[12px] text-sub">기본기 12개 중</span>}>전략 미션</SectionTitle>
      <ul className="flex flex-col gap-2">
        {MISSIONS.filter((m) => m.id !== 'xmas').map((m) => (
          <li key={m.id}>
            <button type="button" onClick={() => setOther(m.id)} className="w-full text-left">
              <Panel className="flex items-center gap-3 py-4">
                <div className="min-w-0 flex-1">
                  <p className="text-[12px] text-sub">손님 여정 · {m.journey}</p>
                  <p className="text-[15px] font-bold">{m.title}</p>
                  <p className="truncate text-[13px] text-sub">{m.example}</p>
                </div>
                <span className="shrink-0 rounded-full bg-soft px-2 py-0.5 text-[11px] font-semibold text-sub">{s.skills[m.id] === 'solo' ? '혼자 함' : '다음 주 이후'}</span>
              </Panel>
            </button>
          </li>
        ))}
      </ul>

      <Sheet open={alt} onClose={() => setAlt(false)} title="다른 안 하나">
        <p className="text-[13px] text-sub">초급에서는 고민을 줄이려고 다른 안을 하나만 보여 드려요.</p>
        <div className="mt-3 rounded-[16px] border border-line p-4">
          <p className="font-bold">{XMAS.alt.title}</p>
          <p className="mt-1 text-[14px] text-body">{XMAS.alt.body}</p>
        </div>
        <p className="mt-3 rounded-[12px] bg-accent-soft px-4 py-3 text-[14px] text-accent">코치 의견: 크리스마스는 12/20이 마감이라 이번 주에 하지 않으면 기회가 지나가요. 단골 고리는 다음 주에 해도 늦지 않아요.</p>
        <button type="button" onClick={() => { setAlt(false); accept(); }} className="mt-4 min-h-13 w-full rounded-button bg-accent font-bold text-bg">크리스마스로 할게요</button>
        <button type="button" onClick={() => setAlt(false)} className="mt-2 min-h-11 w-full text-[14px] font-semibold text-sub">닫기</button>
      </Sheet>

      <Sheet open={!!other} onClose={() => setOther(null)} title={MISSIONS.find((m) => m.id === other)?.title}>
        {(() => {
          const m = MISSIONS.find((x) => x.id === other);
          if (!m) return null;
          return (
            <>
              <p className="text-[15px] text-body"><b>담긴 원리</b> · {m.principle}</p>
              <p className="mt-2 rounded-[12px] bg-soft px-4 py-3 text-[14px]">브레드톡 예시: {m.example}</p>
              <p className="mt-3 text-[13px] text-sub">한 주에 미션 하나. 이번 주 미션을 끝내면 코치가 점검 결과를 보고 다음 미션을 골라 드려요. <span className="font-semibold">[준비 중]</span></p>
            </>
          );
        })()}
      </Sheet>
    </main>
  );
}

function Level2() {
  const s = useCoach();
  const pick = s.level2Choice;
  return (
    <Panel className="coach-pop ring-2 ring-achieve">
      <Eyebrow tone="achieve">🎉 2단계 열림 · 핵심 조건 직접 고르기</Eyebrow>
      <h3 className="mt-2 text-[18px] leading-snug font-bold">새해 첫 미션: 비는 시간을 채우는 <Term t="타임 오퍼" /></h3>
      <p className="mt-1 text-[14px] text-sub">매출 기록에서 평일 오후 2~5시가 비었어요 <Ex /> · 혜택은 사장님이 골라 주세요</p>
      <div className="mt-3 flex flex-col gap-2">
        {LEVEL2_OPTIONS.map((o) => (
          <button key={o.id} type="button" onClick={() => update((st) => ({ ...st, level2Choice: o.id }))} aria-pressed={pick === o.id}
            className={`rounded-[14px] border p-3.5 text-left transition ${pick === o.id ? 'border-accent bg-accent-soft' : 'border-line bg-bg'}`}>
            <p className="font-bold">{o.label}</p>
            {pick === o.id && <p className="coach-fade mt-1 text-[13px] text-body">코치: {o.coach}</p>}
          </button>
        ))}
      </div>
      {pick && <p className="coach-fade mt-3 text-[14px] font-semibold text-accent">좋아요. 이번엔 사장님이 고른 조건으로 문구와 POP를 만들어 드릴게요.</p>}
    </Panel>
  );
}
