import { testClaude, testGemini } from '@/lib/connect/server/ai';
import { igMe } from '@/lib/connect/server/instagram';
import { envHas, fail, keyOf, ok, reasonOf, type Svc } from '@/lib/connect/server/keys';
import { blobOn } from '@/lib/connect/server/media';
import { localSearch } from '@/lib/connect/server/naver';
import { radarAround } from '@/lib/connect/server/radar';
import type { ConnId, ServerStatus } from '@/lib/connect/types';

/** GET: Vercel 환경 변수에 어떤 키가 있는지 (값은 돌려주지 않는다) + 지도 키 ID(공개용) */
export async function GET() {
  const env: Record<ConnId, boolean> = {
    naverMap: !!process.env.NCP_MAP_KEY_ID,
    naverSearch: envHas('naverId') && envHas('naverSecret'),
    dataGoKr: envHas('dataGoKr'),
    claude: envHas('anthropic'),
    gemini: envHas('gemini'),
    instagram: envHas('igToken'),
    blob: blobOn(),
  };
  const data: ServerStatus = {
    env,
    mapKeyId: process.env.NCP_MAP_KEY_ID?.trim() ?? '',
    instaLogin: !!(process.env.INSTAGRAM_APP_ID && process.env.INSTAGRAM_APP_SECRET),
    aiDefault: env.claude ? 'claude' : env.gemini ? 'gemini' : '',
  };
  return ok(data, 'api');
}

/** POST { id }: 연결 하나를 실제로 불러 본다 (설정 탭 [연결 확인]) */
export async function POST(req: Request) {
  let id: ConnId;
  try {
    id = ((await req.json()) as { id: ConnId }).id;
  } catch {
    return fail(400, 'BAD_REQUEST', '요청을 읽지 못했어요');
  }
  try {
    switch (id) {
      case 'naverSearch': {
        const a = keyOf(req, 'naverId');
        const b = keyOf(req, 'naverSecret');
        if (!a || !b) return ok({ ok: false, message: '키가 없어요' }, 'api');
        const r = await localSearch('범계역 카페', a, b);
        return ok({ ok: true, message: `검색 결과 ${r.length}곳을 받았어요` }, 'api');
      }
      case 'dataGoKr': {
        const k = keyOf(req, 'dataGoKr');
        if (!k) return ok({ ok: false, message: '키가 없어요' }, 'api');
        const r = await radarAround(k, 37.3899, 126.9516, 100, '카페', '');
        return ok({ ok: true, message: `반경 100m 상가 ${r.total}곳을 받았어요` }, 'api');
      }
      case 'claude': {
        const k = keyOf(req, 'anthropic');
        if (!k) return ok({ ok: false, message: '키가 없어요' }, 'api');
        return ok({ ok: true, message: `${await testClaude(k)} 사용 가능` }, 'api');
      }
      case 'gemini': {
        const k = keyOf(req, 'gemini');
        if (!k) return ok({ ok: false, message: '키가 없어요' }, 'api');
        return ok({ ok: true, message: `${await testGemini(k, keyOf(req, 'geminiModel'))} 사용 가능` }, 'api');
      }
      case 'instagram': {
        const t = keyOf(req, 'igToken');
        if (!t) return ok({ ok: false, message: '연결되지 않았어요' }, 'api');
        const me = await igMe(t);
        return ok({ ok: true, message: `@${me.username} · 팔로워 ${me.followers.toLocaleString()}명` }, 'api');
      }
      case 'blob':
        return ok({ ok: blobOn(), message: blobOn() ? 'Vercel Blob 연결됨 (QR 동기화·인스타 바로 올리기)' : 'Vercel Blob이 없어요. QR은 서버 메모리, 인스타는 저장·공유로 올려요' }, 'api');
      default:
        return fail(400, 'BAD_ID', '알 수 없는 연결이에요');
    }
  } catch (e) {
    return ok({ ok: false, message: reasonOf(e, id === 'naverMap' || id === 'blob' ? undefined : (id as Svc)) }, 'api');
  }
}
