/* eslint-disable */
// @ts-nocheck
'use client';
// 자동 변환: docs/design/training-prototype/Main.dc.html (scripts 없이 한 번 옮김). 시안을 고치면 이 파일도 같이 고친다.
import { Fragment } from 'react';
import { css, useDc } from './dc';
import { MainDefaults, MainLogic } from './Main.logic';
import { Coach } from './Coach';
import { Alley } from './Alley';
import { Photo } from './Photo';
import { Backdrop } from './Backdrop';

export function Main(props: Record<string, unknown>) {
  const inst = useDc(MainLogic, props, MainDefaults);
  const { v } = inst.renderVals();
  return (
    <>
<div style={css(v.rootStyle)}>
<div style={css("flex: 1; min-height: 0; position: relative")}>
{/* ───────── S6 트레이닝 로드맵 ───────── */}
{(v.isRoadmap) ? (<>
<div className="maco-screen" style={css("display: flex; flex-direction: column; height: 100%; position: relative")}>
<header style={css("flex: none; padding: 24px 16px 10px 14px; border-bottom: 1px solid var(--line); display: flex; align-items: center; gap: 4px; background: var(--bar); z-index: 3")}>
<button type="button" className="maco-press" onClick={v.top.course} style={css("flex: none; white-space: nowrap; display: inline-flex; align-items: center; gap: 5px; height: 44px; padding: 0 10px 0 8px; border: 1px solid var(--line); border-radius: 12px; background: var(--soft); color: var(--text); font-size: 14px; font-weight: 800")}>
<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="6" cy="6" r="2.2" /><circle cx="18" cy="18" r="2.2" /><path d="M8.2 6H15a3 3 0 0 1 0 6H9a3 3 0 0 0 0 6h6.8" /></svg>전체 과정
    </button>
<span style={css("flex: 1; min-width: 0")}></span>
<button type="button" role="switch" onClick={v.top.toggleTheme} aria-checked={v.top.isDark} aria-label="다크 모드" style={css("flex: none; height: 44px; padding: 0 4px; border: 0; border-radius: 12px; background: transparent; display: inline-flex; align-items: center")}>
<span style={css(v.top.trackStyle)}>
<span style={css(v.top.knobStyle)}>
{(v.top.isDark) ? (<><svg viewBox="0 0 24 24" width="13" height="13" fill="#1d1f23" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" /></svg></>) : null}
{(v.top.isLight) ? (<><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="#1d1f23" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4" /></svg></>) : null}
</span>
</span>
</button>
<button type="button" className="maco-press" onClick={v.top.streak} aria-label={v.top.streakLabel} style={css("flex: none; white-space: nowrap; font-variant-numeric: tabular-nums; display: inline-flex; align-items: center; justify-content: center; gap: 3px; height: 44px; min-width: 40px; padding: 0 5px; border: 0; border-radius: 12px; background: transparent; color: var(--text); font-size: 15px; font-weight: 800")}>
<svg className={v.top.flameClass} viewBox="0 0 24 24" width="21" height="21" aria-hidden="true" style={css(v.top.flameStyle)}><path d="M12.4 2.2c.7 3-.5 4.8-2 6.4C8.9 10.2 7 12 7 15a5 5 0 0 0 10 0c0-2-.8-3.6-1.9-4.9-.3 1.3-1.1 2.3-2.1 2.8.5-4-.5-7.6-.6-10.7Z" /></svg><span className={v.top.streakClass}>{v.top.streakCount}</span>
</button>
<button type="button" className="maco-press" onClick={v.top.xp} aria-label={v.top.xpLabel} style={css("flex: none; white-space: nowrap; font-variant-numeric: tabular-nums; display: inline-flex; align-items: center; gap: 3px; height: 44px; min-width: 44px; padding: 0 5px; border: 0; border-radius: 12px; background: transparent; color: var(--text); font-size: 15px; font-weight: 800")}>
<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" style={css("fill: var(--done)")}><path d="M13.5 2 4.8 13.1c-.3.4 0 .9.4.9H11l-1.3 7.4c-.1.5.6.8.9.4l8.6-11.1c.3-.4 0-.9-.4-.9H13l1.4-7.4c.1-.5-.6-.8-.9-.4Z" /></svg><span className={v.top.xpClass}>{v.top.xpShown}</span> XP
    </button>
<button type="button" className="maco-press" onClick={v.top.goal} aria-label={v.top.goalLabel} style={css("flex: none; width: 44px; height: 44px; border: 0; border-radius: 12px; background: transparent; display: inline-flex; align-items: center; justify-content: center; padding: 0")}>
<svg viewBox="0 0 34 34" width="34" height="34" aria-hidden="true" style={css("transform: rotate(-90deg)")}><circle cx="17" cy="17" r="13" fill="none" strokeWidth="4.5" style={css("stroke: var(--track)")} /><circle className="maco-ring" cx="17" cy="17" r="13" fill="none" strokeWidth="4.5" strokeLinecap="round" strokeDasharray={v.top.ringDash} style={css("stroke: var(--done)")} /></svg>
</button>
</header>
<div id="roadmap-scroll" className="maco-scroll" style={css(v.scrollStyle)}>
{(v.sections || []).map((sec: any, _i0: number) => (<Fragment key={_i0}>
<section id={sec.anchor} data-unit-key={sec.firstKey} aria-label={sec.aria} style={css(sec.secStyle)}>
{(sec.showA) ? (<>
<span aria-hidden="true" style={css(sec.aStyle)}><Backdrop sec={sec.no} lit={sec.isDone} sil={v.bgc.sil} sil2={v.bgc.sil2} /></span>
<span aria-hidden="true" style={css(sec.a2Style)}><Backdrop sec={sec.no2} lit={sec.isDone} sil={v.bgc.sil} sil2={v.bgc.sil2} /></span>
</>) : null}
{(sec.hasDivider) ? (<>
<div aria-hidden="true" style={css(sec.dividerStyle)}><span style={css("flex: 1; height: 1px; background: var(--line)")}></span><span style={css(sec.dividerChip)}>{sec.dividerText}</span><span style={css("flex: 1; height: 1px; background: var(--line)")}></span></div>
</>) : null}
{(sec.showB) ? (<>
<span aria-hidden="true" style={css(sec.bLeft)}></span>
<span aria-hidden="true" style={css(sec.bRight)}></span>
{(sec.winUnits || []).map((w: any, _i1: number) => (<Fragment key={_i1}>
<span aria-hidden="true" className={w.cls} style={css(w.left)}></span>
<span aria-hidden="true" className={w.cls} style={css(w.right)}></span>
</Fragment>))}
{(sec.allLit) ? (<>
<span aria-hidden="true" className={sec.allClass} style={css(sec.litLeft)}></span>
<span aria-hidden="true" className={sec.allClass} style={css(sec.litRight)}></span>
</>) : null}
</>) : null}
<div style={css(sec.panelStyle)}>
<header style={css(sec.headStyle)}>
<div style={css("display: flex; align-items: center; justify-content: space-between; gap: 10px; height: 22px")}>
<span style={css(sec.labelStyle)}>섹션 {sec.no}</span>
<span style={css(sec.statusStyle)}>
{(sec.isDone) ? (<><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg></>) : null}
{(sec.isLocked) ? (<><svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true"><path d="M7 10V8a5 5 0 0 1 10 0v2h.5A1.5 1.5 0 0 1 19 11.5v8A1.5 1.5 0 0 1 17.5 21h-11A1.5 1.5 0 0 1 5 19.5v-8A1.5 1.5 0 0 1 6.5 10H7Zm2 0h6V8a3 3 0 0 0-6 0v2Z" /></svg></>) : null}
              {sec.statusText}
            </span>
</div>
<h2 style={css("margin: 8px 0 0; height: 23px; font-size: 17px; line-height: 23px; font-weight: 800; color: var(--text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis")}>{sec.title}</h2>
<p style={css("margin: 3px 0 0; height: 38px; font-size: 13px; line-height: 19px; color: var(--hdr-sub); word-break: keep-all; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical")}>{sec.goal}</p>
<div role="progressbar" aria-label={sec.progressLabel} aria-valuenow={sec.pct} aria-valuemin="0" aria-valuemax="100" style={css(sec.trackStyle)}><div className="maco-bar" style={css(sec.fillStyle)}></div></div>
</header>
<ol style={css(`list-style: none; margin: ${sec.olTop}px 0 0; padding: 0`)}>
{(sec.rows || []).map((row: any, _i1: number) => (<Fragment key={_i1}>
<li id={row.anchor}>
<div style={css("position: relative; height: 104px")}>
{(row.hasConn) ? (<>
<svg width="2" height="104" aria-hidden="true" style={css("position: absolute; left: 50%; top: -52px; z-index: 0; overflow: visible")}><line x1={row.x1} y1="0" x2={row.x2} y2="104" strokeWidth="3" strokeLinecap="round" strokeDasharray={row.baseDash} style={css("stroke: var(--path)")} />{(row.connOn) ? (<><line className={row.connClass} x1={row.x1} y1="0" x2={row.x2} y2="104" strokeWidth="3" strokeLinecap="round" strokeDasharray={row.connLen} style={css(row.connStyle)} /></>) : null}</svg>
</>) : null}
{(row.hasScene) ? (<>
<span aria-hidden="true" style={css(row.sceneStyle)}><Alley scene={row.scene} theme={row.sceneTheme} lit={row.sceneLit} flash={row.sceneFlash} /></span>
</>) : null}
<div style={css(row.tileWrap)}>
<button type="button" id={row.tileId} className="maco-tile" onClick={row.tap} aria-expanded={row.expanded} aria-label={row.aria} style={css("position: relative; width: 100%; height: 100%; padding: 0; border: 0; background: transparent; display: block")}>
<span className={row.baseClass} aria-hidden="true" style={css(row.baseStyle)}></span>
<span className={row.topClass} style={css(row.topStyle)}>
{(row.isDone) ? (<><svg className={row.pawClass} viewBox="0 0 32 32" width="34" height="34" aria-hidden="true" style={css("overflow: visible")}><circle cx="16" cy="16" r="14.5" fill="none" strokeWidth="1.4" strokeDasharray="2.4 2.2" style={css("stroke: var(--on-done); opacity: 0.55")} /><circle cx="8.6" cy="11.6" r="2.7" style={css("fill: var(--on-done)")} /><circle cx="13.2" cy="7.6" r="2.7" style={css("fill: var(--on-done)")} /><circle cx="18.8" cy="7.6" r="2.7" style={css("fill: var(--on-done)")} /><circle cx="23.4" cy="11.6" r="2.7" style={css("fill: var(--on-done)")} /><path d="M16 14.2c-5.2 0-9 4.2-9 8 0 2.8 2.1 4.2 4.4 4.2 1.7 0 2.9-.9 4.6-.9s2.9.9 4.6.9c2.3 0 4.4-1.4 4.4-4.2 0-3.8-3.8-8-9-8Z" style={css("fill: var(--on-done)")} /><path d="m12.4 21 2.6 2.6 4.8-5" fill="none" strokeWidth="2.3" style={css("stroke: var(--done)")} strokeLinecap="round" strokeLinejoin="round" /></svg></>) : null}
{(row.showLockOut) ? (<><svg className="maco-lock-out" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" style={css("position: absolute; fill: var(--kc-lock-icon)")}><path d="M7 10V8a5 5 0 0 1 10 0v2h.5A1.5 1.5 0 0 1 19 11.5v8A1.5 1.5 0 0 1 17.5 21h-11A1.5 1.5 0 0 1 5 19.5v-8A1.5 1.5 0 0 1 6.5 10H7Zm2 0h6V8a3 3 0 0 0-6 0v2Z" /></svg></>) : null}
{(row.isOpenNow) ? (<><svg className={row.playClass} viewBox="0 0 24 24" width="28" height="28" aria-hidden="true" style={css("fill: var(--kc-play)")}><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" /></svg></>) : null}
{(row.isLocked) ? (<><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" style={css("fill: var(--kc-lock-icon)")}><path d="M7 10V8a5 5 0 0 1 10 0v2h.5A1.5 1.5 0 0 1 19 11.5v8A1.5 1.5 0 0 1 17.5 21h-11A1.5 1.5 0 0 1 5 19.5v-8A1.5 1.5 0 0 1 6.5 10H7Zm2 0h6V8a3 3 0 0 0-6 0v2Z" /></svg></>) : null}
</span>
</button>
</div>
{(row.showCat) ? (<>
<span aria-hidden="true" style={css(row.catStyle)}><Coach mood="peek" /></span>
</>) : null}
</div>
<div className="maco-card-wrap" aria-hidden={row.cardHidden} style={css(row.cardWrap)}><div className="maco-card-inner"><div style={css("padding: 10px 0 16px")}>
<div style={css("position: relative; z-index: 2; padding: 16px; border-radius: 18px; background: var(--card); border: 1px solid var(--line); box-shadow: var(--card-shadow)")}>
<span aria-hidden="true" style={css(row.caretStyle)}></span>
<p style={css("margin: 0; font-size: 12px; font-weight: 800; color: var(--sub)")}>{row.meta}</p>
<h3 style={css("margin: 3px 0 0; font-size: 18px; line-height: 1.35; font-weight: 800; color: var(--text)")}>{row.unit}</h3>
<p style={css("margin: 4px 0 0; font-size: 14px; line-height: 1.55; color: var(--sub)")}>{row.learn}</p>
{(row.isRecommended) ? (<>
<div style={css("margin-top: 12px; display: flex; align-items: flex-end; gap: 6px")}>
<span style={css("width: 54px; height: 54px; flex: none")}><Coach mood="happy" tool="memo" /></span>
<p style={css("margin: 0 0 6px; padding: 9px 12px; border-radius: 14px; background: var(--soft); font-size: 14px; line-height: 1.45; font-weight: 600; color: var(--text)")}>{row.coachLine}</p>
</div>
</>) : null}
{(row.isOpenNow) ? (<>
<button type="button" className="maco-press" onClick={row.start} style={css("margin-top: 14px; width: 100%; height: 50px; border: 0; border-radius: 14px; background: var(--accent); color: var(--on-accent); font-size: 16px; font-weight: 800")}>레슨 시작 · 문제 3개</button>
</>) : null}
{(row.isDone) ? (<>
<p style={css("margin: 10px 0 0; font-size: 13px; font-weight: 700; color: var(--sub)")}>{row.doneText}</p>
<button type="button" className="maco-press" onClick={row.start} style={css("margin-top: 10px; width: 100%; height: 50px; border-radius: 14px; border: 2px solid var(--text); background: transparent; color: var(--text); font-size: 16px; font-weight: 800")}>다시 연습</button>
</>) : null}
{(row.isLocked) ? (<>
<div role="status" style={css("margin-top: 12px; padding: 12px 14px; border-radius: 12px; background: var(--soft); display: flex; gap: 8px; align-items: flex-start")}>
<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" style={css("flex: none; margin-top: 1px; fill: var(--sub)")}><path d="M7 10V8a5 5 0 0 1 10 0v2h.5A1.5 1.5 0 0 1 19 11.5v8A1.5 1.5 0 0 1 17.5 21h-11A1.5 1.5 0 0 1 5 19.5v-8A1.5 1.5 0 0 1 6.5 10H7Zm2 0h6V8a3 3 0 0 0-6 0v2Z" /></svg>
<p style={css("margin: 0; font-size: 14px; line-height: 1.5; color: var(--text)")}>먼저 <b>‘{row.prevUnit}’</b>를 완료해 주세요.</p>
</div>
</>) : null}
</div>
</div></div></div>
</li>
</Fragment>))}
</ol>
</div>
</section>
</Fragment>))}
<p style={css("margin: 28px 0 0; text-align: center; font-size: 13px; color: var(--muted)")}>7개 섹션 · 35개 유닛</p>
</div>
{(v.fly.show) ? (<>
<span className="maco-fly" aria-hidden="true" style={css("position: absolute; left: 160px; top: 430px; z-index: 6; padding: 8px 14px; border-radius: 99px; background: var(--done); color: var(--on-done); font-size: 17px; font-weight: 800; pointer-events: none")}>+{v.fly.xp} XP</span>
</>) : null}
</div>
</>) : null}
{/* ───────── 전체 과정 ───────── */}
{(v.isCourse) ? (<>
<div className="maco-screen" style={css("display: flex; flex-direction: column; height: 100%")}>
<header style={css("flex: none; padding: 24px 12px 10px; display: flex; align-items: center; border-bottom: 1px solid var(--line); background: var(--bar)")}>
<button type="button" onClick={v.back} aria-label="로드맵으로 돌아가기" style={css("width: 44px; height: 44px; border: 0; background: transparent; color: var(--text); display: flex; align-items: center; justify-content: center")}><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 5-7 7 7 7" /></svg></button>
<h1 style={css("flex: 1; margin: 0; text-align: center; font-size: 18px; font-weight: 800")}>전체 과정</h1>
<span style={css("width: 44px")}></span>
</header>
<div className="maco-scroll" style={css("flex: 1; overflow-y: auto; padding: 18px 20px 32px; display: flex; flex-direction: column; gap: 12px")}>
<p style={css("margin: 0 0 4px; font-size: 14px; line-height: 1.55; color: var(--sub)")}>유닛 {v.course.doneCount}/35 완료 · 섹션을 누르면 유닛이 펼쳐져요.</p>
{(v.course.sections || []).map((cs: any, _i0: number) => (<Fragment key={_i0}>
<section aria-label={cs.aria} style={css(cs.cardStyle)}>
<button type="button" onClick={cs.toggle} aria-expanded={cs.open} style={css("width: 100%; min-height: 56px; border: 0; background: transparent; color: var(--text); padding: 12px 12px 12px 16px; display: flex; align-items: center; gap: 10px; text-align: left")}>
<span style={css(cs.badgeStyle)}>섹션 {cs.no}</span>
<span style={css("flex: 1; min-width: 0; font-size: 15px; line-height: 1.4; font-weight: 800; word-break: keep-all; overflow-wrap: anywhere")}>{cs.title}</span>
<span style={css(cs.countStyle)}>{cs.progressText}</span>
<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css(cs.chevron)}><path d="m6 9 6 6 6-6" /></svg>
</button>
{(cs.open) ? (<>
<ol className="maco-unfold" style={css("list-style: none; margin: 0; padding: 0 10px 10px; display: flex; flex-direction: column; gap: 4px")}>
{(cs.units || []).map((cu: any, _i1: number) => (<Fragment key={_i1}>
<li style={css(cu.rowStyle)}>
<div style={css("display: flex; align-items: center; gap: 8px; min-height: 48px")}>
<button type="button" onClick={cu.pick} aria-expanded={cu.selected} aria-label={cu.aria} style={css("flex: 1; min-width: 0; min-height: 48px; border: 0; background: transparent; color: var(--text); padding: 8px 4px 8px 6px; display: flex; align-items: center; gap: 10px; text-align: left")}>
<span style={css(cu.dotStyle)} aria-hidden="true">
{(cu.isDone) ? (<><svg viewBox="0 0 24 24" width="14" height="14" fill="none" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" style={css(cu.checkStyle)}><path d="m5 12.5 4.5 4.5L19 7.5" /></svg></>) : null}
{(cu.isCurrent) ? (<><svg viewBox="0 0 24 24" width="13" height="13" style={css(cu.playStyle)}><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" /></svg></>) : null}
{(cu.isLocked) ? (<><svg viewBox="0 0 24 24" width="12" height="12" style={css("fill: var(--lock)")}><path d="M7 10V8a5 5 0 0 1 10 0v2h.5A1.5 1.5 0 0 1 19 11.5v8A1.5 1.5 0 0 1 17.5 21h-11A1.5 1.5 0 0 1 5 19.5v-8A1.5 1.5 0 0 1 6.5 10H7Zm2 0h6V8a3 3 0 0 0-6 0v2Z" /></svg></>) : null}
</span>
<span style={css(cu.titleStyle)}>{cu.unit}</span>
</button>
{(cu.isCurrent) ? (<><button type="button" className="maco-press" onClick={cu.go} style={css(cu.goStyle)}>이어서 하기</button></>) : null}
</div>
{(cu.selected) ? (<>
<div className="maco-unfold" style={css("padding: 2px 6px 10px 42px")}>
<p style={css("margin: 0; font-size: 13px; line-height: 1.5; color: var(--sub)")}>{cu.sub}</p>
{(cu.isDone) ? (<><button type="button" className="maco-press" onClick={cu.go} style={css("margin-top: 8px; height: 36px; padding: 0 12px; border: 1px solid var(--line); border-radius: 10px; background: transparent; color: var(--text); font-size: 13px; font-weight: 700")}>다시 연습</button></>) : null}
</div>
</>) : null}
</li>
</Fragment>))}
</ol>
</>) : null}
</section>
</Fragment>))}
<div style={css("margin-top: 16px; padding: 14px 16px; border-radius: 14px; border: 1px dashed var(--line)")}>
<p style={css("margin: 0; font-size: 13px; font-weight: 800")}>데모 설정</p>
<p style={css("margin: 3px 0 10px; font-size: 12px; line-height: 1.5; color: var(--sub)")}>{v.course.storageNote}</p>
<div style={css("display: flex; gap: 8px; flex-wrap: wrap")}>
<button type="button" onClick={v.course.reset} style={css("height: 40px; padding: 0 12px; border: 1px solid var(--line); border-radius: 10px; background: transparent; color: var(--text); font-size: 13px; font-weight: 700")}>처음부터 다시</button>
<button type="button" onClick={v.course.jump} style={css("height: 40px; padding: 0 12px; border: 1px solid var(--line); border-radius: 10px; background: transparent; color: var(--text); font-size: 13px; font-weight: 700")}>마지막 유닛 직전으로</button>
</div>
</div>
</div>
</div>
</>) : null}
{/* ───────── 연속학습 ───────── */}
{(v.isStreak) ? (<>
<div className="maco-screen" style={css("display: flex; flex-direction: column; height: 100%")}>
<header style={css("flex: none; padding: 24px 12px 10px; display: flex; align-items: center; border-bottom: 1px solid var(--line); background: var(--bar)")}>
<button type="button" onClick={v.back} aria-label="로드맵으로 돌아가기" style={css("width: 44px; height: 44px; border: 0; background: transparent; color: var(--text); display: flex; align-items: center; justify-content: center")}><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 5-7 7 7 7" /></svg></button>
<h1 style={css("flex: 1; margin: 0; text-align: center; font-size: 18px; font-weight: 800")}>연속학습</h1>
<span style={css("width: 44px")}></span>
</header>
<div className="maco-scroll maco-fade" style={css("flex: 1; overflow-y: auto; padding: 28px 20px 32px; display: flex; flex-direction: column; gap: 16px")}>
<div style={css("display: flex; align-items: center; gap: 14px")}>
<svg viewBox="0 0 24 24" width="56" height="56" aria-hidden="true" style={css(v.top.flameStyle)}><path d="M12.4 2.2c.7 3-.5 4.8-2 6.4C8.9 10.2 7 12 7 15a5 5 0 0 0 10 0c0-2-.8-3.6-1.9-4.9-.3 1.3-1.1 2.3-2.1 2.8.5-4-.5-7.6-.6-10.7Z" /></svg>
<div>
<p style={css("margin: 0; font-size: 34px; line-height: 1.1; font-weight: 800")}>{v.streak.days}일 연속</p>
<p style={css("margin: 4px 0 0; font-size: 14px; color: var(--sub)")}>일일 목표를 채운 날이 이어지고 있어요.</p>
</div>
</div>
<div style={css("padding: 16px; border-radius: 16px; background: var(--panel); border: 1px solid var(--line)")}>
<p style={css("margin: 0 0 12px; font-size: 14px; font-weight: 800")}>이번 주 학습 달력 · {v.streak.range}</p>
<ol style={css("list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 6px")}>
{(v.streak.week || []).map((d: any, _i0: number) => (<Fragment key={_i0}>
<li style={css("display: flex; flex-direction: column; align-items: center; gap: 6px")} aria-label={d.aria}>
<span style={css(d.labelStyle)}>{d.dow}</span>
<span style={css(d.dotStyle)}>
{(d.done) ? (<><svg viewBox="0 0 24 24" width="16" height="16" fill="none" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css("stroke: var(--on-done)")}><path d="m5 12.5 4.5 4.5L19 7.5" /></svg></>) : null}
{(d.notDone) ? (<>{d.date}</>) : null}
</span>
</li>
</Fragment>))}
</ol>
</div>
<div style={css(v.streak.todayStyle)}>
<p style={css("margin: 0; font-size: 15px; font-weight: 800")}>{v.streak.todayTitle}</p>
<p style={css("margin: 3px 0 0; font-size: 14px; line-height: 1.5; color: var(--sub)")}>{v.streak.todayText}</p>
</div>
{(v.streak.needToday) ? (<>
<button type="button" className="maco-press" onClick={v.startCurrent} style={css("width: 100%; height: 52px; border: 0; border-radius: 14px; background: var(--accent); color: var(--on-accent); font-size: 16px; font-weight: 800")}>오늘 레슨 하나 하기</button>
</>) : null}
</div>
</div>
</>) : null}
{/* ───────── XP 기록 ───────── */}
{(v.isXp) ? (<>
<div className="maco-screen" style={css("display: flex; flex-direction: column; height: 100%")}>
<header style={css("flex: none; padding: 24px 12px 10px; display: flex; align-items: center; border-bottom: 1px solid var(--line); background: var(--bar)")}>
<button type="button" onClick={v.back} aria-label="로드맵으로 돌아가기" style={css("width: 44px; height: 44px; border: 0; background: transparent; color: var(--text); display: flex; align-items: center; justify-content: center")}><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 5-7 7 7 7" /></svg></button>
<h1 style={css("flex: 1; margin: 0; text-align: center; font-size: 18px; font-weight: 800")}>XP 기록</h1>
<span style={css("width: 44px")}></span>
</header>
<div className="maco-scroll maco-fade" style={css("flex: 1; overflow-y: auto; padding: 24px 20px 32px; display: flex; flex-direction: column; gap: 14px")}>
<div>
<p style={css("margin: 0; font-size: 14px; font-weight: 700; color: var(--sub)")}>오늘 획득한 XP</p>
<p style={css("margin: 2px 0 0; font-size: 36px; font-weight: 800")}>{v.xpPage.total} <span style={css("font-size: 18px")}>XP</span></p>
</div>
{(v.xpPage.empty) ? (<>
<div style={css("padding: 20px 16px; border-radius: 16px; background: var(--panel); text-align: center")}>
<p style={css("margin: 0; font-size: 15px; font-weight: 800")}>아직 오늘 받은 XP가 없어요</p>
<p style={css("margin: 4px 0 12px; font-size: 13px; color: var(--sub)")}>레슨을 하나 마치면 여기에 기록돼요.</p>
<button type="button" className="maco-press" onClick={v.startCurrent} style={css("height: 46px; padding: 0 18px; border: 0; border-radius: 12px; background: var(--accent); color: var(--on-accent); font-size: 15px; font-weight: 800")}>지금 할 레슨 시작</button>
</div>
</>) : null}
<ol style={css("list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px")}>
{(v.xpPage.items || []).map((xi: any, _i0: number) => (<Fragment key={_i0}>
<li style={css("padding: 14px 16px; border-radius: 14px; background: var(--panel); border: 1px solid var(--line); display: flex; align-items: center; gap: 12px")}>
<span style={css("flex: 1; min-width: 0")}>
<span style={css("display: block; font-size: 12px; font-weight: 700; color: var(--sub)")}>{xi.where}</span>
<span style={css("display: block; font-size: 15px; line-height: 1.4; font-weight: 800")}>{xi.lesson}</span>
<span style={css("display: block; font-size: 12px; color: var(--sub)")}>{xi.detail}</span>
</span>
<span style={css("flex: none; font-size: 17px; font-weight: 800")}>+{xi.xp}</span>
</li>
</Fragment>))}
</ol>
<p style={css("margin: 0; font-size: 12px; line-height: 1.5; color: var(--muted)")}>XP 기준(가정값): 정답 10 · 오답 2 · 레슨 완료 10. 데모 기록이며 서버 기록과 따로 저장돼요.</p>
</div>
</div>
</>) : null}
{/* ───────── 오늘의 목표 ───────── */}
{(v.isGoal) ? (<>
<div className="maco-screen" style={css("display: flex; flex-direction: column; height: 100%")}>
<header style={css("flex: none; padding: 24px 12px 10px; display: flex; align-items: center; border-bottom: 1px solid var(--line); background: var(--bar)")}>
<button type="button" onClick={v.back} aria-label="로드맵으로 돌아가기" style={css("width: 44px; height: 44px; border: 0; background: transparent; color: var(--text); display: flex; align-items: center; justify-content: center")}><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 5-7 7 7 7" /></svg></button>
<h1 style={css("flex: 1; margin: 0; text-align: center; font-size: 18px; font-weight: 800")}>오늘의 목표</h1>
<span style={css("width: 44px")}></span>
</header>
<div className="maco-scroll maco-fade" style={css("flex: 1; overflow-y: auto; padding: 28px 20px 32px; display: flex; flex-direction: column; align-items: center; gap: 18px")}>
<div style={css("position: relative; width: 168px; height: 168px")} role="img" aria-label={v.goalPage.aria}>
<svg viewBox="0 0 34 34" width="168" height="168" aria-hidden="true" style={css("transform: rotate(-90deg)")}><circle cx="17" cy="17" r="13" fill="none" strokeWidth="3.2" style={css("stroke: var(--track)")} /><circle className="maco-ring" cx="17" cy="17" r="13" fill="none" strokeWidth="3.2" strokeLinecap="round" strokeDasharray={v.goalPage.ringDash} style={css("stroke: var(--done)")} /></svg>
<span style={css("position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center")}>
<span style={css("font-size: 30px; font-weight: 800")}>{v.goalPage.xp} <span style={css("font-size: 18px; color: var(--sub)")}>/ {v.goalPage.goal}</span></span>
<span style={css("font-size: 13px; font-weight: 700; color: var(--sub)")}>XP</span>
</span>
</div>
<p style={css("margin: 0; font-size: 17px; font-weight: 800; text-align: center")}>{v.goalPage.remainText}</p>
<div style={css("width: 100%; padding: 16px; border-radius: 16px; background: var(--panel); border: 1px solid var(--line)")}>
<p style={css("margin: 0; font-size: 12px; font-weight: 800; color: var(--sub)")}>추천 레슨 · {v.goalPage.where}</p>
<p style={css("margin: 4px 0 0; font-size: 17px; line-height: 1.4; font-weight: 800")}>{v.goalPage.lesson}</p>
<p style={css("margin: 2px 0 14px; font-size: 13px; color: var(--sub)")}>문제 3개 · 약 3분</p>
<button type="button" className="maco-press" onClick={v.startCurrent} style={css("width: 100%; height: 52px; border: 0; border-radius: 14px; background: var(--accent); color: var(--on-accent); font-size: 16px; font-weight: 800")}>추천 레슨 시작</button>
</div>
<p style={css("margin: 0; font-size: 12px; color: var(--muted)")}>하루 목표 {v.goalPage.goal} XP (가정값)</p>
</div>
</div>
</>) : null}
{/* ───────── 내 정보 ───────── */}
{(v.isMe) ? (<>
<div className="maco-screen" style={css("display: flex; flex-direction: column; height: 100%")}>
<header style={css("flex: none; padding: 24px 20px 12px; border-bottom: 1px solid var(--line); background: var(--bar)")}>
<h1 style={css("margin: 0; font-size: 22px; font-weight: 800")}>내 정보</h1>
</header>
<div className="maco-scroll maco-fade" style={css("flex: 1; overflow-y: auto; padding: 20px 20px 32px; display: flex; flex-direction: column; gap: 14px")}>
<div style={css("padding: 16px; border-radius: 16px; background: var(--panel); border: 1px solid var(--line); display: flex; align-items: center; gap: 12px")}>
<span style={css("width: 64px; height: 64px; flex: none")}><Coach mood="happy" tool="memo" /></span>
<p style={css("margin: 0; font-size: 14px; line-height: 1.5; color: var(--sub)")}>학습 기록·성장 리포트는 이 시안에 들어 있지 않아요. 트레이닝 탭에서 플레이해 보세요.</p>
</div>
</div>
</div>
</>) : null}
{/* ───────── 다른 탭 (자리 표시) ───────── */}
{(v.isTab) ? (<>
<div className="maco-fade" style={css("height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; padding: 24px 32px; text-align: center")}>
<span style={css("width: 96px; height: 96px")}><Coach mood="happy" tool="memo" /></span>
<h1 style={css("margin: 0; font-size: 20px; font-weight: 800")}>{v.tabName} 탭</h1>
<p style={css("margin: 0; font-size: 14px; line-height: 1.55; color: var(--sub)")}>이 시안에서는 트레이닝 탭만 써 볼 수 있어요. 다크/라이트는 위쪽 스위치로 바꿔요.<br />트레이닝으로 돌아가도 학습 기록은 그대로예요.</p>
</div>
</>) : null}
{/* ───────── S7~S9 레슨 ───────── */}
{(v.isLesson) ? (<>
<div className="maco-screen" style={css("display: flex; flex-direction: column; height: 100%; position: relative")}>
<header style={css("flex: none; padding: 24px 20px 10px 8px; display: flex; align-items: center; gap: 8px")}>
<button type="button" onClick={v.back} aria-label="레슨 닫기" style={css("width: 44px; height: 44px; border: 0; background: transparent; color: var(--text); display: flex; align-items: center; justify-content: center")}><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg></button>
<div style={css("flex: 1; height: 10px; border-radius: 99px; background: var(--track); overflow: hidden")} role="progressbar" aria-label="레슨 진행" aria-valuenow={v.ls.pct} aria-valuemin="0" aria-valuemax="100"><div className="maco-bar" style={css(v.ls.fillStyle)}></div></div>
<span style={css("min-width: 32px; text-align: right; font-size: 14px; font-weight: 800")}>{v.ls.counter}</span>
</header>
<div className="maco-scroll" style={css(v.ls.bodyStyle)}>
{(v.ls.isConcept) ? (<>
<div className="maco-fade" style={css("display: flex; flex-direction: column; gap: 14px")}>
<span style={css("align-self: flex-start; display: inline-flex; align-items: center; gap: 5px; height: 28px; padding: 0 10px; border-radius: 99px; background: var(--soft); font-size: 13px; font-weight: 700")}><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2.5 2M9.5 2.5h5" /></svg>30초 개념 카드</span>
<p style={css("margin: 0; font-size: 13px; font-weight: 700; color: var(--sub)")}>{v.ls.where}</p>
<h1 style={css("margin: -8px 0 0; font-size: 24px; line-height: 1.38; font-weight: 800")}>{v.ls.conceptTitle}</h1>
<p style={css("margin: 0; font-size: 16px; line-height: 1.65; color: var(--sub)")}>{v.ls.conceptBody}</p>
<div style={css("display: flex; align-items: flex-end; gap: 8px; margin-top: 6px")}>
<span style={css("width: 76px; height: 76px; flex: none")}><Coach mood="happy" tool="memo" /></span>
<p style={css("margin: 0 0 10px; padding: 10px 12px; border-radius: 14px; background: var(--panel); font-size: 14px; line-height: 1.45; font-weight: 600")}>문제 3개로 바로 연습해 봐요.</p>
</div>
</div>
</>) : null}
{(v.ls.isQuestion) ? (<>
<div style={css(v.ls.qStyle)}>
<p style={css("margin: 0; font-size: 13px; font-weight: 700; color: var(--sub)")}>{v.q.typeLabel}</p>
<h1 style={css("margin: -8px 0 0; font-size: 20px; line-height: 1.42; font-weight: 800")}>{v.q.prompt}</h1>
{(v.q.hasReview) ? (<>
<div style={css("padding: 14px 16px; border-radius: 14px; background: var(--panel); border: 1px solid var(--line)")}>
<div style={css("display: flex; align-items: center; gap: 8px; font-size: 13px")}>
<b>{v.q.review.name}</b>
<span aria-label={v.q.review.starsLabel} style={css("color: var(--done); letter-spacing: 1px")}>{v.q.review.stars}</span>
<span style={css("margin-left: auto; color: var(--muted)")}>{v.q.review.date}</span>
</div>
<p style={css("margin: 8px 0 0; font-size: 15px; line-height: 1.55")}>{v.q.review.text}</p>
</div>
</>) : null}
{(v.q.hasTable) ? (<>
<div style={css("padding: 6px 14px; border-radius: 14px; background: var(--panel); border: 1px solid var(--line)")}>
<p style={css("margin: 8px 0 4px; font-size: 12px; font-weight: 800; color: var(--sub)")}>{v.q.tableTitle}</p>
{(v.q.table || []).map((tr: any, _i0: number) => (<Fragment key={_i0}>
<div style={css("display: flex; justify-content: space-between; gap: 12px; padding: 9px 0; border-top: 1px solid var(--line); font-size: 15px")}><span style={css("color: var(--sub)")}>{tr.k}</span><b>{tr.v}</b></div>
</Fragment>))}
</div>
</>) : null}
{(v.q.isChoice) ? (<>
<div style={css("display: flex; flex-direction: column; gap: 10px")}>
{(v.q.options || []).map((opt: any, _i0: number) => (<Fragment key={_i0}>
<button type="button" className="maco-opt" onClick={opt.pick} aria-pressed={opt.selected} style={css(opt.style)}>
<span style={css(opt.keyStyle)}>{(opt.showKey) ? (<>{opt.key}</>) : null}{(opt.markOk) ? (<><svg className="maco-mark" viewBox="0 0 24 24" width="16" height="16" fill="none" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" role="img" aria-label="정답" style={css("stroke: var(--bg)")}><path d="m5 12.5 4.5 4.5L19 7.5" /></svg></>) : null}{(opt.markBad) ? (<><svg className="maco-mark" viewBox="0 0 24 24" width="15" height="15" fill="none" strokeWidth="3.4" strokeLinecap="round" role="img" aria-label="고른 답, 오답" style={css("stroke: var(--bg)")}><path d="M7 7l10 10M17 7 7 17" /></svg></>) : null}</span>
<span style={css("flex: 1; text-align: left; font-size: 15px; line-height: 1.45; font-weight: 600")}>{opt.text}</span>
</button>
</Fragment>))}
</div>
</>) : null}
{(v.q.isSpot) ? (<>
<div style={css("border-radius: 16px; border: 1px solid var(--line); overflow: hidden; background: var(--panel)")}>
<div style={css("padding: 12px 16px; background: var(--soft); display: flex; align-items: center; gap: 8px")}>
<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 21s-6.5-5.7-6.5-11a6.5 6.5 0 0 1 13 0c0 5.3-6.5 11-6.5 11Z" /><circle cx="12" cy="10" r="2.4" /></svg>
<b style={css("font-size: 14px")}>{v.q.spotTitle}</b>
</div>
{(v.q.rows || []).map((sr: any, _i0: number) => (<Fragment key={_i0}>
<button type="button" onClick={sr.pick} aria-pressed={sr.selected} style={css(sr.style)}>
<span style={css("flex: none; width: 84px; font-size: 13px; color: var(--sub); text-align: left")}>{sr.k}</span>
<span style={css("flex: 1; font-size: 15px; font-weight: 700; text-align: left")}>{sr.v}</span>
{(sr.markOk) ? (<><svg className="maco-mark" viewBox="0 0 24 24" width="20" height="20" fill="none" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" role="img" aria-label="정답" style={css("flex: none; stroke: var(--good)")}><path d="m5 12.5 4.5 4.5L19 7.5" /></svg></>) : null}
{(sr.markBad) ? (<><svg className="maco-mark" viewBox="0 0 24 24" width="18" height="18" fill="none" strokeWidth="3.2" strokeLinecap="round" role="img" aria-label="고른 답, 오답" style={css("flex: none; stroke: var(--bad)")}><path d="M7 7l10 10M17 7 7 17" /></svg></>) : null}
</button>
</Fragment>))}
</div>
<p style={css("margin: 0; font-size: 13px; color: var(--sub)")}>문제가 있는 줄을 눌러 주세요.</p>
</>) : null}
{(v.q.isPhoto) ? (<>
<div style={css("display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px")}>
{(v.q.photos || []).map((ph: any, _i0: number) => (<Fragment key={_i0}>
<button type="button" className="maco-opt" onClick={ph.pick} aria-pressed={ph.selected} aria-label={ph.aria} style={css(ph.style)}>
<span style={css("display: block; aspect-ratio: 4 / 3; border-radius: 10px; overflow: hidden")}><Photo kind={ph.kind} /></span>
<span style={css("display: flex; align-items: center; justify-content: center; gap: 6px; height: 34px; font-size: 16px; font-weight: 800")}>{ph.key}{(ph.markOk) ? (<><svg className="maco-mark" viewBox="0 0 24 24" width="20" height="20" fill="none" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" role="img" aria-label="정답" style={css("stroke: var(--good)")}><path d="m5 12.5 4.5 4.5L19 7.5" /></svg></>) : null}{(ph.markBad) ? (<><svg className="maco-mark" viewBox="0 0 24 24" width="18" height="18" fill="none" strokeWidth="3.2" strokeLinecap="round" role="img" aria-label="고른 답, 오답" style={css("stroke: var(--bad)")}><path d="M7 7l10 10M17 7 7 17" /></svg></>) : null}</span>
</button>
</Fragment>))}
</div>
<p style={css("margin: 0; font-size: 13px; color: var(--sub)")}>밝기·구도·배경 중 무엇이 다른지 비교해 보세요.</p>
</>) : null}
{(v.q.isPspot) ? (<>
<div style={css("position: relative; aspect-ratio: 4 / 3; border-radius: 14px; overflow: hidden")}>
<Photo kind="spot" />
{(v.q.spots || []).map((sp: any, _i0: number) => (<Fragment key={_i0}>
<button type="button" onClick={sp.pick} aria-pressed={sp.selected} aria-label={sp.label} style={css(sp.style)}></button>
</Fragment>))}
</div>
<p style={css("margin: 0; font-size: 13px; color: var(--sub)")}>사진에서 한 곳을 눌러 주세요.</p>
</>) : null}
{(v.q.isRewrite) ? (<>
<div style={css("padding: 12px 14px; border-radius: 12px; background: var(--panel)")}>
<p style={css("margin: 0; font-size: 12px; font-weight: 800; color: var(--sub)")}>지금 문장</p>
<p style={css("margin: 4px 0 0; font-size: 15px; line-height: 1.5")}>{v.q.orig}</p>
</div>
<label htmlFor="rewrite-input" style={css("font-size: 14px; font-weight: 800; margin-bottom: -6px")}>고쳐 쓴 문장</label>
<textarea id="rewrite-input" value={v.q.text} onChange={v.q.onText} readOnly={v.q.locked} rows="4" style={css("width: 100%; resize: none; padding: 12px 14px; border-radius: 12px; border: 2px solid var(--line); background: var(--card); color: var(--text); font-size: 16px; line-height: 1.55")}></textarea>
<div style={css("display: flex; flex-wrap: wrap; gap: 6px")} aria-label="확인할 기준">
{(v.q.critNames || []).map((cn: any, _i0: number) => (<Fragment key={_i0}><span style={css("font-size: 12px; font-weight: 700; padding: 5px 9px; border-radius: 8px; border: 1px solid var(--line)")}>{cn}</span></Fragment>))}
</div>
</>) : null}
</div>
</>) : null}
</div>
{(v.ls.showAction) ? (<>
<div style={css("flex: none; padding: 12px 20px 26px; border-top: 1px solid var(--line); background: var(--bar)")}>
<button type="button" className="maco-press" onClick={v.ls.action} disabled={v.ls.disabled} style={css(v.ls.actionStyle)}>{v.ls.actionLabel}</button>
</div>
</>) : null}
{(v.fb.show) ? (<>
<div className="maco-rise maco-scroll" role="status" style={css(v.fb.sheetStyle)}>
<div style={css("display: flex; align-items: flex-end; gap: 6px")}>
<span className="maco-cat-rise" style={css("flex: none; width: 74px; height: 74px; margin: -8px 0 0 -8px")}>
{(v.fb.isCorrect) ? (<><Coach mood="perk" tool="memo" /></>) : null}
{(v.fb.isWrong) ? (<><Coach mood="hint" tool="memo" /></>) : null}
{(v.fb.isRewriteMiss) ? (<><Coach mood="hint" tool="memo" /></>) : null}
</span>
<div className="maco-bubble-in" style={css("position: relative; flex: 1; min-width: 0; margin-bottom: 8px; padding: 11px 14px; border-radius: 16px; background: var(--card); border: 1px solid var(--line)")}>
<span aria-hidden="true" style={css("position: absolute; left: -7px; bottom: 16px; width: 12px; height: 12px; background: var(--card); border-left: 1px solid var(--line); border-bottom: 1px solid var(--line); transform: rotate(45deg)")}></span>
<h2 style={css(v.fb.titleStyle)}>{v.fb.title}</h2>
<p style={css("margin: 3px 0 0; font-size: 15px; line-height: 1.5")}>{v.fb.line}</p>
</div>
</div>
{(v.fb.isWrong) ? (<>
<button type="button" onClick={v.fb.toggleWhy} aria-expanded={v.fb.whyOpen} style={css("align-self: flex-start; height: 36px; padding: 0 2px; border: 0; background: transparent; color: var(--text); font-size: 15px; font-weight: 800; display: inline-flex; align-items: center; gap: 4px; text-decoration: underline; text-underline-offset: 3px")}>왜 틀렸어요?<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css(v.fb.chevron)}><path d="m6 9 6 6 6-6" /></svg></button>
{(v.fb.whyOpen) ? (<>
<div className="maco-unfold" style={css("margin-top: -6px; padding: 12px 14px; border-radius: 14px; background: var(--card)")}>
<p style={css("margin: 0; font-size: 12px; font-weight: 800; color: var(--accent-strong)")}>MACO 코치 설명</p>
<p style={css("margin: 3px 0 0; font-size: 14px; line-height: 1.6")}>{v.fb.why}</p>
</div>
</>) : null}
</>) : null}
{(v.fb.isRewrite) ? (<>
<ul style={css("list-style: none; margin: 0; padding: 12px 14px; border-radius: 14px; background: var(--card); display: flex; flex-direction: column; gap: 8px")}>
{(v.fb.crit || []).map((cr: any, _i0: number) => (<Fragment key={_i0}>
<li style={css("display: flex; gap: 8px; align-items: flex-start; font-size: 14px; line-height: 1.45")}>
{(cr.ok) ? (<><svg viewBox="0 0 24 24" width="18" height="18" fill="none" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-label="들어 있음" style={css("flex: none; margin-top: 1px; stroke: var(--good)")}><path d="m5 12.5 4.5 4.5L19 7.5" /></svg></>) : null}
{(cr.miss) ? (<><svg viewBox="0 0 24 24" width="18" height="18" fill="none" strokeWidth="3" strokeLinecap="round" aria-label="빠짐" style={css("flex: none; margin-top: 1px; stroke: var(--bad)")}><path d="M7 7l10 10M17 7 7 17" /></svg></>) : null}
<span><b>{cr.n}</b> · {cr.note}</span>
</li>
</Fragment>))}
</ul>
<div style={css("padding: 12px 14px; border-radius: 14px; background: var(--card)")}>
<p style={css("margin: 0; font-size: 12px; font-weight: 800; color: var(--sub)")}>예시 답안</p>
<p style={css("margin: 3px 0 0; font-size: 14px; line-height: 1.6")}>{v.fb.example}</p>
</div>
<p style={css("margin: 0; font-size: 12px; color: var(--sub)")}>AI 채점 연결 전이라 준비한 기준으로 확인했어요.</p>
</>) : null}
<button type="button" className="maco-press" onClick={v.fb.next} style={css("margin-top: 2px; width: 100%; min-height: 54px; border: 0; border-radius: 14px; background: var(--text); color: var(--bg); font-size: 17px; font-weight: 800")}>{v.fb.nextLabel}</button>
</div>
</>) : null}
</div>
</>) : null}
{/* ───────── S10 레슨 완료 ───────── */}
{(v.isComplete) ? (<>
<div className="maco-scroll maco-screen" style={css("display: flex; flex-direction: column; height: 100%; overflow-y: auto; padding: 36px 20px 26px")}>
<div style={css("display: flex; flex-direction: column; align-items: center; text-align: center; gap: 6px")}>
{(v.res.sectionDone) ? (<>
<span style={css("width: 150px; height: 150px")}><Coach mood="cheer" tool={v.res.tool} /></span>
<p style={css("margin: 0; font-size: 14px; font-weight: 800; color: var(--sub)")}>섹션 {v.res.secNo} 완료</p>
<h1 style={css("margin: 0; font-size: 24px; line-height: 1.35; font-weight: 800")}>{v.res.secTitle}</h1>
</>) : null}
{(v.res.lessonOnly) ? (<>
<span style={css("width: 140px; height: 140px")}><Coach mood="stamp" tool="memo" /></span>
<h1 style={css("margin: 4px 0 0; font-size: 26px; font-weight: 800")}>레슨 완료!</h1>
</>) : null}
<p style={css("margin: 0; font-size: 15px; color: var(--sub)")}>{v.res.lesson}</p>
</div>
<div style={css("margin-top: 20px; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px")}>
<div style={css("padding: 14px 16px; border-radius: 16px; background: var(--panel); border: 1px solid var(--line)")}>
<p style={css("margin: 0; font-size: 13px; font-weight: 700; color: var(--sub)")}>적립 XP</p>
<p style={css("margin: 2px 0 0; font-size: 28px; font-weight: 800; color: var(--done-text)")}>+{v.res.xp}</p>
</div>
<div style={css("padding: 14px 16px; border-radius: 16px; background: var(--panel); border: 1px solid var(--line)")}>
<p style={css("margin: 0; font-size: 13px; font-weight: 700; color: var(--sub)")}>맞힌 문제</p>
<p style={css("margin: 2px 0 0; font-size: 28px; font-weight: 800")}>{v.res.correct}<span style={css("font-size: 16px; color: var(--sub)")}>/3</span></p>
</div>
</div>
<div style={css("margin-top: 10px; padding: 14px 16px; border-radius: 16px; background: var(--panel)")}>
<p style={css("margin: 0; font-size: 13px; font-weight: 800")}>이번에 보완할 점</p>
<p style={css("margin: 3px 0 0; font-size: 15px; line-height: 1.55")}>{v.res.improve}</p>
</div>
<div style={css("margin-top: 10px; padding: 14px 16px; border-radius: 16px; border: 1px solid var(--line)")}>
<p style={css("margin: 0; font-size: 13px; font-weight: 800")}>{v.res.nextTitle}</p>
<p style={css("margin: 3px 0 0; font-size: 15px; line-height: 1.5")}>{v.res.nextText}</p>
</div>
{(v.res.canApply) ? (<>
<div style={css("margin-top: 10px; padding: 14px 16px; border-radius: 16px; background: var(--accent-soft); display: flex; gap: 12px; align-items: center")}>
<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css("flex: none")}><path d="M4 9 5.5 4h13L20 9" /><path d="M4 9h16v1.5a2.7 2.7 0 0 1-5.3 0 2.7 2.7 0 0 1-5.4 0 2.7 2.7 0 0 1-5.3 0Z" /><path d="M5.5 12.5V20h13v-7.5" /><path d="M10 20v-4h4v4" /></svg>
<p style={css("margin: 0; font-size: 14px; line-height: 1.5")}><b>배운 걸 바로 써 볼까요?</b><br />우리 가게 영업시간·휴무일 안내 문구를 만들어 드려요.</p>
</div>
</>) : null}
<span style={css("flex: 1; min-height: 16px")}></span>
{(v.res.canApply) ? (<>
<button type="button" className="maco-press" onClick={v.res.apply} style={css("margin-top: 16px; width: 100%; height: 56px; border: 0; border-radius: 14px; background: var(--accent); color: var(--on-accent); font-size: 17px; font-weight: 800")}>내 가게에 적용하기</button>
<button type="button" className="maco-press" onClick={v.res.back} style={css("margin-top: 10px; width: 100%; height: 52px; border: 1.5px solid var(--line); border-radius: 14px; background: transparent; color: var(--text); font-size: 16px; font-weight: 800")}>로드맵으로 돌아가기</button>
</>) : null}
{(v.res.noApply) ? (<>
<button type="button" className="maco-press" onClick={v.res.back} style={css("margin-top: 16px; width: 100%; height: 56px; border: 0; border-radius: 14px; background: var(--accent); color: var(--on-accent); font-size: 17px; font-weight: 800")}>로드맵으로 돌아가기</button>
</>) : null}
</div>
</>) : null}
{/* ───────── 내 가게에 적용하기 (영업시간과 휴무일) ───────── */}
{(v.isApply) ? (<>
<div className="maco-screen" style={css("display: flex; flex-direction: column; height: 100%")}>
<header style={css("flex: none; padding: 24px 12px 10px; display: flex; align-items: center; border-bottom: 1px solid var(--line); background: var(--bar)")}>
<button type="button" onClick={v.ap.back} aria-label="레슨 완료 화면으로 돌아가기" style={css("width: 44px; height: 44px; border: 0; background: transparent; color: var(--text); display: flex; align-items: center; justify-content: center")}><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 5-7 7 7 7" /></svg></button>
<h1 style={css("flex: 1; margin: 0; text-align: center; font-size: 18px; font-weight: 800")}>내 가게에 적용하기</h1>
<span style={css("width: 44px")}></span>
</header>
<div className="maco-scroll" style={css("flex: 1; overflow-y: auto; padding: 18px 20px 28px; display: flex; flex-direction: column; gap: 14px")}>
<div style={css("display: flex; align-items: flex-end; gap: 8px")}>
<span style={css("width: 64px; height: 64px; flex: none")}><Coach mood="happy" tool="memo" /></span>
<p style={css("margin: 0 0 8px; padding: 10px 12px; border-radius: 14px; background: var(--panel); font-size: 14px; line-height: 1.5")}>방금 배운 대로, 우리 가게 <b>영업시간과 정기 휴무일</b> 안내 문구를 만들어 봐요.</p>
</div>
<section aria-labelledby="ap-step1" style={css("padding: 16px; border-radius: 16px; background: var(--panel); border: 1px solid var(--line); display: flex; flex-direction: column; gap: 12px")}>
<h2 id="ap-step1" style={css("margin: 0; font-size: 15px; font-weight: 800")}>1. 영업시간과 휴무일 입력</h2>
<div style={css("display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px")}>
<label style={css("display: flex; flex-direction: column; gap: 6px; font-size: 13px; font-weight: 700; color: var(--sub)")}>여는 시간
          <select value={v.ap.open} onChange={v.ap.setOpen} style={css("height: 48px; padding: 0 12px; border-radius: 12px; border: 1.5px solid var(--line); background: var(--card); color: var(--text); font-size: 16px; font-weight: 700")}>
{(v.ap.openOpts || []).map((o: any, _i0: number) => (<Fragment key={_i0}><option value={o}>{o}</option></Fragment>))}
</select>
</label>
<label style={css("display: flex; flex-direction: column; gap: 6px; font-size: 13px; font-weight: 700; color: var(--sub)")}>닫는 시간
          <select value={v.ap.close} onChange={v.ap.setClose} style={css("height: 48px; padding: 0 12px; border-radius: 12px; border: 1.5px solid var(--line); background: var(--card); color: var(--text); font-size: 16px; font-weight: 700")}>
{(v.ap.closeOpts || []).map((o: any, _i0: number) => (<Fragment key={_i0}><option value={o}>{o}</option></Fragment>))}
</select>
</label>
</div>
<div role="group" aria-label="정기 휴무일" style={css("display: flex; flex-direction: column; gap: 8px")}>
<span style={css("font-size: 13px; font-weight: 700; color: var(--sub)")}>정기 휴무일 (여러 개 고를 수 있어요)</span>
<div style={css("display: flex; flex-wrap: wrap; gap: 6px")}>
{(v.ap.days || []).map((d: any, _i0: number) => (<Fragment key={_i0}>
<button type="button" className="maco-press" onClick={d.toggle} aria-pressed={d.on} style={css(d.style)}>{d.label}</button>
</Fragment>))}
<button type="button" className="maco-press" onClick={v.ap.noOff} aria-pressed={v.ap.isNoOff} style={css(v.ap.noOffStyle)}>휴무 없음</button>
</div>
</div>
</section>
<section aria-labelledby="ap-step2" style={css("padding: 16px; border-radius: 16px; background: var(--panel); border: 1px solid var(--line); display: flex; flex-direction: column; gap: 10px")}>
<h2 id="ap-step2" style={css("margin: 0; font-size: 15px; font-weight: 800")}>2. 안내 문구 미리보기·수정</h2>
<div style={css("padding: 12px 14px; border-radius: 12px; background: var(--card); border: 1px solid var(--line)")}>
<p style={css("margin: 0 0 6px; display: flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 800; color: var(--sub)")}><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></svg>손님에게 이렇게 보여요</p>
<p style={css("margin: 0; font-size: 15px; line-height: 1.55; font-weight: 600")}>{v.ap.text}</p>
</div>
<label htmlFor="ap-text" style={css("font-size: 13px; font-weight: 700; color: var(--sub)")}>직접 다듬기</label>
<textarea id="ap-text" value={v.ap.text} onChange={v.ap.setText} rows="3" style={css("width: 100%; resize: none; padding: 12px 14px; border-radius: 12px; border: 2px solid var(--line); background: var(--card); color: var(--text); font-size: 16px; line-height: 1.55")}></textarea>
<div style={css("display: flex; align-items: center; gap: 8px; flex-wrap: wrap")}>
<span style={css("flex: 1; min-width: 160px; font-size: 12px; color: var(--sub)")}>{v.ap.editNote}</span>
{(v.ap.edited) ? (<><button type="button" className="maco-press" onClick={v.ap.resetText} style={css("height: 36px; padding: 0 10px; border: 1px solid var(--line); border-radius: 10px; background: transparent; color: var(--text); font-size: 13px; font-weight: 700")}>입력값으로 다시 만들기</button></>) : null}
</div>
</section>
<section aria-labelledby="ap-step3" style={css("display: flex; flex-direction: column; gap: 10px")}>
<h2 id="ap-step3" style={css("margin: 0; font-size: 15px; font-weight: 800")}>3. 복사하거나 저장하기</h2>
<div style={css("display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px")}>
<button type="button" className="maco-press" onClick={v.ap.copy} style={css("height: 52px; border: 1.5px solid var(--line); border-radius: 14px; background: var(--card); color: var(--text); font-size: 15px; font-weight: 800")}>복사하기</button>
<button type="button" className="maco-press" onClick={v.ap.save} style={css("height: 52px; border: 0; border-radius: 14px; background: var(--accent); color: var(--on-accent); font-size: 15px; font-weight: 800")}>내 가게 정보에 저장</button>
</div>
{(v.ap.hasStatus) ? (<>
<p className="maco-fade" role="status" style={css("margin: 0; padding: 12px 14px; border-radius: 12px; background: var(--good-soft); color: var(--text); font-size: 14px; line-height: 1.5; display: flex; gap: 8px; align-items: flex-start")}><svg viewBox="0 0 24 24" width="18" height="18" fill="none" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css("flex: none; margin-top: 1px; stroke: var(--good)")}><path d="m5 12.5 4.5 4.5L19 7.5" /></svg><span>{v.ap.status}</span></p>
</>) : null}
</section>
<span style={css("flex: 1; min-height: 8px")}></span>
<button type="button" className="maco-press" onClick={v.res.back} style={css("width: 100%; height: 54px; border: 0; border-radius: 14px; background: var(--text); color: var(--bg); font-size: 16px; font-weight: 800")}>로드맵으로 돌아가기</button>
</div>
</div>
</>) : null}
{/* ───────── 전체 과정 완료 ───────── */}
{(v.isAllDone) ? (<>
<div className="maco-scroll maco-fade" style={css("display: flex; flex-direction: column; align-items: center; height: 100%; overflow-y: auto; padding: 40px 20px 26px; text-align: center")}>
<span style={css("width: 170px; height: 170px")}><Coach mood="cheer" tool="memo" /></span>
<p style={css("margin: 8px 0 0; font-size: 14px; font-weight: 800; color: var(--sub)")}>7개 섹션 · 35개 유닛</p>
<h1 style={css("margin: 4px 0 0; font-size: 28px; font-weight: 800")}>전체 과정 완료!</h1>
<p style={css("margin: 8px 0 0; font-size: 15px; line-height: 1.6; color: var(--sub)")}>가게를 찾기 쉽게 만드는 것부터 숫자로 다음 홍보를 고치는 것까지 모두 연습했어요.</p>
<div style={css("margin-top: 20px; width: 100%; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; text-align: left")}>
<div style={css("padding: 14px 16px; border-radius: 16px; background: var(--panel); border: 1px solid var(--line)")}><p style={css("margin: 0; font-size: 13px; color: var(--sub); font-weight: 700")}>맞힌 문제</p><p style={css("margin: 2px 0 0; font-size: 24px; font-weight: 800")}>{v.all.correct}<span style={css("font-size: 15px; color: var(--sub)")}>/105</span></p></div>
<div style={css("padding: 14px 16px; border-radius: 16px; background: var(--panel); border: 1px solid var(--line)")}><p style={css("margin: 0; font-size: 13px; color: var(--sub); font-weight: 700")}>오늘 XP</p><p style={css("margin: 2px 0 0; font-size: 24px; font-weight: 800")}>{v.all.xp}</p></div>
</div>
<span style={css("flex: 1; min-height: 20px")}></span>
<button type="button" className="maco-press" onClick={v.all.review} style={css("width: 100%; height: 54px; border: 0; border-radius: 14px; background: var(--accent); color: var(--on-accent); font-size: 16px; font-weight: 800")}>배운 유닛 다시 연습하기</button>
<button type="button" className="maco-press" onClick={v.all.roadmap} style={css("margin-top: 10px; width: 100%; height: 50px; border: 1px solid var(--line); border-radius: 14px; background: transparent; color: var(--text); font-size: 15px; font-weight: 700")}>로드맵 보기</button>
</div>
</>) : null}
</div>
{(v.showTabs) ? (<>
<nav aria-label="탭" style={css("flex: none; height: 64px; border-top: 1px solid var(--line); display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); background: var(--bar)")}>
{(v.tabs || []).map((tb: any, _i0: number) => (<Fragment key={_i0}>
<button type="button" onClick={tb.go} aria-current={tb.current} style={css(tb.style)}>
{(tb.on) ? (<><span aria-hidden="true" style={css("position: absolute; top: -1px; left: 24%; right: 24%; height: 3px; border-radius: 0 0 3px 3px; background: var(--text)")}></span></>) : null}
{(tb.i.t) ? (<><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 5.5C6.5 4.5 9.5 4.5 12 6c2.5-1.5 5.5-1.5 8-.5V19c-2.5-1-5.5-1-8 .5-2.5-1.5-5.5-1.5-8-.5Z" /><path d="M12 6v13.5" /></svg></>) : null}
{(tb.i.e) ? (<><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="5" y="4" width="14" height="17" rx="2" /><path d="M9 3.5h6v3H9z" /><path d="m9 13 2 2 4-4" /></svg></>) : null}
{(tb.i.s) ? (<><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 9 5.5 4h13L20 9" /><path d="M4 9h16v1.5a2.7 2.7 0 0 1-5.3 0 2.7 2.7 0 0 1-5.4 0 2.7 2.7 0 0 1-5.3 0Z" /><path d="M5.5 12.5V20h13v-7.5" /><path d="M10 20v-4h4v4" /></svg></>) : null}
{(tb.i.r) ? (<><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 4h8v5a4 4 0 0 1-8 0Z" /><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8" /></svg></>) : null}
{(tb.i.m) ? (<><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 20c1.5-4 4.5-6 8-6s6.5 2 8 6" /></svg></>) : null}
        {tb.label}
      </button>
</Fragment>))}
</nav>
</>) : null}
</div>
</>
  );
}
