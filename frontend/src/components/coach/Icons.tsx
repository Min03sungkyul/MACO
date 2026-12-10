/** 하단 탭 아이콘 (선 굵기 1.8, currentColor). 피그마 아이콘을 받으면 바꾼다 */
type P = { on?: boolean };
const base = { width: 24, height: 24, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true };

export function HomeIcon({ on }: P) {
  return <svg {...base}><path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z" fill={on ? 'currentColor' : 'none'} /></svg>;
}
export function CheckIcon({ on }: P) {
  return <svg {...base}><circle cx="11" cy="11" r="6.5" fill={on ? 'currentColor' : 'none'} /><path d="m16 16 4 4" />{!on && <path d="M8 11h1.5l1-2 1.5 4 1-2H14" />}</svg>;
}
export function MissionIcon({ on }: P) {
  return <svg {...base}><path d="M6 21V4" /><path d="M6 4h11l-2 4 2 4H6" fill={on ? 'currentColor' : 'none'} /></svg>;
}
export function ResultIcon({ on }: P) {
  return <svg {...base}><rect x="4" y="12" width="3.5" height="8" rx="1" fill={on ? 'currentColor' : 'none'} /><rect x="10.25" y="7" width="3.5" height="13" rx="1" fill={on ? 'currentColor' : 'none'} /><rect x="16.5" y="4" width="3.5" height="16" rx="1" fill={on ? 'currentColor' : 'none'} /></svg>;
}
export function CoachIcon({ on }: P) {
  return <svg {...base}><path d="M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-7l-4 3.5V16H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z" fill={on ? 'currentColor' : 'none'} />{!on && <path d="M9 10.5h.01M12 10.5h.01M15 10.5h.01" strokeWidth={2.6} />}</svg>;
}
