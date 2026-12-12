import type { ReactNode } from 'react';
import { DisplayNum } from './ui';

/**
 * 이번 주 할 일 "배번" 카드 (Figma Mission bib). 레디·셋·고 달리기 콘셉트:
 * 사장님 가슴에 다는 번호표처럼, 이번 주 할 일 하나를 크게 보여 준다. 네 귀퉁이 구멍은 옷핀 자리.
 */
export function MissionBib({ head, week, big, title, sub, steps, note, tone = 'accent', stamp }: {
  head: string;
  week: string;
  big: string;
  title: string;
  sub: string;
  steps?: { total: number; done: number };
  note?: ReactNode;
  tone?: 'accent' | 'rest' | 'done';
  stamp?: string;
}) {
  const headBg = tone === 'rest' ? 'bg-sub' : tone === 'done' ? 'bg-good' : 'bg-accent';
  return (
    <div className={`relative overflow-hidden rounded-[18px] border-[3px] border-ink bg-bg ${tone === 'rest' ? 'opacity-80' : ''}`}>
      <div className={`flex h-11 items-center justify-between px-9 text-[15px] font-bold text-bg ${headBg}`}>
        <span>{head}</span>
        <span>{week}</span>
      </div>
      {(['top-2.5 left-2.5', 'top-2.5 right-2.5', 'bottom-2.5 left-2.5', 'bottom-2.5 right-2.5'] as const).map((pos) => (
        <span key={pos} aria-hidden className={`absolute ${pos} z-10 size-3.5 rounded-full border-2 border-ink bg-bg`} />
      ))}
      <div className="px-6 pt-1 pb-6 text-center">
        <p className={`glyph-mid font-display leading-[1.05] tracking-[-0.02em] text-ink tabular-nums pr-[0.03em] ${stamp ? 'text-[76px]' : 'text-[92px]'}`}><DisplayNum text={big} /></p>
        <p className="mt-1 text-[21px] font-extrabold">{title}</p>
        <p className="mt-1 text-[15px] text-body">{sub}</p>
        {steps && (
          <div className="mx-auto mt-4 flex max-w-[280px] gap-1.5" aria-label={`${steps.total}단계 중 ${steps.done}단계 끝`}>
            {Array.from({ length: steps.total }, (_, i) => <span key={i} className={`h-1.5 flex-1 rounded-full ${i < steps.done ? (tone === 'done' ? 'bg-good' : 'bg-accent') : 'bg-off'}`} />)}
          </div>
        )}
        {note && <p className="mt-2 text-[13px] text-body">{note}</p>}
      </div>
      {stamp && (
        <span className="coach-pop absolute top-[62px] right-4 flex size-16 rotate-12 items-center justify-center rounded-full border-[3px] border-good bg-bg font-display text-[20px] text-good">
          <span className="glyph-mid">{stamp}</span>
        </span>
      )}
    </div>
  );
}

/** 1단계 → 2단계 진행 점 4개 (혼자 함 칸 수) */
export function LevelDots({ n, total }: { n: number; total: number }) {
  return (
    <span className="flex gap-1" aria-hidden>
      {Array.from({ length: total }, (_, i) => <span key={i} className={`size-3 rounded-full ${i < n ? 'bg-accent' : 'border-[1.5px] border-dashed border-sub'}`} />)}
    </span>
  );
}
