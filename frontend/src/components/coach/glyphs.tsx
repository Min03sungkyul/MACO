/**
 * 코치 앱 아이콘 (SVG, 24×24 선 아이콘). 색은 currentColor라 Tailwind 토큰 클래스로 칠한다.
 * 인스타그램·네이버 플레이스는 알아보기 쉬운 간단한 모양이다 (공식 로고 파일이 아님).
 */
import type { ReactNode } from 'react';

export type IconName =
  | 'check' | 'mission' | 'result' | 'home' | 'reels' | 'post' | 'news' | 'event' | 'fix' | 'coach'
  | 'review' | 'pin' | 'camera' | 'clock' | 'fire' | 'users' | 'trend' | 'won' | 'store' | 'done'
  | 'chevron' | 'send' | 'close' | 'insta' | 'naver' | 'spark' | 'shield' | 'book' | 'dict' | 'map' | 'gift' | 'qr' | 'eye' | 'bookmark' | 'share';

const P: Record<IconName, ReactNode> = {
  check: <><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /><path d="m8.5 11 1.8 1.8 3.2-3.6" /></>,
  mission: <><path d="M5 21V4" /><path d="M5 4h11l-2 4 2 4H5" /></>,
  result: <><path d="M4 20h16" /><path d="M7 16v-5" /><path d="M12 16V7" /><path d="M17 16v-8" /></>,
  home: <><path d="M4 11 12 4l8 7" /><path d="M6 10v10h12V10" /></>,
  reels: <><rect x="3" y="4" width="18" height="16" rx="4" /><path d="M3 9h18" /><path d="m8 4 2.5 5M13.5 4 16 9" /><path d="m10.5 12.5 4 2.5-4 2.5z" /></>,
  post: <><rect x="3" y="4" width="18" height="16" rx="3" /><circle cx="9" cy="10" r="2" /><path d="m21 16-5-5-9 9" /></>,
  news: <><path d="M4 10v4h3l6 4V6L7 10H4Z" /><path d="M16.5 9a4 4 0 0 1 0 6" /><path d="M19 6.5a7.5 7.5 0 0 1 0 11" /></>,
  event: <><rect x="3.5" y="5" width="17" height="15" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" /><path d="m12 12.5.9 1.9 2.1.3-1.5 1.4.4 2.1-1.9-1-1.9 1 .4-2.1-1.5-1.4 2.1-.3z" /></>,
  fix: <><path d="M14.5 5.5a4 4 0 0 0-5 5L4 16v4h4l5.5-5.5a4 4 0 0 0 5-5l-2.5 2.5-2.5-.5-.5-2.5z" /></>,
  coach: <><path d="M5 18.5V7a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3H8.5Z" /><path d="M9 9.5h.01M12 9.5h.01M15 9.5h.01" /></>,
  review: <><path d="m12 3.5 2.6 5.3 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.7 1-5.8-4.3-4.1 5.9-.8z" /></>,
  pin: <><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z" /><circle cx="12" cy="9.5" r="2.5" /></>,
  camera: <><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></>,
  clock: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>,
  fire: <><path d="M12 21c-3.9 0-6.5-2.6-6.5-6.2 0-3.4 2.6-5.3 3.6-8.8 2 1.2 3 3 3.2 4.8 1-.8 1.6-2 1.7-3.3 2.4 1.9 4.5 4.6 4.5 7.6 0 3.4-2.7 5.9-6.5 5.9Z" /></>,
  users: <><circle cx="9" cy="8.5" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0" /><path d="M16 5.5a3.5 3.5 0 0 1 0 6.5M18.5 14.5A6.5 6.5 0 0 1 21.5 20" /></>,
  trend: <><path d="m3 17 6-6 4 4 8-8" /><path d="M15 7h6v6" /></>,
  won: <><path d="m4 6 3 12 5-10 5 10 3-12" /><path d="M3 11h18" /></>,
  store: <><path d="M4 9.5 5.5 4h13L20 9.5" /><path d="M4 9.5a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0" /><path d="M5.5 12v8h13v-8" /><path d="M10 20v-4.5h4V20" /></>,
  done: <><circle cx="12" cy="12" r="8.5" /><path d="m8 12.3 2.6 2.6L16.2 9.3" /></>,
  chevron: <path d="m9 5 7 7-7 7" />,
  send: <><path d="M4 12 20 4l-5 16-3.5-6.5z" /><path d="M11.5 13.5 20 4" /></>,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  insta: <><rect x="3.5" y="3.5" width="17" height="17" rx="5" /><circle cx="12" cy="12" r="4" /><path d="M17 7h.01" /></>,
  naver: <path d="M6.5 5h4l3.2 5.2V5h3.8v14h-4l-3.2-5.2V19H6.5z" fill="currentColor" stroke="none" />,
  spark: <><path d="M12 3c.8 4.4 2.6 6.2 7 7-4.4.8-6.2 2.6-7 7-.8-4.4-2.6-6.2-7-7 4.4-.8 6.2-2.6 7-7Z" /><path d="M19 15.5c.3 1.6.9 2.2 2.5 2.5-1.6.3-2.2.9-2.5 2.5-.3-1.6-.9-2.2-2.5-2.5 1.6-.3 2.2-.9 2.5-2.5Z" /></>,
  shield: <><path d="M12 3 19.5 6v5.5c0 4.6-3.2 8.3-7.5 9.5-4.3-1.2-7.5-4.9-7.5-9.5V6Z" /><path d="M12 8v4.5M12 15.5h.01" /></>,
  book: <><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z" /><path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20v3H6.5" /></>,
  dict: <><rect x="4" y="3" width="16" height="18" rx="2.5" /><path d="M8.5 15 11 8.5h1L14.5 15M9.4 12.8h4.2" /></>,
  map: <><path d="m3.5 6.5 5.5-2 6 2 5.5-2v13l-5.5 2-6-2-5.5 2z" /><path d="M9 4.5v13M15 6.5v13" /></>,
  gift: <><rect x="4" y="9" width="16" height="11" rx="2" /><path d="M3 9h18M12 9v11" /><path d="M12 9c-1-3-5.5-4.5-5.5-1.5S12 9 12 9s5.5.5 5.5-1.5S13 6 12 9Z" /></>,
  qr: <><rect x="4" y="4" width="6" height="6" rx="1" /><rect x="14" y="4" width="6" height="6" rx="1" /><rect x="4" y="14" width="6" height="6" rx="1" /><path d="M14 14h2.5v2.5H14zM17.5 17.5H20V20h-2.5zM14 19h1M19 14h1" /></>,
  eye: <><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" /><circle cx="12" cy="12" r="3" /></>,
  bookmark: <path d="M6.5 4h11v16l-5.5-4-5.5 4z" />,
  share: <><path d="M12 15V4M7.5 8.5 12 4l4.5 4.5" /><path d="M5 13v6h14v-6" /></>,
};

export function Icon({ name, className = 'size-6', strokeWidth = 2 }: { name: IconName; className?: string; strokeWidth?: number }) {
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
