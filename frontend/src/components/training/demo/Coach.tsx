/* eslint-disable */
// @ts-nocheck
'use client';
// 자동 변환: docs/design/training-prototype/Coach.dc.html (scripts 없이 한 번 옮김). 시안을 고치면 이 파일도 같이 고친다.
import { Fragment } from 'react';
import { css, useDc } from './dc';
import { CoachDefaults, CoachLogic } from './Coach.logic';


export function Coach(props: Record<string, unknown>) {
  const inst = useDc(CoachLogic, props, CoachDefaults);
  const { alt, peek, full, bodyClass, cheer, earsClass, eyesRound, eyesHappy, mouthSmile, mouthOpen, mouthO, pawsDown, memoHold, hint, stamp, tool } = inst.renderVals();
  return (
    <>
<div style={css("width: 100%; height: 100%; min-width: 36px; min-height: 36px; display: flex; align-items: flex-end; justify-content: center")}>
<svg viewBox="0 0 140 140" width="100%" height="100%" role="img" aria-label={alt} style={css("display: block; overflow: visible")}>
{/* 고양이 코치 마코: 치즈태비(주황 털 + 이마 M자 줄무늬), 크림색 주둥이·앞발, 작은 삼각 귀, 짧은 수염, 몸에 붙여 말린 가는 꼬리, 앞치마 */}
{(peek) ? (<>
<g className="mc-peek">
<path d="M42 70L48 44L64 58Z" fill="#eea04f" stroke="#3a2a20" strokeWidth="4" strokeLinejoin="round" />
<path d="M98 70L92 44L76 58Z" fill="#eea04f" stroke="#3a2a20" strokeWidth="4" strokeLinejoin="round" />
<path d="M48 62L50 52L57 58Z" fill="#f3a395" />
<path d="M92 62L90 52L83 58Z" fill="#f3a395" />
<path d="M30 118Q30 62 70 62Q110 62 110 118Z" fill="#eea04f" stroke="#3a2a20" strokeWidth="4" />
<path d="M60 68q2 7 0 12M70 66v13M80 68q-2 7 0 12" stroke="#c26c28" strokeWidth="4" strokeLinecap="round" fill="none" />
<path d="M32 96h9M33 104h7M108 96h-9M107 104h-7" stroke="#c26c28" strokeWidth="3.5" strokeLinecap="round" />
<ellipse cx="70" cy="104" rx="17" ry="11" fill="#fbe9cc" />
<ellipse cx="57" cy="90" rx="4.6" ry="5.8" fill="#3a2a20" />
<ellipse cx="83" cy="90" rx="4.6" ry="5.8" fill="#3a2a20" />
<circle cx="58.6" cy="88" r="1.6" fill="#ffffff" />
<circle cx="84.6" cy="88" r="1.6" fill="#ffffff" />
<path d="M66.5 99h7l-3.5 4z" fill="#e8796a" stroke="#e8796a" strokeWidth="1.5" strokeLinejoin="round" />
<path d="M64 106q3 3.5 6 0q3 3.5 6 0" fill="none" stroke="#3a2a20" strokeWidth="2.4" strokeLinecap="round" />
<path d="M52 101h-9M52 106l-8 2M88 101h9M88 106l8 2" stroke="#3a2a20" strokeWidth="1.8" strokeLinecap="round" opacity="0.75" />
{/* 키캡 모서리에 걸친 앞발 */}
<rect x="34" y="114" width="26" height="20" rx="10" fill="#fbe9cc" stroke="#3a2a20" strokeWidth="4" />
<rect x="80" y="114" width="26" height="20" rx="10" fill="#fbe9cc" stroke="#3a2a20" strokeWidth="4" />
<path d="M43 126v6M51 126v6M89 126v6M97 126v6" stroke="#3a2a20" strokeWidth="2" strokeLinecap="round" opacity="0.6" />
</g>
</>) : null}
{(full) ? (<>
<g className={bodyClass}>
<ellipse cx="66" cy="134" rx="36" ry="4" fill="#000000" opacity="0.12" />
{(cheer) ? (<>
<path d="M12 30l3 6 6 3-6 3-3 6-3-6-6-3 6-3z" fill="#ff6b1a" />
<path d="M124 18l2 4 4 2-4 2-2 4-2-4-4-2 4-2z" fill="#ff6b1a" />
<circle cx="22" cy="62" r="2.5" fill="#a594ff" />
<circle cx="128" cy="52" r="2.5" fill="#a594ff" />
</>) : null}
{/* 꼬리: 몸 옆에 붙여 말린 가는 꼬리 */}
<path d="M94 126Q114 128 114 110Q114 98 105 99" fill="none" stroke="#3a2a20" strokeWidth="8" strokeLinecap="round" />
<path d="M94 126Q114 128 114 110Q114 98 105 99" fill="none" stroke="#eea04f" strokeWidth="4" strokeLinecap="round" />
<path d="M111 116l4-1M112 108l4 1" stroke="#c26c28" strokeWidth="2" strokeLinecap="round" />
{/* 몸 */}
<path d="M66 62C92 62 100 80 100 100V112Q100 128 86 128H46Q32 128 32 112V100C32 80 40 62 66 62Z" fill="#eea04f" stroke="#3a2a20" strokeWidth="3.5" />
<ellipse cx="66" cy="96" rx="18" ry="14" fill="#fbe9cc" />
{/* 앞치마 */}
<path d="M44 98H88V116Q88 122 82 122H50Q44 122 44 116Z" fill="#2b2d33" />
<path d="M48 98Q66 90 84 98" fill="none" stroke="#2b2d33" strokeWidth="2.5" />
<path d="M56 108h20" stroke="#ff6b1a" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="3 3" />
{/* 작은 삼각 귀 */}
<g className={earsClass}>
<path d="M36 38L42 14L58 28Z" fill="#eea04f" stroke="#3a2a20" strokeWidth="3.5" strokeLinejoin="round" />
<path d="M96 38L90 14L74 28Z" fill="#eea04f" stroke="#3a2a20" strokeWidth="3.5" strokeLinejoin="round" />
<path d="M42 30L44 21L51 27Z" fill="#f3a395" />
<path d="M90 30L88 21L81 27Z" fill="#f3a395" />
</g>
{/* 머리 */}
<ellipse cx="66" cy="50" rx="35" ry="29" fill="#eea04f" stroke="#3a2a20" strokeWidth="3.5" />
{/* 이마 M자 줄무늬 · 볼 줄무늬 */}
<path d="M57 24q2 6 0 10M66 22v12M75 24q-2 6 0 10" stroke="#c26c28" strokeWidth="3.2" strokeLinecap="round" fill="none" />
<path d="M32 46h7M33 52h6M100 46h-7M99 52h-6" stroke="#c26c28" strokeWidth="3" strokeLinecap="round" />
{/* 크림색 주둥이 */}
<ellipse cx="66" cy="61" rx="14" ry="9.5" fill="#fbe9cc" />
<circle cx="44" cy="58" r="4.5" fill="#f3a395" opacity="0.7" />
<circle cx="88" cy="58" r="4.5" fill="#f3a395" opacity="0.7" />
{/* 눈 */}
{(eyesRound) ? (<>
<ellipse cx="53" cy="47" rx="4.2" ry="5.4" fill="#3a2a20" />
<ellipse cx="79" cy="47" rx="4.2" ry="5.4" fill="#3a2a20" />
<circle cx="54.6" cy="45" r="1.4" fill="#ffffff" />
<circle cx="80.6" cy="45" r="1.4" fill="#ffffff" />
</>) : null}
{(eyesHappy) ? (<>
<path d="M48 48q5-6 10 0M74 48q5-6 10 0" fill="none" stroke="#3a2a20" strokeWidth="3" strokeLinecap="round" />
</>) : null}
{/* 코·입·짧은 수염 */}
<path d="M63 56h6l-3 3.5z" fill="#e8796a" stroke="#e8796a" strokeWidth="1.5" strokeLinejoin="round" />
{(mouthSmile) ? (<>
<path d="M60 62q3 4 6 0q3 4 6 0" fill="none" stroke="#3a2a20" strokeWidth="2.4" strokeLinecap="round" />
</>) : null}
{(mouthOpen) ? (<>
<path d="M59 62q7 11 14 0z" fill="#3a2a20" />
</>) : null}
{(mouthO) ? (<>
<ellipse cx="66" cy="64.5" rx="2.6" ry="3" fill="#3a2a20" />
</>) : null}
<path d="M52 59h-9M52 63l-8 2M80 59h9M80 63l8 2" stroke="#3a2a20" strokeWidth="1.8" strokeLinecap="round" opacity="0.75" />
{/* 앞발 (크림색) */}
{(pawsDown) ? (<>
<ellipse cx="52" cy="98" rx="8" ry="6" fill="#fbe9cc" stroke="#3a2a20" strokeWidth="3" />
</>) : null}
{(cheer) ? (<>
<path d="M34 84Q18 70 22 52" fill="none" stroke="#3a2a20" strokeWidth="10" strokeLinecap="round" />
<path d="M34 84Q18 70 22 52" fill="none" stroke="#eea04f" strokeWidth="5" strokeLinecap="round" />
<circle cx="22" cy="51" r="5" fill="#fbe9cc" stroke="#3a2a20" strokeWidth="2.5" />
</>) : null}
{/* 오른발 + 메모지 / 도장 / 도구 */}
{(memoHold) ? (<>
<g transform="translate(104 98) rotate(10)">
<rect x="-11" y="-15" width="22" height="28" rx="3" fill="#ffffff" stroke="#2b2d33" strokeWidth="2.5" />
<rect x="-5" y="-18" width="10" height="5" rx="1.5" fill="#ff6b1a" />
<path d="M-5-5h10M-5 0h10M-5 5h6" stroke="#2b2d33" strokeWidth="2" strokeLinecap="round" />
</g>
<ellipse cx="92" cy="102" rx="8" ry="6" fill="#fbe9cc" stroke="#3a2a20" strokeWidth="3" />
</>) : null}
{(hint) ? (<>
<g className="mc-hint">
<path d="M94 92Q110 82 116 70" fill="none" stroke="#3a2a20" strokeWidth="10" strokeLinecap="round" />
<path d="M94 92Q110 82 116 70" fill="none" stroke="#eea04f" strokeWidth="5" strokeLinecap="round" />
<g transform="translate(122 56) rotate(-8)">
<rect x="-15" y="-19" width="30" height="36" rx="3" fill="#ffffff" stroke="#2b2d33" strokeWidth="2.5" />
<rect x="-6" y="-22" width="12" height="6" rx="1.5" fill="#ff6b1a" />
<path d="M0-9v10" stroke="#ff6b1a" strokeWidth="3.5" strokeLinecap="round" />
<circle cx="0" cy="8" r="2.2" fill="#ff6b1a" />
</g>
</g>
</>) : null}
{(stamp) ? (<>
<g className="mc-stamp-mark">
<circle cx="112" cy="122" r="15" fill="#ff6b1a" opacity="0.18" />
<circle cx="112" cy="122" r="12" fill="none" stroke="#ff6b1a" strokeWidth="3" />
<path d="m106 122 4 4 8-8" fill="none" stroke="#ff6b1a" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
</g>
<g className="mc-stamp-paw">
<path d="M94 94Q108 92 112 104" fill="none" stroke="#3a2a20" strokeWidth="10" strokeLinecap="round" />
<path d="M94 94Q108 92 112 104" fill="none" stroke="#eea04f" strokeWidth="5" strokeLinecap="round" />
<ellipse cx="112" cy="106" rx="8" ry="6" fill="#fbe9cc" stroke="#3a2a20" strokeWidth="3" />
</g>
</>) : null}
{(cheer) ? (<>
<path d="M98 84Q114 70 112 52" fill="none" stroke="#3a2a20" strokeWidth="10" strokeLinecap="round" />
<path d="M98 84Q114 70 112 52" fill="none" stroke="#eea04f" strokeWidth="5" strokeLinecap="round" />
<g transform="translate(114 34) rotate(-10)">
{(tool.memo) ? (<><rect x="-12" y="-16" width="24" height="30" rx="3" fill="#ffffff" stroke="#2b2d33" strokeWidth="2.5" /><path d="M-6-4h12M-6 2h12M-6 8h7" stroke="#2b2d33" strokeWidth="2" strokeLinecap="round" /></>) : null}
{(tool.pin) ? (<><path d="M0 16C0 16-14 3-14-6A14 14 0 0 1 14-6C14 3 0 16 0 16Z" fill="#ff6b1a" stroke="#2b2d33" strokeWidth="2.5" /><circle cx="0" cy="-6" r="5" fill="#ffffff" stroke="#2b2d33" strokeWidth="2" /></>) : null}
{(tool.camera) ? (<><path d="M-17-8h8l3-5h12l3 5h8v20h-34Z" fill="#ffffff" stroke="#2b2d33" strokeWidth="2.5" strokeLinejoin="round" /><circle cx="0" cy="2" r="7" fill="#ff6b1a" stroke="#2b2d33" strokeWidth="2.5" /></>) : null}
{(tool.bubble) ? (<><path d="M-17-15h34v22h-18l-9 8v-8h-7Z" fill="#ffffff" stroke="#2b2d33" strokeWidth="2.5" strokeLinejoin="round" /><path d="M-10-7h20M-10-1h12" stroke="#ff6b1a" strokeWidth="2.5" strokeLinecap="round" /></>) : null}
{(tool.sign) ? (<><rect x="-18" y="-14" width="36" height="20" rx="3" fill="#ff6b1a" stroke="#2b2d33" strokeWidth="2.5" /><path d="M-10-4h20" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" /><path d="M-10 6v10M10 6v10" stroke="#2b2d33" strokeWidth="2.5" strokeLinecap="round" /></>) : null}
{(tool.megaphone) ? (<><path d="M-16-5v10h7l17 9v-28l-17 9Z" fill="#ff6b1a" stroke="#2b2d33" strokeWidth="2.5" strokeLinejoin="round" /><path d="M14-7q6 7 0 14" fill="none" stroke="#2b2d33" strokeWidth="2.5" strokeLinecap="round" /></>) : null}
{(tool.target) ? (<><circle cx="0" cy="0" r="15" fill="#ffffff" stroke="#2b2d33" strokeWidth="2.5" /><circle cx="0" cy="0" r="9" fill="#ff6b1a" stroke="#2b2d33" strokeWidth="2" /><circle cx="0" cy="0" r="3" fill="#ffffff" /></>) : null}
{(tool.chart) ? (<><rect x="-17" y="-15" width="34" height="30" rx="3" fill="#ffffff" stroke="#2b2d33" strokeWidth="2.5" /><rect x="-11" y="2" width="5" height="8" fill="#d6d6d6" /><rect x="-3" y="-4" width="5" height="14" fill="#d6d6d6" /><rect x="5" y="-10" width="5" height="20" fill="#ff6b1a" /></>) : null}
</g>
</>) : null}
</g>
</>) : null}
</svg>
</div>
</>
  );
}
