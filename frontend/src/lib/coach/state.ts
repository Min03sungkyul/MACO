'use client';

/**
 * MACO 코치 앱 시연 상태 (프론트 전용 프로토타입. 서버가 붙으면 api()로 바꾼다).
 * 이 기기 localStorage('maco-coach-v1')에 저장한다. 같은 브라우저의 다른 탭과는 storage 이벤트로 맞춘다.
 * 다른 기기(손님 폰)의 QR 예약은 lib/coach/sync.ts 가 가져와 addQrEvents 로 합친다.
 */
import { useSyncExternalStore } from 'react';
import type { CaptureRead, InstaRead, Place, PlanItem, Radar, Source, StoreBrief } from '@/lib/connect/types';
import {
  DEFAULT_COST_RATES, LEVEL_UP_SOLO, MONTH_EXAMPLE, SKILLS, SKILLS_AFTER_MONTH,
  STORE, TONES, XMAS, type Channel, type SkillState, type ToneId,
} from './seed';

export type QrEvent = {
  id: string;
  channel: Channel;
  product: string;
  qty: number;
  amount: number;
  pickup: string;
  at: number; // 실제 시각 (ms)
  example?: boolean; // 4주 넘기기로 채운 [예시]
  name?: string; // 픽업 때 부를 이름·별명 (선택)
  /** 예약 확인·노쇼 방지 연락용 휴대폰 번호 (사장님 기기에서만 전체 번호, 그 밖은 가운데를 가린 010-****-1234) */
  phone?: string;
  seq?: number; // 예약 번호 (AC-0001)
};

/** 코치가 대화에서 제안하고 사장님이 [할 일에 추가]한 일 (홈 오늘 할 일 맨 위, 미션 플랜 맨 앞) */
export type CoachTodo = { id: 'xmas' | 'event'; title: string; sub: string; href: string; minutes: number; addedDay: string };

/** 미션 탭에서 만든 콘텐츠 (릴스·게시물·소식·행사). 결과 탭 목록과 홈 숫자에 쓴다 */
export type ContentKind = 'reels' | 'post' | 'news' | 'event';
export type ContentItem = {
  id: string;
  kind: ContentKind;
  title: string;
  day: string; // 앱 날짜 (YYYY-MM-DD)
  at: number; // 실제 시각 (ms)
  how: 'instagram' | 'saved' | 'shared' | 'copied' | 'planned';
  link?: string;
  mediaId?: string;
  caption?: string;
  example?: boolean;
  /** 이번 주 플랜 항목 id (플랜에서 시작했을 때) */
  planId?: string;
  /** 주제·길이·첫 문구 (무엇이 통했나 비교용) */
  topic?: string;
  length?: number;
  hook?: string;
};

/** 코치에게 맡기는 정도: 맡기기(코치가 다 정함) · 고르기(안 중에서 고름) · 직접(사장님이 쓰고 코치가 첨삭) */
export type Level = 'auto' | 'pick' | 'self';
export const LEVELS: { id: Level; label: string; sub: string }[] = [
  { id: 'auto', label: '맡기기', sub: '찍기만 하면 코치가 다 해요' },
  { id: 'pick', label: '고르기', sub: '코치가 낸 안 중에서 골라요' },
  { id: 'self', label: '직접', sub: '직접 쓰고 코치가 봐 줘요' },
];

/** 주간 성장 숫자 (주 = 그 주 월요일). 출처: api(인스타 등 자동) · input(사장님 입력) · example */
export type MetricKey = 'sales' | 'visitors' | 'followers';
export type MetricRow = { week: string } & Partial<Record<MetricKey, number>> & { src: Partial<Record<MetricKey, 'api' | 'input' | 'example'>> };

export type CloseLog = { day: string; sales?: number; busy: Record<'am' | 'lunch' | 'pm' | 'eve', 0 | 1 | 2>; chip?: string; chips?: string[]; memo?: string; example?: boolean };

export type CoachState = {
  v: 1;
  room: string;
  onboarded: boolean;
  profile: {
    storeId: string; worry: string; experience: string; tools: string[]; lastOrder: string; closedDay: string; tone: ToneId; signature?: string; storeName?: string; level?: Level;
    /** 시연용 로그인 (실제 계정 정보는 받지 않는다) */
    account?: { provider: 'kakao' | 'google' | 'guest'; name: string };
    /** 마케팅 수준 진단: 고른 보기 번호와 100점 만점 점수 */
    diag?: { answers: number[]; score: number; day: string };
  };
  check: { seen: boolean; captured: boolean; factAnswer?: 'same' | 'diff' };
  mission: { accepted: boolean; restWeek: boolean; copied: boolean; posted: boolean; pop: boolean; done: boolean; staffSent: boolean; predict?: Channel; customPost?: string };
  course: { learnDone: boolean; predict?: 'a' | 'b'; togetherStep: number; togetherDone: boolean; selfCheck: boolean; soloAssigned: boolean; soloDone: boolean; hints: number };
  skills: Record<string, SkillState>;
  qr: QrEvent[];
  closeLogs: CloseLog[];
  weekOffset: number;
  posUploaded: boolean;
  costRates: typeof DEFAULT_COST_RATES;
  levelUpSeen: boolean;
  level2Choice?: string;
  /** 2단계 조건을 [이걸로 시작할게요]로 확정했는가 */
  level2Confirmed?: boolean;
  /** [다른 거 보기]에서 담아 둔 다음 주 미션 */
  nextMission?: string;
  /** 처음 만나기를 마친 날 (= 첫 점검일, YYYY-MM-DD) */
  startDay?: string;
  /** [고! 실행 완료]를 누른 날 */
  doneDay?: string;
  /** 점검 탭: 지도에서 고른 우리 가게 (네이버 검색 > 지역) */
  place?: Place & { source: Source };
  /** 점검 탭: 플레이스 화면 캡처를 AI가 읽은 값 (사장님이 고칠 수 있음) */
  capture?: { read: CaptureRead; source: Source; day: string; edited?: boolean };
  /** 상권 레이더 마지막 결과 */
  radar?: { data: Radar; source: Source; note?: string; day: string };
  /** 점검 판정표를 처음 본 날 · 미션을 고른 날 */
  checkDay?: string;
  missionDay?: string;
  /** 이번 주 플랜 (week-plan). key 가 바뀌면(주·빈칸·계절) 다시 짠다 */
  plan?: { week: string; items: PlanItem[]; source: Source; key: string };
  /** 지금 하고 있는 플랜 항목 id */
  pickedId?: string;
  /** 점검 탭: 인스타 프로필 (캡처를 AI가 읽은 값 또는 인스타 API) */
  insta?: { read: InstaRead; source: Source; day: string };
  /** 결과 탭 "무엇이 통했나" (다음 주 플랜이 이 주제를 다시 쓴다) */
  worked?: { topic: string; text: string; week: string; example?: boolean };
  contents?: ContentItem[];
  metrics?: MetricRow[];
  /** 결과 탭에서 이번 주 리포트를 본 주 (그 주 월요일) */
  reportSeen?: string;
  /** 홈 오늘 할 일에서 사장님이 [했어요]로 고친 점검 칸 (칸 id → 날짜). 다음 캡처가 들어오면 캡처 값을 따른다 */
  selfFixed?: Record<string, string>;
  /** 코치 대화에서 추가한 할 일 */
  coachTodos?: CoachTodo[];
  /** 손님 예약 전체 번호를 받을 때 쓰는 사장님 기기 열쇠 (이 기기에만 저장) */
  ownerKey?: string;
};

const KEY = 'maco-coach-v1';
const EXAMPLE_NAMES = ['김○○', '이○○', '박○○', '최○○', '정○○', '한○○'];
/** 기록 채우기로 만든 예약의 번호 (가운데를 가린 모양, 실제 번호가 아니다) */
const FILL_PHONES = ['010-****-2481', '010-****-7730', '010-****-1956', '010-****-4302', '010-****-8814', '010-****-6127'];

function randomId(n = 8) {
  const abc = 'abcdefghijkmnpqrstuvwxyz23456789';
  let s = '';
  const buf = new Uint8Array(n);
  try {
    crypto.getRandomValues(buf);
  } catch {
    for (let i = 0; i < n; i++) buf[i] = Math.floor(Math.random() * 256);
  }
  buf.forEach((b) => (s += abc[b % abc.length]));
  return s;
}

const blank = (room: string): CoachState => ({
  v: 1,
  room,
  onboarded: false,
  profile: { storeId: '', worry: '', experience: '', tools: ['네이버 플레이스'], lastOrder: '21:20', closedDay: '없음', tone: 'warm' },
  check: { seen: false, captured: false },
  mission: { accepted: false, restWeek: false, copied: false, posted: false, pop: false, done: false, staffSent: false },
  course: { learnDone: false, togetherStep: 0, togetherDone: false, selfCheck: false, soloAssigned: false, soloDone: false, hints: 0 },
  skills: Object.fromEntries(SKILLS.map((s) => [s.id, 'none' as SkillState])),
  qr: [],
  closeLogs: [],
  weekOffset: 0,
  posUploaded: false,
  costRates: { ...DEFAULT_COST_RATES },
  levelUpSeen: false,
});

/** 서버 렌더링용 (방 번호 없음) */
const SERVER_STATE = blank('');

let cache: CoachState | null = null;
const listeners = new Set<() => void>();

function read(): CoachState {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as CoachState;
      if (parsed?.v === 1 && parsed.room) {
        const b = blank(parsed.room);
        cache = { ...b, ...parsed, profile: { ...b.profile, ...parsed.profile, experience: typeof parsed.profile?.experience === 'string' ? parsed.profile.experience : '' }, course: { ...b.course, ...parsed.course }, mission: { ...b.mission, ...parsed.mission } };
        return cache;
      }
    }
  } catch {
    /* 저장소를 못 쓰면 새로 시작 */
  }
  cache = blank(randomId());
  persist(cache);
  return cache;
}

function persist(s: CoachState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* 사생활 보호 모드 등: 메모리로만 동작 */
  }
}

function emit() {
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null;
      emit();
    }
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener('storage', onStorage);
  };
}

export function useCoach(): CoachState {
  return useSyncExternalStore(subscribe, read, () => SERVER_STATE);
}

const noop = () => () => {};
/** 브라우저에서 그려졌는가 (저장된 상태를 읽은 뒤에 이동·분기하려고) */
export function useMounted() {
  return useSyncExternalStore(noop, () => true, () => false);
}

export function getCoach() {
  return read();
}

export function update(fn: (s: CoachState) => CoachState) {
  const next = fn(read());
  cache = next;
  persist(next);
  emit();
}

export const patch = {
  profile: (p: Partial<CoachState['profile']>) => update((s) => ({ ...s, profile: { ...s.profile, ...p } })),
  check: (p: Partial<CoachState['check']>) => update((s) => ({ ...s, check: { ...s.check, ...p } })),
  mission: (p: Partial<CoachState['mission']>) => update((s) => ({ ...s, mission: { ...s.mission, ...p } })),
  course: (p: Partial<CoachState['course']>) => update((s) => ({ ...s, course: { ...s.course, ...p } })),
  skill: (id: string, v: SkillState) => update((s) => ({ ...s, skills: { ...s.skills, [id]: v } })),
};

/** 손님 QR 예약을 합친다 (id로 중복 제거) */
export function addQrEvents(events: QrEvent[]) {
  const cur = read();
  const have = new Map(cur.qr.map((e) => [e.id, e]));
  const fresh = events.filter((e) => e && !have.has(e.id));
  // 가린 번호로 먼저 들어온 예약은 전체 번호가 오면 바꾼다
  const full = new Map(events.filter((e) => e?.phone && !e.phone.includes('*') && have.get(e.id)?.phone !== e.phone && have.has(e.id)).map((e) => [e.id, e.phone]));
  if (!fresh.length && !full.size) return 0;
  update((s) => ({ ...s, qr: [...s.qr.map((e) => (full.has(e.id) ? { ...e, phone: full.get(e.id) } : e)), ...fresh].sort((a, b) => a.at - b.at) }));
  return fresh.length;
}

/** 시연 가게(안양 카페)인가. 가게를 고르기 전에도 시연 가게로 본다 */
export function isDemoStore(s: Pick<CoachState, 'place'>) {
  return !s.place || s.place.id === 'example';
}

/** 홈 오늘 할 일 [했어요] / 되돌리기 */
export function setSelfFixed(id: string, on: boolean) {
  update((s) => {
    const next = { ...(s.selfFixed ?? {}) };
    if (on) next[id] = demoToday(s);
    else delete next[id];
    return { ...s, selfFixed: next };
  });
}

/** 코치 제안을 할 일에 넣는다 (같은 id는 한 번만) */
export function addCoachTodo(t: Omit<CoachTodo, 'addedDay'>) {
  update((s) => (s.coachTodos?.some((x) => x.id === t.id) ? s : { ...s, coachTodos: [...(s.coachTodos ?? []), { ...t, addedDay: demoToday(s) }] }));
}

/** 처음부터 다시 (영상 다시 찍기). 방 번호는 새로 만든다 */
export function resetCoach() {
  cache = blank(randomId());
  persist(cache);
  emit();
}

// ───────── 날짜 (가상) ─────────

function addDays(iso: string, n: number) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/**
 * 이 기기의 실제 오늘 (YYYY-MM-DD, 기기 시간대 기준).
 * 서버가 붙으면 서버가 준 today로 바꾼다 (프론트 규칙). 지금 프로토타입은 서버가 없어 기기 날짜를 쓴다.
 */
export function realToday() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** 앱 "오늘" = 실제 오늘 (4주 넘기기를 하면 4주 뒤) */
export function demoToday(s: Pick<CoachState, 'weekOffset'>) {
  return addDays(realToday(), s.weekOffset * 7);
}

/** 첫 점검일 (기록이 없으면 실제 오늘에서 넘긴 주만큼 거슬러 간 날) */
export function startDayOf(s: Pick<CoachState, 'startDay' | 'weekOffset'>) {
  return s.startDay ?? addDays(realToday(), -s.weekOffset * 7);
}

const WD = ['일', '월', '화', '수', '목', '금', '토'];
export function dateLabel(iso: string) {
  const d = new Date(`${iso}T00:00:00Z`);
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()}(${WD[d.getUTCDay()]})`;
}

export function dDay(s: Pick<CoachState, 'weekOffset'>, target: string) {
  const a = new Date(`${demoToday(s)}T00:00:00Z`).getTime();
  const b = new Date(`${target}T00:00:00Z`).getTime();
  return Math.round((b - a) / 86_400_000);
}

export { addDays };

// ───────── 계산 ─────────

export function qrByChannel(qr: QrEvent[]) {
  const out: Record<Channel, number> = { pop: 0, naver: 0, insta: 0 };
  qr.forEach((e) => (out[e.channel] += 1));
  return out;
}

export function soloCount(s: CoachState) {
  return Object.values(s.skills).filter((v) => v === 'solo').length;
}

export const canLevelUp = (s: CoachState) => soloCount(s) >= LEVEL_UP_SOLO;

/**
 * 확인된 추가 이익 (최소값) = QR로 온 손님이 쓴 돈 − 품목별 원가 − 행사 비용(POP 출력 등)
 * 케이크는 홀케이크 원가율, 슈톨렌은 빵·디저트 원가율을 쓴다.
 */
export function confirmedProfit(s: CoachState) {
  const sales = s.qr.reduce((sum, e) => sum + e.amount, 0);
  const cost = Math.round(s.qr.reduce((sum, e) => sum + (e.amount * (e.product === 'stollen' ? s.costRates.bakery : s.costRates.cake)) / 100, 0));
  const event = s.qr.length ? MONTH_EXAMPLE.eventCost : 0;
  return { sales, cost, event, profit: sales - cost - event };
}

/** 예약 번호 (AC + 4자리) */
export const ticket = (seq?: number) => `AC-${String(seq ?? 0).padStart(4, '0')}`;

export function remaining(s: CoachState) {
  return Math.max(0, XMAS.limit - s.qr.reduce((n, e) => n + e.qty, 0));
}

// ───────── 가게 정보 · 콘텐츠 · 성장 숫자 ─────────

/** AI에 같이 보내는 가게 정보 (지도에서 고른 가게가 있으면 그것, 없으면 시연 가게) */
export function storeBrief(s: CoachState): StoreBrief {
  const p = s.place;
  const name = s.profile.storeName || p?.name || STORE.name;
  return {
    name,
    category: p?.category || STORE.category,
    address: p?.roadAddress || p?.address || STORE.address,
    near: p ? (p.roadAddress || p.address).split(' ').slice(1, 3).join(' ') : STORE.near,
    tone: TONES.find((t) => t.id === s.profile.tone)?.label ?? TONES[0].label,
    signature: s.profile.signature || (p && p.id !== 'example' ? '' : '딸기 케이크') || '대표 메뉴',
  };
}

/** 그 주 월요일 (YYYY-MM-DD) */
export function weekStart(iso: string) {
  const d = new Date(`${iso}T00:00:00Z`);
  const back = (d.getUTCDay() + 6) % 7;
  return addDays(iso, -back);
}

export function addContent(c: Omit<ContentItem, 'id' | 'day' | 'at'>) {
  update((s) => ({ ...s, contents: [...(s.contents ?? []), { ...c, id: randomId(10), day: demoToday(s), at: Date.now() }] }));
}

const HOW_RANK: ContentItem['how'][] = ['planned', 'copied', 'saved', 'shared', 'instagram'];

/** 지금 하고 있는 플랜 항목이 같은 종류면 그 id (게시물·소식·행사 화면은 따로 넘기지 않아도 플랜에 기록된다) */
function autoPlanId(s: CoachState, kind: ContentKind) {
  const it = s.plan?.items.find((i) => i.id === s.pickedId);
  return it && it.kind === kind ? it.id : undefined;
}

/** 같은 콘텐츠를 여러 번 저장·공유해도 한 건으로 (올린 방법은 더 센 쪽으로만 바꾼다). id 를 돌려준다 */
export function saveContent(id: string | null, item: Omit<ContentItem, 'id' | 'day' | 'at'>): string {
  const c = { ...item, planId: item.planId ?? autoPlanId(read(), item.kind) };
  const cur = id ? (read().contents ?? []).find((x) => x.id === id) : undefined;
  if (!cur) {
    const nid = randomId(10);
    update((s) => ({ ...s, contents: [...(s.contents ?? []), { ...c, id: nid, day: demoToday(s), at: Date.now() }] }));
    return nid;
  }
  const how = HOW_RANK.indexOf(c.how) > HOW_RANK.indexOf(cur.how) ? c.how : cur.how;
  update((s) => ({ ...s, contents: (s.contents ?? []).map((x) => (x.id === cur.id ? { ...x, ...c, how, link: c.link ?? x.link, mediaId: c.mediaId ?? x.mediaId } : x)) }));
  return cur.id;
}

export function contentsInWeek(s: CoachState, monday = weekStart(demoToday(s))) {
  const end = addDays(monday, 6);
  return (s.contents ?? []).filter((c) => c.day >= monday && c.day <= end && c.how !== 'planned');
}

/** 주간 숫자 기록 (같은 주가 있으면 합친다) */
export function setMetric(week: string, key: MetricKey, value: number | undefined, src: 'api' | 'input') {
  update((s) => {
    const rows = [...(s.metrics ?? [])];
    const i = rows.findIndex((r) => r.week === week);
    const cur: MetricRow = i >= 0 ? { ...rows[i], src: { ...rows[i].src } } : { week, src: {} };
    if (value === undefined || Number.isNaN(value)) {
      delete cur[key];
      delete cur.src[key];
    } else {
      cur[key] = value;
      cur.src[key] = src;
    }
    if (i >= 0) rows[i] = cur;
    else rows.push(cur);
    rows.sort((a, b) => a.week.localeCompare(b.week));
    return { ...s, metrics: rows };
  });
}

// ───────── 시연 도구 ─────────

/** 4주 넘기기: 4주 동안의 [예시] 기록을 채운다 (QR 예약 목표치, 마감 기록, 기본기) */
export function skipFourWeeks() {
  update((s) => {
    if (s.weekOffset >= 4) return s;
    const by = qrByChannel(s.qr);
    const fill: QrEvent[] = [];
    // 예시 예약은 첫 점검 다음 날 오전부터 7시간 간격으로 (캘린더 캠페인 기간 안에 찍히게)
    let t = new Date(`${addDays(startDayOf(s), 1)}T03:00:00`).getTime();
    (Object.keys(MONTH_EXAMPLE.qrTarget) as Channel[]).forEach((ch) => {
      for (let i = by[ch]; i < MONTH_EXAMPLE.qrTarget[ch]; i++) {
        t += 3_600_000 * 7;
        fill.push({ id: `ex-${ch}-${i}`, channel: ch, product: 'cake', qty: 1, amount: XMAS.price, pickup: XMAS.pickups[i % XMAS.pickups.length], at: t, example: true, name: EXAMPLE_NAMES[fill.length % EXAMPLE_NAMES.length], phone: FILL_PHONES[fill.length % FILL_PHONES.length] });
      }
    });
    const logs: CloseLog[] = [];
    for (let i = 0; i < 20; i++) {
      logs.push({ day: addDays(startDayOf(s), i + (i >= 5 ? 2 : 0)), busy: { am: 1, lunch: 2, pm: 0, eve: 2 }, example: true });
    }
    const skills = { ...s.skills };
    Object.entries(SKILLS_AFTER_MONTH).forEach(([k, v]) => {
      const rank: SkillState[] = ['none', 'learning', 'together', 'solo'];
      if (rank.indexOf(v) > rank.indexOf(skills[k] ?? 'none')) skills[k] = v;
    });
    const start = startDayOf(s);
    const contents: ContentItem[] = [...(s.contents ?? [])];
    const EX_CONTENT: [ContentKind, string, ContentItem['how']][] = [
      ['news', '크리스마스 케이크 사전예약 소식', 'copied'], ['reels', '딸기 케이크 15초 릴스', 'instagram'], ['post', '오늘의 디저트 사진 게시물', 'instagram'],
      ['reels', '케이크 만드는 과정 릴스', 'instagram'], ['news', '크리스마스 픽업 안내 소식', 'copied'], ['post', '새해 첫 메뉴 게시물', 'saved'],
    ];
    EX_CONTENT.forEach(([kind, title, how], i) => {
      if (!contents.some((c) => c.id === `ex-content-${i}`)) {
        contents.push({ id: `ex-content-${i}`, kind, title, how, day: addDays(start, 1 + i * 4), at: new Date(`${addDays(start, 1 + i * 4)}T09:00:00`).getTime(), example: true });
      }
    });
    const metrics: MetricRow[] = [...(s.metrics ?? [])];
    const EX_METRIC = [
      { sales: 412, visitors: 410, followers: 780 }, { sales: 431, visitors: 446, followers: 796 }, { sales: 455, visitors: 482, followers: 815 },
      { sales: 448, visitors: 497, followers: 828 }, { sales: 468, visitors: 521, followers: 842 },
    ];
    EX_METRIC.forEach((m, i) => {
      const week = weekStart(addDays(start, (i - 1) * 7));
      if (!metrics.some((r) => r.week === week)) metrics.push({ week, ...m, src: { sales: 'example', visitors: 'example', followers: 'example' } });
    });
    metrics.sort((a, b) => a.week.localeCompare(b.week));
    return {
      ...s,
      contents,
      metrics,
      checkDay: s.checkDay ?? start,
      missionDay: s.missionDay ?? start,
      onboarded: true,
      startDay: startDayOf(s),
      doneDay: s.doneDay ?? addDays(startDayOf(s), 1),
      mission: { ...s.mission, accepted: true, copied: true, posted: true, pop: true, done: true },
      course: { ...s.course, learnDone: true, togetherDone: true, soloAssigned: true, soloDone: true },
      qr: [...s.qr, ...fill].sort((a, b) => a.at - b.at).map((e, i) => ({ ...e, seq: e.seq ?? i + 1 })),
      closeLogs: [...s.closeLogs, ...logs],
      skills,
      weekOffset: 4,
    };
  });
}

/** 기록이 쌓인 주 수 (포스 파일을 올렸으면 지난 8주가 한 번에 들어온다) */
export function recordWeeks(s: CoachState) {
  if (s.posUploaded) return 8;
  if (s.weekOffset >= 4) return 4;
  return s.closeLogs.length ? 1 : 0;
}

export function deviceId() {
  const K = 'maco-device';
  try {
    let id = localStorage.getItem(K);
    if (!id) {
      id = randomId(10);
      localStorage.setItem(K, id);
    }
    return id;
  } catch {
    return randomId(10);
  }
}

export function newDeviceId() {
  try {
    localStorage.setItem('maco-device', randomId(10));
  } catch {
    /* 무시 */
  }
}

export { randomId };
