'use client';

/** 사진 게시물 자동: 사진 위에 문구를 얹은 1080×1350(인스타 세로 4:5) JPEG를 만든다 */
import { wrap } from '@/components/coach/reels/render';

export const POST_W = 1080;
export const POST_H = 1350;

function token(name: string, fallback: string) {
  const el = document.querySelector('.coach-app') ?? document.documentElement;
  return getComputedStyle(el).getPropertyValue(name).trim() || fallback;
}

export async function composePost(photoUrl: string, o: { headline: string; sub: string; store: string }): Promise<{ blob: Blob; url: string }> {
  const img = await new Promise<HTMLImageElement>((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = () => rej(new Error('사진을 열지 못했어요'));
    i.src = photoUrl;
  });
  const c = document.createElement('canvas');
  c.width = POST_W;
  c.height = POST_H;
  const ctx = c.getContext('2d')!;
  const k = Math.max(POST_W / img.naturalWidth, POST_H / img.naturalHeight);
  const w = img.naturalWidth * k;
  const h = img.naturalHeight * k;
  ctx.drawImage(img, (POST_W - w) / 2, (POST_H - h) / 2, w, h);

  // 아래쪽 어둡게 (글자가 잘 보이게)
  const g = ctx.createLinearGradient(0, POST_H * 0.45, 0, POST_H);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(0,0,0,0.72)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, POST_W, POST_H);

  const font = getComputedStyle(document.body).fontFamily || 'sans-serif';
  ctx.textBaseline = 'alphabetic';
  // 가게 이름 알약
  ctx.font = `800 38px ${font}`;
  const pillW = ctx.measureText(o.store).width + 56;
  ctx.fillStyle = token('--color-highlight', 'gold');
  ctx.beginPath();
  ctx.roundRect(60, 60, pillW, 70, 35);
  ctx.fill();
  ctx.fillStyle = token('--color-ink', 'black');
  ctx.fillText(o.store, 88, 108);

  ctx.fillStyle = 'white';
  ctx.font = `900 104px ${font}`;
  const head = wrap(ctx, o.headline, POST_W - 140, 2);
  ctx.font = `600 50px ${font}`;
  const sub = wrap(ctx, o.sub, POST_W - 140, 2);
  let y = POST_H - 90 - sub.length * 66 - head.length * 120;
  ctx.font = `900 104px ${font}`;
  head.forEach((l) => { y += 120; ctx.fillText(l, 70, y); });
  ctx.font = `600 50px ${font}`;
  y += 24;
  sub.forEach((l) => { y += 66; ctx.fillText(l, 72, y); });

  const blob = await new Promise<Blob | null>((res) => c.toBlob(res, 'image/jpeg', 0.9));
  if (!blob) throw new Error('이미지를 만들지 못했어요');
  return { blob, url: URL.createObjectURL(blob) };
}
