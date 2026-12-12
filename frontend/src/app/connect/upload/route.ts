import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import { fail } from '@/lib/connect/server/keys';
import { blobOn, MEDIA_TYPES, validMediaPath } from '@/lib/connect/server/media';

/**
 * 화면에서 Vercel Blob으로 바로 올리기 (Vercel 함수 본문 한도 4.5MB를 넘는 영상용).
 * 올릴 수 있는 파일: ig/<무작위>.mp4|webm|jpg, 100MB 이하, 하루 뒤 지움.
 */
export async function POST(req: Request) {
  if (!blobOn()) return fail(503, 'NO_BLOB', 'Vercel Blob이 연결되지 않아 바로 올리기를 할 수 없어요. 저장·공유로 올려 주세요');
  try {
    const body = (await req.json()) as HandleUploadBody;
    const r = await handleUpload({
      request: req,
      body,
      onBeforeGenerateToken: async (pathname) => {
        if (!validMediaPath(pathname)) throw new Error('올릴 수 없는 파일 이름이에요');
        return { allowedContentTypes: Object.values(MEDIA_TYPES), maximumSizeInBytes: 100 * 1024 * 1024, addRandomSuffix: false, ttlDays: 1 };
      },
    });
    return Response.json(r);
  } catch (e) {
    return fail(400, 'UPLOAD_ERROR', (e as Error).message.slice(0, 120));
  }
}
