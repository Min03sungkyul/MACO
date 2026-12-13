/**
 * 우리 가게 마케팅 점수 (점검 탭 · 홈 타일 · 코치 비서가 같이 쓴다).
 * 판정표 칸마다 있음 1점, 부족 0.5점, 없음·확인 전 0점 → 100점 만점. 확인 전 칸이 많으면 점수가 낮게 나온다 (캡처를 올리면 오른다).
 * 등급 경계는 가정값이다.
 */
import { applyFixed, CONTENT_FILLS, judge, judgeInsta, summary, type Row } from './checkRules';
import type { CoachState } from './state';

/** 등급 경계 (가정값) */
export const GRADE_CUT = { good: 70, mid: 40 } as const;

function pct(rows: Row[]) {
  if (!rows.length) return 0;
  const pts = rows.reduce((n, r) => n + (r.status === 'good' ? 1 : r.status === 'mid' ? 0.5 : 0), 0);
  return Math.round((pts / rows.length) * 100);
}

export function gradeOf(score: number) {
  if (score >= GRADE_CUT.good) return { label: '잘하는 편', tone: 'good' as const };
  if (score >= GRADE_CUT.mid) return { label: '보통', tone: 'accent' as const };
  return { label: '시작 단계', tone: 'bad' as const };
}

type JudgeInput = Pick<CoachState, 'place' | 'capture' | 'insta' | 'selfFixed'> & Partial<Pick<CoachState, 'contents'>>;

/** 미션으로 실제로 올린 콘텐츠가 채운 칸 → 올린 날 ([올렸어요]·인스타 게시만. 복사·저장만 한 것과 예시 콘텐츠는 뺀다) */
function postedFills(s: JudgeInput) {
  const out: Record<string, string> = {};
  for (const c of s.contents ?? []) {
    if (c.example || (c.how !== 'instagram' && c.how !== 'shared')) continue;
    for (const id of CONTENT_FILLS[c.kind] ?? []) if (!out[id] || out[id] < c.day) out[id] = c.day;
  }
  return out;
}

/** 판정표 두 묶음 (플레이스 · 인스타). [고쳤어요]로 고친 칸과 미션으로 올린 칸을 ✓로 덧씌운다 */
export function rowsOf(s: JudgeInput) {
  const posted = postedFills(s);
  const mark = (rows: Row[], day?: string) => applyFixed(applyFixed(rows, s.selfFixed, day), posted, day, '미션으로 올렸어요');
  return {
    placeRows: mark(judge(s.place, s.capture), s.capture?.day),
    igRows: mark(judgeInsta(s.insta), s.insta?.day),
  };
}

export function checkScore(s: JudgeInput) {
  const { placeRows, igRows } = rowsOf(s);
  const both = [...placeRows, ...igRows];
  const all = summary(both);
  const unknown = both.filter((r) => r.status === 'unknown').length;
  const total = pct(both);
  return {
    placeRows,
    igRows,
    place: { ...summary(placeRows), pct: pct(placeRows) },
    insta: { ...summary(igRows), pct: pct(igRows) },
    all,
    unknown,
    total,
    grade: gradeOf(total),
    started: !!s.place || !!s.insta,
  };
}
