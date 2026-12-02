/**
 * UX 평가 기록 저장소. 서버 없이 이 브라우저(localStorage)에 저장하고 CSV·JSON으로 내보낸다.
 * 저장이 막힌 브라우저(사생활 보호 모드 등)에서는 메모리에만 남으니, 참가자마다 결과 화면에서 백업을 권한다.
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

function setDb(db: Db) {
  memory = db;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(db));
  } catch {
    /* 저장이 막혀 있으면 메모리에만 */
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(cb: () => void) {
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

/** 다음 참가자 번호 (P01, P02 …) */
export function nextParticipant(db: Db): string {
  const n = db.sessions.filter((s) => !s.pilot).length + 1;
  return `P${String(n).padStart(2, '0')}`;
}

export function createSession(input: Pick<Session, 'participant' | 'userType' | 'pilot' | 'order'>): Session {
  const db = getDb();
  const s: Session = { ...input, id: `${input.participant}-${Date.now()}`, createdAt: Date.now(), step: 'consent', tasks: [] };
  setDb({ ...db, sessions: [...db.sessions, s], activeId: s.id, activeTask: null });
  return s;
}

export function setActive(id: string | null) {
  setDb({ ...getDb(), activeId: id });
}

export function deleteSession(id: string) {
  const db = getDb();
  setDb({ ...db, sessions: db.sessions.filter((s) => s.id !== id), activeId: db.activeId === id ? null : db.activeId });
}

export function importSessions(json: string): number {
  const parsed = JSON.parse(json) as { sessions?: Session[] } | Session[];
  const incoming = Array.isArray(parsed) ? parsed : parsed.sessions ?? [];
  const db = getDb();
  const ids = new Set(db.sessions.map((s) => s.id));
  const added = incoming.filter((s) => s && s.id && !ids.has(s.id)).map((s) => ({ ...s, tasks: s.tasks ?? [] }));
  setDb({ ...db, sessions: [...db.sessions, ...added] });
  return added.length;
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
    const keep = new Set([KEY, 'maco-theme-v2']);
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
