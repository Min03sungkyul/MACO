/* eslint-disable */
// @ts-nocheck
'use client';
// 자동 변환: docs/design/training-prototype/Photo.dc.html (scripts 없이 한 번 옮김). 시안을 고치면 이 파일도 같이 고친다.
import { Fragment } from 'react';
import { css, useDc } from './dc';
import { PhotoDefaults, PhotoLogic } from './Photo.logic';


export function Photo(props: Record<string, unknown>) {
  const inst = useDc(PhotoLogic, props, PhotoDefaults);
  const { alt, filter, busy, clutter, cakeTransform, interior, dark } = inst.renderVals();
  return (
    <>
<div style={css("width: 100%; height: 100%; min-height: 60px; background: #eadfd0; overflow: hidden")}>
<svg viewBox="0 0 320 240" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" role="img" aria-label={alt} style={css("display: block")}>
<defs><filter id="macoBlur" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="3.2" /></filter></defs>
<g filter={filter}>
<rect width="320" height="240" fill="#eadfd0" />
<rect x="22" y="18" width="78" height="96" rx="4" fill="#f7f2ea" />
<rect x="59" y="18" width="4" height="96" fill="#e3d7c6" />
<rect x="22" y="64" width="78" height="4" fill="#e3d7c6" />
{(busy) ? (<>
<rect x="118" y="62" width="150" height="7" rx="2" fill="#9c7b57" />
<rect x="128" y="34" width="20" height="28" rx="3" fill="#c98b4f" />
<rect x="154" y="40" width="18" height="22" rx="3" fill="#6f8f6a" />
<rect x="178" y="30" width="24" height="32" rx="3" fill="#d9c27a" />
<rect x="208" y="42" width="16" height="20" rx="3" fill="#b8574a" />
<rect x="230" y="36" width="26" height="26" rx="3" fill="#5f7fa8" />
</>) : null}
<rect y="150" width="320" height="90" fill="#c9a982" />
<rect y="150" width="320" height="6" fill="#b8966c" />
{(clutter) ? (<>
<g transform="rotate(9 252 104)"><rect x="234" y="58" width="38" height="86" rx="2" fill="#ffffff" /><rect x="240" y="70" width="26" height="3" fill="#c9c9c9" /><rect x="240" y="80" width="20" height="3" fill="#c9c9c9" /><rect x="240" y="90" width="24" height="3" fill="#c9c9c9" /><rect x="240" y="100" width="16" height="3" fill="#c9c9c9" /><rect x="240" y="118" width="26" height="5" fill="#9b9b9b" /></g>
<rect x="198" y="104" width="34" height="42" rx="5" fill="#ffffff" stroke="#d8d0c4" strokeWidth="2" />
<ellipse cx="215" cy="106" rx="17" ry="5" fill="#7a4e2d" />
<path d="M232 114c9 0 9 18 0 18" fill="none" stroke="#d8d0c4" strokeWidth="4" />
<path d="M268 92 L300 92 L295 148 L273 148 Z" fill="#f3f3f3" stroke="#d0d0d0" strokeWidth="2" />
<rect x="265" y="84" width="38" height="10" rx="3" fill="#2f2f2f" />
</>) : null}
{(busy) ? (<>
<rect x="30" y="196" width="66" height="34" rx="6" fill="#262626" transform="rotate(-8 63 213)" />
<rect x="120" y="168" width="44" height="54" rx="4" fill="#ffffff" stroke="#d8d0c4" strokeWidth="2" />
<rect x="128" y="160" width="28" height="12" rx="2" fill="#f2ede4" />
</>) : null}
<g transform={cakeTransform}>
<ellipse cx="160" cy="194" rx="94" ry="22" fill="#fbf8f3" stroke="#e6dccd" strokeWidth="2" />
<path d="M90 188 L230 188 L217 146 L103 146 Z" fill="#e9c99e" />
<rect x="96" y="166" width="128" height="6" fill="#f7ebd6" />
<path d="M103 146 L217 146 L212 132 L108 132 Z" fill="#faf3e6" />
<circle cx="130" cy="126" r="15" fill="#7e3354" /><circle cx="130" cy="126" r="8" fill="#c76a8c" />
<circle cx="160" cy="122" r="16" fill="#7e3354" /><circle cx="160" cy="122" r="9" fill="#c76a8c" />
<circle cx="190" cy="126" r="15" fill="#7e3354" /><circle cx="190" cy="126" r="8" fill="#c76a8c" />
<path d="M166 108q11-15 24-8q-9 13-24 8z" fill="#4c8c4a" />
</g>
</g>
{(interior) ? (<>
<rect width="320" height="240" fill="#efe6da" />
<rect x="18" y="16" width="128" height="118" rx="6" fill="#fbf7f0" stroke="#d9cbb8" strokeWidth="3" />
<path d="M82 16v118M18 74h128" stroke="#d9cbb8" strokeWidth="3" />
<path d="M196 0v36M268 0v36" stroke="#6b5a46" strokeWidth="2" />
<path d="M184 36h24l-4 12h-16zM256 36h24l-4 12h-16z" fill="#3d3328" />
<circle cx="196" cy="50" r="4" fill="#ffd58a" /><circle cx="268" cy="50" r="4" fill="#ffd58a" />
<rect y="160" width="320" height="80" fill="#c9a982" />
<rect x="40" y="138" width="86" height="10" rx="3" fill="#8a6a4a" /><rect x="78" y="148" width="8" height="44" fill="#8a6a4a" />
<rect x="18" y="150" width="22" height="40" rx="5" fill="#5f7a5a" /><rect x="126" y="150" width="22" height="40" rx="5" fill="#5f7a5a" />
<rect x="180" y="132" width="104" height="10" rx="3" fill="#8a6a4a" /><rect x="228" y="142" width="8" height="50" fill="#8a6a4a" />
<rect x="160" y="146" width="22" height="44" rx="5" fill="#b8574a" /><rect x="284" y="146" width="22" height="44" rx="5" fill="#b8574a" />
<ellipse cx="214" cy="128" rx="12" ry="4" fill="#fbf8f3" /><rect x="244" y="118" width="14" height="14" rx="3" fill="#ffffff" />
<path d="M296 120q-14-30 4-52q10 24-4 52z" fill="#4c8c4a" /><rect x="290" y="118" width="16" height="20" rx="3" fill="#c98b4f" />
</>) : null}
{(dark) ? (<>
<rect width="320" height="240" fill="#16120e" opacity="0.58" />
</>) : null}
</svg>
</div>
</>
  );
}
