/**
 * 코치 앱 아이콘. 색은 currentColor라 Tailwind 토큰 클래스로 칠한다.
 * - 선 아이콘 모양: Lucide (https://lucide.dev, ISC License, Copyright (c) Lucide Icons and Contributors)
 * - 브랜드 로고(public/brand): 인스타그램·네이버·카카오는 Simple Icons(CC0)의 공식 로고 모양 + 각 회사 브랜드 색,
 *   Google G는 devicon(MIT). 서비스 연결·로그인 버튼에서 그 서비스를 가리킬 때만 쓴다 (각 회사 브랜드 가이드).
 */
import type { ReactNode } from 'react';

export type IconName =
  | 'check' | 'mission' | 'result' | 'home' | 'reels' | 'post' | 'news' | 'event' | 'fix' | 'coach'
  | 'review' | 'pin' | 'camera' | 'clock' | 'fire' | 'users' | 'trend' | 'won' | 'store' | 'done'
  | 'chevron' | 'send' | 'close' | 'insta' | 'naver' | 'spark' | 'shield' | 'book' | 'dict' | 'map' | 'gift' | 'qr' | 'eye' | 'bookmark' | 'share';

/** 로고 파일로 그리는 브랜드 (선 아이콘 대신 실제 로고) */
export type Brand = 'insta' | 'naver';
export const BRAND_SRC: Record<Brand | 'kakao' | 'google', { src: string; label: string }> = {
  insta: { src: '/brand/instagram.svg', label: '인스타그램' },
  naver: { src: '/brand/naver.svg', label: '네이버' },
  kakao: { src: '/brand/kakao.svg', label: '카카오' },
  google: { src: '/brand/google.svg', label: 'Google' },
};
const isBrand = (n: IconName): n is Brand => n === 'insta' || n === 'naver';

/** 브랜드 로고 (앱 아이콘 모양). className으로 크기를 준다 */
export function BrandLogo({ name, className = 'size-6' }: { name: keyof typeof BRAND_SRC; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={BRAND_SRC[name].src} alt="" aria-hidden="true" className={`shrink-0 ${className}`} />;
}

/**
 * 큰 그림 자리용 3D 이미지 (public/img/3d). Microsoft Fluent Emoji 3D (MIT License, Copyright (c) Microsoft Corporation).
 * 작은 아이콘·탭바는 선 아이콘(Icon)을 쓰고, 카드·빈 상태·코치 얼굴처럼 크게 보이는 자리에만 쓴다.
 */
export type PicName =
  | 'coach' | 'reels' | 'post' | 'news' | 'event' | 'fix' | 'pin' | 'cafe' | 'seedling' | 'tree' | 'trophy' | 'cake'
  | 'check' | 'mission' | 'result' | 'phone' | 'calendar' | 'done' | 'idea' | 'memo' | 'gift' | 'shield' | 'books' | 'map';

export function Pic({ name, className = 'size-10' }: { name: PicName; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/img/3d/${name}.png`} alt="" aria-hidden="true" draggable={false} className={`shrink-0 object-contain select-none ${className}`} />;
}

const P: Record<Exclude<IconName, Brand>, ReactNode> = {
  check: <><rect width="8" height="4" x="8" y="2" rx="1" ry="1" /><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" /><path d="m9 14 2 2 4-4" /></>,
  mission: <path d="M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.333 2q2 0 3.067-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.528" />,
  result: <><path d="M3 3v16a2 2 0 0 0 2 2h16" /><path d="M18 17V9" /><path d="M13 17V5" /><path d="M8 17v-3" /></>,
  home: <><path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8" /><path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /></>,
  reels: <><path d="m12.296 3.464 3.02 3.956" /><path d="M20.2 6 3 11l-.9-2.4c-.3-1.1.3-2.2 1.3-2.5l13.5-4c1.1-.3 2.2.3 2.5 1.3z" /><path d="M3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><path d="m6.18 5.276 3.1 3.899" /></>,
  post: <><rect width="18" height="18" x="3" y="3" rx="2" ry="2" /><circle cx="9" cy="9" r="2" /><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" /></>,
  news: <><path d="M11 6a13 13 0 0 0 8.4-2.8A1 1 0 0 1 21 4v12a1 1 0 0 1-1.6.8A13 13 0 0 0 11 14H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z" /><path d="M6 14a12 12 0 0 0 2.4 7.2 2 2 0 0 0 3.2-2.4A8 8 0 0 1 10 14" /><path d="M8 6v8" /></>,
  event: <><path d="M10 2.015a3 3 0 0 1 .836 3.216" /><path d="M14.53 8.849c0-.798.37-1.596 1.755-1.596 1.126 0 1.855-.515 1.855-1.684C18.153 2.948 20.6 2 22 2" /><path d="M15 2h.01" /><path d="M21 16h.01" /><path d="M22 11.764a3 3 0 0 0-4.246.247" /><path d="M22 7h.01" /><path d="M3.828 15.828 8.13 20.13" /><path d="m5.46 11.462 7.001 7" /><path d="M6 3h.01" /><path d="M6.591 8.465a1 1 0 0 1 1.585-.249l7.595 7.454a1 1 0 0 1-.341 1.646l-12.134 4.68A1 1 0 0 1 2 20.713L6.54 8.579z" /></>,
  fix: <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.106-3.105c.32-.322.863-.22.983.218a6 6 0 0 1-8.259 7.057l-7.91 7.91a1 1 0 0 1-2.999-3l7.91-7.91a6 6 0 0 1 7.057-8.259c.438.12.54.662.219.984z" />,
  coach: <><path d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719" /><path d="M8 12h.01" /><path d="M12 12h.01" /><path d="M16 12h.01" /></>,
  review: <path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.12 2.12 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.12 2.12 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.12 2.12 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.12 2.12 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.12 2.12 0 0 0 1.597-1.16z" />,
  pin: <><path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0" /><circle cx="12" cy="10" r="3" /></>,
  camera: <><path d="M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z" /><circle cx="12" cy="13" r="3" /></>,
  clock: <><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></>,
  fire: <path d="M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4" />,
  users: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><path d="M16 3.128a4 4 0 0 1 0 7.744" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><circle cx="9" cy="7" r="4" /></>,
  trend: <><path d="M16 7h6v6" /><path d="m22 7-8.5 8.5-5-5L2 17" /></>,
  won: <><rect width="20" height="12" x="2" y="6" rx="2" /><circle cx="12" cy="12" r="2" /><path d="M6 12h.01M18 12h.01" /></>,
  store: <><path d="M15 21v-5a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v5" /><path d="M17.774 10.31a1.12 1.12 0 0 0-1.549 0 2.5 2.5 0 0 1-3.451 0 1.12 1.12 0 0 0-1.548 0 2.5 2.5 0 0 1-3.452 0 1.12 1.12 0 0 0-1.549 0 2.5 2.5 0 0 1-3.77-3.248l2.889-4.184A2 2 0 0 1 7 2h10a2 2 0 0 1 1.653.873l2.895 4.192a2.5 2.5 0 0 1-3.774 3.244" /><path d="M4 10.95V19a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8.05" /></>,
  done: <><circle cx="12" cy="12" r="10" /><path d="m16 9-5.5 5.5L8 12" /></>,
  chevron: <path d="m9 18 6-6-6-6" />,
  send: <><path d="M22 12H6" /><path d="M3.1 5.43a1 1 0 0 1 1.28-1.35l17 7a1 1 0 0 1 0 1.84l-17 7a1 1 0 0 1-1.28-1.35l2.5-5.28a3 3 0 0 0 0-2.58z" /></>,
  close: <><path d="M18 6 6 18" /><path d="m6 6 12 12" /></>,
  spark: <><path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z" /><path d="M20 2v4" /><path d="M22 4h-4" /><circle cx="4" cy="20" r="2" /></>,
  shield: <><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" /><path d="M12 8v4" /><path d="M12 16h.01" /></>,
  book: <><path d="M12 5v16" /><path d="M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z" /></>,
  dict: <><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20" /><path d="m8 13 4-7 4 7" /><path d="M9.1 11h5.7" /></>,
  map: <><path d="M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z" /><path d="M15 5.764v15" /><path d="M9 3.236v15" /></>,
  gift: <><path d="M12 7v14" /><path d="M20 11v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8" /><path d="M7.5 7a1 1 0 0 1 0-5A4.8 8 0 0 1 12 7a4.8 8 0 0 1 4.5-5 1 1 0 0 1 0 5" /><rect x="3" y="7" width="18" height="4" rx="1" /></>,
  qr: <><rect width="5" height="5" x="3" y="3" rx="1" /><rect width="5" height="5" x="16" y="3" rx="1" /><rect width="5" height="5" x="3" y="16" rx="1" /><path d="M21 16h-3a2 2 0 0 0-2 2v3" /><path d="M21 21v.01" /><path d="M12 7v3a2 2 0 0 1-2 2H7" /><path d="M3 12h.01" /><path d="M12 3h.01" /><path d="M12 16v.01" /><path d="M16 12h1" /><path d="M21 12v.01" /><path d="M12 21v-1" /></>,
  eye: <><path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" /><circle cx="12" cy="12" r="3" /></>,
  bookmark: <path d="M17 3a2 2 0 0 1 2 2v15a1 1 0 0 1-1.496.868l-4.512-2.578a2 2 0 0 0-1.984 0l-4.512 2.578A1 1 0 0 1 5 20V5a2 2 0 0 1 2-2z" />,
  share: <><path d="M12 2v13" /><path d="m16 6-4-4-4 4" /><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" /></>,
};

export function Icon({ name, className = 'size-6', strokeWidth = 2 }: { name: IconName; className?: string; strokeWidth?: number }) {
  if (isBrand(name)) return <BrandLogo name={name} className={className} />;
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      {P[name]}
    </svg>
  );
}

export type BadgeTone = 'accent' | 'good' | 'insta' | 'highlight' | 'deep' | 'soft' | 'accent-soft' | 'good-soft' | 'bad-soft';
const TONE: Record<BadgeTone, string> = {
  accent: 'bg-accent text-bg',
  good: 'bg-good text-bg',
  insta: 'bg-insta text-bg',
  highlight: 'bg-highlight text-ink',
  deep: 'bg-deep text-bg',
  soft: 'bg-soft text-ink',
  'accent-soft': 'bg-accent-soft text-accent',
  'good-soft': 'bg-good-soft text-good',
  'bad-soft': 'bg-bad-soft text-bad',
};

/** 색 바탕 둥근 네모 안의 아이콘 (목록·카드 머리) */
export function IconBadge({ name, tone = 'accent-soft', size = 'md' }: { name: IconName; tone?: BadgeTone; size?: 'sm' | 'md' | 'lg' }) {
  const box = { sm: 'size-8 rounded-[10px]', md: 'size-11 rounded-[14px]', lg: 'size-14 rounded-[18px]' }[size];
  // 인스타·네이버는 색 상자 대신 실제 로고(앱 아이콘)를 그대로 보여 준다
  if (isBrand(name)) return <BrandLogo name={name} className={box.split(' ')[0]} />;
  const ic = { sm: 'size-[18px]', md: 'size-6', lg: 'size-8' }[size];
  return (
    <span className={`flex shrink-0 items-center justify-center ${box} ${TONE[tone]}`}>
      <Icon name={name} className={ic} />
    </span>
  );
}

/** 콘텐츠 종류 → 아이콘·색 (미션·결과·홈에서 같이 쓴다) */
export const KIND_ICON: Record<'reels' | 'post' | 'news' | 'event' | 'fix', { icon: IconName; tone: BadgeTone; where: 'insta' | 'naver' | 'store' }> = {
  reels: { icon: 'reels', tone: 'insta', where: 'insta' },
  post: { icon: 'post', tone: 'insta', where: 'insta' },
  news: { icon: 'news', tone: 'good', where: 'naver' },
  event: { icon: 'event', tone: 'highlight', where: 'store' },
  fix: { icon: 'fix', tone: 'accent', where: 'naver' },
};

/** 점수 고리 (0~100) */
export function ScoreRing({ value, size = 112, label, sub }: { value: number; size?: number; label?: string; sub?: string }) {
  const r = 42;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, value));
  return (
    <span className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx="50" cy="50" r={r} fill="none" stroke="currentColor" strokeWidth="10" className="text-soft" />
        <circle cx="50" cy="50" r={r} fill="none" stroke="currentColor" strokeWidth="10" strokeLinecap="round" className="text-accent transition-[stroke-dasharray] duration-700"
          strokeDasharray={`${(v / 100) * c} ${c}`} />
      </svg>
      <span className="relative flex flex-col items-center leading-none">
        <span className="font-display text-[30px] tabular-nums">{label ?? Math.round(v)}</span>
        {sub && <span className="mt-1 text-[11px] font-bold text-sub">{sub}</span>}
      </span>
    </span>
  );
}

/** 가로 막대 (0~1) */
export function Bar({ value, tone = 'accent' }: { value: number; tone?: 'accent' | 'good' | 'insta' | 'highlight' }) {
  const bg = { accent: 'bg-accent', good: 'bg-good', insta: 'bg-insta', highlight: 'bg-highlight' }[tone];
  return (
    <span className="block h-2 overflow-hidden rounded-full bg-soft">
      <span className={`block h-full rounded-full ${bg} transition-[width] duration-700`} style={{ width: `${Math.max(4, Math.min(100, value * 100))}%` }} />
    </span>
  );
}
