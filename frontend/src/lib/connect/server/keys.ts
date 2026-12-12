/**
 * 외부 API 키 읽기 (서버 전용, 프로토타입 연결 경로 app/connect 에서만 쓴다. 담당: 강민국).
 * 우선순위: Vercel 환경 변수 → 요청 헤더 x-maco-k-<이름> (설정 탭에서 사장님이 넣어 이 기기에만 저장한 키).
 * 키는 응답·로그에 넣지 않는다.
 */

import { ENV_NAME, headerOf, type KeyName } from '../keyNames';

export type { KeyName };
export { ENV_NAME };

/** 환경 변수 이름 (.env.example 에 이름만 적어 둔다) */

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

/** 서비스별 401·403 흔한 원인 (연결 확인·오류 안내에 붙인다) */
export type Svc = 'naverSearch' | 'dataGoKr' | 'claude' | 'gemini' | 'instagram';
const AUTH_HINT: Record<Svc, string> = {
  naverSearch: '네이버 클라우드 NAVER API HUB Application의 Client ID·Secret인지, API 관리에 "NAVER 검색 > 지역"(키워드 추세는 "Data Lab > 검색어트렌드")이 있는지 확인하세요. 지도(Maps) Application 키는 여기에 쓸 수 없어요',
  dataGoKr: '활용신청이 승인된 뒤 키가 동작하기까지 1~2시간 걸릴 수 있어요. 마이페이지의 일반 인증키(Encoding 또는 Decoding)를 앞뒤 공백 없이 넣었는지 확인하세요',
  claude: 'Anthropic Console(console.anthropic.com) → API Keys의 sk-ant-api… 키인지, 지운 키가 아닌지 확인하세요. claude.ai 구독은 API 키가 아니에요',
  gemini: 'Google AI Studio 키인지, 키 제한(웹사이트·IP)을 "없음"으로 두었는지, 프로젝트에서 Generative Language API가 켜져 있는지 확인하세요',
  instagram: '토큰이 만료됐거나(60일) 권한(instagram_business_basic 등)이 빠졌을 수 있어요. 인스타로 다시 로그인하세요',
};

/** 외부 API 오류를 사장님 말로 바꾼다. 서비스가 준 이유(키 값은 들어 있지 않다)와 흔한 원인을 같이 보여 준다 */
export function reasonOf(e: unknown, svc?: Svc): string {
  if (e instanceof ConnError) {
    const why = e.reason && e.reason !== 'Unauthorized' && e.reason !== 'Forbidden' ? ` · ${e.reason}` : '';
    const auth = e.status === 401 || e.status === 403 || (e.status === 400 && /api.?key|key not valid|invalid.*key/i.test(e.reason));
    if (auth) return `키가 맞지 않거나 권한이 없어요 (${e.status}${why})${svc ? ` → ${AUTH_HINT[svc]}` : ''}`;
    if (e.status === 429) return '호출 한도를 넘었어요. 잠시 뒤 다시 해 주세요 (429)';
    return `${e.reason} (${e.status})`;
  }
  if (e instanceof Error && e.name === 'TimeoutError') return '응답이 늦어 멈췄어요';
  return '연결하지 못했어요';
}

/** 키처럼 보이는 긴 글자를 가린다 (오류 문구에 키가 섞여 오는 경우 대비) */
export function scrub(t: string) {
  return t.replace(/[A-Za-z0-9_\-]{24,}/g, '•••');
}

export async function errorText(r: Response) {
  try {
    const j = (await r.json()) as { error?: { message?: string } | string; errorMessage?: string; message?: string; header?: { resultMsg?: string } };
    const m = typeof j.error === 'string' ? j.error : j.error?.message ?? j.errorMessage ?? j.message ?? j.header?.resultMsg ?? '';
    return scrub(String(m)).slice(0, 160) || r.statusText;
  } catch {
    return r.statusText || '오류';
  }
}
