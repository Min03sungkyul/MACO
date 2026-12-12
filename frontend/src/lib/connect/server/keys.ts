/**
 * 외부 API 키 읽기 (서버 전용, 프로토타입 연결 경로 app/connect 에서만 쓴다. 담당: 강민국).
 * 우선순위: Vercel 환경 변수 → 요청 헤더 x-maco-k-<이름> (설정 탭에서 사장님이 넣어 이 기기에만 저장한 키).
 * 키는 응답·로그에 넣지 않는다.
 */

import { headerOf, type KeyName } from '../keyNames';

export type { KeyName };

/** 환경 변수 이름 (.env.example 에 이름만 적어 둔다) */
export const ENV_NAME: Record<KeyName, string> = {
  naverId: 'NAVER_SEARCH_CLIENT_ID',
  naverSecret: 'NAVER_SEARCH_CLIENT_SECRET',
  dataGoKr: 'DATA_GO_KR_KEY',
  anthropic: 'ANTHROPIC_API_KEY',
  gemini: 'GEMINI_API_KEY',
  geminiModel: 'GEMINI_MODEL',
  igToken: 'INSTAGRAM_TOKEN',
  igUser: 'INSTAGRAM_USER_ID',
  aiProvider: 'CONNECT_AI_PROVIDER',
  ncpMap: 'NCP_MAP_KEY_ID',
};

export function envHas(k: KeyName) {
  return !!process.env[ENV_NAME[k]]?.trim();
}

export function keyOf(req: Request, k: KeyName): string {
  const env = process.env[ENV_NAME[k]]?.trim();
  if (env) return env;
  return (req.headers.get(headerOf(k)) ?? '').trim().slice(0, 800);
}

const noStore = { 'Cache-Control': 'no-store' };

export function ok<T>(data: T, source: string, note?: string) {
  return Response.json({ data, source, ...(note ? { note } : {}) }, { headers: noStore });
}

export function fail(status: number, code: string, message: string) {
  return Response.json({ error: { code, message } }, { status, headers: noStore });
}

/** 외부 API 오류 (상태 코드와 사장님께 보여 줄 짧은 이유) */
export class ConnError extends Error {
  constructor(public status: number, public reason: string) {
    super(reason);
  }
}

/** 외부 API 오류를 사장님 말로 바꾼다 */
export function reasonOf(e: unknown): string {
  if (e instanceof ConnError) {
    if (e.status === 401 || e.status === 403) return `키가 올바르지 않거나 권한이 없어요 (${e.status})`;
    if (e.status === 429) return '호출 한도를 넘었어요. 잠시 뒤 다시 해 주세요 (429)';
    return `${e.reason} (${e.status})`;
  }
  if (e instanceof Error && e.name === 'TimeoutError') return '응답이 늦어 멈췄어요';
  return '연결하지 못했어요';
}

/** 외부 응답 본문에서 오류 문장만 짧게 뽑는다 (키·토큰이 섞이지 않게 길이를 자른다) */
export async function errorText(r: Response) {
  try {
    const j = (await r.json()) as { error?: { message?: string } | string; errorMessage?: string; message?: string; header?: { resultMsg?: string } };
    const m = typeof j.error === 'string' ? j.error : j.error?.message ?? j.errorMessage ?? j.message ?? j.header?.resultMsg ?? '';
    return String(m).slice(0, 120) || r.statusText;
  } catch {
    return r.statusText || '오류';
  }
}
