/** MACO 워드마크 (SVG, currentColor). 파란 바탕에는 text-bg로 흰색 */
export function MacoLogo({ className = 'h-8' }: { className?: string }) {
  const a = 0.66; // C가 열린 각도 (라디안)
  return (
    <svg viewBox="170 195 1610 400" className={className} role="img" aria-label="MACO">
      <defs>
        <clipPath id="maco-a"><rect x="0" y="0" width="2000" height="573" /></clipPath>
      </defs>
      <g fill="none" stroke="currentColor" strokeWidth="84" strokeLinejoin="round">
        <polyline points="232,573 232,258 398,445 565,258 565,573" />
        <polyline clipPath="url(#maco-a)" points="655,600 822,258 989,600" />
        <path d={`M ${1198 + 144 * Math.cos(-a)} ${393 + 144 * Math.sin(-a)} A 144 144 0 1 0 ${1198 + 144 * Math.cos(a)} ${393 + 144 * Math.sin(a)}`} />
        <circle cx="1558" cy="393" r="145" />
      </g>
    </svg>
  );
}
