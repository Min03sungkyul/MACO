/* eslint-disable */
// @ts-nocheck
'use client';
// 자동 변환: docs/design/training-prototype/Alley.dc.html (scripts 없이 한 번 옮김). 시안을 고치면 이 파일도 같이 고친다.
import { Fragment } from 'react';
import { css, useDc } from './dc';
import { AlleyDefaults, AlleyLogic } from './Alley.logic';


export function Alley(props: Record<string, unknown>) {
  const inst = useDc(AlleyLogic, props, AlleyDefaults);
  const { alt, c, s, lit, flashClass, signFill, makoT, arm } = inst.renderVals();
  return (
    <>
<div style={css("width: 100%; height: 100%; min-height: 40px")}>
<svg viewBox="0 0 160 96" width="100%" height="100%" role="img" aria-label={alt} style={css("display: block; overflow: visible; font-family: Pretendard, sans-serif")}>
{/* 바닥과 벽 */}
<rect x="0" y="6" width="160" height="86" rx="10" fill={c.wall} />
<path d="M0 30h160M0 54h160M30 6v24M90 6v24M60 30v24M120 30v24M30 54v38M90 54v38" stroke={c.line} strokeWidth="1.2" />
<rect x="0" y="86" width="160" height="8" rx="4" fill={c.ground} />
{/* 장면별 배경 */}
{(s.open) ? (<>
<rect x="94" y="20" width="48" height="68" rx="3" fill={c.wood} />
<rect x="100" y="26" width="36" height="22" rx="2" fill={c.glass} />
<circle cx="134" cy="58" r="2" fill={c.ink} />
<path d="M106 32 118 24 130 32" fill="none" stroke={c.ink} strokeWidth="1.2" />
{(lit) ? (<><rect className={flashClass} x="98" y="26" width="40" height="22" rx="8" fill="#ffcf7a" opacity="0.7" /></>) : null}
<rect x="102" y="31" width="32" height="13" rx="2" fill={signFill} stroke={c.ink} strokeWidth="1.2" />
<text x="118" y="40.5" textAnchor="middle" fontSize="8" fontWeight="800" fill={c.ink}>OPEN</text>
<rect x="14" y="70" width="16" height="16" rx="2" fill={c.pot} />
<path d="M22 70q-8-14 0-22q8 8 0 22z" fill={c.leaf} />
</>) : null}
{(s.hours) ? (<>
<rect x="78" y="16" width="70" height="50" rx="4" fill={c.board} stroke={c.wood} strokeWidth="3" />
<text x="113" y="30" textAnchor="middle" fontSize="7.5" fontWeight="800" fill="#f3e4d1">영업시간</text>
<text x="113" y="43" textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#f3e4d1">10:00–21:00</text>
<text x="113" y="56" textAnchor="middle" fontSize="7.5" fontWeight="800" fill="#d98d62">월요일 휴무</text>
</>) : null}
{(s.photo) ? (<>
<rect x="78" y="12" width="72" height="56" rx="3" fill={c.glass} stroke={c.wood} strokeWidth="4" />
<path d="M114 12v56" stroke={c.wood} strokeWidth="3" />
<rect x="74" y="68" width="80" height="5" rx="2" fill={c.wood} />
</>) : null}
{(s.intro) ? (<>
<path d="M98 88 108 22h30l10 66" fill="none" stroke={c.wood} strokeWidth="3" />
<rect x="104" y="26" width="38" height="46" rx="3" fill={c.board} />
<text x="123" y="38" textAnchor="middle" fontSize="6.5" fontWeight="800" fill="#f3e4d1">한 줄 소개</text>
<path d="M110 48h26M110 56h20M110 64h23" stroke="#f3e4d1" strokeWidth="1.6" strokeLinecap="round" opacity="0.8" />
</>) : null}
{(s.poster) ? (<>
<rect x="66" y="12" width="88" height="62" rx="3" fill={c.glass} stroke={c.wood} strokeWidth="4" />
<rect x="106" y="20" width="34" height="44" rx="2" fill="#d98d62" />
<text x="123" y="32" textAnchor="middle" fontSize="8" fontWeight="800" fill="#ffffff">NEW</text>
<path d="M113 52h20l-3-10h-14z" fill="#fff3e2" />
<circle cx="117" cy="42" r="2.4" fill="#7e3354" /><circle cx="123" cy="41" r="2.4" fill="#7e3354" /><circle cx="129" cy="42" r="2.4" fill="#7e3354" />
<rect x="103" y="18" width="8" height="4" rx="1" fill="#f3e4d1" opacity="0.9" transform="rotate(-20 107 20)" />
</>) : null}
{(s.ads) ? (<>
<rect x="118" y="30" width="4" height="58" fill={c.wood} />
<path d="M96 22h40l10 9-10 9H96z" fill="#d98d62" stroke={c.ink} strokeWidth="1.2" />
<text x="118" y="34.5" textAnchor="middle" fontSize="7.5" fontWeight="800" fill="#ffffff">여기예요</text>
<circle cx="140" cy="62" r="7" fill="none" stroke={c.ink} strokeWidth="1.4" opacity="0.6" />
<circle cx="140" cy="62" r="2.5" fill={c.ink} opacity="0.6" />
</>) : null}
{(s.numbers) ? (<>
<rect x="84" y="14" width="66" height="54" rx="4" fill={c.paper} stroke={c.wood} strokeWidth="3" />
<path d="M92 60h50" stroke={c.ink} strokeWidth="1.4" />
<rect x="96" y="44" width="9" height="16" fill="#b9b9be" />
<rect x="110" y="36" width="9" height="24" fill="#b9b9be" />
<rect x="124" y="24" width="9" height="36" fill="#d98d62" />
<path d="M98 40 114 32 128 20" fill="none" stroke="#7f70c2" strokeWidth="1.8" strokeLinecap="round" />
</>) : null}
{/* 마코 (작은 치즈태비 고양이 코치: 주황 털·이마 줄무늬·크림 주둥이·작은 삼각 귀·몸에 붙은 꼬리·앞치마) */}
<g transform={makoT}>
<ellipse cx="0" cy="0" rx="13" ry="2.5" fill="#000000" opacity="0.15" />
<path d="M10-2Q18-2 18-10Q18-15 14-14" fill="none" stroke="#3a2a20" strokeWidth="3.6" strokeLinecap="round" />
<path d="M10-2Q18-2 18-10Q18-15 14-14" fill="none" stroke="#eea04f" strokeWidth="1.8" strokeLinecap="round" />
<path d="M-12-1Q-13-24 0-24Q13-24 12-1Z" fill="#eea04f" stroke="#3a2a20" strokeWidth="1.8" />
<path d="M-8-15H8V-3Q8-1 6-1H-6Q-8-1-8-3Z" fill="#2b2d33" />
<path d="M-4-9h8" stroke="#e0905c" strokeWidth="1.2" strokeDasharray="1.6 1.6" />
<path d="M-12-38L-10-48L-3-42Z" fill="#eea04f" stroke="#3a2a20" strokeWidth="1.8" strokeLinejoin="round" />
<path d="M12-38L10-48L3-42Z" fill="#eea04f" stroke="#3a2a20" strokeWidth="1.8" strokeLinejoin="round" />
<ellipse cx="0" cy="-32" rx="13.5" ry="11.5" fill="#eea04f" stroke="#3a2a20" strokeWidth="1.8" />
<path d="M-3-42v3M0-43.5v4M3-42v3" stroke="#c26c28" strokeWidth="1.5" strokeLinecap="round" />
<ellipse cx="0" cy="-27.5" rx="5.5" ry="3.8" fill="#fbe9cc" />
<circle cx="-4.5" cy="-33" r="1.5" fill="#3a2a20" />
<circle cx="4.5" cy="-33" r="1.5" fill="#3a2a20" />
<path d="M-1.5-29.5h3l-1.5 1.6z" fill="#e8796a" />
<path d="M-6-27h-4M6-27h4" stroke="#3a2a20" strokeWidth="0.8" strokeLinecap="round" opacity="0.7" />
</g>
{/* 팔과 손에 든 것 */}
<path d={arm} fill="none" stroke="#3a2a20" strokeWidth="5" strokeLinecap="round" />
<path d={arm} fill="none" stroke="#eea04f" strokeWidth="2.6" strokeLinecap="round" />
{(s.hours) ? (<><rect x="76" y="44" width="7" height="3" rx="1" fill="#ffffff" transform="rotate(-30 79 45)" /></>) : null}
{(s.photo) ? (<>
<ellipse cx="86" cy="48" rx="12" ry="3.5" fill="#fbf8f3" stroke="#2b2d33" strokeWidth="1.2" />
<path d="M79 46h14l-2-6h-10z" fill="#e9c99e" />
<circle cx="83" cy="39" r="2" fill="#7e3354" /><circle cx="89" cy="39" r="2" fill="#7e3354" />
<path d="M70 32v-5h5M102 32v-5h-5M70 54v5h5M102 54v5h-5" fill="none" stroke="#d98d62" strokeWidth="1.8" strokeLinecap="round" />
</>) : null}
{(s.intro) ? (<><rect x="101" y="50" width="7" height="3" rx="1" fill="#ffffff" transform="rotate(-30 104 51)" /></>) : null}
{(s.ads) ? (<><rect x="66" y="40" width="14" height="18" rx="1.5" fill={c.paper} stroke="#2b2d33" strokeWidth="1.2" transform="rotate(-10 73 49)" /><path d="M69 46h8M69 50h6" stroke="#d98d62" strokeWidth="1.4" transform="rotate(-10 73 49)" /></>) : null}
{(s.numbers) ? (<><path d="M74 54 126 26" stroke={c.wood} strokeWidth="1.8" strokeLinecap="round" /></>) : null}
{/* 리뷰 장면: 카운터는 마코 앞 */}
{(s.review) ? (<>
<rect x="0" y="62" width="160" height="26" rx="3" fill={c.wood} />
<rect x="0" y="60" width="160" height="5" rx="2" fill={c.woodTop} />
<rect x="80" y="46" width="34" height="18" rx="2" fill={c.paper} stroke="#2b2d33" strokeWidth="1.2" transform="rotate(-6 97 55)" />
<text x="96" y="54" textAnchor="middle" fontSize="6.5" fill="#d98d62" transform="rotate(-6 97 55)">★★★★</text>
<path d="M86 58h18" stroke="#2b2d33" strokeWidth="1" opacity="0.6" transform="rotate(-6 97 55)" />
<path d="M118 30h30v16h-18l-6 5v-5h-6z" fill={c.paper} stroke="#2b2d33" strokeWidth="1.2" />
<path d="M123 36h20M123 41h14" stroke="#7f70c2" strokeWidth="1.6" strokeLinecap="round" />
<path d="M66 58l10-8" stroke="#2b2d33" strokeWidth="2" strokeLinecap="round" />
</>) : null}
</svg>
</div>
</>
  );
}
