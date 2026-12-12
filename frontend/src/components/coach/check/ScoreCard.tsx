'use client';

/**
 * 점검 탭 첫 화면 (2026-12-12 5차): 우리 가게 점수 하나 + 영역 3줄(플레이스 · 인스타 · 우리 동네).
 * 줄을 누르면 그 영역 자세히(캡처·판정표 / 인스타 점검 / 추세·상권)로 들어간다.
 */
import { Bar, Icon, Pic, ScoreRing } from '@/components/coach/glyphs';
import { Panel } from '@/components/coach/ui';
import { summary } from '@/lib/coach/checkRules';
import type { checkScore } from '@/lib/coach/score';
import type { CoachState } from '@/lib/coach/state';

export type CheckArea = 'place' | 'insta' | 'area';
type Score = ReturnType<typeof checkScore>;

const GRADE_TONE = { good: 'bg-good text-bg', accent: 'bg-accent text-bg', bad: 'bg-bad text-bg' } as const;

export function ScoreCard({ s, sc, onPick }: { s: CoachState; sc: Score; onPick: (t: CheckArea) => void }) {
  const radar = s.radar?.data;
  const placeGaps = summary(sc.placeRows).gaps.length;
  const igGaps = summary(sc.igRows).gaps.length;
  return (
    <Panel className="coach-rise p-4">
      <div className="flex items-center gap-4">
        <ScoreRing value={sc.total} size={96} sub="100점 만점" />
        <div className="min-w-0 flex-1">
          <span className={`rounded-full px-2.5 py-1 text-[14px] font-bold ${GRADE_TONE[sc.grade.tone]}`}>{sc.grade.label}</span>
          <p className="mt-2.5 text-[14px] leading-snug text-body">
            {sc.unknown > 0 ? <>아직 모르는 칸 <b>{sc.unknown}개</b>.<br />캡처를 올리면 정확해져요.</> : <>빈칸 <b>{sc.all.gaps.length}개</b>를 고치면<br />점수가 올라요.</>}
          </p>
        </div>
      </div>

      <ul className="mt-4 flex flex-col divide-y divide-line border-t border-line">
        <Row onClick={() => onPick('place')} icon={<Icon name="naver" className="size-10" />} label="네이버 플레이스" pct={sc.place.pct}
          note={s.capture ? (placeGaps ? `빈칸 ${placeGaps}개` : '다 채웠어요') : '캡처 올리기'} warn={!s.capture || placeGaps > 0} />
        <Row onClick={() => onPick('insta')} icon={<Icon name="insta" className="size-10" />} label="인스타그램" pct={sc.insta.pct}
          note={s.insta ? (igGaps ? `빈칸 ${igGaps}개` : '다 채웠어요') : '프로필 점검하기'} warn={!s.insta || igGaps > 0} />
        <Row onClick={() => onPick('area')} icon={<Pic name="map" className="size-10" />} label="우리 동네" pct={null}
          note={radar ? `같은 업종 ${radar.same}곳` : '검색어 · 경쟁 가게'} warn={false} />
      </ul>
    </Panel>
  );
}

function Row({ onClick, icon, label, pct, note, warn }: { onClick: () => void; icon: React.ReactNode; label: string; pct: number | null; note: string; warn: boolean }) {
  return (
    <li>
      <button type="button" onClick={onClick} className="flex w-full items-center gap-3 py-3 text-left">
        {icon}
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-2">
            <span className="text-[15px] font-bold">{label}</span>
            {pct != null && <span className="font-display text-[18px] leading-none tabular-nums">{pct}<span className="ml-0.5 font-sans text-[11px] font-bold text-sub">점</span></span>}
          </span>
          {pct != null && <span className="mt-1.5 block"><Bar value={pct / 100} tone={pct >= 70 ? 'good' : 'accent'} /></span>}
          <span className={`mt-1 block text-[12px] font-semibold ${warn ? 'text-accent' : 'text-sub'}`}>{note}</span>
        </span>
        <Icon name="chevron" className="size-5 shrink-0 text-off" />
      </button>
    </li>
  );
}

