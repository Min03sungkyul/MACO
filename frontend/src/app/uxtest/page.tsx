'use client';

import { Consent, Done, Interview, Setup, StepBar, Survey, SyncBadge, Tasks, TestRunner } from '@/components/uxtest/Steps';
import { Spinner } from '@/components/ui';
import { activeSession, setActive, useUxDb } from '@/lib/uxtest/store';
import { useSyncExternalStore } from 'react';

const noop = () => () => {};

/**
 * 사용자 평가 모드 (담당: 강민국). 사전 시험 → 과업 수행 → 사후 시험 → 설문 → 인터뷰.
 * 진행 방법: docs/08_사용자평가_계획.md. 기록은 이 브라우저에 저장하고 /uxtest/results 에서 내보낸다.
 */
export default function UxTestPage() {
  const db = useUxDb();
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  if (!mounted) return <Spinner />;
  const s = activeSession(db);

  return (
    <main className="flex flex-col gap-3 pb-10 pt-3">
      <div className="flex justify-end empty:hidden"><SyncBadge /></div>
      {s && (
        <div className="flex items-center justify-between text-xs text-sub">
          <span>{s.participant}{s.pilot ? ' (파일럿)' : ''} · {s.userType === 'OWNER' ? '사장님' : '예비 창업자'} · {s.order[0]}→{s.order[1]}</span>
          <button type="button" className="underline" onClick={() => { if (window.confirm('진행을 멈추고 준비 화면으로 갈까요? (기록은 남아요)')) setActive(null); }}>준비 화면</button>
        </div>
      )}
      {s && <StepBar s={s} />}
      {!s && <Setup db={db} />}
      {s?.step === 'consent' && <Consent s={s} />}
      {s?.step === 'pre' && <TestRunner key="pre" s={s} phase="pre" />}
      {s?.step === 'tasks' && <Tasks s={s} />}
      {s?.step === 'post' && <TestRunner key="post" s={s} phase="post" />}
      {s?.step === 'survey' && <Survey s={s} />}
      {s?.step === 'interview' && <Interview s={s} />}
      {s?.step === 'done' && <Done s={s} />}
    </main>
  );
}
