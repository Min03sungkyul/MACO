'use client';

/**
 * MACO 코치 앱 시연 상태 (프론트 전용 프로토타입. 서버가 붙으면 api()로 바꾼다).
 * 이 기기 localStorage('maco-coach-v1')에 저장한다. 같은 브라우저의 다른 탭과는 storage 이벤트로 맞춘다.
 * 다른 기기(손님 폰)의 QR 예약은 lib/coach/sync.ts 가 가져와 addQrEvents 로 합친다.
 */
import { useSyncExternalStore } from 'react';
import {
  DEFAULT_COST_RATES, LEVEL_UP_SOLO, MONTH_EXAMPLE, SKILLS, SKILLS_AFTER_MONTH,
  XMAS, type Channel, type SkillState, type ToneId,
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
  seq?: number; // 예약 번호 (BT-0001)
};

export type CloseLog = { day: string; sales?: number; busy: Record<'am' | 'lunch' | 'pm' | 'eve', 0 | 1 | 2>; chip?: string; chips?: string[]; memo?: string; example?: boolean };

export type CoachState = {
  v: 1;
  room: string;
  onboarded: boolean;
  profile: { storeId: string; worry: string; experience: string; tools: string[]; lastOrder: string; closedDay: string; tone: ToneId };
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
};

const KEY = 'maco-coach-v1';
const EXAMPLE_NAMES = ['김○○', '이○○', '박○○', '최○○', '정○○', '한○○'];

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
  const have = new Set(cur.qr.map((e) => e.id));
  const fresh = events.filter((e) => e && !have.has(e.id));
  if (!fresh.length) return 0;
  update((s) => ({ ...s, qr: [...s.qr, ...fresh].sort((a, b) => a.at - b.at) }));
  return fresh.length;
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

/** 예약 번호 (가게 이니셜 BT + 4자리) */
export const ticket = (seq?: number) => `BT-${String(seq ?? 0).padStart(4, '0')}`;

export function remaining(s: CoachState) {
  return Math.max(0, XMAS.limit - s.qr.reduce((n, e) => n + e.qty, 0));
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
        fill.push({ id: `ex-${ch}-${i}`, channel: ch, product: 'cake', qty: 1, amount: XMAS.price, pickup: XMAS.pickups[i % XMAS.pickups.length], at: t, example: true, name: EXAMPLE_NAMES[fill.length % EXAMPLE_NAMES.length] });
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
    return {
      ...s,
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
