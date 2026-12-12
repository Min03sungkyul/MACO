'use client';

/** 용어 사전 30개 (최종 기획서 9장). 앱 곳곳의 밑줄 친 말(Term)과 같은 풀이를 쓴다 */
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Icon } from '@/components/coach/glyphs';
import { Panel } from '@/components/coach/ui';
import { GLOSSARY } from '@/lib/coach/content';

export default function GlossaryPage() {
  const router = useRouter();
  const [q, setQ] = useState('');
  const list = GLOSSARY.filter((g) => !q.trim() || g.t.includes(q.trim()) || g.d.includes(q.trim()));

  return (
    <main className="flex flex-col gap-3 pb-6">
      <header className="sticky top-0 z-20 -mx-4 flex h-14 items-center gap-2 bg-page/95 px-4 backdrop-blur">
        <button type="button" aria-label="뒤로" onClick={() => router.back()} className="-ml-2 flex size-11 items-center justify-center"><Icon name="chevron" className="size-6 rotate-180" /></button>
        <h1 className="flex-1 text-[16px] font-bold">용어 사전</h1>
        <span className="text-[12px] text-sub">{GLOSSARY.length}개</span>
      </header>
      <label className="flex items-center gap-2 rounded-input bg-bg px-4 shadow-[0_1px_3px_rgb(0_0_0/0.05)] focus-within:ring-2 focus-within:ring-accent/40">
        <span aria-hidden className="text-sub">🔍</span>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="모르는 말을 찾아보세요 (예: 전환)" aria-label="용어 찾기"
          className="min-h-12 flex-1 bg-transparent text-[15px] outline-none placeholder:text-sub" />
      </label>
      {list.length === 0 ? (
        <Panel className="text-center text-[14px] text-sub">&ldquo;{q}&rdquo;에 맞는 말이 없어요. 코치 탭의 사장님 질문도 찾아보세요.</Panel>
      ) : (
        <Panel className="p-2">
          <dl className="divide-y divide-line">
            {list.map((g) => (
              <div key={g.t} className="px-3 py-3">
                <dt className="text-[15px] font-bold">{g.t}</dt>
                <dd className="mt-0.5 text-[14px] leading-relaxed text-body">{g.d}</dd>
              </div>
            ))}
          </dl>
        </Panel>
      )}
    </main>
  );
}
