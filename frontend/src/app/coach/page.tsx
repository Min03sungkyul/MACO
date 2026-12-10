'use client';

/**
 * 코치 탭 (최종 기획서 9장): 막힐 때 찾는 곳.
 * 광고 문자 감별 · 사장님 질문 해결표 · 레디셋 코스 목록 · 용어 사전 · 지금 안 해도 되는 마케팅.
 */
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Chip, Eyebrow, Panel, SectionTitle } from '@/components/coach/ui';
import { COURSES, COURSE_GROUPS, NOT_NOW, QUESTIONS, type Course } from '@/lib/coach/content';
import { useCoach, useMounted } from '@/lib/coach/state';

const TAGS = ['전체', ...Array.from(new Set(QUESTIONS.map((q) => q.tag)))];

export default function CoachPage() {
  const s = useCoach();
  const mounted = useMounted();
  const [tag, setTag] = useState('전체');
  const [open, setOpen] = useState<number | null>(0);
  const list = QUESTIONS.filter((q) => tag === '전체' || q.tag === tag);

  // 주소에 #courses 가 있으면 코스 목록으로 내린다 (홈·코스 화면에서 돌아올 때)
  useEffect(() => {
    if (!mounted || window.location.hash !== '#courses') return;
    const t = setTimeout(() => document.getElementById('courses')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
    return () => clearTimeout(t);
  }, [mounted]);

  const p5State = !mounted ? '' : s.course.soloAssigned ? '혼자 해 보기 과제 중' : s.course.togetherDone ? '같이 해 보기 완료' : s.course.learnDone ? '같이 해 보기 차례' : '';

  return (
    <main className="flex flex-col gap-3 pt-3">
      <header className="flex h-12 items-center justify-between">
        <h1 className="text-[20px] font-bold">코치</h1>
        <span className="text-[12px] text-sub">막힐 때 여기서 찾아요</span>
      </header>

      {/* 광고 문자 감별 */}
      <Link href="/coach/ad-check" className="coach-rise block">
        <Panel tone="deep" className="relative overflow-hidden">
          <Eyebrow tone="onDark">영업 전화·문자가 왔다면</Eyebrow>
          <p className="mt-1.5 text-[19px] leading-snug font-bold">광고 문자 감별</p>
          <p className="mt-1 text-[14px] text-deep-sub">받은 문자를 붙여 넣으면 위험 신호 5가지를 바로 확인해요</p>
          <span className="mt-3 inline-flex rounded-full bg-bg px-3 py-1.5 text-[13px] font-bold text-ink">문자 확인하기 ›</span>
          <span aria-hidden className="absolute -right-2 -bottom-3 text-[76px] opacity-25">🛡️</span>
        </Panel>
      </Link>

      {/* 사장님 질문 */}
      <SectionTitle>사장님 질문</SectionTitle>
      <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
        {TAGS.map((t) => <div key={t} className="shrink-0"><Chip on={tag === t} onClick={() => { setTag(t); setOpen(0); }}>{t}</Chip></div>)}
      </div>
      <Panel className="coach-rise p-2">
        <ul className="divide-y divide-line">
          {list.map((q, i) => (
            <li key={q.q}>
              <button type="button" onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i}
                className="flex w-full items-center gap-3 px-3 py-3.5 text-left">
                <span className="shrink-0 rounded-full bg-soft px-2 py-0.5 text-[11px] font-bold text-sub">{q.tag}</span>
                <span className="flex-1 text-[15px] font-semibold">{q.q}</span>
                <span className="text-sub">{open === i ? '−' : '+'}</span>
              </button>
              {open === i && (
                <div className="coach-fade px-3 pb-4">
                  <p className="text-[14px] leading-relaxed text-body">{q.a}</p>
                  {q.link && <Link href={q.link.href} className="mt-2 inline-block text-[13px] font-bold text-accent">{q.link.label} ›</Link>}
                </div>
              )}
            </li>
          ))}
        </ul>
      </Panel>

      {/* 레디셋 코스 */}
      <div id="courses" className="scroll-mt-4">
        <SectionTitle right={<span className="text-[12px] text-sub">알려 주기 → 같이 → 혼자</span>}>레디셋 코스</SectionTitle>
      </div>
      {(Object.keys(COURSE_GROUPS) as Course['group'][]).map((g) => (
        <Panel key={g} className="coach-rise p-2">
          <p className="px-3 pt-2 pb-1 text-[12px] font-bold text-sub">{COURSE_GROUPS[g]}</p>
          <ul>
            {COURSES.filter((c) => c.group === g).map((c) => (
              <li key={c.id}>
                <Link href={`/course/${c.id}`} className={`flex items-center gap-3 rounded-[12px] px-3 py-3 ${c.ready ? 'bg-accent-soft' : ''}`}>
                  <span className={`flex h-8 min-w-12 shrink-0 items-center justify-center rounded-[8px] px-1.5 text-[12px] font-black ${c.ready ? 'bg-accent text-bg' : 'bg-soft text-sub'}`}>{c.code}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-semibold">{c.title}</span>
                    <span className="text-[12px] text-sub">{c.ready ? (p5State || '지금 미션과 이어져요') : c.level}</span>
                  </span>
                  <span className={`text-[12px] font-bold ${c.ready ? 'text-accent' : 'text-sub'}`}>{c.ready ? '시작 ›' : '›'}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      ))}

      {/* 용어 사전 */}
      <Link href="/coach/glossary" className="coach-rise block">
        <Panel className="flex items-center gap-4">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-[14px] bg-warm text-2xl" aria-hidden>📖</span>
          <div className="flex-1">
            <p className="text-[16px] font-bold">용어 사전</p>
            <p className="text-[13px] text-sub">도달·전환·원가율… 어려운 말 30개를 한 줄로</p>
          </div>
          <span className="text-sub">›</span>
        </Panel>
      </Link>

      {/* 지금 안 해도 되는 마케팅 */}
      <Panel tone="warm" className="coach-rise">
        <Eyebrow tone="achieve">1단계를 마치기 전에는</Eyebrow>
        <p className="mt-1 text-[17px] font-bold">지금 돈 쓰지 않아도 돼요</p>
        <ul className="mt-3 flex flex-col gap-1.5">
          {NOT_NOW.map((t) => (
            <li key={t} className="flex items-center gap-2 text-[15px]"><span className="flex size-5 items-center justify-center rounded-full bg-bad-soft text-[11px] font-bold text-bad">✕</span>{t}</li>
          ))}
        </ul>
        <p className="mt-3 text-[13px] text-body">무료 기본기를 먼저 채우고, 효과가 확인된 뒤에 돈 쓰는 마케팅을 권해요.</p>
      </Panel>

      <p className="px-1 pt-2 text-center text-[11px] text-sub">MACO는 대신 로그인하거나 글을 올리지 않아요. 사장님 손으로 하도록 옆에서 안내만 해요.</p>
    </main>
  );
}
