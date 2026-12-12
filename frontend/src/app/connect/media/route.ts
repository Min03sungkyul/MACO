import { get } from '@vercel/blob';
import { fail } from '@/lib/connect/server/keys';
import { blobOn, MEDIA_TYPES, validMediaPath } from '@/lib/connect/server/media';

/** 인스타그램이 가져갈 영상·사진 (비공개 Blob을 이 주소로 내보낸다). ?p=ig/<무작위>.mp4 */
export async function GET(req: Request) {
  const p = new URL(req.url).searchParams.get('p');
  if (!validMediaPath(p)) return fail(404, 'NOT_FOUND', '파일이 없어요');
  if (!blobOn()) return fail(503, 'NO_BLOB', '보관소가 연결되지 않았어요');
  try {
    const r = await get(p, { access: 'private', useCache: false });
    if (!r || r.statusCode !== 200 || !r.stream) return fail(404, 'NOT_FOUND', '파일이 없어요');
    const ext = p.split('.').pop() ?? 'mp4';
    return new Response(r.stream, { headers: { 'Content-Type': MEDIA_TYPES[ext] ?? 'application/octet-stream', 'Cache-Control': 'private, max-age=600' } });
  } catch {
    return fail(404, 'NOT_FOUND', '파일이 없어요');
  }
}
