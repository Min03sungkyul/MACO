import { MAKO_COLORS as C } from '@/styles/illustration';

/**
 * 고양이 코치 마코 (치즈태비: 주황 털·이마 M자 줄무늬·크림색 주둥이와 앞발·작은 삼각 귀·짧은 수염).
 * peek: 키캡 위쪽 가운데에 앞발을 올리고 고개만 내민 모습. 시안: docs/design/training-prototype/Coach.dc.html
 */
export function MakoPeek({ size = 40, className = '' }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 140 140" width={size} height={size} aria-hidden="true" className={className}>
      <path d="M42 70L48 44L64 58Z" fill={C.fur} stroke={C.outline} strokeWidth="4" strokeLinejoin="round" />
      <path d="M98 70L92 44L76 58Z" fill={C.fur} stroke={C.outline} strokeWidth="4" strokeLinejoin="round" />
      <path d="M48 62L50 52L57 58Z" fill={C.pink} />
      <path d="M92 62L90 52L83 58Z" fill={C.pink} />
      <path d="M30 118Q30 62 70 62Q110 62 110 118Z" fill={C.fur} stroke={C.outline} strokeWidth="4" />
      <path d="M60 68q2 7 0 12M70 66v13M80 68q-2 7 0 12" stroke={C.stripe} strokeWidth="4" strokeLinecap="round" fill="none" />
      <path d="M32 96h9M33 104h7M108 96h-9M107 104h-7" stroke={C.stripe} strokeWidth="3.5" strokeLinecap="round" />
      <ellipse cx="70" cy="104" rx="17" ry="11" fill={C.cream} />
      <ellipse cx="57" cy="90" rx="4.6" ry="5.8" fill={C.outline} />
      <ellipse cx="83" cy="90" rx="4.6" ry="5.8" fill={C.outline} />
      <circle cx="58.6" cy="88" r="1.6" fill={C.eyeLight} />
      <circle cx="84.6" cy="88" r="1.6" fill={C.eyeLight} />
      <path d="M66.5 99h7l-3.5 4z" fill={C.nose} stroke={C.nose} strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M64 106q3 3.5 6 0q3 3.5 6 0" fill="none" stroke={C.outline} strokeWidth="2.4" strokeLinecap="round" />
      <path d="M52 101h-9M52 106l-8 2M88 101h9M88 106l8 2" stroke={C.outline} strokeWidth="1.8" strokeLinecap="round" opacity="0.75" />
      <rect x="34" y="114" width="26" height="20" rx="10" fill={C.cream} stroke={C.outline} strokeWidth="4" />
      <rect x="80" y="114" width="26" height="20" rx="10" fill={C.cream} stroke={C.outline} strokeWidth="4" />
      <path d="M43 126v6M51 126v6M89 126v6M97 126v6" stroke={C.outline} strokeWidth="2" strokeLinecap="round" opacity="0.6" />
    </svg>
  );
}
