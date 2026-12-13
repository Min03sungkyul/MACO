'use client';

/**
 * 이번 주 플랜 · 오늘의 10분 · 연속 게시 · 줄인 시간 · 무엇이 통했나 (담당: 강민국).
 * 플랜은 규칙(planRules)으로 바로 보여 주고, AI(week-plan)가 다듬으면 바꿔 끼운다. 숫자는 가정값이다.
 */
import { useEffect } from 'react';
import { runAiTask } from '@/lib/connect/client';
import type { InstaMedia, MissionKind, PlanItem, Source } from '@/lib/connect/types';
import { summary } from './checkRules';
import { rowsOf } from './score';
import { buildPlan, mergePlan, SAVED_MIN, skillOf, TASK_MIN, topicOf, TOPICS } from './planRules';
import { addDays, demoToday, startDayOf, storeBrief, update, weekStart, type CoachState, type ContentItem } from './state';

export const KIND_HREF: Record<MissionKind, string> = { reels: '/mission/reels', post: '/mission/post', news: '/mission/news', event: '/mission/event', fix: '/mission/fix' };
export const KIND_LABEL: Record<MissionKind, string> = { reels: '릴스', post: '게시물', news: '소식', event: '행사', fix: '정보 채우기' };

/** 판정표(플레이스 + 인스타) 빈칸 id, 급한 순 */
export function gapIds(s: CoachState) {
  const { placeRows, igRows } = rowsOf(s);
  return summary([...placeRows, ...igRows]).gaps.map((g) => g.id);
}

const DAYS = ['월', '화', '수', '목', '금', '토', '일'];
/** 오늘 요일 (월=0) */
export function todayIndex(s: CoachState) {
  const d = new Date(`${demoToday(s)}T00:00:00Z`).getUTCDay();
  return (d + 6) % 7;
}

function planInput(s: CoachState, gaps: string[]) {
  const monday = weekStart(demoToday(s));
  const first = weekStart(startDayOf(s));
  const weekIndex = Math.max(0, Math.round((new Date(`${monday}T00:00:00Z`).getTime() - new Date(`${first}T00:00:00Z`).getTime()) / (7 * 86_400_000)));
  return {
    gaps: gaps.slice(0, 6),
    month: Number(demoToday(s).slice(5, 7)),
    signature: storeBrief(s).signature,
    xmasDone: s.mission.done,
    xmasAdded: !!s.coachTodos?.some((t) => t.id === 'xmas'),
    best: s.worked && !s.worked.example ? s.worked.topic : undefined,
    weekIndex,
    skill: skillOf(s.profile.experience),
  };
}

function planKey(s: CoachState, gaps: string[]) {
  const p = planInput(s, gaps);
  return [weekStart(demoToday(s)), p.gaps.slice(0, 3).join(','), p.month, p.xmasDone ? 1 : 0, p.xmasAdded ? 1 : 0, p.best ?? '', p.skill].join('|');
}

export type WeekPlan = { items: PlanItem[]; source: Source | 'rule'; key: string; fresh: boolean };

/**
 * 플랜을 그 주 동안 고정하는 기준: 주 · 크리스마스 행사를 담았는지 · 수준.
 * 빈칸을 고치거나 글을 올릴 때마다 플랜이 바뀌면 한 일이 목록에서 사라져서 (사용자 평가 12/13), 빈칸·잘된 주제는 기준에서 뺀다.
 * 빈칸으로 다시 짜려면 [플랜 다시 짜기]·[이 빈칸으로 이번 주 플랜 받기]를 누른다 (refreshPlan).
 */
function lockOf(key: string) {
  const p = key.split('|');
  return [p[0], p[4], p[6]].join('|');
}

/** 이번 주에 저장된 플랜 */
function savedPlan(s: CoachState) {
  return s.plan?.week === weekStart(demoToday(s)) && s.plan.items.length ? s.plan : undefined;
}

/** 다시 짤 때: 이미 시작한 항목(만듦·올림·했음)은 남기고, 나머지 자리를 새 플랜으로 채운다 */
function keepStarted(s: CoachState, old: PlanItem[] | undefined, next: PlanItem[], gaps: string[]): PlanItem[] {
  const kept = (old ?? []).filter((it) => planStatus(s, it, gaps) !== 'todo');
  const rest = next.filter((it) => !kept.some((k) => k.id === it.id || (k.kind === it.kind && k.topic === it.topic)));
  return [...kept, ...rest]
    .slice(0, Math.max(next.length, kept.length))
    .sort((a, b) => DAYS.indexOf(a.day) - DAYS.indexOf(b.day));
}

/** 지금 보여 줄 플랜: 이번 주에 받은 플랜이 있으면 그대로(고정), 없으면 규칙 플랜 */
export function planNow(s: CoachState, gaps = gapIds(s)): WeekPlan {
  const key = planKey(s, gaps);
  const saved = savedPlan(s);
  if (saved && lockOf(saved.key) === lockOf(key)) return { items: saved.items, source: saved.source, key, fresh: true };
  return { items: keepStarted(s, saved?.items, buildPlan(planInput(s, gaps)), gaps), source: 'rule', key, fresh: false };
}

const inflight = new Set<string>();
/** 마지막으로 시작한 플랜 요청 번호. 늦게 끝난 옛 요청이 새 플랜을 덮어쓰지 않게 한다 */
let latest = 0;

/** 코치(AI)에게 이번 주 플랜을 받아 저장한다. 키가 없으면 규칙 플랜이 예시로 저장된다. 이미 시작한 항목은 남긴다 */
export async function refreshPlan(s: CoachState, gaps = gapIds(s)) {
  const key = planKey(s, gaps);
  if (inflight.has(key)) return;
  inflight.add(key);
  const mine = ++latest;
  try {
    const input = planInput(s, gaps);
    const done = (s.contents ?? []).slice(-5).map((c) => c.title);
    const r = await runAiTask('week-plan', { ...input, topics: TOPICS, store: storeBrief(s), done });
    if (mine !== latest) return;
    update((st) => {
      const items = keepStarted(st, savedPlan(st)?.items, mergePlan(r.data.items, buildPlan(input)), gapIds(st));
      return { ...st, plan: { week: weekStart(demoToday(st)), items, source: r.source, key } };
    });
  } finally {
    inflight.delete(key);
  }
}

/** 화면에서 쓰는 플랜. 규칙 플랜을 바로 주고, 한 번만 AI로 다듬는다 */
export function useWeekPlan(s: CoachState, mounted: boolean): WeekPlan & { gaps: string[] } {
  const gaps = gapIds(s);
  const plan = planNow(s, gaps);
  useEffect(() => {
    if (!mounted || plan.fresh || !s.onboarded) return;
    const t = setTimeout(() => void refreshPlan(s, gaps), 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- key 가 바뀔 때만 다시 받는다
  }, [mounted, plan.key, plan.fresh, s.onboarded]);
  return { ...plan, gaps };
}

// ───────── 상태 ─────────

export type PlanStatus = 'todo' | 'made' | 'posted';
// 글만 복사한 것('copied')은 아직 안 올린 것이다. [올렸어요]('shared')나 인스타 게시만 완료로 친다
export const POSTED: ContentItem['how'][] = ['instagram', 'shared'];

export function statusText(item: PlanItem, st: PlanStatus) {
  if (st === 'posted') return item.kind === 'fix' ? '했음' : item.kind === 'event' ? '진행 중' : '올림';
  if (st === 'made') return item.kind === 'event' ? '준비함' : '만듦';
  return item.kind === 'reels' || item.kind === 'post' ? '찍기 전' : '하기 전';
}

/** 그 주 콘텐츠 중 이 항목으로 만든 것 */
export function planContents(s: CoachState, item: PlanItem, monday = weekStart(demoToday(s))) {
  const end = addDays(monday, 6);
  const list = (s.contents ?? []).filter((c) => c.day >= monday && c.day <= end);
  const mine = list.filter((c) => c.planId === item.id);
  return mine.length ? mine : list.filter((c) => !c.planId && c.kind === item.kind);
}

export function planStatus(s: CoachState, item: PlanItem, gaps: string[]): PlanStatus {
  if (item.id === 'xmas') return s.mission.done ? 'posted' : s.mission.accepted ? 'made' : 'todo';
  // 인스타를 아직 점검하지 않았으면 빈칸이 '모름'이라 끝난 게 아니다 (먼저 프로필 점검부터)
  if (item.kind === 'fix' && item.topic === 'ig-bio' && !s.insta) return 'todo';
  if (item.kind === 'fix') return gaps.includes(item.topic) || (item.topic === 'ig-bio' && gaps.some((g) => g.startsWith('ig-') && g !== 'ig-posts' && g !== 'ig-last')) ? 'todo' : 'posted';
  const pool = planContents(s, item);
  if (!pool.length) return 'todo';
  return pool.some((c) => POSTED.includes(c.how)) ? 'posted' : 'made';
}

/** 플랜 항목 시작: 고른 항목을 기억하고 갈 주소를 돌려준다 */
export function startPlan(item: PlanItem) {
  update((st) => ({
    ...st,
    pickedId: item.id,
    missionDay: st.missionDay ?? demoToday(st),
    mission: item.id === 'xmas' ? { ...st.mission, accepted: true } : st.mission,
  }));
  if (item.id === 'xmas') return '/mission/xmas';
  // 정보 채우기는 그 빈칸 하나만 보이게 빈칸 id를 붙인다 (/mission/fix#price)
  return item.kind === 'fix' && item.topic ? `${KIND_HREF.fix}#${item.topic}` : KIND_HREF[item.kind];
}

/** 휴대폰에 저장한 콘텐츠를 "올렸어요"로 */
export function markPosted(id: string) {
  update((s) => ({ ...s, contents: (s.contents ?? []).map((c) => (c.id === id ? { ...c, how: 'shared' } : c)) }));
}

// ───────── 오늘의 10분 ─────────

export type Today = { title: string; sub: string; minutes: number; cta: string; href?: string; item?: PlanItem; postId?: string; done?: boolean };

export function todayTask(s: CoachState, plan: WeekPlan & { gaps: string[] }): Today {
  if (!s.checkDay) return { title: '우리 가게 점검 받기', sub: '빈칸을 찾아야 이번 주 할 일을 짜 드려요', minutes: TASK_MIN.check, cta: '점검 시작', href: '/check' };
  const ti = todayIndex(s);
  const open = plan.items.map((item) => ({ item, st: planStatus(s, item, plan.gaps) })).filter((x) => x.st !== 'posted');
  if (!open.length) return { title: '이번 주 플랜을 다 했어요', sub: '결과 탭에서 손님 반응을 확인해요', minutes: 0, cta: '결과 보기', href: '/result', done: true };
  // 만들어 두고 안 올린 것이 먼저 (2분이면 끝나는 다음 한 걸음)
  const due = open.find((x) => x.st === 'made' && x.item.kind !== 'event') ?? open.find((x) => DAYS.indexOf(x.item.day) <= ti) ?? open[0];
  const { item, st } = due;
  if (st === 'made' && item.kind !== 'event') {
    const c = planContents(s, item).find((x) => !POSTED.includes(x.how));
    return { title: `만든 ${KIND_LABEL[item.kind]} 올리기`, sub: '휴대폰에 저장한 걸 인스타 앱에서 올리고 알려 주세요', minutes: TASK_MIN.post, cta: '올렸어요', postId: c?.id, item };
  }
  if (item.id === 'xmas') return { title: item.title, sub: st === 'made' ? 'QR 예약이 얼마나 들어왔는지 봐요' : 'POP·QR·소식을 코치가 한 번에 만들어요', minutes: st === 'made' ? TASK_MIN.make : TASK_MIN.event, cta: st === 'made' ? '진행 보기' : '시작하기', item };
  const sub: Record<MissionKind, string> = {
    reels: `장면 ${item.shots.length || 4}개만 찍으세요. 자막·캡션은 코치가 해요`,
    post: '사진 1장이면 글자·캡션은 코치가 해요',
    news: '코치가 쓴 소식을 붙여 넣기만 하면 돼요',
    event: '코치가 기획·POP·공지를 한 번에 만들어요',
    fix: '어디를 어떻게 고칠지 순서대로 알려 드려요',
  };
  const min: Record<MissionKind, number> = { reels: TASK_MIN.shoot, post: TASK_MIN.make + TASK_MIN.post, news: TASK_MIN.news, event: TASK_MIN.event, fix: TASK_MIN.fix };
  return { title: item.title, sub: sub[item.kind], minutes: min[item.kind], cta: item.kind === 'reels' || item.kind === 'post' ? '촬영 시작' : '시작하기', item };
}

// ───────── 홈 오늘 할 일 (점검 빈칸 → 오늘 바로 할 일) ─────────

/** 점검 칸 → 오늘 할 일 문장 · 걸리는 분(가정값) · 갈 곳. 갈 곳이 없으면 정보 채우기 안내(/mission/fix#칸) */
export const TODO_FOR: Record<string, { title: string; min: number; href?: string }> = {
  name: { title: '플레이스 상호 확인하기', min: 2 },
  category: { title: '플레이스 업종 맞추기', min: 3 },
  address: { title: '찾아오는 길 한 줄 넣기', min: 3 },
  phone: { title: '플레이스에 전화번호 넣기', min: 2 },
  link: { title: '플레이스에 인스타 주소 연결하기', min: 3 },
  location: { title: '지도 위치 핀 확인하기', min: 2 },
  price: { title: '대표 메뉴 5개 가격 넣기', min: 10 },
  hours: { title: '영업시간·라스트오더 넣기', min: 3 },
  photos: { title: '대표 사진 순서 바꾸기', min: 5 },
  reviews: { title: '최근 리뷰 3개에 답글 달기', min: 10 },
  news: { title: '플레이스 소식 1개 올리기', min: 5, href: '/mission/news' },
  booking: { title: '네이버 예약 켜기', min: 10 },
  coupon: { title: '첫 방문 쿠폰 만들기', min: 5 },
  talk: { title: '톡톡 켜고 인사말 넣기', min: 5 },
  keywords: { title: '대표 키워드 5개 넣기', min: 5 },
  amenities: { title: '편의시설 체크하기', min: 2 },
  'ig-photo': { title: '인스타 프로필 사진 바꾸기', min: 3 },
  'ig-bio': { title: '인스타 소개에 대표 메뉴 넣기', min: 3 },
  'ig-place': { title: '인스타 소개에 위치 넣기', min: 2 },
  'ig-hours': { title: '인스타 소개에 영업시간 넣기', min: 2 },
  'ig-link': { title: '인스타에 플레이스 링크 걸기', min: 2 },
  'ig-posts': { title: '오늘 사진 게시물 1개 올리기', min: 10, href: '/mission/post' },
  'ig-last': { title: '오늘 사진 게시물 1개 올리기', min: 10, href: '/mission/post' },
  'ig-reels': { title: '15초 릴스 1개 만들기', min: 10, href: '/mission/reels' },
  'ig-eng': { title: '최근 댓글에 답글 달기', min: 5, href: '/check#insta' },
  'ig-grid': { title: '게시물 색감 하나로 맞추기', min: 5, href: '/check#insta' },
}; // 가정값 (분)

export type Todo = {
  id: string;
  title: string;
  /** 어디서 하는지 한 줄 (스마트플레이스 · 인스타 · 미션) */
  where: string;
  minutes: number;
  href: string;
  done: boolean;
  /** 코치 대화에서 추가한 일 */
  coach?: boolean;
  /** [했어요]로 끌 수 있는 점검 칸 */
  gap?: boolean;
};

const WHERE_OF = (id: string, href?: string) => (href?.startsWith('/mission/') && !href.startsWith('/mission/fix') ? '코치가 만들어요' : id.startsWith('ig-') ? '인스타' : '스마트플레이스');

/**
 * 홈 오늘 할 일 (최대 3개): ① 코치 대화에서 추가한 일 ② 점검 빈칸 급한 순 ③ 빈칸이 없으면 이번 주 미션.
 * 오늘 [했어요]로 끈 칸은 그날은 체크된 채로 남기고, 다음 날부터 다음 빈칸이 올라온다.
 */
/** 홈 파란 추천 카드: AI 할 일 추천(코치 대화에서 추가) + 점검 빈칸, 최대 3개 */
export function todayTodos(s: CoachState): Todo[] {
  const today = demoToday(s);
  const out: Todo[] = [];
  for (const t of s.coachTodos ?? []) {
    const done = t.id === 'xmas' ? s.mission.done : false;
    if (done && t.addedDay < today) continue;
    out.push({ id: `coach-${t.id}`, title: t.title, where: t.sub, minutes: t.minutes, href: t.href, done, coach: true });
  }
  if (!s.place && !s.insta) {
    out.push({ id: 'check', title: '우리 가게 점검표 보기', where: '점검', minutes: TASK_MIN.check, href: '/check', done: false });
    return out.slice(0, 3);
  }
  const { placeRows, igRows } = rowsOf({ ...s, selfFixed: undefined });
  const raw = summary([...placeRows, ...igRows]).gaps;
  const seen = new Set<string>();
  for (const g of raw) {
    const fixedDay = s.selfFixed?.[g.id];
    if (fixedDay && fixedDay < today) continue;
    const t = TODO_FOR[g.id];
    if (!t || seen.has(t.title)) continue;
    seen.add(t.title);
    out.push({ id: g.id, title: t.title, where: WHERE_OF(g.id, t.href), minutes: t.min, href: t.href ?? `/mission/fix#${g.id}`, done: !!fixedDay, gap: true });
  }
  return out.slice(0, 3);
}

/** 처음 만나기 고민 → 오늘의 10분 약속 한 줄 */
export function promiseLine(worry: string) {
  if (/시간/.test(worry)) return '찍기만 하시면 나머지는 코치가 해요';
  if (/어떻게/.test(worry)) return '할 때마다 코치가 왜 이렇게 했는지 알려 드려요';
  if (/뭘|뭐부터/.test(worry)) return '이번 주 할 일은 코치가 정해 드려요';
  return '하루 10분, 코치가 같이 해요';
}

// ───────── 연속 · 줄인 시간 ─────────

function postedIn(s: CoachState, monday: string) {
  const end = addDays(monday, 6);
  return (s.contents ?? []).filter((c) => c.day >= monday && c.day <= end && c.how !== 'planned').length;
}

/** 연속으로 콘텐츠를 올린 주 수 (이번 주에 아직 없으면 지난주부터 센다) */
export function streakWeeks(s: CoachState) {
  let w = weekStart(demoToday(s));
  if (!postedIn(s, w)) w = addDays(w, -7);
  let n = 0;
  while (n < 52 && postedIn(s, w)) {
    n++;
    w = addDays(w, -7);
  }
  return n;
}

/** 코치가 줄인 시간 (분). monday 를 주면 그 주만 */
export function savedMinutes(s: CoachState, monday?: string) {
  const end = monday ? addDays(monday, 6) : '9999';
  return (s.contents ?? []).filter((c) => !monday || (c.day >= monday && c.day <= end)).reduce((n, c) => n + (SAVED_MIN[c.kind] ?? 0), 0);
}

export function minutesText(m: number) {
  if (m < 60) return `${m}분`;
  const h = Math.floor(m / 60);
  return m % 60 ? `${h}시간 ${m % 60}분` : `${h}시간`;
}

// ───────── 무엇이 통했나 ─────────

export type ScoreRow = { id: string; title: string; topic: string; kind: '릴스' | '게시물'; views?: number; saved?: number; shares?: number; likes: number; comments: number; score: number; insight: boolean; permalink: string };

/** 인스타 게시물 + 앱에서 만든 콘텐츠(주제)를 합친 성적표 */
export function scoreRows(s: CoachState, media: InstaMedia[]): ScoreRow[] {
  const contents = s.contents ?? [];
  return media.map((m) => {
    const c = contents.find((x) => x.mediaId === m.id);
    const insight = m.saved != null || m.shares != null;
    return {
      id: m.id,
      title: c?.title ?? (m.caption || '(캡션 없음)'),
      topic: c?.topic ?? topicOf(`${c?.title ?? ''} ${m.caption}`),
      kind: m.type === 'REELS' || m.type === 'VIDEO' ? '릴스' : '게시물',
      views: m.views,
      saved: m.saved,
      shares: m.shares,
      likes: m.likes,
      comments: m.comments,
      score: insight ? (m.saved ?? 0) + (m.shares ?? 0) : m.likes + m.comments,
      insight,
      permalink: m.permalink,
    };
  });
}

/** 주제별 평균 반응을 비교해 한 줄로. 주제가 2개 이상일 때만 */
export function whatWorked(rows: ScoreRow[]): { topic: string; text: string } | null {
  if (rows.length < 2) return null;
  const by = new Map<string, number[]>();
  rows.forEach((r) => by.set(r.topic, [...(by.get(r.topic) ?? []), r.score]));
  if (by.size < 2) return null;
  const avg = [...by.entries()].map(([topic, v]) => ({ topic, avg: v.reduce((a, b) => a + b, 0) / v.length })).sort((a, b) => b.avg - a.avg);
  const [best, next] = avg;
  const metric = rows.some((r) => r.insight) ? '저장·공유' : '좋아요·댓글';
  if (best.avg <= 0) return null;
  const times = next.avg > 0 ? `다른 주제의 ${(best.avg / next.avg).toFixed(1)}배` : `평균 ${Math.round(best.avg)}회`;
  return { topic: best.topic, text: `'${best.topic}' 콘텐츠가 ${metric}가 가장 많았어요 (${times}). 다음 주 플랜에 한 번 더 넣을게요.` };
}

/** 오늘 요일 (월~일) */
export function todayDay(s: CoachState) {
  return DAYS[(new Date(`${demoToday(s)}T00:00:00Z`).getUTCDay() + 6) % 7];
}

/** 홈 [오늘 | 다음] 탭: 오늘 = 오늘까지 요일인데 아직 안 올린 것 (밀린 것 포함), 다음 = 오늘 뒤 요일 */
export function splitWeek(s: CoachState, plan: WeekPlan & { gaps: string[] }) {
  const ti = DAYS.indexOf(todayDay(s));
  const rows = plan.items.map((it) => ({ it, st: planStatus(s, it, plan.gaps) }));
  return {
    today: rows.filter((r) => DAYS.indexOf(r.it.day) <= ti && (r.st !== 'posted' || DAYS.indexOf(r.it.day) === ti)),
    next: rows.filter((r) => DAYS.indexOf(r.it.day) > ti),
    done: rows.filter((r) => r.st === 'posted').length,
    total: rows.length,
  };
}
