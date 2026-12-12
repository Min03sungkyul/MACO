import type { ReactNode } from 'react';

type Tone = 'neutral' | 'accent' | 'good' | 'bad' | 'achieve' | 'caution';
const TONE: Record<Tone, string> = {
  neutral: 'bg-soft text-body',
  accent: 'bg-accent-soft text-accent',
  good: 'bg-good-soft text-good',
  bad: 'bg-bad-soft text-bad',
  achieve: 'bg-achieve text-bg',
  caution: 'bg-caution-soft text-caution',
};

/** 작은 꼬리표: 연한 바탕 + 진한 글자, 각진 모서리 */
export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: Tone }) {
  return <span className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-tag px-1.5 py-0.5 text-micro font-bold ${TONE[tone]}`}>{children}</span>;
}
