'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { TASKS } from '@/lib/uxtest/protocol';
import { bump, currentTaskRecord, nextTask, useUxDb } from '@/lib/uxtest/store';

const mmss = (sec: number) => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

/**
 * 과업 진행 막대 (사용자 평가 중에만). 앱 어느 화면에서도 맨 위에 떠 있다 (트레이닝 데모 화면 z-30보다 위).
 * 과업 T1~T5를 평가 화면으로 돌아오지 않고 이어서 한다.
 * - 참가자가 "다 했어요" → 진행자가 [다음 과업 ▶]. 시간이 자동으로 나뉘고 다음 목표가 보인다.
 * - 포기·시간 초과 → [건너뛰기]
 * - 도움 요청·오류는 과업 중에 바로 센다.
 * 화면 이동은 참가자에게 맡긴다 (다음 과업을 스스로 찾는 것도 측정 대상).
 */
export function TaskBar() {
  const db = useUxDb();
  const path = usePathname();
  const router = useRouter();
  const [now, setNow] = useState(0);
  const [open, setOpen] = useState(true);
  const [shownTask, setShownTask] = useState<string | null>(null);
  const at = db.activeTask;

  useEffect(() => {
    if (!at) return;
    const tick = () => setNow(Date.now());
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [at]);

  // 새 목표를 보여 준 뒤 10초가 지나면 앱 화면을 가리지 않게 접는다 (누르면 다시 펼쳐짐)
  useEffect(() => {
    if (!open) return;
    const id = setTimeout(() => setOpen(false), 10000);
    return () => clearTimeout(id);
  }, [open, shownTask]);

  // 과업이 바뀌면 새 목표를 펼쳐서 보여 준다
  if (at && shownTask !== at.taskId) {
    setShownTask(at.taskId);
    setOpen(true);
  }

  if (!at || path.startsWith('/uxtest')) return null;
  const idx = TASKS.findIndex((t) => t.id === at.taskId);
  const def = TASKS[idx];
  if (!def) return null;
  const rec = currentTaskRecord(db);
  const sec = Math.max(0, Math.floor((now - at.startedAt) / 1000));
  const over = sec > def.limitSec;
  const last = idx === TASKS.length - 1;

  const go = (by: 'done' | 'skip') => {
    const finished = nextTask(by === 'skip' && over ? 'timeout' : by);
    if (finished) router.push('/uxtest');
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 top-1 z-[100] mx-auto flex max-w-app justify-center px-2">
      <div className={`pointer-events-auto flex flex-col items-center gap-1 ${open ? 'w-full' : ''}`}>
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={`과업 ${idx + 1}/${TASKS.length} ${def.title} ${open ? '접기' : '펼치기'}`}
          className={`flex items-center gap-2 rounded-full px-3 py-1 text-xs font-bold shadow-lg ${over ? 'bg-bad text-bg' : 'bg-ink text-bg'}`}>
          <span className="size-2 animate-pulse rounded-full bg-achieve" aria-hidden />
          과업 {idx + 1}/{TASKS.length} · {def.title} · {mmss(sec)}{over ? ' · 시간 초과' : ''}
          <span className="rounded-full bg-bg/20 px-2">{open ? '접기' : '펼치기'}</span>
        </button>
        {open && (
          <div className="flex w-full flex-col gap-2 rounded-card bg-ink p-3 text-bg shadow-lg">
            <p className="whitespace-pre-line text-[15px] font-bold leading-snug">{def.goal}</p>
            <div className="grid grid-cols-[1fr_auto] gap-1">
              <button type="button" onClick={() => go('done')} className="rounded-option bg-good px-3 py-2 text-sm font-bold text-bg">
                {last ? '과업 끝내기 ✓' : '다음 과업 ▶'}
              </button>
              <button type="button" onClick={() => go('skip')} className="rounded-option bg-bad px-3 py-2 text-sm font-bold text-bg">건너뛰기</button>
            </div>
            <div className="flex items-center justify-between gap-1 text-xs">
              <span className="opacity-70">진행자</span>
              <span className="flex gap-1">
                <button type="button" onClick={() => bump('help')} className="rounded-option border border-bg/30 px-2 py-1">도움 +1 ({rec?.help ?? 0})</button>
                <button type="button" onClick={() => bump('errors')} className="rounded-option border border-bg/30 px-2 py-1">오류 +1 ({rec?.errors ?? 0})</button>
                <button type="button" onClick={() => setOpen(false)} className="rounded-option px-2 py-1 opacity-80">접기</button>
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
