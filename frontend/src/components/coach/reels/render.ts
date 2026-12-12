'use client';

/**
 * 릴스 자동 편집 (브라우저에서만). AI가 만든 편집 계획(장면 순서·구간·자막·첫 문구·끝 장면)대로
 * 영상·사진을 720×1280 세로 화면에 이어 붙이고, 자막·진행 막대·끝 장면을 얹어 녹화한다.
 * 영상의 원래 소리는 그대로 넣는다 (브라우저가 막으면 소리 없이). mp4를 먼저, 안 되면 webm.
 */
import type { ReelsPlan } from '@/lib/connect/types';

export type Clip = { kind: 'video' | 'image'; url: string; name: string; duration: number; thumb: string };
export type RenderResult = { blob: Blob; mime: string; duration: number; url: string };

export const REEL_W = 720;
export const REEL_H = 1280;
export const END_SEC = 2.5;
const FPS = 30;

const MIMES = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];

export function pickMime() {
  if (typeof MediaRecorder === 'undefined') return '';
  return MIMES.find((m) => MediaRecorder.isTypeSupported(m)) ?? '';
}

/** 화면 토큰 색을 읽는다 (캔버스는 CSS 변수를 바로 못 쓴다) */
function token(name: string, fallback: string) {
  const el = document.querySelector('.coach-app') ?? document.documentElement;
  const v = getComputedStyle(el).getPropertyValue(name).trim();
  return v || fallback;
}

function fontFamily() {
  return getComputedStyle(document.body).fontFamily || 'sans-serif';
}

/** 한국어 줄바꿈: 글자 폭을 재서 maxW 안에서 자른다 (공백 우선) */
export function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number, maxLines = 3): string[] {
  const words = text.split(/(\s+)/);
  const lines: string[] = [];
  let cur = '';
  const push = (t: string) => {
    for (const ch of t) {
      if (ctx.measureText(cur + ch).width > maxW && cur) {
        lines.push(cur.trimEnd());
        cur = ch.trimStart();
      } else cur += ch;
    }
  };
  for (const w of words) {
    if (ctx.measureText(cur + w).width <= maxW) cur += w;
    else if (ctx.measureText(w).width > maxW) push(w);
    else {
      lines.push(cur.trimEnd());
      cur = w.trimStart();
    }
  }
  if (cur.trim()) lines.push(cur.trim());
  return lines.slice(0, maxLines);
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** 원본을 세로 화면에 꽉 차게 (가운데 자르기), zoom 으로 천천히 다가가기 */
function drawCover(ctx: CanvasRenderingContext2D, src: CanvasImageSource, sw: number, sh: number, zoom = 1) {
  if (!sw || !sh) return;
  const k = Math.max(REEL_W / sw, REEL_H / sh) * zoom;
  const w = sw * k;
  const h = sh * k;
  ctx.drawImage(src, (REEL_W - w) / 2, (REEL_H - h) / 2, w, h);
}

type Colors = { accent: string; highlight: string; ink: string; bg: string };

function drawOverlay(ctx: CanvasRenderingContext2D, c: Colors, font: string, o: { progress: number; subtitle: string; hook?: string; hookAlpha: number }) {
  // 진행 막대
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(0, 0, REEL_W, 8);
  ctx.fillStyle = c.highlight;
  ctx.fillRect(0, 0, REEL_W * Math.min(1, o.progress), 8);

  // 첫 장면 큰 문구
  if (o.hook && o.hookAlpha > 0) {
    ctx.save();
    ctx.globalAlpha = o.hookAlpha;
    ctx.font = `900 72px ${font}`;
    const lines = wrap(ctx, o.hook, REEL_W - 120, 2);
    const lh = 88;
    const boxH = lines.length * lh + 40;
    const y0 = 220;
    ctx.fillStyle = c.highlight;
    roundRect(ctx, 50, y0, REEL_W - 100, boxH, 28);
    ctx.fill();
    ctx.fillStyle = c.ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    lines.forEach((l, i) => ctx.fillText(l, REEL_W / 2, y0 + 20 + lh / 2 + i * lh));
    ctx.restore();
  }

  // 자막
  if (o.subtitle) {
    ctx.save();
    ctx.font = `800 46px ${font}`;
    const lines = wrap(ctx, o.subtitle, REEL_W - 140, 2);
    const lh = 60;
    const boxH = lines.length * lh + 32;
    const y0 = REEL_H - 300 - boxH;
    ctx.fillStyle = 'rgba(0,0,0,0.58)';
    roundRect(ctx, 50, y0, REEL_W - 100, boxH, 22);
    ctx.fill();
    ctx.fillStyle = 'white';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    lines.forEach((l, i) => ctx.fillText(l, REEL_W / 2, y0 + 16 + lh / 2 + i * lh));
    ctx.restore();
  }
}

function drawEnd(ctx: CanvasRenderingContext2D, c: Colors, font: string, plan: ReelsPlan, t: number) {
  ctx.fillStyle = c.ink;
  ctx.fillRect(0, 0, REEL_W, REEL_H);
  const a = Math.min(1, t / 0.4);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = c.highlight;
  ctx.font = `900 84px ${font}`;
  wrap(ctx, plan.endLine1, REEL_W - 120, 2).forEach((l, i) => ctx.fillText(l, REEL_W / 2, 520 + i * 100));
  ctx.fillStyle = 'white';
  ctx.font = `700 44px ${font}`;
  wrap(ctx, plan.endLine2, REEL_W - 140, 2).forEach((l, i) => ctx.fillText(l, REEL_W / 2, 720 + i * 58));
  ctx.font = `600 32px ${font}`;
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillText('예약·문의는 프로필 링크에서', REEL_W / 2, 900);
  ctx.restore();
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => rej(new Error('사진을 열지 못했어요'));
    img.src = url;
  });
}

function loadVideo(url: string, withSound: boolean): Promise<HTMLVideoElement> {
  return new Promise((res, rej) => {
    const v = document.createElement('video');
    v.playsInline = true;
    v.preload = 'auto';
    v.muted = !withSound;
    v.src = url;
    const t = setTimeout(() => rej(new Error('영상을 열지 못했어요')), 20_000);
    v.oncanplay = () => { clearTimeout(t); res(v); };
    v.onerror = () => { clearTimeout(t); rej(new Error('이 형식의 영상은 열 수 없어요')); };
    v.load();
  });
}

function seek(v: HTMLVideoElement, t: number) {
  return new Promise<void>((res) => {
    const target = Math.max(0, Math.min(t, (v.duration || 0) - 0.1));
    if (Math.abs(v.currentTime - target) < 0.05) return res();
    const done = () => { v.removeEventListener('seeked', done); res(); };
    v.addEventListener('seeked', done);
    v.currentTime = target;
    setTimeout(done, 2500);
  });
}

/** 한 프레임 기다리기 (화면이 숨겨지면 rAF가 멈추므로 타이머로) */
function nextFrame() {
  return new Promise<void>((res) => {
    if (document.hidden) setTimeout(res, 1000 / FPS);
    else requestAnimationFrame(() => res());
  });
}

/** 계획을 클립에 맞게 다듬는다 (없는 클립·넘치는 구간 정리) */
export function sanitizePlan(plan: ReelsPlan, clips: Clip[], length: number): ReelsPlan {
  const body = Math.max(3, length - END_SEC);
  const scenes: ReelsPlan['scenes'] = [];
  let total = 0;
  for (const sc of plan.scenes) {
    if (total >= body - 0.3) break;
    const clip = clips[Math.max(0, Math.min(clips.length - 1, Math.round(sc.clip)))];
    if (!clip) continue;
    const dur = Math.max(1, Math.min(sc.duration || 2, body - total, clip.duration));
    const start = Math.max(0, Math.min(sc.start || 0, Math.max(0, clip.duration - dur)));
    scenes.push({ clip: clips.indexOf(clip), start, duration: dur, subtitle: sc.subtitle ?? '' });
    total += dur;
  }
  // 모자라면 첫 클립부터 돌아가며 채운다
  let i = 0;
  while (total < body - 0.3 && i < 20) {
    const ci = i % clips.length;
    const clip = clips[ci];
    const dur = Math.min(3, body - total, clip.duration);
    scenes.push({ clip: ci, start: 0, duration: dur, subtitle: plan.scenes[i % Math.max(1, plan.scenes.length)]?.subtitle ?? '' });
    total += dur;
    i++;
  }
  return { ...plan, scenes };
}

export async function renderReel(opts: {
  plan: ReelsPlan;
  clips: Clip[];
  sound: boolean;
  onProgress: (p: number) => void;
  signal?: AbortSignal;
}): Promise<RenderResult> {
  const { plan, clips, onProgress, signal } = opts;
  const mime = pickMime();
  if (!mime) throw new Error('이 브라우저는 영상 만들기를 지원하지 않아요. 크롬이나 사파리 최신 버전에서 열어 주세요');
  const canvas = document.createElement('canvas');
  canvas.width = REEL_W;
  canvas.height = REEL_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('화면을 그릴 수 없어요');
  const colors: Colors = { accent: token('--color-accent', 'royalblue'), highlight: token('--color-highlight', 'gold'), ink: token('--color-ink', 'black'), bg: token('--color-bg', 'white') };
  const font = fontFamily();

  // 소리: 영상 소리를 녹화 스트림으로만 보낸다 (스피커로는 안 나감)
  const hasVideo = clips.some((c) => c.kind === 'video');
  let ac: AudioContext | null = null;
  let dest: MediaStreamAudioDestinationNode | null = null;
  if (opts.sound && hasVideo && typeof AudioContext !== 'undefined') {
    try {
      ac = new AudioContext();
      await ac.resume();
      dest = ac.createMediaStreamDestination();
    } catch {
      ac = null;
      dest = null;
    }
  }

  const els = await Promise.all(clips.map(async (c) => (c.kind === 'video' ? loadVideo(c.url, !!dest) : loadImage(c.url))));
  if (ac && dest) {
    els.forEach((el) => {
      if (el instanceof HTMLVideoElement) {
        try {
          ac!.createMediaElementSource(el).connect(dest!);
        } catch {
          el.muted = true;
        }
      }
    });
  }

  const stream = canvas.captureStream(FPS);
  dest?.stream.getAudioTracks().forEach((t) => stream.addTrack(t));
  const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 4_000_000 });
  const chunks: Blob[] = [];
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const stopped = new Promise<void>((res) => (rec.onstop = () => res()));

  const total = plan.scenes.reduce((n, s) => n + s.duration, 0) + END_SEC;
  // 첫 장면을 먼저 그려 둔다 (녹화 첫 프레임이 비지 않게)
  ctx.fillStyle = colors.ink;
  ctx.fillRect(0, 0, REEL_W, REEL_H);
  rec.start(250);
  const t0 = performance.now();
  let elapsedBase = 0;

  try {
    for (let si = 0; si < plan.scenes.length; si++) {
      const sc = plan.scenes[si];
      const el = els[sc.clip];
      if (el instanceof HTMLVideoElement) {
        await seek(el, sc.start);
        try {
          await el.play();
        } catch {
          el.muted = true;
          await el.play().catch(() => undefined);
        }
      }
      const sceneStart = performance.now();
      for (;;) {
        if (signal?.aborted) throw new DOMException('멈췄어요', 'AbortError');
        const t = (performance.now() - sceneStart) / 1000;
        if (t >= sc.duration) break;
        if (el instanceof HTMLVideoElement) drawCover(ctx, el, el.videoWidth, el.videoHeight, 1.02);
        else drawCover(ctx, el, el.naturalWidth, el.naturalHeight, 1 + 0.08 * (t / sc.duration));
        const hookAlpha = si === 0 ? Math.max(0, Math.min(1, t / 0.25, (Math.min(sc.duration, 2.6) - t) / 0.4)) : 0;
        drawOverlay(ctx, colors, font, { progress: (elapsedBase + t) / total, subtitle: si === 0 && t < 2.2 ? '' : sc.subtitle, hook: si === 0 ? plan.hook : undefined, hookAlpha });
        onProgress((elapsedBase + t) / total);
        await nextFrame();
      }
      if (el instanceof HTMLVideoElement) el.pause();
      elapsedBase += sc.duration;
    }
    const endStart = performance.now();
    for (;;) {
      if (signal?.aborted) throw new DOMException('멈췄어요', 'AbortError');
      const t = (performance.now() - endStart) / 1000;
      if (t >= END_SEC) break;
      drawEnd(ctx, colors, font, plan, t);
      onProgress((elapsedBase + t) / total);
      await nextFrame();
    }
  } finally {
    if (rec.state !== 'inactive') rec.stop();
    await stopped;
    stream.getTracks().forEach((t) => t.stop());
    els.forEach((el) => {
      if (el instanceof HTMLVideoElement) {
        el.pause();
        el.removeAttribute('src');
        el.load();
      }
    });
    await ac?.close().catch(() => undefined);
  }
  onProgress(1);
  const blob = new Blob(chunks, { type: mime.split(';')[0] });
  return { blob, mime, duration: (performance.now() - t0) / 1000, url: URL.createObjectURL(blob) };
}

/** 사진 없이 해 보기: 장면 사진 3장을 그려 만든다 (안양 카페 사진 자리) */
export async function exampleClips(): Promise<Clip[]> {
  const colors: Colors = { accent: token('--color-accent', 'royalblue'), highlight: token('--color-highlight', 'gold'), ink: token('--color-ink', 'black'), bg: token('--color-bg', 'white') };
  const font = fontFamily();
  const scenes: [string, string, string][] = [
    ['🍞', '갓 나온 빵', colors.highlight],
    ['🎂', '크리스마스 케이크', colors.accent],
    ['☕', '매장 안', colors.ink],
  ];
  const out: Clip[] = [];
  for (const [i, [emoji, label, bg]] of scenes.entries()) {
    const c = document.createElement('canvas');
    c.width = 720;
    c.height = 960;
    const x = c.getContext('2d')!;
    x.fillStyle = bg;
    x.fillRect(0, 0, c.width, c.height);
    x.fillStyle = 'rgba(255,255,255,0.18)';
    for (let i = 0; i < 6; i++) {
      x.beginPath();
      x.arc(120 + i * 110, 160 + (i % 2) * 520, 90, 0, Math.PI * 2);
      x.fill();
    }
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.font = `220px ${font}`;
    x.fillText(emoji, 360, 430);
    x.font = `800 56px ${font}`;
    x.fillStyle = 'white';
    x.fillText(`장면 ${i + 1} · ${label}`, 360, 700);
    const blob = await new Promise<Blob | null>((res) => c.toBlob(res, 'image/jpeg', 0.85));
    if (!blob) continue;
    const url = URL.createObjectURL(blob);
    out.push({ kind: 'image', url, name: label, duration: 5, thumb: url });
  }
  return out;
}
