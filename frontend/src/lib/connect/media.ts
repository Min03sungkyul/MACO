'use client';

/** 사진 줄이기·영상 장면 뽑기 (브라우저에서만, AI에 보낼 크기로 줄인다) */

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => rej(new Error('사진을 열지 못했어요'));
    img.src = src;
  });
}

function toBase64(canvas: HTMLCanvasElement, quality: number) {
  return canvas.toDataURL('image/jpeg', quality).split(',')[1] ?? '';
}

/** 사진 → 긴 변 maxSide 이하 JPEG base64 (접두어 없음) */
export async function shrinkImage(file: Blob, maxSide = 1280, quality = 0.8): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const k = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k);
    c.height = Math.round(img.naturalHeight * k);
    c.getContext('2d')?.drawImage(img, 0, 0, c.width, c.height);
    return toBase64(c, quality);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** 영상 파일을 video 요소로 연다 (소리 없이, 메타데이터까지) */
export function openVideo(src: string): Promise<HTMLVideoElement> {
  return new Promise((res, rej) => {
    const v = document.createElement('video');
    v.muted = true;
    v.playsInline = true;
    v.preload = 'auto';
    v.crossOrigin = 'anonymous';
    const t = setTimeout(() => rej(new Error('영상을 열지 못했어요')), 15_000);
    v.onloadeddata = () => {
      clearTimeout(t);
      res(v);
    };
    v.onerror = () => {
      clearTimeout(t);
      rej(new Error('이 형식의 영상은 열 수 없어요'));
    };
    v.src = src;
  });
}

export function seek(v: HTMLVideoElement, t: number): Promise<void> {
  return new Promise((res) => {
    const target = Math.max(0, Math.min(t, (v.duration || 0) - 0.05));
    if (Math.abs(v.currentTime - target) < 0.01) return res();
    const done = () => {
      v.removeEventListener('seeked', done);
      res();
    };
    v.addEventListener('seeked', done);
    v.currentTime = target;
    setTimeout(done, 3000);
  });
}

/** 영상에서 장면 n장을 고르게 뽑는다 → { duration, frames(base64), times } */
export async function videoFrames(file: Blob, count = 4, maxSide = 512): Promise<{ duration: number; frames: string[]; times: number[] }> {
  const url = URL.createObjectURL(file);
  try {
    const v = await openVideo(url);
    const duration = Number.isFinite(v.duration) ? v.duration : 10;
    const k = Math.min(1, maxSide / Math.max(v.videoWidth || maxSide, v.videoHeight || maxSide));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round((v.videoWidth || maxSide) * k));
    c.height = Math.max(1, Math.round((v.videoHeight || maxSide) * k));
    const ctx = c.getContext('2d');
    const frames: string[] = [];
    const times: number[] = [];
    for (let i = 0; i < count; i++) {
      const t = (duration * (i + 0.5)) / count;
      await seek(v, t);
      ctx?.drawImage(v, 0, 0, c.width, c.height);
      frames.push(toBase64(c, 0.7));
      times.push(Number(t.toFixed(1)));
    }
    return { duration, frames, times };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** 파일 저장 (휴대폰은 공유 시트가 더 잘 동작해서 공유를 먼저 시도) */
export async function saveOrShare(blob: Blob, filename: string, preferShare = false): Promise<'shared' | 'saved'> {
  const file = new File([blob], filename, { type: blob.type });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (preferShare && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file] });
      return 'shared';
    } catch {
      // 취소하면 저장으로
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return 'saved';
}
