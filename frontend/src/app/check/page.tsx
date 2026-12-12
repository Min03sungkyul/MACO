'use client';

/**
 * 점검 탭 (2026-12-12 개편): 우리 가게 네이버 플레이스를 항목별로 자동 판정한다.
 * ① 지도에서 가게 고르기(네이버 검색 API) → ② 자동 판정표 16칸 → ③ 캡처를 AI가 읽어 플레이스 화면 10칸 판정
 * → ④ 검색 키워드 추세(데이터랩) → ⑤ 우리 동네 상권 레이더(공공데이터). 키가 없으면 각 칸이 "예시"로 동작한다.
 */
import Link from 'next/link';
import { useEffect } from 'react';
import { AuditTable, ScoreCard } from '@/components/coach/check/AuditTable';
import { CaptureCard } from '@/components/coach/check/CaptureCard';
import { RadarCard } from '@/components/coach/check/RadarCard';
import { StorePicker } from '@/components/coach/check/StorePicker';
import { TrendCard } from '@/components/coach/check/TrendCard';
import { Display } from '@/components/coach/ui';
import { judge, summary } from '@/lib/coach/checkRules';
import { patch, useCoach, useMounted } from '@/lib/coach/state';

export default function CheckPage() {
  const s = useCoach();
  const mounted = useMounted();
  const rows = judge(s.place, s.capture);
  const sum = summary(rows);

  // 주소에 #pick · #capture · #radar 가 있으면 그 자리로 내린다
  useEffect(() => {
    if (!mounted) return;
    const id = window.location.hash.slice(1);
    if (!id) return;
    const t = setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 150);
    return () => clearTimeout(t);
  }, [mounted]);

  if (!mounted) return <main className="pt-5"><div className="h-60 animate-pulse rounded-card bg-bg" /></main>;

  return (
    <main className="flex flex-col gap-3 pt-5">
      <header>
        <p className="text-[15px] text-body">점검 · 우리 가게 플레이스 판정표</p>
        <Display className="mt-1.5 text-[26px]">
          {!s.place ? <>우리 가게부터<br />지도에서 골라 주세요</> : !s.capture ? <>기본 정보는 채웠어요.<br />플레이스 화면을 볼게요</> : <>{sum.total}칸 중 {sum.good}칸 채웠어요.<br />빈칸 {sum.gaps.length}개를 채워요</>}
        </Display>
      </header>

      <div id="pick" className="scroll-mt-4" />
      <StorePicker />

      {s.place && (
        <>
          <ScoreCard rows={rows} good={sum.good} total={sum.total} top={sum.top} capturePending={!s.capture} />
          {!s.capture && <CaptureCard />}
          <AuditTable rows={rows} />
          {s.capture && <CaptureCard />}
          <TrendCard />
          <RadarCard />
          <Link href="/mission" onClick={() => patch.check({ seen: true })} className="coach-pop mt-1 flex min-h-14 w-full items-center justify-center rounded-button bg-accent text-[17px] font-bold text-bg">
            빈칸을 채우는 미션 받기 →
          </Link>
        </>
      )}
    </main>
  );
}
