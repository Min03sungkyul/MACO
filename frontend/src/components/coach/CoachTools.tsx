'use client';

/**
 * 코치 도구 (미션 탭 아래 목록 4줄, 2026-12-12 2차).
 * 코치에게 묻기(AI, 시트) · 광고 문자 감별(페이지) · 레디셋 코스(시트) · 용어 사전(페이지).
 * 주소의 #coach · #courses 는 그 시트를 연다.
 */
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { BTN, Chip, Panel, SectionTitle, Sheet } from '@/components/coach/ui';
import { runAiTask } from '@/lib/connect/client';
import type { CoachAnswer, MissionKind, Source } from '@/lib/connect/types';
import { summary } from '@/lib/coach/checkRules';
import { rowsOf } from '@/lib/coach/score';
import { COURSES, COURSE_GROUPS, QUESTIONS, type Course } from '@/lib/coach/content';
import { KIND_HREF } from '@/lib/coach/plan';
import { storeBrief, useCoach, useMounted } from '@/lib/coach/state';
import { SourceNote, SourceTag } from './SourceTag';

const KIND_CTA: Record<MissionKind, string> = { reels: '릴스 만들기', post: '게시물 만들기', news: '소식 쓰기', event: '행사 만들기', fix: '정보 채우기' };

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

type Open = 'coach' | 'courses' | null;

export function CoachTools() {
  const mounted = useMounted();
  const [open, setOpen] = useState<Open>(null);

  // 주소에 #coach · #courses 가 있으면 그 시트를 연다
  useEffect(() => {
    if (!mounted) return;
    const fromHash = () => {
      const id = window.location.hash.slice(1);
      if (id === 'coach' || id === 'courses') setOpen(id);
    };
    const t = setTimeout(fromHash, 60);
    window.addEventListener('hashchange', fromHash);
    return () => {
      clearTimeout(t);
      window.removeEventListener('hashchange', fromHash);
    };
  }, [mounted]);

  const close = () => {
    setOpen(null);
    if (window.location.hash) history.replaceState(null, '', window.location.pathname);
  };

  const ROWS: { id: string; icon: string; title: string; sub: string; on?: () => void; href?: string }[] = [
    { id: 'coach', icon: '?', title: '코치에게 묻기', sub: '막히면 바로 물어보세요', on: () => setOpen('coach') },
    { id: 'ad', icon: '!', title: '광고 문자 감별', sub: '받은 문자를 붙여 넣으면 위험 신호를 짚어요', href: '/coach/ad-check' },
    { id: 'courses', icon: 'R', title: '레디셋 코스', sub: '설명 → 같이 → 혼자 순서로 익히기', on: () => setOpen('courses') },
    { id: 'glossary', icon: '가', title: '용어 사전', sub: '도달·전환·원가율을 한 줄로', href: '/coach/glossary' },
  ];

  return (
    <>
      <div id="coach" className="scroll-mt-4">
        <SectionTitle>코치 도구</SectionTitle>
      </div>
      <span id="courses" className="sr-only" />
      <Panel className="coach-rise p-2">
        <ul className="divide-y divide-line">
          {ROWS.map((r) => {
            const inner = (
              <>
                <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-soft text-[14px] font-black text-accent" aria-hidden>{r.icon}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-bold">{r.title}</span>
                  <span className="block truncate text-[12px] text-sub">{r.sub}</span>
                </span>
                <span className="text-sub" aria-hidden>›</span>
              </>
            );
            return (
              <li key={r.id}>
                {r.href ? (
                  <Link href={r.href} className="flex min-h-14 items-center gap-3 px-3 py-2">{inner}</Link>
                ) : (
                  <button type="button" onClick={r.on} className="flex min-h-14 w-full items-center gap-3 px-3 py-2 text-left">{inner}</button>
                )}
              </li>
            );
          })}
        </ul>
      </Panel>
      <Sheet open={open === 'coach'} onClose={close} title="코치에게 묻기"><AskCoach /></Sheet>
      <Sheet open={open === 'courses'} onClose={close} title="레디셋 코스"><Courses /></Sheet>
    </>
  );
}

function AskCoach() {
  const s = useCoach();
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [ans, setAns] = useState<{ q: string; a: CoachAnswer; source: Source; note?: string } | null>(null);

  const ask = async (question: string) => {
    const text = question.trim();
    if (!text) return;
    setQ(text);
    setBusy(true);
    const gaps = summary(rowsOf(s).placeRows).gaps.map((g) => g.label);
    const r = await runAiTask('coach-ask', { question: text, store: storeBrief(s), gaps });
    const local = r.source === 'example' ? localAnswer(text) : null;
    setAns({ q: text, a: local ? { ...r.data, answer: local.answer } : r.data, source: r.source, note: r.note });
    setBusy(false);
  };

  return (
    <div>
      <p className="text-[13px] text-sub">우리 가게 점검 결과를 보고 답해요.</p>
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
          {ans.a.missionKind && <Link href={KIND_HREF[ans.a.missionKind]} className={`${BTN.dark} mt-3 w-full`}>{KIND_CTA[ans.a.missionKind]} ›</Link>}
          <SourceNote source={ans.source} note={ans.note} className="mt-2 text-[12px] text-sub" />
        </div>
      )}
    </div>
  );
}

export function Courses() {
  const [group, setGroup] = useState<Course['group'] | null>('place');
  return (
    <ul className="divide-y divide-line">
      {(Object.keys(COURSE_GROUPS) as Course['group'][]).map((g) => {
        const items = COURSES.filter((c) => c.group === g);
        const on = group === g;
        return (
          <li key={g}>
            <button type="button" onClick={() => setGroup(on ? null : g)} aria-expanded={on} className="flex min-h-13 w-full items-center gap-3 py-3 text-left">
              <span className="min-w-0 flex-1 text-[15px] font-semibold">{COURSE_GROUPS[g]}</span>
              <span className="text-[12px] text-sub">{items.length}개</span>
              <span aria-hidden className="w-4 text-center text-sub">{on ? '−' : '+'}</span>
            </button>
            {on && (
              <ul className="coach-fade pb-2">
                {items.map((c, i) => (
                  <li key={c.id}>
                    <Link href={`/course/${c.id}`} className="flex items-center gap-3 rounded-[12px] py-2.5">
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
  );
}
