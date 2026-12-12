import { Button } from './Button';

/** 에러 상태: 서버가 준 한국어 메시지 + 다시 시도 */
export function ErrorState({ message, onRetry }: { message?: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-2 px-6 py-14 text-center">
      <span aria-hidden className="mb-2 flex size-14 items-center justify-center rounded-full bg-bad-soft text-2xl font-bold text-bad">!</span>
      <p className="text-heading font-bold text-ink">문제가 생겼어요</p>
      <p className="text-caption text-sub">{message ?? '잠시 후 다시 시도해 주세요'}</p>
      {onRetry && <div className="mt-3"><Button variant="soft" full={false} onClick={onRetry}>다시 시도</Button></div>}
    </div>
  );
}
