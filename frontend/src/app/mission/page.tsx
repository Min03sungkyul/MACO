'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { BTN, Display, Panel, SectionTitle, Sheet, Term } from '@/components/coach/ui';
import { LEVEL2_OPTIONS, XMAS } from '@/lib/coach/seed';
import { canLevelUp, dDay, update, useCoach } from '@/lib/coach/state';

/**
 * ③ 미션 고르기 (Figma ③, 기획서 6장 ③·4장 성장 단계). 1단계는 베스트 1안 하나만 크게,
 * [이걸로 할게요] / [다른 거 보기](다른 안 1개). 2단계는 잠금 카드로 미리 보여 준다.
 */
export default function MissionPage() {
  const s = useCoach();
  const router = useRouter();
  const [alt, setAlt] = useState(false);
  const level2 = canLevelUp(s);
  const d = dDay(s, XMAS.deadline);

  const accept = () => {
    update((st) => ({ ...st, check: { ...st.check, seen: true }, mission: { ...st.mission, accepted: true, restWeek: false } }));
    router.push('/mission/xmas');
  };

  return (
    <main className="flex flex-col gap-3 pt-5">
      <div className="coach-rise">
        <div className="flex items-center justify-between">
          <p className="text-[14px] text-sub">{level2 ? '2단계 · 핵심 조건 고르기' : '이번 주 베스트 1안'}</p>
          <span className="rounded-full bg-accent-soft px-2.5 py-1 text-[12px] font-bold text-accent">{d > 0 ? `마감 D-${d}` : '마감'}</span>
        </div>
        <Display className="mt-2 text-[32px]">크리스마스 케이크<br />사전예약 {XMAS.limit}개</Display>
        <p className="mt-3 text-[16px] leading-relaxed text-body">우리 가게 지금: {XMAS.now}</p>
        <p className="mt-2 text-[13px] text-sub">품목(케이크 또는 슈톨렌)과 수량은 사장님이 확인해 주세요.</p>
      </div>

      <Panel className="coach-rise">
        <p className="text-[17px] font-bold">왜 지금 1순위인가요?</p>
        <ol className="mt-3 flex flex-col gap-4">
          {XMAS.why.map((w, i) => (
            <li key={w.title}>
              <div className="flex gap-3">
                <span className="glyph-num w-5 shrink-0 font-display text-[26px] leading-[1.1] text-accent">{i + 1}</span>
                <p className="text-[15px] leading-relaxed"><b>{w.title}.</b> {w.body}</p>
              </div>
              {i === 0 && <Trend />}
            </li>
          ))}
        </ol>
        <div className="mt-5 flex gap-3 rounded-[14px] bg-highlight-soft p-4">
          <span className="h-fit shrink-0 rounded-full bg-ink px-2.5 py-1 text-[12px] font-bold text-highlight">원리</span>
          <p className="text-[14px] leading-relaxed font-semibold"><Term t={XMAS.principle.term} />는 {XMAS.principle.body}</p>
        </div>
      </Panel>

      {s.mission.accepted ? (
        <Link href="/mission/xmas" className={`${BTN.primary} w-full`}>{s.mission.done ? 'QR 레이스 보러 가기' : '이어서 하기'}</Link>
      ) : (
        <div className="grid grid-cols-[1.6fr_1fr] gap-2">
          <button type="button" onClick={accept} className={BTN.primary}>이걸로 할게요</button>
          <button type="button" onClick={() => setAlt(true)} className={BTN.outline}>다른 거 보기</button>
        </div>
      )}

      <SectionTitle>다음 단계</SectionTitle>
      {level2 ? <Level2 /> : (
        <Panel className="flex items-center gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-soft" aria-hidden>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="5" y="10.5" width="14" height="10" rx="2" /><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" /></svg>
          </span>
          <div className="min-w-0">
            <p className="text-[15px] font-bold">2단계 · 핵심 조건 직접 고르기</p>
            <p className="text-[13px] text-sub">기본기 4칸이 &lsquo;혼자 함&rsquo;이 되면 열려요</p>
          </div>
        </Panel>
      )}

      <Link href="/mission/all" className="block">
        <Panel className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-bold">전략 미션 6개</p>
            <p className="text-[13px] text-sub">마케팅 원리 4가지를 한 주에 하나씩 익혀요</p>
          </div>
          <span aria-hidden className="text-[20px] text-sub">›</span>
        </Panel>
      </Link>

      <Sheet open={alt} onClose={() => setAlt(false)} title="다른 안 하나">
        <p className="text-[13px] text-sub">1단계에서는 고민을 줄이려고 다른 안을 하나만 보여 드려요.</p>
        <div className="mt-3 rounded-[16px] border-[1.5px] border-line p-4">
          <p className="font-bold">{XMAS.alt.title}</p>
          <p className="mt-1 text-[14px] text-body">{XMAS.alt.body}</p>
        </div>
        <p className="mt-3 rounded-[12px] bg-accent-soft px-4 py-3 text-[14px] text-accent">코치 의견: 크리스마스는 {XMAS.deadlineLabel}이라 이번 주에 하지 않으면 기회가 지나가요. 단골 고리는 다음 주에 해도 늦지 않아요.</p>
        <button type="button" onClick={() => { setAlt(false); accept(); }} className={`${BTN.primary} mt-4 w-full`}>크리스마스로 할게요</button>
        <button type="button" onClick={() => setAlt(false)} className="mt-2 min-h-11 w-full text-[14px] font-semibold text-sub">닫기</button>
      </Sheet>
    </main>
  );
}

/** 11월 → 12월 검색 흐름 (데이터랩 상대 지수) [예시] */
function Trend() {
  const W = 280;
  const H = 64;
  const v = XMAS.trend;
  const min = Math.min(...v);
  const max = Math.max(...v);
  const pts = v.map((y, i) => [8 + (i / (v.length - 1)) * (W - 16), H - 8 - ((y - min) / (max - min)) * (H - 20)] as const);
  const last = pts[pts.length - 1];
  return (
    <div className="mt-2 ml-8 rounded-[14px] bg-soft px-3 pt-3 pb-2">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="11월에서 12월로 갈수록 검색이 늘어요 (예시)">
        <polyline points={pts.map((p) => p.join(',')).join(' ')} fill="none" stroke="var(--color-accent)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx={last[0]} cy={last[1]} r="4.5" fill="var(--color-accent)" />
      </svg>
      <p className="mt-1 text-[12px] text-sub">11월 → 12월 · 데이터랩 상대 지수 (예시)</p>
    </div>
  );
}

function Level2() {
  const s = useCoach();
  const pick = s.level2Choice;
  return (
    <Panel className="coach-pop ring-2 ring-accent">
      <p className="text-[12px] font-bold text-accent">2단계 열림 · 핵심 조건 직접 고르기</p>
      <h3 className="mt-2 text-[18px] leading-snug font-bold">새해 첫 미션: 비는 시간을 채우는 <Term t="타임 오퍼" /></h3>
      <p className="mt-1 text-[14px] text-sub">매출 기록에서 평일 오후 2~5시가 비었어요 (예시). 혜택은 사장님이 골라 주세요.</p>
      <div className="mt-3 flex flex-col gap-2">
        {LEVEL2_OPTIONS.map((o) => (
          <button key={o.id} type="button" onClick={() => update((st) => ({ ...st, level2Choice: o.id }))} aria-pressed={pick === o.id}
            className={`rounded-[14px] border-[1.5px] p-3.5 text-left transition ${pick === o.id ? 'border-accent bg-accent-soft' : 'border-line bg-bg'}`}>
            <p className="font-bold">{o.label}</p>
            {pick === o.id && <p className="coach-fade mt-1 text-[13px] text-body">코치: {o.coach}</p>}
          </button>
        ))}
      </div>
      {pick && <p className="coach-fade mt-3 text-[14px] font-semibold text-accent">좋아요. 이번엔 사장님이 고른 조건으로 문구와 POP를 만들어 드릴게요.</p>}
    </Panel>
  );
}
