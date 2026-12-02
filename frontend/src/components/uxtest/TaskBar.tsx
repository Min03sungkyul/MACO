'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { TASKS } from '@/lib/uxtest/protocol';
import { endTask, useUxDb } from '@/lib/uxtest/store';

const mmss = (sec: number) => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

/**
 * 과업 진행 막대 (사용자 평가 중에만). 앱 어느 화면에서도 맨 위에 떠 있다 (트레이닝 데모 화면 z-30보다 위).
 * 참가자가 "다 했어요"라고 말하면 진행자가 [다 했어요]를, 포기하면 [그만하기]를 누른다.
 */
export function TaskBar() {
  const db = useUxDb();
  const path = usePathname();
  const router = useRouter();
  const [now, setNow] = useState(0);
  const [open, setOpen] = useState(false);
  const at = db.activeTask;

  useEffect(() => {
    if (!at) return;
    const tick = () => setNow(Date.now());
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [at]);

  if (!at || path.startsWith('/uxtest')) return null;
  const def = TASKS.find((t) => t.id === at.taskId);
  const sec = Math.max(0, Math.floor((now - at.startedAt) / 1000));
  const over = def ? sec > def.limitSec : false;

  const finish = (by: 'done' | 'giveup' | 'timeout') => {
    endTask(by);
    setOpen(false);
    router.push('/uxtest');
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 top-1 z-[100] mx-auto flex max-w-app justify-center px-2">
      <div className="pointer-events-auto flex flex-col items-center gap-1">
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open}
          className={`flex items-center gap-2 rounded-full px-3 py-1 text-xs font-bold shadow-lg ${over ? 'bg-bad text-bg' : 'bg-ink text-bg'}`}>
          <span className="size-2 animate-pulse rounded-full bg-achieve" aria-hidden />
          과업 {at.taskId} · {mmss(sec)}{over ? ' · 시간 초과' : ''}
          <span className="rounded-full bg-bg/20 px-2">끝내기</span>
        </button>
        {open && (
          <div className="flex gap-1 rounded-card bg-ink p-1 shadow-lg">
            <button type="button" onClick={() => finish('done')} className="rounded-option bg-good px-3 py-2 text-sm font-bold text-bg">다 했어요</button>
            <button type="button" onClick={() => finish(over ? 'timeout' : 'giveup')} className="rounded-option bg-bad px-3 py-2 text-sm font-bold text-bg">그만하기</button>
            <button type="button" onClick={() => setOpen(false)} className="rounded-option px-3 py-2 text-sm text-bg">계속</button>
          </div>
        )}
      </div>
    </div>
  );
}
