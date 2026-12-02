/* eslint-disable */
// @ts-nocheck
'use client';
// 자동 변환: docs/design/training-prototype/Backdrop.dc.html (scripts 없이 한 번 옮김). 시안을 고치면 이 파일도 같이 고친다.
import { Fragment } from 'react';
import { css, useDc } from './dc';
import { BackdropDefaults, BackdropLogic } from './Backdrop.logic';


export function Backdrop(props: Record<string, unknown>) {
  const inst = useDc(BackdropLogic, props, BackdropDefaults);
  const { sil, sil2, signLine, windowFill, p, glowOrSil, cat, armPath } = inst.renderVals();
  return (
    <>
<div style={css("width: 100%; height: 100%; min-height: 60px")}>
<svg viewBox="0 0 250 230" width="100%" height="100%" aria-hidden="true" style={css("display: block; overflow: visible")}>
{/* 가게 건물 */}
<rect x="18" y="52" width="214" height="190" rx="6" fill={sil} />
<rect x="58" y="16" width="134" height="28" rx="6" fill={sil2} stroke={signLine} strokeWidth="2.5" />
<path d="M10 52h230v14q-11.5 14-23 0q-11.5 14-23 0q-11.5 14-23 0q-11.5 14-23 0q-11.5 14-23 0q-11.5 14-23 0q-11.5 14-23 0q-11.5 14-23 0q-11.5 14-23 0q-11.5 14-23 0Z" fill={sil2} />
<rect x="36" y="96" width="100" height="78" rx="4" fill={windowFill} />
<path d="M86 96v78M36 135h100" stroke={sil} strokeWidth="4" />
<rect x="156" y="106" width="56" height="136" rx="4" fill={sil2} />
<circle cx="202" cy="176" r="3" fill={sil} />
{/* 섹션별 소품 */}
{(p.s1) ? (<>
<path d="M168 118l16-10 16 10" fill="none" stroke={sil} strokeWidth="2.5" />
<rect x="166" y="118" width="36" height="18" rx="3" fill={glowOrSil} />
<path d="M4 242V120" stroke={sil2} strokeWidth="6" />
<path d="M4 124c-11 0-17-8-17-16a17 17 0 0 1 34 0c0 8-6 16-17 16Z" fill={sil2} />
</>) : null}
{(p.s2) ? (<>
<path d="M110 242l14-48 14 48M124 194v48" stroke={sil2} strokeWidth="4" />
<rect x="108" y="176" width="32" height="20" rx="4" fill={sil2} />
<ellipse cx="60" cy="160" rx="20" ry="5" fill={sil} />
</>) : null}
{(p.s3) ? (<>
<rect x="0" y="196" width="150" height="46" rx="4" fill={sil2} />
<path d="M24 196v-16h40v16" fill={sil2} />
<path d="M118 150h44v28h-26l-10 9v-9h-8z" fill={sil2} />
</>) : null}
{(p.s4) ? (<>
<path d="M96 242l16-74h40l16 74" fill="none" stroke={sil2} strokeWidth="5" />
<rect x="106" y="174" width="52" height="44" rx="3" fill={sil2} />
</>) : null}
{(p.s5) ? (<>
<rect x="70" y="104" width="38" height="50" rx="2" fill={glowOrSil} />
<path d="M14 74l10 12 10-12 10 12 10-12 10 12 10-12 10 12 10-12 10 12 10-12 10 12 10-12" fill="none" stroke={sil2} strokeWidth="3" />
</>) : null}
{(p.s6) ? (<>
<path d="M30 242V150" stroke={sil2} strokeWidth="6" />
<path d="M0 132h56l12 11-12 11H0z" fill={sil2} />
</>) : null}
{(p.s7) ? (<>
<rect x="96" y="160" width="60" height="50" rx="3" fill={sil2} />
<path d="M106 202v-12M120 202v-20M134 202v-30M148 202v-38" stroke={sil} strokeWidth="6" />
</>) : null}
{/* 마코 실루엣 */}
<g transform="translate(212 242) scale(1.55)">
<path d="M-12-1Q-13-24 0-24Q13-24 12-1Z" fill={cat} />
<path d="M-11-37Q-14-50-8-50Q-4-49-2-42Z" fill={cat} />
<path d="M11-37Q14-50 8-50Q4-49 2-42Z" fill={cat} />
<ellipse cx="0" cy="-32" rx="13.5" ry="11.5" fill={cat} />
<path d="M-8-15H8V-3Q8-1 6-1H-6Q-8-1-8-3Z" fill={sil} opacity="0.55" />
<path d="M-3-42v3M0-43v3.5M3-42v3" stroke={sil} strokeWidth="1.4" strokeLinecap="round" opacity="0.6" />
<path d={armPath} fill="none" stroke={cat} strokeWidth="5" strokeLinecap="round" />
</g>
</svg>
</div>
</>
  );
}
