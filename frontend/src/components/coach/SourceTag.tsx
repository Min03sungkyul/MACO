import type { Source } from '@/lib/connect/types';

/** 값의 출처 표시: 실제 API · AI(Claude/Gemini) · 캡처 · 사장님 입력 · 예시 */
const LABEL: Record<Source | 'none', string> = { api: '실제', claude: 'AI · Claude', gemini: 'AI · Gemini', capture: '캡처', input: '입력', example: '예시', none: '확인 전' };
const TONE: Record<Source | 'none', string> = {
  api: 'bg-good-soft text-good',
  claude: 'bg-accent-soft text-accent',
  gemini: 'bg-accent-soft text-accent',
  capture: 'bg-accent-soft text-accent',
  input: 'bg-highlight-soft text-ink',
  example: 'bg-soft text-sub',
  none: 'bg-soft text-sub',
};

export function SourceTag({ source, className = '' }: { source: Source | 'none'; className?: string }) {
  return <span className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11px] font-bold ${TONE[source]} ${className}`}>{LABEL[source]}</span>;
}
