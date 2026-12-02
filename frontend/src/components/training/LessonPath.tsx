import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';
import { MakoPeek } from './Mako';
import { sectionVars, type RoadmapSection, type RoadmapUnit } from './sections';

/** 키캡 가로 위치(px, 박스 가운데 기준). 유닛 5개가 왼쪽·오른쪽으로 번갈아 놓인다 */
const OFFSET = [-46, 46, -46, 46, -46];
/** 키캡 한 줄 높이와 키캡 위·아래 여백 (시안 수치) */
const ROW_H = 104;

/** 섹션 색 위에 섞는 색: 진한 쪽은 ink, 옅은 쪽은 bg */
const deep = (pct: number) => `color-mix(in srgb, var(--sec) ${pct}%, var(--color-ink))`;
const light = (pct: number) => `color-mix(in srgb, var(--sec) ${pct}%, var(--color-bg))`;

type Props = {
  section: RoadmapSection;
  /** 지금 할 유닛 (마코가 그 키캡 위에 앉는다) */
  currentKey: string | null;
  /** 상세 카드가 열린 유닛 */
  selected: string | null;
  onSelect: (key: string | null) => void;
};

/**
 * S6 섹션 하나 (시안 docs/design/training-prototype/Main.dc.html):
 * 섹션 색 헤더 + 옅은 섹션 색 묶음 안에 유닛 키캡 5개(지그재그) + 같은 섹션 안에서만 잇는 점선 + 양옆 상점가 창문.
 * 유닛을 마칠 때마다 그 키캡 높이의 양쪽 창문에 섹션 색 불이 켜진다.
 */
export function SectionPath({ section, currentKey, selected, onSelect }: Props) {
  const pct = Math.round((section.doneCount / section.units.length) * 100);
  const locked = section.units.every((u) => u.status === 'LOCKED' || u.status === 'SOON');
  const allSoon = section.units.every((u) => u.status === 'SOON');
  const statusText = section.doneCount === section.units.length ? '완료' : allSoon ? '준비 중' : locked && section.doneCount === 0 ? '잠김' : `${section.doneCount}/5 완료`;

  return (
    <section id={`section-${section.no}`} data-section-no={section.no} aria-label={`섹션 ${section.no} ${section.title}`} style={sectionVars(section.no)} className="scroll-mt-24">
      <div
        className="rounded-[18px]"
        style={{ background: 'color-mix(in srgb, var(--sec-tint) 50%, var(--color-page))', boxShadow: 'inset 0 0 0 1px color-mix(in srgb, var(--sec) 35%, transparent)' }}
      >
        <header
          className="relative min-h-[134px] overflow-hidden rounded-[18px] border py-3 pl-[18px] pr-3.5"
          style={{ background: 'var(--sec-tint)', borderColor: 'color-mix(in srgb, var(--sec) 55%, transparent)', boxShadow: 'inset 5px 0 0 var(--sec)' }}
        >
          <div className="flex h-[22px] items-center justify-between gap-2.5">
            <span className="inline-flex h-[22px] items-center rounded-[7px] px-2.5 text-xs font-extrabold text-bg" style={{ background: 'var(--sec)' }}>
              섹션 {section.no}
            </span>
            <span className="inline-flex h-[22px] shrink-0 items-center rounded-full bg-bg/75 px-2.5 text-xs font-extrabold text-ink">{statusText}</span>
          </div>
          <h2 className="mt-2 text-[17px] font-extrabold leading-snug text-ink [word-break:keep-all]">{section.title}</h2>
          <p className="mb-4 mt-1 text-[13px] leading-[19px] text-body [word-break:keep-all]">{section.goal}</p>
          <div
            role="progressbar"
            aria-label={`섹션 ${section.no} 진행 ${section.doneCount}/5`}
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
            className="absolute bottom-3 left-[18px] right-3.5 h-1 overflow-hidden rounded-full bg-bg/80"
          >
            <div className="h-full rounded-full transition-[width] duration-300" style={{ width: `${pct}%`, background: 'var(--sec)' }} />
          </div>
        </header>

        <ol className="pb-1 pt-1">
          {section.units.map((unit, i) => (
            <UnitRow
              key={unit.key}
              unit={unit}
              x={OFFSET[i]}
              prev={i > 0 ? { x: OFFSET[i - 1], unit: section.units[i - 1] } : null}
              isCurrent={unit.key === currentKey}
              expanded={selected === unit.key}
              onToggle={() => onSelect(selected === unit.key ? null : unit.key)}
            />
          ))}
        </ol>
      </div>
    </section>
  );
}

function UnitRow({ unit, x, prev, isCurrent, expanded, onToggle }: {
  unit: RoadmapUnit;
  x: number;
  prev: { x: number; unit: RoadmapUnit } | null;
  isCurrent: boolean;
  expanded: boolean;
  onToggle: () => void;
}) {
  const done = unit.status === 'DONE';
  const open = unit.status === 'OPEN';
  const reachable = done || open;
  const pathOn = prev?.unit.status === 'DONE' && reachable;

  return (
    <li id={`unit-${unit.key}`} data-unit-key={unit.key} className="relative">
      {/* 양옆 상점가: 이 유닛 높이의 창문. 완료하면 섹션 색으로 불이 켜진다 */}
      <Street side="left" lit={done} />
      <Street side="right" lit={done} />

      <div className="relative" style={{ height: ROW_H }}>
        {prev && (
          <svg width="2" height={ROW_H} aria-hidden="true" className="absolute left-1/2 overflow-visible" style={{ top: -ROW_H / 2 }}>
            <line
              x1={prev.x}
              y1="0"
              x2={x}
              y2={ROW_H}
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray={reachable ? undefined : '2 8'}
              style={{ stroke: pathOn ? 'var(--sec)' : 'var(--color-off)' }}
            />
          </svg>
        )}
        <Keycap unit={unit} x={x} expanded={expanded} onClick={onToggle} />
        {isCurrent && !expanded && (
          <span className="pointer-events-none absolute z-[2] motion-safe:animate-maco-peek" style={{ left: `calc(50% + ${x - 20}px)`, top: -12 }}>
            <MakoPeek size={40} />
          </span>
        )}
      </div>

      {expanded && <UnitCard unit={unit} x={x} />}
    </li>
  );
}

function Street({ side, lit }: { side: 'left' | 'right'; lit: boolean }) {
  const win = lit ? light(85) : 'var(--color-street-window)';
  const style: CSSProperties = {
    [side]: 'calc(-1 * var(--spacing-page))',
    width: 'var(--spacing-page)',
    backgroundColor: 'var(--color-street)',
    backgroundImage: `linear-gradient(90deg, var(--color-street) 0 6px, transparent 6px 18px, var(--color-street) 18px 24px), repeating-linear-gradient(180deg, transparent 0 11px, ${win} 11px 41px, transparent 41px 52px)`,
  };
  return <span aria-hidden="true" className="absolute inset-y-0 transition-colors" style={style} />;
}

/** 둥근 사각 키캡: 윗면 + 아래 두께. 완료 = 섹션 색 + 발바닥 도장, 지금 할 수 있음 = 옅은 섹션 색 + 테두리 + 재생, 잠김·준비 중 = 회색 */
function Keycap({ unit, x, expanded, onClick }: { unit: RoadmapUnit; x: number; expanded: boolean; onClick: () => void }) {
  const done = unit.status === 'DONE';
  const open = unit.status === 'OPEN';
  const stateText = done ? '완료, 다시 연습 가능' : open ? '시작 가능' : unit.status === 'SOON' ? '준비 중' : '잠김';
  const top: CSSProperties = done
    ? { background: 'var(--sec)', border: `2px solid ${deep(80)}` }
    : open
      ? { background: light(10), border: '2.5px solid var(--sec)' }
      : { background: 'var(--color-soft)', border: '1.5px solid var(--color-line)' };
  const base = done ? deep(62) : open ? `color-mix(in srgb, var(--sec-tint) 78%, var(--color-ink))` : 'var(--color-off)';

  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={expanded}
      aria-label={`유닛 ${unit.no} ${unit.name}, ${stateText}`}
      className="group absolute top-5 z-[1] h-16 w-[62px]"
      style={{ left: `calc(50% + ${x - 31}px)` }}
    >
      <span aria-hidden="true" className="absolute inset-x-0 top-1.5 h-[58px] rounded-[18px]" style={{ background: base }} />
      <span
        className="absolute inset-x-0 top-0 flex h-[58px] items-center justify-center rounded-[18px] transition-transform duration-100 group-active:translate-y-1.5"
        style={top}
      >
        {done ? <PawStamp /> : open ? <PlayIcon /> : <LockIcon />}
      </span>
    </button>
  );
}

/** 유닛을 누르면 아래에 열리는 카드 */
function UnitCard({ unit, x }: { unit: RoadmapUnit; x: number }) {
  const meta = { DONE: '완료', OPEN: '시작 가능', LOCKED: '잠김', SOON: '준비 중' }[unit.status];
  return (
    <div className="relative z-[2] pb-4 pt-2.5">
      <div className="relative rounded-card border border-line bg-bg p-4 shadow-[0_6px_16px_rgb(0_0_0/0.08)]">
        <span aria-hidden="true" className="absolute -top-2 h-4 w-4 rotate-45 border-l border-t border-line bg-bg" style={{ left: `calc(50% + ${x - 8}px)` }} />
        <p className="text-xs font-extrabold text-sub">섹션 {unit.sectionNo} · 유닛 {unit.no} · {meta}</p>
        <h3 className="mt-1 text-lg font-extrabold leading-snug">{unit.name}</h3>
        <p className="mt-1 text-sm leading-relaxed text-sub">{unit.point}</p>
        {unit.status === 'DONE' && unit.bestAccuracy != null && <p className="mt-2 text-[13px] font-bold text-sub">최고 정답률 {unit.bestAccuracy}% · 다시 연습해도 기록이 남아요</p>}
        {unit.lessonId != null && (unit.status === 'OPEN' || unit.status === 'DONE') && (
          <Link
            href={`/training/lesson/${unit.lessonId}`}
            className="mt-3 flex h-[50px] w-full items-center justify-center rounded-button text-base font-extrabold"
            style={unit.status === 'OPEN' ? { background: 'var(--sec)', color: 'var(--color-bg)' } : { border: '1px solid var(--color-line)', color: 'var(--color-ink)' }}
          >
            {unit.status === 'OPEN' ? '레슨 시작' : '다시 연습'}
          </Link>
        )}
        {unit.status === 'LOCKED' && <Notice>앞 유닛을 마치면 열려요.</Notice>}
        {unit.status === 'SOON' && <Notice>이 유닛의 레슨은 준비 중이에요. 다음 유닛으로 넘어가도 괜찮아요.</Notice>}
      </div>
    </div>
  );
}

function Notice({ children }: { children: ReactNode }) {
  return <p role="status" className="mt-3 rounded-option bg-soft px-3.5 py-3 text-sm text-body">{children}</p>;
}

/** 완료 도장: 점선 원 + 발바닥 + 체크 */
function PawStamp() {
  return (
    <svg viewBox="0 0 32 32" width="34" height="34" aria-hidden="true" className="overflow-visible">
      <circle cx="16" cy="16" r="14.5" fill="none" strokeWidth="1.4" strokeDasharray="2.4 2.2" style={{ stroke: 'var(--color-bg)', opacity: 0.6 }} />
      <g style={{ fill: 'var(--color-bg)' }}>
        <circle cx="8.6" cy="11.6" r="2.7" />
        <circle cx="13.2" cy="7.6" r="2.7" />
        <circle cx="18.8" cy="7.6" r="2.7" />
        <circle cx="23.4" cy="11.6" r="2.7" />
        <path d="M16 14.2c-5.2 0-9 4.2-9 8 0 2.8 2.1 4.2 4.4 4.2 1.7 0 2.9-.9 4.6-.9s2.9.9 4.6.9c2.3 0 4.4-1.4 4.4-4.2 0-3.8-3.8-8-9-8Z" />
      </g>
      <path d="m12.4 21 2.6 2.6 4.8-5" fill="none" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" style={{ stroke: 'var(--sec)' }} />
    </svg>
  );
}

const PlayIcon = () => (
  <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true" style={{ fill: 'var(--sec)' }}>
    <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" />
  </svg>
);

const LockIcon = () => (
  <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" style={{ fill: 'var(--color-sub)' }}>
    <path d="M7 10V8a5 5 0 0 1 10 0v2h.5A1.5 1.5 0 0 1 19 11.5v8A1.5 1.5 0 0 1 17.5 21h-11A1.5 1.5 0 0 1 5 19.5v-8A1.5 1.5 0 0 1 6.5 10H7Zm2 0h6V8a3 3 0 0 0-6 0v2Z" />
  </svg>
);
