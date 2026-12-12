/**
 * 결과 탭 계산 (담당: 강민국): 이번 주 미션 달성, 한 달 실행률, 주간 성장 숫자.
 * 목표 숫자는 가정값이다.
 */
import { addDays, contentsInWeek, demoToday, weekStart, type CoachState, type MetricKey } from './state';

/** 한 주 미션 수. 미션 탭 플랜(planRules)이 주마다 3개를 짜므로 결과 탭도 3개 기준으로 센다 (가정값) */
export const WEEK_MISSIONS = 3;

export type WeekRate = { done: number; total: number };

/** 지난 주들의 미션 달성: 그 주에 올린 콘텐츠 + 행사 실행을 세어 3개까지 (이번 주는 미션 탭 플랜 상태를 쓴다) */
export function weekMissions(s: CoachState, monday: string): WeekRate {
  const end = addDays(monday, 6);
  const posted = contentsInWeek(s, monday).length;
  const ran = s.doneDay && s.doneDay >= monday && s.doneDay <= end ? 1 : 0;
  return { done: Math.min(WEEK_MISSIONS, posted + ran), total: WEEK_MISSIONS };
}

export function rate(r: WeekRate) {
  return { ...r, pct: r.total ? Math.round((r.done / r.total) * 100) : 0 };
}

/** 기기 시간대 기준 날짜 (QR 예약 시각 → 그날) */
export function localDay(ms: number) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** 지난 n주 월요일 (오래된 것부터, 마지막이 이번 주) */
export function recentWeeks(s: CoachState, n = 6) {
  const cur = weekStart(demoToday(s));
  return Array.from({ length: n }, (_, i) => addDays(cur, -(n - 1 - i) * 7));
}

export type GrowthKey = MetricKey | 'qr';
export const GROWTH: { key: GrowthKey; label: string; unit: string; how: string }[] = [
  { key: 'sales', label: '주간 매출', unit: '만 원', how: '마감 기록·포스 파일 또는 직접 입력' },
  { key: 'visitors', label: '플레이스 방문자', unit: '명', how: '스마트플레이스 통계에서 보고 직접 입력' },
  { key: 'followers', label: '인스타 팔로워', unit: '명', how: '인스타 연결 시 자동, 아니면 직접 입력' },
  { key: 'qr', label: 'QR 예약', unit: '건', how: '손님 QR로 자동' },
];

/** 아무 기록이 없을 때 보여 줄 예시 흐름 (화면에 "예시" 표시) */
export const EXAMPLE_GROWTH: Record<GrowthKey, number[]> = {
  sales: [398, 412, 431, 455, 448, 468],
  visitors: [372, 410, 446, 482, 497, 521],
  followers: [742, 780, 796, 815, 828, 842],
  qr: [0, 0, 3, 9, 12, 6],
};

export type Series = { values: (number | null)[]; src: 'api' | 'input' | 'example' | 'mixed'; example: boolean };

export function growthSeries(s: CoachState, key: GrowthKey, weeks: string[]): Series {
  if (key === 'qr') {
    const values = weeks.map((w) => {
      const end = addDays(w, 6);
      return s.qr.filter((e) => { const d = localDay(e.at); return d >= w && d <= end; }).length;
    });
    const any = s.qr.length > 0;
    if (!any) return { values: EXAMPLE_GROWTH.qr.slice(-weeks.length), src: 'example', example: true };
    return { values, src: s.qr.some((e) => e.example) ? 'example' : 'api', example: s.qr.every((e) => e.example) };
  }
  const rows = s.metrics ?? [];
  const srcs = new Set<string>();
  const values = weeks.map((w) => {
    const r = rows.find((x) => x.week === w);
    if (r && r[key] != null) {
      srcs.add(r.src[key] ?? 'input');
      return r[key] as number;
    }
    if (key === 'sales') {
      const end = addDays(w, 6);
      const logs = s.closeLogs.filter((l) => l.day >= w && l.day <= end && typeof l.sales === 'number');
      if (logs.length) {
        srcs.add('input');
        return Math.round(logs.reduce((n, l) => n + (l.sales ?? 0), 0) / 10_000);
      }
    }
    return null;
  });
  if (values.every((v) => v == null)) return { values: EXAMPLE_GROWTH[key].slice(-weeks.length), src: 'example', example: true };
  const src = srcs.size === 1 ? ([...srcs][0] as Series['src']) : 'mixed';
  return { values, src, example: src === 'example' };
}

/** 마지막 값과 지난 값 대비 % */
export function lastChange(values: (number | null)[]) {
  const nums = values.map((v, i) => ({ v, i })).filter((x): x is { v: number; i: number } => x.v != null);
  if (!nums.length) return { last: null as number | null, pct: null as number | null };
  const last = nums[nums.length - 1].v;
  const prev = nums.length > 1 ? nums[nums.length - 2].v : null;
  return { last, pct: prev ? Math.round(((last - prev) / prev) * 100) : null };
}
