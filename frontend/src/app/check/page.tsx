'use client';

/**
 * 점검 탭 (2026-12-12 5차: 한눈에 보이게 단순화).
 * 첫 화면 = 점수 하나 + 영역 3줄(플레이스 · 인스타 · 우리 동네) + 이번 달 고칠 3가지 + 플랜 받기.
 * 영역 줄을 누르면 그 영역 자세히(캡처·판정표 / 인스타 점검 / 추세·상권)로 들어가고 [‹ 점검표]로 돌아온다.
 */
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { AuditTable, SummaryCard } from '@/components/coach/check/AuditTable';
import { ScoreCard, type CheckArea } from '@/components/coach/check/ScoreCard';
import { Icon, Pic } from '@/components/coach/glyphs';
import { CaptureCard } from '@/components/coach/check/CaptureCard';
import { InstaAudit } from '@/components/coach/check/InstaAudit';
import { RadarCard } from '@/components/coach/check/RadarCard';
import { StorePicker } from '@/components/coach/check/StorePicker';
import { TrendCard } from '@/components/coach/check/TrendCard';
import { BTN, Display, Panel } from '@/components/coach/ui';
import { gapIds, refreshPlan } from '@/lib/coach/plan';
import { checkScore } from '@/lib/coach/score';
import { patch, useCoach, useMounted } from '@/lib/coach/state';

type Tab = CheckArea;
const AREA_TITLE: Record<Tab, { title: string; sub: string }> = {
  place: { title: '네이버 플레이스', sub: '캡처를 올리면 AI가 10칸을 판정해요' },
  insta: { title: '인스타그램', sub: '프로필 화면으로 10칸을 판정해요' },
  area: { title: '우리 동네', sub: '검색어 추세와 주변 같은 업종 가게' },
};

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
  const sc = checkScore(s);
  const { placeRows, igRows, all } = sc;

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

  if (!mounted) return <main className="pt-5"><div className="h-60 animate-pulse rounded-card bg-bg shadow-card" /></main>;
  const started = !!s.place || !!s.insta;
  // 지금 빈칸으로 이번 주 플랜을 다시 받는다 (이미 시작한 미션은 남긴다)
  const takePlan = () => {
    patch.check({ seen: true });
    void refreshPlan(s, gapIds(s));
  };
  const pick = (t: Tab | null) => {
    setTab(t);
    window.scrollTo({ top: 0 });
  };

  // ── 자세히: 영역 하나 ──
  if (tab) {
    const T = AREA_TITLE[tab];
    return (
      <main className="flex flex-col gap-3 pt-4">
        <button type="button" onClick={() => pick(null)} className="flex items-center gap-0.5 self-start text-[14px] font-semibold text-sub">
          <Icon name="chevron" className="size-4 rotate-180" />점검표
        </button>
        <header className="flex items-center gap-3">
          {tab === 'area' ? <Pic name="map" className="size-11" /> : <Icon name={tab === 'place' ? 'naver' : 'insta'} className="size-11" />}
          <div>
            <Display className="text-[24px]">{T.title}</Display>
            <p className="text-[13px] text-sub">{T.sub}</p>
          </div>
        </header>

        {tab === 'place' && (s.place ? (
          <>
            <CaptureCard />
            <AuditTable rows={placeRows} title="플레이스 판정표" />
          </>
        ) : <Panel className="text-center text-[14px] text-sub">점검표에서 우리 가게를 먼저 골라 주세요.</Panel>)}

        {tab === 'insta' && (
          <>
            <InstaAudit />
            <AuditTable rows={igRows} title="인스타 판정표" />
          </>
        )}

        {tab === 'area' && (s.place ? (
          <>
            <TrendCard />
            <RadarCard />
          </>
        ) : <Panel className="text-center text-[14px] text-sub">우리 가게를 고르면 검색어 추세와 주변 가게 수를 보여 드려요.</Panel>)}

        {/* 다음은: 판정을 마친 뒤 어디로 갈지 (자세히 화면에서 길을 잃지 않게) */}
        {(tab === 'place' ? !!s.capture : tab === 'insta' ? igRows.some((r) => r.status !== 'unknown') : !!s.place) && (
          <Panel className="coach-rise p-4" as="section">
            <p className="text-[15px] font-bold">다음은</p>
            <ol className="mt-1.5 flex flex-col gap-1 text-[13px] leading-relaxed text-body">
              <li><b className="text-ink">1.</b> {tab === 'area'
                ? '위 검색어 추세에서 늘어난 말을 확인해요. 이 말을 소식·릴스 첫 문장과 대표 키워드에 넣으면 검색에 잘 걸려요.'
                : '위 판정표에서 빨간·노란 칸을 눌러 이유와 고치는 곳을 봐요. 바로 고칠 수 있는 건 지금 고쳐도 돼요.'}</li>
              <li><b className="text-ink">2.</b> {tab === 'area' ? '다 봤으면 이번 주 플랜을 받아요.' : '다 봤으면 이 빈칸으로 이번 주 플랜을 받아요.'} 미션 탭에 할 일 3개가 생겨요.</li>
            </ol>
            <Link href="/mission" onClick={takePlan} className={`${BTN.primary} mt-3 w-full`}>{tab === 'area' ? '이번 주 플랜 받기 →' : '이 빈칸으로 이번 주 플랜 받기 →'}</Link>
            <button type="button" onClick={() => pick(null)} className={`${BTN.outline} mt-2 w-full`}>점검표로 돌아가 전체 점수 보기</button>
          </Panel>
        )}
      </main>
    );
  }

  // ── 첫 화면: 점수 하나 + 영역 3줄 + 고칠 3가지 ──
  return (
    <main className="flex flex-col gap-3 pt-5">
      <header>
        <p className="text-[14px] font-bold text-accent">우리 가게 점검표</p>
        <Display className="mt-1 text-[26px]">
          {!started ? <>우리 가게부터<br />골라 주세요</> : <>우리 가게는 지금<br /><span className="text-accent">{sc.total}점</span></>}
        </Display>
      </header>

      <div id="pick" className="scroll-mt-4" />
      <StorePicker />

      {started && <ScoreCard s={s} sc={sc} onPick={pick} />}
      {started && <SummaryCard top={all.top} />}

      {started && (
        <Link href="/mission" onClick={takePlan} className={`${BTN.primary} coach-pop mt-1 w-full`}>
          이 빈칸으로 이번 주 플랜 받기 →
        </Link>
      )}
    </main>
  );
}
