/**
 * UX 평가 기록 저장소. 서버 없이 이 브라우저(localStorage)에 저장하고 CSV·JSON으로 내보낸다.
 * 저장이 막힌 브라우저(사생활 보호 모드 등)에서는 메모리에만 남으니, 참가자마다 결과 화면에서 내보내기를 권한다.
 */
import { useSyncExternalStore } from 'react';
import { FORMS, type UxItem } from './items';
import { RESULT_LABEL, SUS_ITEMS, TASKS, type TaskResult } from './protocol';

const KEY = 'maco-uxtest-v1';
const EVENT = 'maco-uxtest-change';

export type Step = 'consent' | 'pre' | 'tasks' | 'post' | 'survey' | 'interview' | 'done';
export const STEPS: { step: Step; label: string }[] = [
  { step: 'consent', label: '안내·동의' },
  { step: 'pre', label: '사전 시험' },
  { step: 'tasks', label: '과업 수행' },
  { step: 'post', label: '사후 시험' },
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
  /** 참가자가 "다 했어요" / "그만하기" 중 무엇을 눌렀나 */
  endedBy?: 'done' | 'giveup' | 'timeout';
  timeSec?: number;
  result?: TaskResult;
  help?: number;
  errors?: number;
  notes?: string;
  seq?: number;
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
  sus?: number[];
  ai?: Record<string, number>;
  value?: Record<string, number>;
  price?: Record<string, number | null>;
  interview?: Record<string, string>;
  observerNotes?: string;
};

export type Db = { sessions: Session[]; activeId: string | null; activeTask: { sessionId: string; taskId: string; startedAt: number } | null };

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

/** 다음 참가자 번호 (P01, P02 …, 파일럿은 PILOT) */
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
  const added = incoming.filter((s) => s && s.id && !ids.has(s.id));
  setDb({ ...db, sessions: [...db.sessions, ...added] });
  return added.length;
}

// ───────── 과업 ─────────

export function startTask(sessionId: string, taskId: string) {
  const db = getDb();
  const startedAt = Date.now();
  const sessions = db.sessions.map((s) =>
    s.id === sessionId
      ? { ...s, tasks: [...s.tasks.filter((t) => t.taskId !== taskId), { taskId, startedAt }] }
      : s,
  );
  setDb({ ...db, sessions, activeTask: { sessionId, taskId, startedAt } });
}

export function endTask(endedBy: TaskRecord['endedBy']) {
  const db = getDb();
  const at = db.activeTask;
  if (!at) return;
  const endedAt = Date.now();
  const sessions = db.sessions.map((s) =>
    s.id === at.sessionId
      ? {
          ...s,
          tasks: s.tasks.map((t) =>
            t.taskId === at.taskId ? { ...t, endedAt, endedBy, timeSec: Math.round((endedAt - t.startedAt) / 1000) } : t),
        }
      : s,
  );
  setDb({ ...db, sessions, activeTask: null });
}

export function recordTask(sessionId: string, taskId: string, patch: Partial<TaskRecord>) {
  updateSession(sessionId, (s) => ({ tasks: s.tasks.map((t) => (t.taskId === taskId ? { ...t, ...patch } : t)) }));
}

// ───────── 시험 ─────────

export function formFor(s: Session, phase: 'pre' | 'post'): 'A' | 'B' {
  const first = s.order[0] as 'A' | 'B';
  const second = s.order[1] as 'A' | 'B';
  return phase === 'pre' ? first : second;
}

export function gradeAnswer(item: UxItem, answer: string, ms: number): Answer {
  return { itemId: item.id, code: item.code, concept: item.concept, answer, correct: answer.toUpperCase() === item.answer, ms: Math.round(ms) };
}

export function formItems(form: 'A' | 'B'): UxItem[] {
  return FORMS[form];
}

// ───────── 점수 ─────────

/** SUS 점수 0~100 (홀수: 응답−1, 짝수: 5−응답, 합 × 2.5) */
export function susScore(sus?: number[]): number | null {
  if (!sus || sus.length !== SUS_ITEMS.length || sus.some((v) => !v)) return null;
  const sum = sus.reduce((acc, v, i) => acc + (i % 2 === 0 ? v - 1 : 5 - v), 0);
  return sum * 2.5;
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

/** 관찰 및 측정 기록표 (UX 평가 자료 16쪽 형식) */
export function observationCsv(sessions: Session[]): string {
  const rows: unknown[][] = [['참가자', '유형', '과업', '결과', '시간(초)', '종료', '도움 요청', '오류', 'SEQ(1~7)', '행동·발화 / 관찰']];
  for (const s of sessions) {
    for (const def of TASKS) {
      const t = s.tasks.find((x) => x.taskId === def.id);
      rows.push([s.participant, s.userType === 'OWNER' ? '사장님' : '예비 창업자', `${def.id} ${def.title}`,
        t?.result ? RESULT_LABEL[t.result] : '미수행', t?.timeSec ?? '', t?.endedBy ?? '', t?.help ?? '', t?.errors ?? '', t?.seq ?? '', t?.notes ?? '']);
    }
  }
  return csv(rows);
}

/** 참가자별 요약 */
export function summaryCsv(sessions: Session[]): string {
  const rows: unknown[][] = [['참가자', '유형', '파일럿', '시험 순서', '사전 점수(/10)', '사후 점수(/10)', '변화', '과업 성공 수', 'SEQ 평균', 'SUS', 'AI 유용성', 'AI 이해', 'AI 신뢰', 'AI 통제', '재사용 의향', '추천 의향', '마케팅 경험(1~5)', '가게 운영']];
  for (const s of sessions) {
    const seqs = s.tasks.map((t) => t.seq ?? NaN);
    rows.push([s.participant, s.userType === 'OWNER' ? '사장님' : '예비 창업자', s.pilot ? 'Y' : '', s.order,
      s.pre?.score ?? '', s.post?.score ?? '', s.pre && s.post ? s.post.score - s.pre.score : '',
      s.tasks.filter((t) => t.result === 'SUCCESS').length, avg(seqs) ?? '', susScore(s.sus) ?? '',
      s.ai?.useful ?? '', s.ai?.understand ?? '', s.ai?.trust ?? '', s.ai?.control ?? '',
      s.value?.reuse ?? '', s.value?.recommend ?? '', s.background?.experience ?? '', s.background ? (s.background.runsStore ? 'Y' : 'N') : '']);
  }
  return csv(rows);
}

/** 문항별 정답률 (사전·사후) */
export function itemCsv(sessions: Session[]): string {
  const rows: unknown[][] = [['참가자', '단계', '형', '문항', '개념', '응답', '정답 여부', '시간(초)']];
  for (const s of sessions) {
    for (const [phase, rec] of [['사전', s.pre], ['사후', s.post]] as const) {
      rec?.answers.forEach((a) => rows.push([s.participant, phase, rec.form, a.code, a.concept, a.answer, a.correct ? 1 : 0, Math.round(a.ms / 100) / 10]));
    }
  }
  return csv(rows);
}

/** 인터뷰·설문 원자료 */
export function interviewCsv(sessions: Session[]): string {
  const rows: unknown[][] = [['참가자', '항목', '내용']];
  for (const s of sessions) {
    Object.entries(s.interview ?? {}).forEach(([k, v]) => rows.push([s.participant, `인터뷰:${k}`, v]));
    Object.entries(s.price ?? {}).forEach(([k, v]) => rows.push([s.participant, `가격:${k}`, v]));
    s.sus?.forEach((v, i) => rows.push([s.participant, `SUS${i + 1}`, v]));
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
