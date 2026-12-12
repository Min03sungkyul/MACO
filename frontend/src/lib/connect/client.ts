'use client';

/**
 * 화면 → 앱 서버 경로(app/connect) 호출. 어떤 실패에도 예시 값과 이유(note)를 돌려줘 화면이 멈추지 않는다.
 * (규칙 2 예외: 외부 API·AI 키는 Vercel 서버 경로에서만 쓰고, 화면은 이 함수만 부른다)
 */

import { upload } from '@vercel/blob/client';
import { aiExample, EXAMPLE_INSTA, EXAMPLE_MEDIA, examplePlaces, exampleRadar, exampleTrend } from './examples';
import { keyHeaders } from './keys';
import type { AiOutput, AiTask, ConnId, InstaMedia, InstaProfile, Place, Radar, ServerStatus, Trend, Wrapped } from './types';

export class CallError extends Error {
  constructor(public code: string, message: string) {
    super(message);
  }
}

async function call<T>(path: string, init?: RequestInit): Promise<Wrapped<T>> {
  let r: Response;
  try {
    r = await fetch(path, { ...init, cache: 'no-store', headers: { ...(init?.body ? { 'Content-Type': 'application/json' } : {}), ...keyHeaders(), ...(init?.headers ?? {}) } });
  } catch {
    throw new CallError('NETWORK', '인터넷 연결을 확인해 주세요');
  }
  let j: { data?: T; source?: Wrapped<T>['source']; note?: string; error?: { code: string; message: string } };
  try {
    j = await r.json();
  } catch {
    throw new CallError('BAD_RESPONSE', r.status === 404 ? '앱 서버 경로가 없어요 (배포 주소에서 열어 주세요)' : `서버 응답을 읽지 못했어요 (${r.status})`);
  }
  if (!r.ok || j.error) throw new CallError(j.error?.code ?? 'ERROR', j.error?.message ?? `실패 (${r.status})`);
  return { data: j.data as T, source: j.source ?? 'api', note: j.note };
}

function fallback<T>(data: T, e: unknown): Wrapped<T> {
  return { data, source: 'example', note: e instanceof Error ? `${e.message} · 기본값으로 보여 드려요` : '기본값으로 보여 드려요' };
}

export async function searchPlaces(q: string): Promise<Wrapped<Place[]>> {
  try {
    return await call<Place[]>(`/connect/naver/local?q=${encodeURIComponent(q)}`);
  } catch (e) {
    return fallback(examplePlaces(q), e);
  }
}

export async function fetchTrend(keywords: string[]): Promise<Wrapped<Trend>> {
  try {
    return await call<Trend>('/connect/naver/trend', { method: 'POST', body: JSON.stringify({ keywords }) });
  } catch (e) {
    return fallback(exampleTrend(keywords), e);
  }
}

export async function fetchRadar(p: { lat: number; lng: number; radius: number; category: string; name: string }): Promise<Wrapped<Radar>> {
  const q = new URLSearchParams({ lat: String(p.lat), lng: String(p.lng), r: String(p.radius), cat: p.category, name: p.name });
  try {
    return await call<Radar>(`/connect/radar?${q}`);
  } catch (e) {
    return fallback(exampleRadar(p.radius), e);
  }
}

export async function runAiTask<T extends AiTask>(task: T, input: Record<string, unknown>, images: string[] = []): Promise<Wrapped<AiOutput[T]>> {
  try {
    return await call<AiOutput[T]>('/connect/ai', { method: 'POST', body: JSON.stringify({ task, input, images }) });
  } catch (e) {
    return fallback(aiExample(task, input), e);
  }
}

export async function instaMe(): Promise<Wrapped<InstaProfile>> {
  try {
    return await call<InstaProfile>('/connect/instagram?what=me');
  } catch (e) {
    return fallback(EXAMPLE_INSTA, e);
  }
}

export async function instaMedia(): Promise<Wrapped<InstaMedia[]>> {
  try {
    return await call<InstaMedia[]>('/connect/instagram?what=media');
  } catch (e) {
    return fallback(EXAMPLE_MEDIA, e);
  }
}

export async function serverStatus(): Promise<ServerStatus | null> {
  try {
    return (await call<ServerStatus>('/connect/status')).data;
  } catch {
    return null;
  }
}

export async function testConnection(id: ConnId): Promise<{ ok: boolean; message: string }> {
  try {
    return (await call<{ ok: boolean; message: string }>('/connect/status', { method: 'POST', body: JSON.stringify({ id }) })).data;
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : '확인하지 못했어요' };
  }
}

// ───────── 인스타그램 바로 올리기 ─────────

export type PublishStep = 'upload' | 'prepare' | 'processing' | 'publish' | 'done';
export const PUBLISH_STEP_LABEL: Record<PublishStep, string> = {
  upload: '파일 올리는 중',
  prepare: '인스타 게시 준비',
  processing: '인스타가 영상 처리 중',
  publish: '게시하는 중',
  done: '올렸어요',
};

function randomName() {
  const a = new Uint8Array(12);
  crypto.getRandomValues(a);
  return Array.from(a, (b) => b.toString(16).padStart(2, '0')).join('');
}

/** 파일 → Blob(하루 보관) → 인스타 컨테이너 → 처리 기다림 → 게시. 실패하면 CallError */
export async function publishToInstagram(
  file: Blob,
  kind: 'reels' | 'image',
  caption: string,
  onStep: (s: PublishStep, detail?: string) => void,
): Promise<{ id: string; permalink: string }> {
  onStep('upload');
  const ext = kind === 'image' ? 'jpg' : file.type.includes('webm') ? 'webm' : 'mp4';
  if (kind === 'reels' && ext === 'webm') throw new CallError('WEBM', '이 브라우저는 mp4를 만들지 못해 인스타가 받지 않아요. [휴대폰에 저장] 뒤 인스타 앱에서 올려 주세요');
  const path = `ig/${randomName()}.${ext}`;
  try {
    await upload(path, file, { access: 'private', handleUploadUrl: '/connect/upload', contentType: kind === 'image' ? 'image/jpeg' : 'video/mp4' });
  } catch (e) {
    throw new CallError('UPLOAD', `파일을 올리지 못했어요: ${e instanceof Error ? e.message.slice(0, 80) : ''}`);
  }
  onStep('prepare');
  const { containerId } = (await call<{ containerId: string }>('/connect/instagram', { method: 'POST', body: JSON.stringify({ action: 'create', kind, path, caption }) })).data;
  onStep('processing');
  const started = Date.now();
  for (;;) {
    const s = (await call<{ code: string; detail: string }>('/connect/instagram', { method: 'POST', body: JSON.stringify({ action: 'status', containerId }) })).data;
    if (s.code === 'FINISHED') break;
    if (s.code === 'ERROR' || s.code === 'EXPIRED') throw new CallError('IG_PROCESS', `인스타가 파일을 처리하지 못했어요 ${s.detail ? `(${s.detail})` : ''}`);
    if (Date.now() - started > 4 * 60_000) throw new CallError('IG_TIMEOUT', '처리가 오래 걸려요. 잠시 뒤 인스타 앱에서 확인해 주세요');
    onStep('processing', `${Math.round((Date.now() - started) / 1000)}초`);
    await new Promise((res) => setTimeout(res, kind === 'image' ? 1500 : 4000));
  }
  onStep('publish');
  const r = (await call<{ id: string; permalink: string }>('/connect/instagram', { method: 'POST', body: JSON.stringify({ action: 'publish', containerId }) })).data;
  onStep('done');
  return r;
}

/** 코치와 대화: 답을 글자 단위로 받아 onText(지금까지의 답)를 부른다. 서버에 닿지 못하면 짧은 예시 답 */
export async function coachChat(
  messages: { role: 'user' | 'assistant'; content: string }[],
  context: Record<string, unknown>,
  onText: (text: string) => void,
  signal?: AbortSignal,
): Promise<{ source: 'claude' | 'example'; note?: string }> {
  let r: Response;
  try {
    r = await fetch('/connect/coach', { method: 'POST', cache: 'no-store', signal, headers: { 'Content-Type': 'application/json', ...keyHeaders() }, body: JSON.stringify({ messages, context }) });
  } catch {
    onText('지금은 인터넷 연결이 불안정해요. 잠시 뒤 다시 물어봐 주세요.');
    return { source: 'example', note: '인터넷 연결을 확인해 주세요' };
  }
  if (!r.ok || !r.body) {
    let msg = `코치와 연결하지 못했어요 (${r.status})`;
    try {
      const j = (await r.json()) as { error?: { message?: string } };
      if (j.error?.message) msg = j.error.message;
    } catch { /* 본문 없음 */ }
    onText(msg);
    return { source: 'example', note: msg };
  }
  const source = r.headers.get('X-Maco-Source') === 'claude' ? 'claude' : 'example';
  const rawNote = r.headers.get('X-Maco-Note');
  const reader = r.body.getReader();
  const dec = new TextDecoder();
  let text = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    text += dec.decode(value, { stream: true });
    onText(text);
  }
  text += dec.decode();
  onText(text);
  return { source, note: rawNote ? decodeURIComponent(rawNote) : undefined };
}
