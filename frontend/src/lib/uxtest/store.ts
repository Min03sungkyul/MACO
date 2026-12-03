/**
 * UX 평가 기록 저장소. 이 브라우저(localStorage)에 저장하고 CSV·JSON으로 내보낸다.
 * 저장이 막힌 브라우저(사생활 보호 모드 등)에서는 메모리에만 남으니, 참가자마다 결과 화면에서 백업을 권한다.
 * 노트북 서버(`npm run uxtest`)나 Vercel(Blob 연결)로 열었으면 바뀐 기록을 한곳으로도 보낸다 (아래 "기록 모으기").
 */
import { useSyncExternalStore } from 'react';
import { FORMS, type UxItem } from './items';
import { INTERVIEW_TOPICS, RESULT_LABEL, SUS_ITEMS_LEGACY_COUNT, TASKS, type TaskResult } from './protocol';

const KEY = 'maco-uxtest-v1';
const EVENT = 'maco-uxtest-change';

export type Step = 'consent' | 'pre' | 'tasks' | 'post' | 'survey' | 'interview' | 'done';
export const STEPS: { step: Step; label: string }[] = [
  { step: 'consent', label: '안내' },
  { step: 'pre', label: '사전' },
  { step: 'tasks', label: '과업' },
  { step: 'post', label: '사후' },
  { step: 'survey', label: '설문' },
  { step: 'interview', label: '인터뷰' },
  { step: 'done', label: '완료' },
];

export type Answer = { itemId: number; code: string; concept: string; answer: string; correct: boolean; ms: number };
export type TestRecord = { form: 'A' | 'B'; answers: Answer[]; score: number; total: number; startedAt: number; endedAt?: number };

export type TaskRecord = {
  taskId: string;
  startedAt: number;
  endedAt?: number;
  /** 다음 과업으로 넘겼나(done) / 건너뛰었나(skip) / 제한 시간을 넘겨 건너뛰었나(timeout) */
  endedBy?: 'done' | 'skip' | 'timeout' | 'giveup';
  timeSec?: number;
  help?: number;
  errors?: number;
  result?: TaskResult;
  notes?: string;
  seq?: number;
};

export type Survey = {
  umux: [number, number];
  learn: number;
  ai: { understand: number; trust: number; control: number };
  aiWhy?: string;
  best?: { task: string; why: string };
  worst?: { task: string; why: string };
  nps: number;
  action?: string;
  price?: number | null;
};

export type Session = {
  id: string;
  participant: string;
  userType: 'OWNER' | 'PREP';
  pilot: boolean;
  order: 'AB' | 'BA';
  createdAt: number;
  step: Step;
  consent?: { participate: boolean; record: boolean; at: number };
  background?: { runsStore: boolean; experience: number; appUse: boolean };
  pre?: TestRecord;
  post?: TestRecord;
  tasks: TaskRecord[];
  /** 과업 흐름을 마치고 정리까지 끝냈나 */
  tasksDone?: boolean;
  survey?: Survey;
  interview?: Record<string, string>;
  observerNotes?: string;
  /** 예전 형식 (SUS 10문항 등) — 결과 화면 호환용 */
  sus?: number[];
  /** 마지막으로 바뀐 시각. 기기끼리·노트북과 합칠 때 더 최근 것을 남긴다 */
  updatedAt?: number;
};

/** 진행 중인 과업 흐름: 지금 과업과 시작 시각 */
export type Run = { sessionId: string; taskId: string; startedAt: number };
export type Db = { sessions: Session[]; activeId: string | null; activeTask: Run | null };

const EMPTY: Db = { sessions: [], activeId: null, activeTask: null };
let memory: Db = EMPTY; // localStorage가 막혔을 때
let cacheRaw: string | null = null;
let cacheDb: Db = EMPTY;

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function getDb(): Db {
  if (typeof window === 'undefined') return EMPTY;
  const raw = readRaw();
  if (raw === null) return memory;
  if (raw !== cacheRaw) {
    try {
      cacheDb = { ...EMPTY, ...(JSON.parse(raw) as Db) };
    } catch {
      cacheDb = EMPTY;
    }
    cacheRaw = raw;
  }
  return cacheDb;
}

/** touch: 이 기기에서 바뀐 기록에 updatedAt을 찍는다 (다른 곳에서 받아 합칠 때는 false) */
function setDb(next: Db, touch = true) {
  let db = next;
  if (touch) {
    const before = new Map(getDb().sessions.map((s) => [s.id, s]));
    const now = Date.now();
    db = { ...next, sessions: next.sessions.map((s) => (before.get(s.id) === s ? s : { ...s, updatedAt: now })) };
  }
  memory = db;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(db));
  } catch {
    /* 저장이 막혀 있으면 메모리에만 */
  }
  window.dispatchEvent(new Event(EVENT));
  if (touch) schedulePush();
}

function subscribe(cb: () => void) {
  ensureSyncLoop();
  window.addEventListener(EVENT, cb);
  window.addEventListener('storage', cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener('storage', cb);
  };
}

export function useUxDb(): Db {
  return useSyncExternalStore(subscribe, getDb, () => EMPTY);
}

export function activeSession(db: Db): Session | null {
  return db.sessions.find((s) => s.id === db.activeId) ?? null;
}

export function updateSession(id: string, patch: Partial<Session> | ((s: Session) => Partial<Session>)) {
  const db = getDb();
  setDb({
    ...db,
    sessions: db.sessions.map((s) => (s.id === id ? { ...s, ...(typeof patch === 'function' ? patch(s) : patch) } : s)),
  });
}

/** 다음 참가자 번호 (P01, P02 …). 지금까지 쓴 가장 큰 번호 + 1 (노트북에 모인 기록도 함께 넘기면 기기끼리 겹치지 않는다) */
export function nextParticipant(sessions: Session[], remoteMax = 0): string {
  const nums = sessions.filter((s) => !s.pilot).map((s) => Number(/^P(\d+)$/.exec(s.participant)?.[1] ?? 0));
  const n = Math.max(remoteMax, ...nums) + 1;
  return `P${String(n).padStart(2, '0')}`;
}

/** 시험 순서: 홀수 번호 A→B, 짝수 번호 B→A (순서 효과 상쇄) */
export function orderFor(participant: string): Session['order'] {
  const n = Number(/(\d+)$/.exec(participant)?.[1] ?? 1);
  return n % 2 === 1 ? 'AB' : 'BA';
}

export function createSession(input: Pick<Session, 'participant' | 'userType' | 'pilot' | 'order'>): Session {
  const db = getDb();
  const safe = input.participant.replace(/[^A-Za-z0-9_-]/g, '') || 'P';
  const id = `${safe}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`; // 파일 이름으로도 쓴다
  const s: Session = { ...input, id, createdAt: Date.now(), step: 'consent', tasks: [] };
  setDb({ ...db, sessions: [...db.sessions, s], activeId: s.id, activeTask: null });
  return s;
}

export function setActive(id: string | null) {
  setDb({ ...getDb(), activeId: id });
}

export function deleteSession(id: string) {
  const db = getDb();
  setDb({ ...db, sessions: db.sessions.filter((s) => s.id !== id), activeId: db.activeId === id ? null : db.activeId });
  if (enabled) fetch(`${SYNC_BASE}/sessions?id=${encodeURIComponent(id)}`, { method: 'DELETE', headers: adminHeaders() }).catch(() => {});
}

/** 다른 기기·노트북의 기록을 합친다. 없는 기록은 추가, 있으면 더 최근(updatedAt) 것으로 바꾼다. 바뀐 수를 돌려준다 */
function mergeSessions(incoming: Session[]): number {
  const db = getDb();
  const byId = new Map(db.sessions.map((s) => [s.id, s]));
  let changed = 0;
  for (const s of incoming) {
    if (!s || !s.id) continue;
    const cur = byId.get(s.id);
    if (cur && (cur.updatedAt ?? 0) >= (s.updatedAt ?? 0)) continue;
    byId.set(s.id, { ...s, tasks: s.tasks ?? [] });
    changed++;
  }
  if (changed) setDb({ ...db, sessions: [...byId.values()] }, false);
  return changed;
}

export function importSessions(json: string): number {
  const parsed = JSON.parse(json) as { sessions?: Session[] } | Session[];
  const changed = mergeSessions(Array.isArray(parsed) ? parsed : parsed.sessions ?? []);
  schedulePush(); // 기록 모으기가 켜져 있으면 가져온 기록도 보낸다
  return changed;
}

// ───────── 기록 모으기 (노트북 npm run uxtest 또는 Vercel Blob이 켜져 있을 때만) ─────────
// 켜져 있는지는 /uxtest-sync/info 로 자동 감지한다. 꺼져 있으면(팀원 dev:mock 등) 이 기기에만 저장한다.

const SYNC_BASE = '/uxtest-sync';
const SYNCED_KEY = 'maco-uxtest-synced'; // { 기록 id: 보낸 updatedAt }
const ADMIN_KEY = 'maco-uxtest-admin'; // 진행자 키 (전체 기록 보기·삭제)
const SYNC_EVENT = 'maco-uxtest-sync';
const RETRY_MS = 15000;

export type SyncMode = 'blob' | 'fs' | 'off';
export type SyncInfo = { enabled: boolean; mode: SyncMode; urls: string[] };
export type SyncStatus = { state: 'off' | 'pending' | 'ok' | 'error'; mode: SyncMode; at?: number };
const OFF: SyncInfo = { enabled: false, mode: 'off', urls: [] };
let syncStatus: SyncStatus = { state: 'off', mode: 'off' };
let infoPromise: Promise<SyncInfo> | null = null;
let enabled = false;
let pushTimer: ReturnType<typeof setTimeout> | null = null;
let loopStarted = false;
let pushing = false;

/** 기록 모으기가 켜져 있는지 (한 번 물어보고 기억한다. 연결 오류면 다음에 다시 묻는다) */
export function syncInfo(): Promise<SyncInfo> {
  if (typeof window === 'undefined') return Promise.resolve(OFF);
  if (!infoPromise) {
    infoPromise = fetch(`${SYNC_BASE}/info`, { cache: 'no-store' })
      .then(async (r) => (r.ok ? ((await r.json()) as { data: SyncInfo }).data : OFF))
      .catch(() => { infoPromise = null; return OFF; });
  }
  return infoPromise;
}

function setSyncStatus(next: Omit<SyncStatus, 'mode'>) {
  syncStatus = { ...next, mode: syncStatus.mode };
  window.dispatchEvent(new Event(SYNC_EVENT));
}

function readJson<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(window.localStorage.getItem(key) ?? 'null') ?? fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, v: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(v));
  } catch {
    /* 무시 */
  }
}

const readSynced = () => readJson<Record<string, number>>(SYNCED_KEY, {});

export const getAdminKey = () => (typeof window === 'undefined' ? '' : readJson<string>(ADMIN_KEY, ''));
export const setAdminKey = (k: string) => writeJson(ADMIN_KEY, k.trim());
const adminHeaders = (): Record<string, string> => (getAdminKey() ? { 'x-uxtest-key': getAdminKey() } : {});

/** 아직 못 보낸 기록 */
function pendingSessions(): Session[] {
  const synced = readSynced();
  return getDb().sessions.filter((s) => (s.updatedAt ?? 0) > 0 && synced[s.id] !== s.updatedAt);
}

async function pushNow() {
  if (!enabled || pushing) return;
  const pending = pendingSessions();
  if (!pending.length) {
    setSyncStatus({ state: 'ok', at: syncStatus.at ?? Date.now() });
    return;
  }
  pushing = true;
  try {
    const res = await fetch(`${SYNC_BASE}/sessions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessions: pending }),
    });
    if (!res.ok) throw new Error(String(res.status));
    const synced = readSynced();
    pending.forEach((s) => { synced[s.id] = s.updatedAt!; });
    writeJson(SYNCED_KEY, synced);
    setSyncStatus({ state: 'ok', at: Date.now() });
  } catch {
    setSyncStatus({ state: 'error', at: syncStatus.at });
  } finally {
    pushing = false;
  }
  if (pendingSessions().length) schedulePush(); // 보내는 동안 또 바뀐 것
}

/** 바뀐 기록을 모아서 보낸다 (노트북 0.8초, Vercel 2초 — Blob 사용량을 아끼려고) */
function schedulePush() {
  if (!enabled || typeof window === 'undefined') return;
  if (syncStatus.state === 'ok') setSyncStatus({ ...syncStatus, state: 'pending' });
  if (pushTimer) clearTimeout(pushTimer);
  pushTimer = setTimeout(() => { pushTimer = null; void pushNow(); }, syncStatus.mode === 'blob' ? 2000 : 800);
}

/** 처음 화면이 뜰 때 켜져 있는지 확인하고, 밀린 기록을 보낸 뒤 15초마다 다시 시도한다 */
function ensureSyncLoop() {
  if (loopStarted || typeof window === 'undefined') return;
  loopStarted = true;
  void syncInfo().then((info) => {
    if (!info.enabled) return;
    enabled = true;
    syncStatus = { state: 'pending', mode: info.mode };
    window.dispatchEvent(new Event(SYNC_EVENT));
    schedulePush();
    setInterval(() => { if (pendingSessions().length) void pushNow(); }, RETRY_MS);
  });
}

export function useSyncStatus(): SyncStatus {
  return useSyncExternalStore(
    (cb) => {
      window.addEventListener(SYNC_EVENT, cb);
      return () => window.removeEventListener(SYNC_EVENT, cb);
    },
    () => syncStatus,
    () => syncStatus,
  );
}

/** 모인 기록 중 가장 큰 참가자 번호 (기록 내용 없이 번호만). 실패하면 0 */
export async function fetchRemoteMaxNumber(): Promise<number> {
  if (!(await syncInfo()).enabled) return 0;
  try {
    const res = await fetch(`${SYNC_BASE}/next`, { cache: 'no-store' });
    return res.ok ? ((await res.json()) as { data: { maxNumber: number } }).data.maxNumber : 0;
  } catch {
    return 0;
  }
}

export type PullResult = { ok: true; changed: number } | { ok: false; code: string; message: string };

/** 모인 기록을 이 기기로 합친다 (결과 화면). 진행자 키가 필요할 수 있다 */
export async function pullFromServer(): Promise<PullResult> {
  if (!(await syncInfo()).enabled) return { ok: false, code: 'SYNC_OFF', message: '기록 모으기가 꺼져 있어요' };
  try {
    const res = await fetch(`${SYNC_BASE}/sessions`, { cache: 'no-store', headers: adminHeaders() });
    const body = (await res.json()) as { data?: Session[]; error?: { code: string; message: string } };
    if (!res.ok || !body.data) return { ok: false, code: body.error?.code ?? String(res.status), message: body.error?.message ?? '불러오지 못했어요' };
    const remote = body.data;
    const changed = mergeSessions(remote);
    const synced = readSynced();
    remote.forEach((s) => { if (s.updatedAt && getDb().sessions.find((x) => x.id === s.id)?.updatedAt === s.updatedAt) synced[s.id] = s.updatedAt; });
    writeJson(SYNCED_KEY, synced);
    return { ok: true, changed };
  } catch {
    return { ok: false, code: 'NETWORK', message: '저장 서버에 연결하지 못했어요' };
  }
}

/** 휴대폰 접속 주소: 노트북 모드는 노트북 IP, Vercel은 지금 주소 */
export async function fetchPhoneUrls(): Promise<string[]> {
  const info = await syncInfo();
  if (info.mode === 'fs') return info.urls;
  if (info.mode === 'blob') return [`${window.location.origin}/uxtest`];
  return [];
}

// ───────── 과업 흐름 (T1~T5를 이어서) ─────────

/** 과업 흐름 시작: 기록을 비우고 T1부터 */
export function startFlow(sessionId: string) {
  const db = getDb();
  const startedAt = Date.now();
  const first = TASKS[0].id;
  setDb({
    ...db,
    sessions: db.sessions.map((s) => (s.id === sessionId ? { ...s, tasks: [{ taskId: first, startedAt }], tasksDone: false } : s)),
    activeTask: { sessionId, taskId: first, startedAt },
  });
}

/**
 * 지금 과업을 끝내고 다음 과업을 시작한다. 마지막 과업이면 흐름을 끝내고 true.
 * @param endedBy done(다음 과업) / skip(건너뛰기) / timeout(제한 시간 초과로 건너뛰기)
 */
export function nextTask(endedBy: NonNullable<TaskRecord['endedBy']>): boolean {
  const db = getDb();
  const run = db.activeTask;
  if (!run) return true;
  const now = Date.now();
  const idx = TASKS.findIndex((t) => t.id === run.taskId);
  const next = TASKS[idx + 1];
  const sessions = db.sessions.map((s) => {
    if (s.id !== run.sessionId) return s;
    const tasks = s.tasks.map((t) =>
      t.taskId === run.taskId ? { ...t, endedAt: now, endedBy, timeSec: Math.round((now - t.startedAt) / 1000) } : t);
    if (next) tasks.push({ taskId: next.id, startedAt: now });
    return { ...s, tasks };
  });
  setDb({ ...db, sessions, activeTask: next ? { sessionId: run.sessionId, taskId: next.id, startedAt: now } : null });
  return !next;
}

/** 과업 중 진행자가 도움 요청·오류를 바로 센다 */
export function bump(field: 'help' | 'errors') {
  const db = getDb();
  const run = db.activeTask;
  if (!run) return;
  updateSession(run.sessionId, (s) => ({
    tasks: s.tasks.map((t) => (t.taskId === run.taskId ? { ...t, [field]: (t[field] ?? 0) + 1 } : t)),
  }));
}

export function currentTaskRecord(db: Db): TaskRecord | null {
  const run = db.activeTask;
  if (!run) return null;
  return db.sessions.find((s) => s.id === run.sessionId)?.tasks.find((t) => t.taskId === run.taskId) ?? null;
}

// ───────── 시험 ─────────

export function formFor(s: Session, phase: 'pre' | 'post'): 'A' | 'B' {
  return (phase === 'pre' ? s.order[0] : s.order[1]) as 'A' | 'B';
}

export function gradeAnswer(item: UxItem, answer: string, ms: number): Answer {
  return { itemId: item.id, code: item.code, concept: item.concept, answer, correct: answer.toUpperCase() === item.answer, ms: Math.round(ms) };
}

export function formItems(form: 'A' | 'B'): UxItem[] {
  return FORMS[form];
}

/** 개념별 사전→사후 변화: 틀렸다가 맞힘(gained) / 계속 틀림(missed) */
export function conceptChanges(s: Session): { gained: string[]; missed: string[]; lost: string[] } {
  const byConcept = (rec?: TestRecord) => new Map((rec?.answers ?? []).map((a) => [a.concept, a.correct]));
  const pre = byConcept(s.pre);
  const post = byConcept(s.post);
  const gained: string[] = [];
  const missed: string[] = [];
  const lost: string[] = [];
  post.forEach((ok, c) => {
    const before = pre.get(c);
    if (ok && before === false) gained.push(c);
    if (!ok && before === false) missed.push(c);
    if (!ok && before === true) lost.push(c);
  });
  return { gained, missed, lost };
}

// ───────── 점수 ─────────

/** UMUX-Lite 0~100 = (응답1−1 + 응답2−1) / 12 × 100 */
export function umuxLite(s: Session): number | null {
  const u = s.survey?.umux;
  if (!u || !u[0] || !u[1]) return null;
  return Math.round((((u[0] - 1) + (u[1] - 1)) / 12) * 1000) / 10;
}

/** 사용성 점수 (SUS 기준). 새 형식은 UMUX-Lite를 SUS로 환산(0.65x + 22.9, Lewis 외 2013), 예전 형식은 SUS 그대로 */
export function susScore(s: Session): number | null {
  const u = umuxLite(s);
  if (u !== null) return Math.round((0.65 * u + 22.9) * 10) / 10;
  const sus = s.sus;
  if (!sus || sus.length !== SUS_ITEMS_LEGACY_COUNT || sus.some((v) => !v)) return null;
  return sus.reduce((acc, v, i) => acc + (i % 2 === 0 ? v - 1 : 5 - v), 0) * 2.5;
}

/** NPS = 추천(9~10) 비율 − 비추천(0~6) 비율 */
export function nps(sessions: Session[]): { score: number | null; promoters: number; passives: number; detractors: number } {
  const xs = sessions.map((s) => s.survey?.nps).filter((v): v is number => typeof v === 'number');
  const promoters = xs.filter((v) => v >= 9).length;
  const detractors = xs.filter((v) => v <= 6).length;
  return { score: xs.length ? Math.round(((promoters - detractors) / xs.length) * 100) : null, promoters, passives: xs.length - promoters - detractors, detractors };
}

export function avg(xs: number[]): number | null {
  const v = xs.filter((x) => Number.isFinite(x));
  return v.length ? Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 10) / 10 : null;
}

/** 이 브라우저의 앱 기록(트레이닝 데모 진행 상황)을 지운다. 테마와 평가 기록은 남긴다 */
export function resetAppData() {
  try {
    const keep = new Set([KEY, SYNCED_KEY, ADMIN_KEY, 'maco-theme-v2']);
    const remove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith('maco') && !keep.has(k)) remove.push(k);
    }
    remove.forEach((k) => window.localStorage.removeItem(k));
  } catch {
    /* 무시 */
  }
}

// ───────── 내보내기 ─────────

const esc = (v: unknown) => {
  const s = v === null || v === undefined ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const csv = (rows: unknown[][]) => '﻿' + rows.map((r) => r.map(esc).join(',')).join('\n');
const typeLabel = (s: Session) => (s.userType === 'OWNER' ? '사장님' : '예비 창업자');
const END_LABEL: Record<string, string> = { done: '완료', skip: '건너뜀', timeout: '시간 초과', giveup: '포기' };

/** 관찰 및 측정 기록표 (UX 평가 자료 16쪽 형식) */
export function observationCsv(sessions: Session[]): string {
  const rows: unknown[][] = [['참가자', '유형', '과업', '결과', '시간(초)', '진행', '도움 요청', '오류', 'SEQ(1~7)', '행동·발화 / 관찰']];
  for (const s of sessions) {
    for (const def of TASKS) {
      const t = s.tasks.find((x) => x.taskId === def.id);
      rows.push([s.participant, typeLabel(s), `${def.id} ${def.title}`, t?.result ? RESULT_LABEL[t.result] : '미수행', t?.timeSec ?? '',
        t?.endedBy ? END_LABEL[t.endedBy] : '', t?.help ?? 0, t?.errors ?? 0, t?.seq ?? '', t?.notes ?? '']);
    }
  }
  return csv(rows);
}

/** 참가자별 요약 */
export function summaryCsv(sessions: Session[]): string {
  const rows: unknown[][] = [['참가자', '유형', '파일럿', '시험 순서', '사전(/10)', '사후(/10)', '변화', '과업 성공 수', 'SEQ 평균',
    'UMUX-Lite', 'SUS 환산', '학습 자각(1~5)', 'AI 이해', 'AI 신뢰', 'AI 통제', '추천(0~10)', '가장 도움', '가장 막힘', '적정 월 이용료', '마케팅 경험(1~5)', '가게 운영']];
  for (const s of sessions) {
    const v = s.survey;
    rows.push([s.participant, typeLabel(s), s.pilot ? 'Y' : '', s.order, s.pre?.score ?? '', s.post?.score ?? '',
      s.pre && s.post ? s.post.score - s.pre.score : '', s.tasks.filter((t) => t.result === 'SUCCESS').length,
      avg(s.tasks.map((t) => t.seq ?? NaN)) ?? '', umuxLite(s) ?? '', susScore(s) ?? '', v?.learn ?? '',
      v?.ai.understand ?? '', v?.ai.trust ?? '', v?.ai.control ?? '', v?.nps ?? '', v?.best?.task ?? '', v?.worst?.task ?? '',
      v?.price ?? '', s.background?.experience ?? '', s.background ? (s.background.runsStore ? 'Y' : 'N') : '']);
  }
  return csv(rows);
}

/** 문항별 응답 (사전·사후) */
export function itemCsv(sessions: Session[]): string {
  const rows: unknown[][] = [['참가자', '단계', '형', '문항', '개념', '응답', '정답 여부', '시간(초)']];
  for (const s of sessions) {
    for (const [phase, rec] of [['사전', s.pre], ['사후', s.post]] as const) {
      rec?.answers.forEach((a) => rows.push([s.participant, phase, rec.form, a.code, a.concept, a.answer, a.correct ? 1 : 0, Math.round(a.ms / 100) / 10]));
    }
  }
  return csv(rows);
}

/** 설문 서술·인터뷰·관찰 원자료 (정성 분석용) */
export function qualitativeCsv(sessions: Session[]): string {
  const rows: unknown[][] = [['참가자', '항목', '내용']];
  for (const s of sessions) {
    const v = s.survey;
    if (v?.aiWhy) rows.push([s.participant, '설문: AI 이유', v.aiWhy]);
    if (v?.best) rows.push([s.participant, `설문: 가장 도움 (${v.best.task})`, v.best.why]);
    if (v?.worst) rows.push([s.participant, `설문: 가장 막힘 (${v.worst.task})`, v.worst.why]);
    if (v?.action) rows.push([s.participant, '설문: 내일 해 볼 것', v.action]);
    Object.entries(s.interview ?? {}).forEach(([k, val]) => val && rows.push([s.participant, `인터뷰: ${INTERVIEW_TOPICS.find((t) => t.key === k)?.title ?? k}`, val]));
    s.tasks.forEach((t) => t.notes && rows.push([s.participant, `과업 메모: ${t.taskId}`, t.notes]));
    if (s.observerNotes) rows.push([s.participant, '관찰자 메모', s.observerNotes]);
  }
  return csv(rows);
}

export function download(filename: string, content: string, type = 'text/csv;charset=utf-8') {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
