'use client';

import { useEffect, type ReactNode } from 'react';

/** 아래에서 올라오는 창: 손잡이 · 가운데 제목 · 오른쪽 닫기. Esc로도 닫힌다 */
export function BottomSheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title?: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="coach-fade fixed inset-0 z-50 flex items-end justify-center bg-overlay" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}
        className="coach-sheet max-h-[85dvh] w-full max-w-app overflow-y-auto rounded-t-sheet bg-bg px-5 pt-2.5 pb-[calc(env(safe-area-inset-bottom)+24px)] shadow-sheet">
        <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-line" />
        <div className="relative mb-3 flex min-h-11 items-center justify-center">
          {title && <h2 className="px-10 text-center text-[17px] font-bold">{title}</h2>}
          <button type="button" aria-label="닫기" onClick={onClose} className="absolute top-0 right-[-8px] flex size-11 items-center justify-center text-xl text-sub">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}
