/**
 * 사용자 평가 기록 저장소 (서버 전용, 평가 도구 전용 — 서비스 기능이 아니다. 담당: 강민국).
 * - Vercel: Blob을 프로젝트에 연결하면(BLOB_STORE_ID + Vercel 자동 인증, 또는 예전 방식 BLOB_READ_WRITE_TOKEN)
 *   Vercel Blob(비공개)에 uxtest/<id>.json
 * - 노트북: npm run uxtest(UXTEST_FS=1)면 저장소 루트 uxtest-data/<id>.json
 * - 둘 다 아니면 수집하지 않는다 (팀원 dev:mock 은 지금처럼 기기에만 저장)
 */
import { mkdir, readdir, readFile, rename, writeFile } from 'node:fs/promises';
import { networkInterfaces } from 'node:os';
import { join, resolve } from 'node:path';
import { del, get, list, put } from '@vercel/blob';

export type StoredSession = { id: string; participant?: string; pilot?: boolean; step?: string; updatedAt?: number; [k: string]: unknown };
export type StoreMode = 'blob' | 'fs' | 'off';

export function storeMode(): StoreMode {
  if (process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN) return 'blob';
  if (process.env.UXTEST_FS === '1') return 'fs';
  return 'off';
}

/** 파일 이름으로 쓸 수 있는 id인가 (경로 조작 방지) */
export const validId = (id: unknown): id is string => typeof id === 'string' && /^[A-Za-z0-9_-]{1,80}$/.test(id);

// ───────── 노트북 폴더 ─────────

const dataDir = () => resolve(process.cwd(), '..', 'uxtest-data'); // npm run uxtest 는 frontend 에서 실행

async function fsList(): Promise<StoredSession[]> {
  await mkdir(dataDir(), { recursive: true });
  const files = (await readdir(dataDir())).filter((f) => f.endsWith('.json'));
  const out: StoredSession[] = [];
  for (const f of files) {
    try {
      out.push(JSON.parse(await readFile(join(dataDir(), f), 'utf8')) as StoredSession);
    } catch {
      /* 깨진 파일은 건너뛴다 */
    }
  }
  return out;
}

async function fsGet(id: string): Promise<StoredSession | null> {
  try {
    return JSON.parse(await readFile(join(dataDir(), `${id}.json`), 'utf8')) as StoredSession;
  } catch {
    return null;
  }
}

async function fsPut(s: StoredSession) {
  await mkdir(dataDir(), { recursive: true });
  await writeFile(join(dataDir(), `${s.id}.json`), JSON.stringify(s, null, 1), 'utf8');
}

async function fsRemove(id: string) {
  const deleted = join(dataDir(), 'deleted');
  await mkdir(deleted, { recursive: true });
  await rename(join(dataDir(), `${id}.json`), join(deleted, `${id}-${Date.now()}.json`)).catch(() => {});
}

// ───────── Vercel Blob (비공개) ─────────

const ACCESS = 'private' as const;
const PREFIX = 'uxtest/';

async function blobRead(pathname: string): Promise<StoredSession | null> {
  const r = await get(pathname, { access: ACCESS, useCache: false });
  if (!r || r.statusCode !== 200) return null;
  try {
    return JSON.parse(await new Response(r.stream).text()) as StoredSession;
  } catch {
    return null;
  }
}

async function blobList(): Promise<StoredSession[]> {
  const out: StoredSession[] = [];
  let cursor: string | undefined;
  do {
    const page = await list({ prefix: PREFIX, cursor, limit: 1000 });
    const rows = await Promise.all(page.blobs.map((b) => blobRead(b.pathname)));
    rows.forEach((r) => r && out.push(r));
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return out;
}

async function blobPut(pathname: string, s: StoredSession) {
  await put(pathname, JSON.stringify(s), { access: ACCESS, addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json' });
}

// ───────── 공통 ─────────

export async function listSessions(): Promise<StoredSession[]> {
  const mode = storeMode();
  if (mode === 'blob') return blobList();
  if (mode === 'fs') return fsList();
  return [];
}

/** 받은 기록을 저장한다. 이미 있으면 더 최근(updatedAt) 것만 덮어쓴다. 저장한 수를 돌려준다 */
export async function saveSessions(sessions: StoredSession[]): Promise<number> {
  const mode = storeMode();
  if (mode === 'off') return 0;
  let saved = 0;
  for (const s of sessions) {
    if (!s || !validId(s.id)) continue;
    const cur = mode === 'blob' ? await blobRead(`${PREFIX}${s.id}.json`) : await fsGet(s.id);
    if (cur && (cur.updatedAt ?? 0) > (s.updatedAt ?? 0)) continue;
    if (mode === 'blob') await blobPut(`${PREFIX}${s.id}.json`, s);
    else await fsPut(s);
    saved++;
  }
  return saved;
}

/** 지우지 않고 deleted/ 로 옮긴다 */
export async function removeSession(id: string) {
  const mode = storeMode();
  if (mode === 'fs') return fsRemove(id);
  if (mode === 'blob') {
    const cur = await blobRead(`${PREFIX}${id}.json`);
    if (cur) await blobPut(`uxtest-deleted/${id}-${Date.now()}.json`, cur);
    await del(`${PREFIX}${id}.json`).catch(() => {});
  }
}

/** 다음 참가자 번호에 쓸, 지금까지 가장 큰 P 번호 (기록 내용은 밖으로 내보내지 않는다) */
export async function maxParticipantNumber(): Promise<number> {
  const all = await listSessions();
  return Math.max(0, ...all.filter((s) => !s.pilot).map((s) => Number(/^P(\d+)$/.exec(String(s.participant ?? ''))?.[1] ?? 0)));
}

/** 노트북 모드일 때 휴대폰이 들어올 주소 */
export function lanUrls(): string[] {
  if (storeMode() !== 'fs') return [];
  const port = process.env.PORT || '3000';
  const ips = Object.values(networkInterfaces()).flat()
    .filter((a) => a && a.family === 'IPv4' && !a.internal).map((a) => a!.address);
  const rank = (ip: string) => (ip.startsWith('192.168.') ? 0 : ip.startsWith('10.') ? 1 : 2);
  return ips.sort((a, b) => rank(a) - rank(b)).map((ip) => `http://${ip}:${port}/uxtest`);
}

/** 전체 기록 보기·삭제용 진행자 키. 노트북 모드는 키가 없어도 되고, Vercel(공개 주소)은 키가 있어야 한다 */
export function checkAdmin(req: Request): 'ok' | 'missing-key' | 'denied' {
  const key = process.env.UXTEST_ADMIN_KEY;
  if (!key) return storeMode() === 'fs' ? 'ok' : 'missing-key';
  return req.headers.get('x-uxtest-key') === key ? 'ok' : 'denied';
}
