'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Panel, Sheet } from '@/components/coach/ui';
import { MISSIONS, PRINCIPLE_STEPS } from '@/lib/coach/seed';
import { useCoach } from '@/lib/coach/state';

/** ③-1 전략 미션 목록 (Figma ③-1). 앱 사용법이 아니라 마케팅 원리를 익히는 미션 6개 */
export default function MissionAllPage() {
  const s = useCoach();
  const router = useRouter();
  const [other, setOther] = useState<string | null>(null);
  const picked = MISSIONS.find((m) => m.id === other);

  return (
    <main className="flex flex-col gap-3 pb-4">
      <header className="flex h-14 items-center gap-1">
        <button type="button" aria-label="뒤로" onClick={() => router.push('/mission')} className="-ml-2 flex size-10 items-center justify-center text-[24px]">‹</button>
        <h1 className="text-[22px] font-extrabold">전략 미션</h1>
      </header>
      <p className="px-1 text-[15px] leading-relaxed text-body">앱 사용법이 아니라 마케팅 원리를 익히는 미션이에요. 코치가 점검 결과를 보고 한 주에 하나씩 골라 드려요.</p>

      <section className="rounded-card bg-ink p-5 text-bg">
        <p className="text-[14px] font-bold text-highlight">익히는 원리 4가지, 이 순서로</p>
        <p className="mt-2 text-[15px] leading-relaxed">{PRINCIPLE_STEPS.map((p, i) => <span key={p} className="mr-3 inline-block">{i + 1} {p}</span>)}</p>
      </section>

      <ul className="flex flex-col gap-3">
        {MISSIONS.map((m) => {
          const now = m.id === 'xmas';
          const solo = s.skills[m.id] === 'solo';
          return (
            <li key={m.id}>
              <Panel className={now ? 'ring-2 ring-accent' : ''}>
                <div className="flex items-center justify-between gap-2">
                  <span className={`rounded-full px-2.5 py-1 text-[12px] font-bold ${now ? 'bg-accent text-bg' : solo ? 'bg-good-soft text-good' : 'bg-highlight-soft text-ink'}`}>{now ? '이번 주' : solo ? '혼자 함' : '다음 후보'}</span>
                  <span className="truncate text-[12px] text-sub">손님 여정: {m.journey}</span>
                </div>
                <p className="mt-3 text-[17px] font-extrabold">{m.title}</p>
                <p className="mt-1 text-[14px] text-body">원리 · {m.principle}</p>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className="text-[12px] text-sub">연결 코스: {m.courseLabel}</span>
                  {now ? (
                    <Link href="/mission/xmas" className="shrink-0 text-[14px] font-bold text-accent">{s.mission.accepted ? '이어서 하기' : '시작하기'}</Link>
                  ) : (
                    <button type="button" onClick={() => setOther(m.id)} className="shrink-0 text-[13px] font-semibold text-sub">미리 보기</button>
                  )}
                </div>
              </Panel>
            </li>
          );
        })}
      </ul>

      <Sheet open={!!picked} onClose={() => setOther(null)} title={picked?.title}>
        {picked && (
          <>
            <p className="text-[15px] text-body"><b>담긴 원리</b> · {picked.principle}</p>
            <p className="mt-2 rounded-[12px] bg-soft px-4 py-3 text-[14px]"><b>이렇게 써요</b> · {picked.example}</p>
            <p className="mt-3 text-[13px] text-sub">한 주에 미션 하나. 이번 주 미션을 끝내면 코치가 결과를 보고 다음 미션을 골라 드려요. <span className="font-semibold">[준비 중]</span></p>
          </>
        )}
      </Sheet>
    </main>
  );
}
