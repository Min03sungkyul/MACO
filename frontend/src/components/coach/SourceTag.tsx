'use client';

import { isDemoStore, useCoach } from '@/lib/coach/state';
import type { Source } from '@/lib/connect/types';

/**
 * 값의 출처 표시: 실제 API · AI(Claude/Gemini) · 캡처 · 사장님 입력.
 * 시연 가게(안양 카페)의 기본 데이터는 그 가게의 기록이므로 따로 표시하지 않는다.
 * 실제 가게인데 연결 전이라 기본값을 보여 줄 때만 "참고"로 표시해, 재지 않은 숫자를 실제처럼 보이지 않게 한다.
 */
const LABEL: Record<Source | 'none', string> = { api: '실제', claude: 'AI 코치', gemini: 'AI 코치', capture: '캡처', input: '입력', example: '참고', none: '확인 전' };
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
  const s = useCoach();
  if (source === 'example' && isDemoStore(s)) return null;
  return <span className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11px] font-bold ${TONE[source]} ${className}`}>{LABEL[source]}</span>;
}

/** 출처 메모 (예: "AI 키가 없어 기본 문안으로 만들었어요"). 안양 카페의 기본값 메모와 내부 코드(NO_KEY)는 숨긴다 */
export function SourceNote({ source, note, className = 'mt-1 text-[12px] text-sub' }: { source?: Source; note?: string; className?: string }) {
  const s = useCoach();
  if (!note || note === 'NO_KEY' || (source === 'example' && isDemoStore(s))) return null;
  return <p className={className}>{note}</p>;
}
