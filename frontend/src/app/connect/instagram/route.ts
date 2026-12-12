import { EXAMPLE_INSTA, EXAMPLE_MEDIA } from '@/lib/connect/examples';
import { igCreate, igMe, igMedia, igPublish, igStatus } from '@/lib/connect/server/instagram';
import { fail, keyOf, ok, reasonOf } from '@/lib/connect/server/keys';
import { validMediaPath } from '@/lib/connect/server/media';

export const maxDuration = 30;

/** GET ?what=me|media : 계정 숫자(팔로워 등) 또는 최근 게시물 반응. 토큰이 없으면 예시 */
export async function GET(req: Request) {
  const what = new URL(req.url).searchParams.get('what') === 'media' ? 'media' : 'me';
  const token = keyOf(req, 'igToken');
  if (!token) return ok(what === 'me' ? EXAMPLE_INSTA : EXAMPLE_MEDIA, 'example', '인스타그램이 연결되지 않아 참고 숫자예요. 설정 탭에서 연결하세요.');
  try {
    return ok(what === 'me' ? await igMe(token) : await igMedia(token), 'api');
  } catch (e) {
    return ok(what === 'me' ? EXAMPLE_INSTA : EXAMPLE_MEDIA, 'example', reasonOf(e, 'instagram'));
  }
}

/**
 * POST 게시 (3단계, 동영상 처리 시간 때문에 화면이 나눠 부른다):
 * - { action: 'create', kind: 'reels'|'image', path, caption } → { containerId }
 * - { action: 'status', containerId } → { code: FINISHED|IN_PROGRESS|ERROR|EXPIRED, detail }
 * - { action: 'publish', containerId } → { id, permalink }
 */
export async function POST(req: Request) {
  const token = keyOf(req, 'igToken');
  if (!token) return fail(401, 'NO_INSTAGRAM', '인스타그램이 연결되지 않았어요. 설정 탭에서 연결해 주세요');
  let b: { action?: string; kind?: string; path?: string; caption?: string; containerId?: string };
  try {
    b = (await req.json()) as typeof b;
  } catch {
    return fail(400, 'BAD_REQUEST', '요청을 읽지 못했어요');
  }
  try {
    let userId = keyOf(req, 'igUser');
    if (!userId) userId = (await igMe(token)).userId;
    if (b.action === 'create') {
      if (!validMediaPath(b.path)) return fail(400, 'BAD_PATH', '올릴 파일이 없어요');
      const origin = new URL(req.url).origin;
      const url = `${origin}/connect/media?p=${encodeURIComponent(b.path)}`;
      const containerId = await igCreate(token, userId, b.kind === 'image' ? 'image' : 'reels', url, String(b.caption ?? '').slice(0, 2200));
      return ok({ containerId }, 'api');
    }
    if (!b.containerId || !/^\d{5,40}$/.test(b.containerId)) return fail(400, 'BAD_CONTAINER', '게시 준비 번호가 올바르지 않아요');
    if (b.action === 'status') return ok(await igStatus(token, b.containerId), 'api');
    if (b.action === 'publish') return ok(await igPublish(token, userId, b.containerId), 'api');
    return fail(400, 'BAD_ACTION', '알 수 없는 작업이에요');
  } catch (e) {
    return fail(502, 'INSTAGRAM_ERROR', reasonOf(e, 'instagram'));
  }
}
