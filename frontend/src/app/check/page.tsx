'use client';

/**
 * 점검 탭 (2026-12-12 2차: "우리 가게 뭐가 비었어요?"에 답하는 한 화면).
 * 가게 한 줄 → 요약(플레이스 n/16 · 인스타 n/10 + 이번 달 고칠 3가지) → [플레이스 | 인스타 | 우리 동네] 전환.
 * 판정표는 빈칸만 먼저 보여 주고 [전체 보기]로 펼친다. 키가 없으면 각 칸이 "예시"로 동작한다.
 */
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { AuditTable, SummaryCard } from '@/components/coach/check/AuditTable';
import { CaptureCard } from '@/components/coach/check/CaptureCard';
import { InstaAudit } from '@/components/coach/check/InstaAudit';
import { RadarCard } from '@/components/coach/check/RadarCard';
import { StorePicker } from '@/components/coach/check/StorePicker';
import { TrendCard } from '@/components/coach/check/TrendCard';
import { Display, Panel, Segmented } from '@/components/coach/ui';
import { judge, judgeInsta, summary } from '@/lib/coach/checkRules';
import { patch, useCoach, useMounted } from '@/lib/coach/state';

type Tab = 'place' | 'insta' | 'area';
const TABS: { id: Tab; label: string }[] = [
  { id: 'place', label: '플레이스' },
  { id: 'insta', label: '인스타' },
  { id: 'area', label: '우리 동네' },
];

function tabOf(hash: string): Tab | null {
  if (hash === 'insta') return 'insta';
  if (hash === 'radar' || hash === 'trend' || hash === 'area') return 'area';
  if (hash === 'capture' || hash === 'table' || hash === 'place') return 'place';
  return null;
}

export default function CheckPage() {
  const s = useCoach();
  const mounted = useMounted();
  const [tab, setTab] = useState<Tab | null>(null);
  const placeRows = judge(s.place, s.capture);
  const igRows = judgeInsta(s.insta);
  const ps = summary(placeRows);
  const is = summary(igRows);
  const all = summary([...placeRows, ...igRows]);

  // 주소에 #pick · #capture · #insta · #radar 가 있으면 그 칸을 열고 내린다
  useEffect(() => {
    if (!mounted) return;
    const id = window.location.hash.slice(1);
    if (!id) return;
    const t = setTimeout(() => {
      const to = tabOf(id);
      if (to) setTab(to);
      setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
    }, 60);
    return () => clearTimeout(t);
  }, [mounted]);

  if (!mounted) return <main className="pt-5"><div className="h-60 animate-pulse rounded-card bg-bg" /></main>;
  const cur: Tab = tab ?? (!s.place && s.insta ? 'insta' : 'place');
  const started = !!s.place || !!s.insta;

  return (
    <main className="flex flex-col gap-3 pt-5">
      <header>
        <p className="text-[15px] text-body">점검 · 우리 가게 빈칸 찾기</p>
        <Display className="mt-1.5 text-[26px]">
          {!started ? <>우리 가게부터<br />골라 주세요</> : all.top.length ? <>빈칸 {all.gaps.length}개,<br />급한 3개부터 고쳐요</> : <>캡처를 올리면<br />빈칸을 찾아 드려요</>}
        </Display>
      </header>

      <div id="pick" className="scroll-mt-4" />
      <StorePicker />

      {started && <SummaryCard place={ps} insta={is} top={all.top} onPick={setTab} />}

      <Segmented items={TABS} value={cur} onChange={setTab} />

      {cur === 'place' && (
        s.place ? (
          <>
            <CaptureCard />
            <AuditTable rows={placeRows} title="플레이스 판정표" />
          </>
        ) : <Panel className="text-center text-[14px] text-sub">위에서 우리 가게를 고르면 기본 정보 6칸을 바로 판정해요.</Panel>
      )}

      {cur === 'insta' && (
        <>
          <InstaAudit />
          <AuditTable rows={igRows} title="인스타 판정표" />
        </>
      )}

      {cur === 'area' && (
        s.place ? (
          <>
            <TrendCard />
            <RadarCard />
          </>
        ) : <Panel className="text-center text-[14px] text-sub">우리 가게를 고르면 검색어 추세와 반경 안 가게 수를 보여 드려요.</Panel>
      )}

      {started && (
        <Link href="/mission" onClick={() => patch.check({ seen: true })} className="coach-pop mt-1 flex min-h-14 w-full items-center justify-center rounded-button bg-accent text-[17px] font-bold text-bg">
          이 빈칸으로 이번 주 플랜 받기 →
        </Link>
      )}
    </main>
  );
}
