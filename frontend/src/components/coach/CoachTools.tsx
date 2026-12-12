'use client';

/**
 * 코치 도구 (예전 코치 탭을 미션 탭 아래로 합침, 2026-12-12).
 * 코치에게 묻기(AI) · 광고 문자 감별 · 레디셋 코스 · 용어 사전.
 */
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { AdSignals } from '@/components/coach/AdSignals';
import { BTN, Chip, Panel, SectionTitle } from '@/components/coach/ui';
import { runAiTask } from '@/lib/connect/client';
import type { CoachAnswer, MissionKind, Source } from '@/lib/connect/types';
import { judge, summary } from '@/lib/coach/checkRules';
import { AD_SAMPLES, COURSES, COURSE_GROUPS, QUESTIONS, type Course } from '@/lib/coach/content';
import { storeBrief, useCoach, useMounted } from '@/lib/coach/state';
import { SourceTag } from './SourceTag';

export const KIND_HREF: Record<MissionKind, string> = { reels: '/mission/reels', post: '/mission/post', news: '/mission/news', event: '/mission/event', fix: '/mission/fix' };
const KIND_LABEL: Record<MissionKind, string> = { reels: '릴스 만들기', post: '게시물 만들기', news: '소식 쓰기', event: '행사 만들기', fix: '플레이스 채우기' };

const SAMPLE_Q = ['릴스는 몇 초가 좋아요?', '가격표를 꼭 채워야 하나요?', '광고 대행 전화가 자꾸 와요'];

/** 키 없이도 답하게: 미리 써 둔 질문표에서 가장 비슷한 답을 찾는다 */
function localAnswer(q: string): CoachAnswer | null {
  const words = q.replace(/[?？.!]/g, ' ').split(/\s+/).filter((w) => w.length >= 2);
  let best: { score: number; a: string } | null = null;
  for (const item of QUESTIONS) {
    const score = words.filter((w) => item.q.includes(w) || item.a.includes(w)).length;
    if (score > 0 && (!best || score > best.score)) best = { score, a: item.a };
  }
  return best ? { answer: best.a, steps: [], missionKind: '' } : null;
}

export function CoachTools() {
  const s = useCoach();
  const mounted = useMounted();
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [ans, setAns] = useState<{ q: string; a: CoachAnswer; source: Source; note?: string } | null>(null);
  const [adShown, setAdShown] = useState(false);
  const [group, setGroup] = useState<Course['group'] | null>(null);

  // 주소에 #coach · #courses 가 있으면 그 자리로 내린다
  useEffect(() => {
    if (!mounted) return;
    const id = window.location.hash.slice(1);
    if (id !== 'coach' && id !== 'courses') return;
    const t = setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
    return () => clearTimeout(t);
  }, [mounted]);

  const ask = async (question: string) => {
    const text = question.trim();
    if (!text) return;
    setQ(text);
    setBusy(true);
    const gaps = summary(judge(s.place, s.capture)).gaps.map((g) => g.label);
    const r = await runAiTask('coach-ask', { question: text, store: storeBrief(s), gaps });
    const local = r.source === 'example' ? localAnswer(text) : null;
    setAns({ q: text, a: local ? { ...r.data, answer: local.answer } : r.data, source: r.source, note: r.note });
    setBusy(false);
  };

  return (
    <>
      <div id="coach" className="scroll-mt-4">
        <SectionTitle right={<span className="text-[12px] text-sub">막힐 때 여기서</span>}>코치 도구</SectionTitle>
      </div>

      <Panel className="coach-rise">
        <p className="text-[17px] font-bold">코치에게 묻기</p>
        <p className="mt-1 text-[13px] text-sub">우리 가게 점검 결과를 보고 답해요. 답 끝의 버튼으로 바로 미션을 시작할 수 있어요.</p>
        <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); void ask(q); }}>
          <label className="sr-only" htmlFor="coach-q">질문</label>
          <input id="coach-q" value={q} onChange={(e) => setQ(e.target.value)} maxLength={200} placeholder="예: 릴스는 몇 초가 좋아요?"
            className="min-h-12 min-w-0 flex-1 rounded-[12px] border-[1.5px] border-line bg-bg px-3 text-[15px] outline-none focus:border-accent" />
          <button type="submit" disabled={busy || !q.trim()} className="min-h-12 shrink-0 rounded-[12px] bg-ink px-4 text-[15px] font-bold text-bg disabled:bg-off">{busy ? '…' : '묻기'}</button>
        </form>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {SAMPLE_Q.map((t) => <Chip key={t} onClick={() => void ask(t)}>{t}</Chip>)}
        </div>
        {busy && <p className="mt-3 animate-pulse text-[14px] text-sub">코치가 생각하는 중…</p>}
        {ans && !busy && (
          <div className="coach-fade mt-3 rounded-[14px] bg-soft p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[13px] font-bold text-sub">Q. {ans.q}</p>
              <SourceTag source={ans.source} />
            </div>
            <p className="mt-2 text-[15px] leading-relaxed">{ans.a.answer}</p>
            {ans.a.steps.length > 0 && (
              <ol className="mt-2 flex flex-col gap-1 text-[14px] text-body">
                {ans.a.steps.map((t, i) => <li key={t}>{i + 1}. {t}</li>)}
              </ol>
            )}
            {ans.a.missionKind && <Link href={KIND_HREF[ans.a.missionKind]} className={`${BTN.dark} mt-3 w-full`}>{KIND_LABEL[ans.a.missionKind]} ›</Link>}
            {ans.note && <p className="mt-2 text-[12px] text-sub">{ans.note}</p>}
          </div>
        )}
      </Panel>

      <Panel className="coach-rise">
        <p className="text-[17px] font-bold">광고 문자 감별</p>
        <p className="mt-1 text-[13px] text-sub">받은 문자를 붙여 넣으면 위험 신호 5가지를 짚어 줘요. 아래는 예시 문자예요.</p>
        <p className="mt-3 rounded-[14px] bg-soft p-4 text-[14px] leading-relaxed">{AD_SAMPLES[0]}</p>
        {adShown ? (
          <div className="coach-fade mt-4"><AdSignals text={AD_SAMPLES[0]} /></div>
        ) : (
          <button type="button" onClick={() => setAdShown(true)} className="mt-3 min-h-12 w-full rounded-button bg-ink text-[15px] font-bold text-bg">이 예시 문자 확인하기</button>
        )}
        <Link href="/coach/ad-check" className="mt-3 flex min-h-12 items-center justify-center rounded-button border-[1.5px] border-off text-[15px] font-bold">내가 받은 문자 확인하기 ›</Link>
      </Panel>

      <div id="courses" className="scroll-mt-4">
        <SectionTitle right={<span className="text-[12px] text-sub">레디 → 셋 → 고</span>}>레디셋 코스</SectionTitle>
        <p className="mt-1 text-[13px] leading-relaxed text-body">처음 하는 일을 짧은 설명 → 같이 해 보기 → 혼자 해 보기 순서로 익혀요.</p>
      </div>
      <Panel className="coach-rise p-2">
        <ul className="divide-y divide-line">
          {(Object.keys(COURSE_GROUPS) as Course['group'][]).map((g) => {
            const items = COURSES.filter((c) => c.group === g);
            const on = group === g;
            return (
              <li key={g}>
                <button type="button" onClick={() => setGroup(on ? null : g)} aria-expanded={on} className="flex w-full items-center gap-3 px-3 py-3.5 text-left">
                  <span className="min-w-0 flex-1 text-[15px] font-semibold">{COURSE_GROUPS[g]}</span>
                  <span className="text-[12px] text-sub">{items.length}개</span>
                  <span aria-hidden className="w-4 text-center text-sub">{on ? '−' : '+'}</span>
                </button>
                {on && (
                  <ul className="coach-fade pb-2">
                    {items.map((c, i) => (
                      <li key={c.id}>
                        <Link href={`/course/${c.id}`} className="flex items-center gap-3 rounded-[12px] px-3 py-2.5">
                          <span className={`flex size-8 shrink-0 items-center justify-center rounded-full text-[13px] font-bold tabular-nums ${c.ready ? 'bg-accent text-bg' : 'bg-soft text-sub'}`}>{i + 1}</span>
                          <span className="min-w-0 flex-1 truncate text-[14px] font-semibold">{c.title}</span>
                          <span className="shrink-0 text-[12px] text-sub">{c.ready ? '바로 가능' : c.level}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      </Panel>

      <Link href="/coach/glossary" className="coach-rise block">
        <Panel className="flex items-center gap-4">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-[14px] bg-highlight-soft font-display text-[18px]" aria-hidden><span className="glyph-mid">가</span></span>
          <div className="flex-1">
            <p className="text-[16px] font-bold">용어 사전</p>
            <p className="text-[13px] text-sub">도달·전환·원가율… 어려운 말을 한 줄로</p>
          </div>
          <span className="text-sub">›</span>
        </Panel>
      </Link>
    </>
  );
}
