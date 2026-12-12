/**
 * 인스타그램에 올릴 영상·사진 잠깐 보관 (서버 전용). Vercel Blob(비공개)에 ig/<무작위>.mp4|webm|jpg 로 올리고,
 * 인스타그램은 app/connect/media 주소로 가져간다. 이름이 무작위라 주소를 모르면 찾을 수 없다.
 */
export const blobOn = () => !!(process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN);

export const MEDIA_TYPES: Record<string, string> = { mp4: 'video/mp4', webm: 'video/webm', jpg: 'image/jpeg' };

export function validMediaPath(p: unknown): p is string {
  return typeof p === 'string' && /^ig\/[a-z0-9-]{16,64}\.(mp4|webm|jpg)$/.test(p);
}
