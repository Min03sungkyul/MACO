/** 하단 탭 아이콘 (Figma Tab bar: 선 아이콘, 고른 탭은 파랑 + 굵은 선. 채우지 않는다) */
type P = { on?: boolean };
const base = (on?: boolean) => ({ width: 24, height: 24, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: on ? 2.2 : 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true });

export function HomeIcon({ on }: P) {
  return <svg {...base(on)}><path d="M4 10.2 12 4l8 6.2V19a1 1 0 0 1-1 1h-4.5v-5h-5v5H5a1 1 0 0 1-1-1z" /></svg>;
}
export function CheckIcon({ on }: P) {
  return <svg {...base(on)}><circle cx="10.5" cy="10.5" r="6" /><path d="m15 15 5 5" /></svg>;
}
export function MissionIcon({ on }: P) {
  return <svg {...base(on)}><path d="M6 21V4" /><path d="M6 4.5h10.5l-2 3.75 2 3.75H6" /></svg>;
}
export function ResultIcon({ on }: P) {
  return <svg {...base(on)}><path d="M5 20v-6" /><path d="M12 20V5" /><path d="M19 20v-9" /></svg>;
}
export function CoachIcon({ on }: P) {
  return <svg {...base(on)}><path d="M12 4.5c4.7 0 8 3 8 6.8s-3.3 6.7-8 6.7c-1 0-2-.1-2.9-.4L5 19.5l1.1-3.6C4.8 14.7 4 13.1 4 11.3c0-3.8 3.3-6.8 8-6.8z" /></svg>;
}
