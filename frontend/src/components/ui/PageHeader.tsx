'use client';

import { useRouter } from 'next/navigation';
import type { ReactNode } from 'react';

/** 흐름 화면 위쪽: 왼쪽 뒤로·닫기 · 가운데 제목 · 오른쪽 (진행 단계 등) */
export function PageHeader({ title, onBack, close, right }: { title?: string; onBack?: () => void; close?: boolean; right?: ReactNode }) {
  const router = useRouter();
  return (
    <header className="sticky top-0 z-10 grid h-14 grid-cols-[44px_1fr_auto] items-center bg-bg">
      <button type="button" aria-label={close ? '닫기' : '뒤로'} onClick={onBack ?? (() => router.back())} className="-ml-2 flex size-11 items-center justify-center text-ink">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          {close ? <><path d="M18 6 6 18" /><path d="m6 6 12 12" /></> : <><path d="m12 19-7-7 7-7" /><path d="M19 12H5" /></>}
        </svg>
      </button>
      <h1 className="truncate px-2 text-center text-[17px] font-semibold">{title}</h1>
      <div className="flex min-w-11 justify-end">{right}</div>
    </header>
  );
}
