'use client';

import { useEffect, type ReactNode } from 'react';

/** 가운데 확인 창: 가운데 제목 + 내용. open이 false면 그리지 않는다. Esc로 닫힌다 */
export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="coach-fade fixed inset-0 z-50 flex items-center justify-center bg-overlay px-8" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} className="coach-pop w-full max-w-sm rounded-card bg-bg p-6 text-center shadow-float" onClick={(e) => e.stopPropagation()}>
        <h2 className="mb-3 text-heading font-bold">{title}</h2>
        {children}
      </div>
    </div>
  );
}
