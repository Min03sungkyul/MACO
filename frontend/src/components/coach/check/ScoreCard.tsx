'use client';

/**
 * 점검 탭 맨 위: 우리 가게 마케팅 점수 (100점 만점) + 영역 카드 3개(플레이스 · 인스타 · 우리 동네).
 * 영역 카드를 누르면 아래 전환 칸이 그 영역으로 바뀐다. 숫자 옆 "예시"는 실제로 잰 값이 아니라는 뜻이다.
 */
import { Bar, Icon, ScoreRing, type IconName } from '@/components/coach/glyphs';
import { Panel } from '@/components/coach/ui';
import type { checkScore } from '@/lib/coach/score';
import type { CoachState } from '@/lib/coach/state';

type Tab = 'place' | 'insta' | 'area';
type Score = ReturnType<typeof checkScore>;

const GRADE_TONE = { good: 'bg-good-soft text-good', accent: 'bg-accent-soft text-accent', bad: 'bg-bad-soft text-bad' } as const;

export function ScoreCard({ s, sc, cur, onPick }: { s: CoachState; sc: Score; cur: Tab; onPick: (t: Tab) => void }) {
  const cap = s.capture?.read;
  const ig = s.insta?.read;
  const radar = s.radar?.data;
  return (
    <Panel className="coach-rise p-4">
      <div className="flex items-center gap-4">
        <ScoreRing value={sc.total} size={104} sub="100점 만점" />
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-bold text-sub">우리 가게 마케팅 수준</p>
          <p className="mt-1 flex items-center gap-2">
            <span className={`rounded-full px-2.5 py-1 text-[14px] font-bold ${GRADE_TONE[sc.grade.tone]}`}>{sc.grade.label}</span>
          </p>
          <p className="mt-2 text-[13px] leading-snug text-body">
            {sc.unknown > 0 ? <>확인 전 <b>{sc.unknown}칸</b> · 캡처를 올리면 점수가 정확해져요</> : <>빈칸 <b>{sc.all.gaps.length}개</b> · 고치면 점수가 올라요</>}
          </p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2">
        <Area tab="place" cur={cur} onPick={onPick} icon="naver" iconCls="" label="플레이스" pct={sc.place.pct}
          line1={cap ? `리뷰 ${cap.visitorReviews.toLocaleString()}` : `${sc.place.good}/${sc.place.total}칸`}
          line2={cap ? `블로그 ${cap.blogReviews.toLocaleString()}` : '캡처 전'} />
        <Area tab="insta" cur={cur} onPick={onPick} icon="insta" iconCls="" label="인스타" pct={sc.insta.pct}
          line1={ig ? `팔로워 ${ig.followers.toLocaleString()}` : `${sc.insta.good}/${sc.insta.total}칸`}
          line2={ig ? `한 달 ${ig.posts30d}개` : '확인 전'} />
        <Area tab="area" cur={cur} onPick={onPick} icon="map" iconCls="bg-highlight text-ink" label="우리 동네" pct={null}
          line1={radar ? `같은 업종 ${radar.same}곳` : '상권 보기'}
          line2={radar ? `반경 ${radar.radius}m` : '검색어·경쟁'} />
      </div>
    </Panel>
  );
}

function Area({ tab, cur, onPick, icon, iconCls, label, pct, line1, line2 }: {
  tab: Tab; cur: Tab; onPick: (t: Tab) => void; icon: IconName; /** 비우면 브랜드 로고를 상자 없이 그대로 보여 준다 */ iconCls: string; label: string; pct: number | null; line1: string; line2: string;
}) {
  const on = cur === tab;
  return (
    <button type="button" onClick={() => onPick(tab)} aria-pressed={on}
      className={`flex min-w-0 flex-col gap-1.5 rounded-[16px] border-[1.5px] p-2.5 text-left transition ${on ? 'border-accent bg-accent-soft' : 'border-transparent bg-soft'}`}>
      {iconCls
        ? <span className={`flex size-8 shrink-0 items-center justify-center rounded-[10px] ${iconCls}`}><Icon name={icon} className="size-5" /></span>
        : <Icon name={icon} className="size-8" />}
      <span className="text-[13px] leading-tight font-bold whitespace-nowrap">{label}</span>
      {pct != null ? (
        <>
          <span className="font-display text-[22px] leading-none tabular-nums">{pct}<span className="ml-0.5 font-sans text-[11px] font-bold text-sub">점</span></span>
          <Bar value={pct / 100} tone={pct >= 70 ? 'good' : 'accent'} />
        </>
      ) : (
        <span className="font-display text-[20px] leading-none">비교</span>
      )}
      <span className="truncate text-[12px] font-bold">{line1}</span>
      <span className="-mt-1 truncate text-[11px] text-sub">{line2}</span>
    </button>
  );
}
