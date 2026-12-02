'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { QueryView } from '@/components/ui';
import { buildRoadmap, currentUnit, sectionVars, type RoadmapSection, type RoadmapUnit } from '@/components/training/sections';
import { usePath } from '@/lib/api/training';

/**
 * 전체 과정 (담당: 주승준). 시안: docs/design/training-prototype (전체 과정 화면)
 * 접힌 섹션은 '섹션 N · 제목 · n/5 완료' 한 줄, 펼치면 유닛 제목과 상태를 한 줄씩. 지금 할 유닛에 '이어서 하기'.
 * 유닛을 누르면 설명이 열린다. 긴 글은 자르지 않고 줄바꿈한다.
 */
export default function TrainingSectionsPage() {
  const path = usePath();
  const sections = useMemo(() => (path.data ? buildRoadmap(path.data.units) : []), [path.data]);
  const current = currentUnit(sections);
  const [openNos, setOpenNos] = useState<Record<number, boolean> | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  // 처음에는 지금 할 유닛이 있는 섹션만 펼친다
  const isOpen = (no: number) => (openNos ? !!openNos[no] : no === (current?.sectionNo ?? 1));
  const toggle = (no: number) => setOpenNos((o) => ({ ...(o ?? { [current?.sectionNo ?? 1]: true }), [no]: !isOpen(no) }));
  const doneTotal = sections.reduce((n, s) => n + s.doneCount, 0);

  return (
    <main className="flex flex-col gap-3">
      <header className="sticky top-0 z-10 -mx-page flex h-14 items-center border-b border-line bg-bg px-page">
        <Link href="/training" aria-label="로드맵으로 돌아가기" className="-ml-2 flex h-11 w-11 items-center justify-center text-ink">
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m15 5-7 7 7 7" />
          </svg>
        </Link>
        <h1 className="flex-1 pr-9 text-center text-lg font-bold">전체 과정</h1>
      </header>

      <QueryView query={path} isEmpty={(d) => d.units.length === 0} empty={{ title: '아직 과정이 없어요' }}>
        {() => (
          <>
            <p className="text-sm text-sub">유닛 {doneTotal}/35 완료 · 섹션을 누르면 유닛이 펼쳐져요.</p>
            {sections.map((s) => (
              <SectionCard
                key={s.no}
                section={s}
                open={isOpen(s.no)}
                isCurrent={s.no === current?.sectionNo}
                onToggle={() => toggle(s.no)}
                picked={picked}
                onPick={(key) => setPicked(picked === key ? null : key)}
              />
            ))}
          </>
        )}
      </QueryView>
    </main>
  );
}

function SectionCard({ section, open, isCurrent, onToggle, picked, onPick }: {
  section: RoadmapSection;
  open: boolean;
  isCurrent: boolean;
  onToggle: () => void;
  picked: string | null;
  onPick: (key: string) => void;
}) {
  return (
    <section
      aria-label={`섹션 ${section.no} ${section.title}, ${section.doneCount}/5 완료${isCurrent ? ', 지금 진행 중' : ''}`}
      style={{
        ...sectionVars(section.no),
        background: 'var(--sec-tint)',
        boxShadow: `inset 5px 0 0 var(--sec)${isCurrent ? ', 0 0 0 1px var(--color-accent)' : ''}`,
      }}
      className={`rounded-[18px] border ${isCurrent ? 'border-accent' : 'border-line'}`}
    >
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex min-h-14 w-full items-center gap-2.5 py-3 pl-4 pr-3 text-left">
        <span className="inline-flex h-6 shrink-0 items-center rounded-[7px] px-2.5 text-xs font-extrabold text-bg" style={{ background: 'var(--sec)' }}>
          섹션 {section.no}
        </span>
        <span className="min-w-0 flex-1 text-[15px] font-extrabold leading-snug [word-break:keep-all]">{section.title}</span>
        <span className="shrink-0 text-[13px] font-extrabold tabular-nums text-body">{section.doneCount}/5 완료</span>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`shrink-0 text-sub transition-transform ${open ? 'rotate-180' : ''}`}>
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      {open && (
        <ol className="flex flex-col gap-1 px-2.5 pb-2.5">
          {section.units.map((u) => (
            <UnitLine key={u.key} unit={u} picked={picked === u.key} onPick={() => onPick(u.key)} />
          ))}
        </ol>
      )}
    </section>
  );
}

function UnitLine({ unit, picked, onPick }: { unit: RoadmapUnit; picked: boolean; onPick: () => void }) {
  const open = unit.status === 'OPEN';
  const done = unit.status === 'DONE';
  const label = done ? '완료' : open ? '지금 할 유닛' : unit.status === 'SOON' ? '준비 중' : '잠김';
  return (
    <li
      className="rounded-option pr-1.5"
      style={open ? { background: 'color-mix(in srgb, var(--sec) 12%, transparent)', boxShadow: 'inset 0 0 0 1.5px var(--sec)' } : undefined}
    >
      <div className="flex min-h-12 items-center gap-2">
        <button type="button" onClick={onPick} aria-expanded={picked} aria-label={`${unit.name}, ${label}, 설명 ${picked ? '접기' : '보기'}`} className="flex min-h-12 min-w-0 flex-1 items-center gap-2.5 py-2 pl-1.5 pr-1 text-left">
          <StateDot unit={unit} />
          <span className={`min-w-0 flex-1 text-sm leading-snug [word-break:keep-all] ${open ? 'font-extrabold text-ink' : done ? 'font-semibold text-ink' : 'font-semibold text-sub'}`}>{unit.name}</span>
        </button>
        {open && unit.lessonId != null && (
          <Link href={`/training/lesson/${unit.lessonId}`} className="flex h-9 shrink-0 items-center whitespace-nowrap rounded-[10px] px-3 text-[13px] font-extrabold text-bg" style={{ background: 'var(--sec)' }}>
            이어서 하기
          </Link>
        )}
      </div>
      {picked && (
        <div className="pb-2.5 pl-[42px] pr-1.5">
          <p className="text-[13px] leading-normal text-sub">{unit.status === 'SOON' ? '이 유닛의 레슨은 준비 중이에요.' : unit.status === 'LOCKED' ? '앞 유닛을 마치면 열려요.' : unit.point}</p>
          {done && unit.lessonId != null && (
            <Link href={`/training/lesson/${unit.lessonId}`} className="mt-2 inline-flex h-9 items-center rounded-[10px] border border-line px-3 text-[13px] font-bold text-ink">
              다시 연습
            </Link>
          )}
        </div>
      )}
    </li>
  );
}

function StateDot({ unit }: { unit: RoadmapUnit }) {
  if (unit.status === 'DONE')
    return (
      <span className="flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-lg" style={{ background: 'var(--sec)' }} aria-hidden="true">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" className="stroke-bg"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
      </span>
    );
  if (unit.status === 'OPEN')
    return (
      <span className="flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-lg border-2 bg-bg" style={{ borderColor: 'var(--sec)' }} aria-hidden="true">
        <svg viewBox="0 0 24 24" width="13" height="13" style={{ fill: 'var(--sec)' }}><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" /></svg>
      </span>
    );
  return (
    <span className="flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-lg border border-line bg-soft" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="12" height="12" className="fill-sub"><path d="M7 10V8a5 5 0 0 1 10 0v2h.5A1.5 1.5 0 0 1 19 11.5v8A1.5 1.5 0 0 1 17.5 21h-11A1.5 1.5 0 0 1 5 19.5v-8A1.5 1.5 0 0 1 6.5 10H7Zm2 0h6V8a3 3 0 0 0-6 0v2Z" /></svg>
    </span>
  );
}
