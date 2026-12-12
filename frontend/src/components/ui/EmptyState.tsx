import type { ReactNode } from 'react';

/** 빈 상태: 가운데 아이콘 원 + 이유 + 다음 행동 하나 */
export function EmptyState({ title, description, action, icon }: { title: string; description?: string; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 px-6 py-14 text-center">
      <span aria-hidden className="mb-2 flex size-14 items-center justify-center rounded-full bg-soft text-2xl text-sub">{icon ?? '·'}</span>
      <p className="text-heading font-bold text-ink">{title}</p>
      {description && <p className="text-caption text-sub">{description}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}
