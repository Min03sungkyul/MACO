'use client';

/**
 * 코치 탭 (기획서 9장, Figma 코치): 막힐 때 찾는 곳.
 * 광고 문자 감별 · 지금 돈 쓰지 마세요 · 1단계 동안 안 해도 되는 마케팅 · 사장님 질문 해결표 · 레디셋 코스 목록 · 용어 사전.
 */
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { AdSignals } from '@/components/coach/AdSignals';
import { ThemeSwitch } from '@/components/ui/ThemeSwitch';
import { Chip, Display, Panel, SectionTitle } from '@/components/coach/ui';
import { AD_SAMPLES, COURSES, COURSE_GROUPS, QUESTIONS, type Course } from '@/lib/coach/content';
import { LEVEL_UP_SOLO, NOT_NOW_DETAIL, SKILLS } from '@/lib/coach/seed';
import { canLevelUp, useCoach, useMounted } from '@/lib/coach/state';

/** 질문 분야 (작은 태그를 큰 분야 4개로 묶는다) */
const GROUPS: { id: string; tags: string[] }[] = [
  { id: '처음·사용법', tags: ['시작', '시간', '사용법', '용어', '변화'] },
  { id: '글·사진·키워드', tags: ['글', '사진', '키워드'] },
  { id: '돈·광고', tags: ['효과', '광고', '영업 전화', '팔로워'] },
  { id: '손님·안전', tags: ['리뷰', '비교', '보안'] },
];
const groupOf = (tag: string) => GROUPS.find((g) => g.tags.includes(tag))?.id ?? '처음·사용법';

export default function CoachPage() {
  const s = useCoach();
  const mounted = useMounted();
  // 질문은 분야를 먼저 고르면 그 분야 질문만 펼친다 (한 번에 다 보이면 길어서)
  const [tag, setTag] = useState<string | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const [adShown, setAdShown] = useState(false);
  const [group, setGroup] = useState<Course['group'] | null>(null);
  const list = tag ? QUESTIONS.filter((q) => groupOf(q.tag) === tag) : [];

  // 주소에 #courses 가 있으면 코스 목록으로 내린다 (홈·코스 화면에서 돌아올 때)
  useEffect(() => {
    if (!mounted || window.location.hash !== '#courses') return;
    const t = setTimeout(() => document.getElementById('courses')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
    return () => clearTimeout(t);
  }, [mounted]);

  const p5State = !mounted ? '' : s.course.soloAssigned ? '혼자 해 보기 과제 중' : s.course.togetherDone ? '같이 해 보기 완료' : s.course.learnDone ? '같이 해 보기 차례' : '';

  return (
    <main className="flex flex-col gap-3 pt-5">
      <header className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-extrabold">코치</h1>
          <p className="mt-0.5 text-[12px] text-sub">막힐 때 여기서 찾아요</p>
        </div>
        <ThemeSwitch />
      </header>

      {/* 광고 문자 감별 (예시 문자로 바로 보여 주기) */}
      <Panel className="coach-rise">
        <p className="text-[17px] font-bold">광고 문자 감별</p>
        <p className="mt-1 text-[13px] text-sub">받은 문자를 붙여 넣으면 위험 신호 5가지를 짚어 줘요. 아래는 예시 문자예요.</p>
        <p className="mt-3 rounded-[14px] bg-soft p-4 text-[15px] leading-relaxed">{AD_SAMPLES[0]}</p>
        {adShown ? (
          <div className="coach-fade mt-4"><AdSignals text={AD_SAMPLES[0]} /></div>
        ) : (
          <button type="button" onClick={() => setAdShown(true)} className="mt-3 min-h-12 w-full rounded-button bg-ink text-[15px] font-bold text-bg">이 예시 문자 확인하기</button>
        )}
        <Link href="/coach/ad-check" className="mt-4 flex min-h-12 items-center justify-center rounded-button border-[1.5px] border-off text-[15px] font-bold">내가 받은 문자 확인하기 ›</Link>
      </Panel>

      <section className={`coach-rise rounded-card p-5 text-bg ${mounted && canLevelUp(s) ? 'bg-accent' : 'bg-bad'}`}>
        {mounted && canLevelUp(s) ? (
          <>
            <Display as="p" className="text-[26px] text-bg">이제 작게 시작해도 돼요</Display>
            <p className="mt-2 text-[15px] leading-relaxed">기본기 {LEVEL_UP_SOLO}칸을 채웠어요. 광고를 하더라도 QR처럼 효과를 잴 수 있는 것부터, 한 달만 해 봐요.</p>
          </>
        ) : (
          <>
            <Display as="p" className="text-[26px] text-bg">지금 돈 쓰지 마세요</Display>
            <p className="mt-2 text-[15px] leading-relaxed">순위는 네이버가 정해요. 무료 기본기 {SKILLS.length}칸 중 {LEVEL_UP_SOLO}칸을 채우기 전까지는 광고비보다 기본기가 먼저예요.</p>
          </>
        )}
      </section>

      <Panel className="coach-rise">
        <p className="text-[17px] font-bold">1단계 동안 안 해도 되는 마케팅</p>
        <ul className="mt-3 flex flex-col gap-3">
          {NOT_NOW_DETAIL.map((t) => (
            <li key={t.t}>
              <p className="text-[15px] font-bold">{t.t}</p>
              <p className="mt-0.5 text-[14px] leading-relaxed text-body">{t.d}</p>
            </li>
          ))}
        </ul>
      </Panel>

      {/* 사장님 질문 */}
      <SectionTitle right={<span className="text-[12px] text-sub">분야를 골라 주세요</span>}>사장님 질문</SectionTitle>
      <div className="flex flex-wrap gap-1.5">
        {GROUPS.map(({ id }) => <Chip key={id} on={tag === id} onClick={() => { setTag(tag === id ? null : id); setOpen(null); }}>{id} {QUESTIONS.filter((q) => groupOf(q.tag) === id).length}</Chip>)}
      </div>
      {tag && <Panel className="coach-fade p-2">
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
      </Panel>}

      {/* 레디셋 코스 */}
      <div id="courses" className="scroll-mt-4">
        <SectionTitle right={<span className="text-[12px] text-sub">알려 주기 → 같이 → 혼자</span>}>레디셋 코스</SectionTitle>
      </div>
      {/* 지금 미션과 이어진 코스 하나만 크게, 나머지는 묶음별로 접어 둔다 */}
      {COURSES.filter((c) => c.ready).map((c) => (
        <Link key={c.id} href={`/course/${c.id}`} className="coach-rise block">
          <div className="flex items-center gap-3 rounded-card bg-accent-soft p-5 ring-[1.5px] ring-accent/30">
            <span className="flex h-9 min-w-12 shrink-0 items-center justify-center rounded-[10px] bg-accent px-1.5 text-[13px] font-black text-bg">{c.code}</span>
            <span className="min-w-0 flex-1">
              <span className="block text-[12px] font-bold text-accent">지금 미션과 이어진 코스</span>
              <span className="block text-[16px] font-bold">{c.title}</span>
              {p5State && <span className="text-[12px] text-sub">{p5State}</span>}
            </span>
            <span className="text-[14px] font-bold text-accent">시작 ›</span>
          </div>
        </Link>
      ))}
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
                    {items.map((c) => (
                      <li key={c.id}>
                        <Link href={`/course/${c.id}`} className="flex items-center gap-3 rounded-[12px] px-3 py-2.5">
                          <span className={`flex h-8 min-w-12 shrink-0 items-center justify-center rounded-[8px] px-1.5 text-[12px] font-black ${c.ready ? 'bg-accent text-bg' : 'bg-soft text-sub'}`}>{c.code}</span>
                          <span className="min-w-0 flex-1 truncate text-[14px] font-semibold">{c.title}</span>
                          <span className="shrink-0 text-[12px] text-sub">{c.ready ? '지금 미션' : c.level}</span>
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

      {/* 용어 사전 */}
      <Link href="/coach/glossary" className="coach-rise block">
        <Panel className="flex items-center gap-4">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-[14px] bg-highlight-soft font-display text-[18px]" aria-hidden><span className="glyph-mid">가</span></span>
          <div className="flex-1">
            <p className="text-[16px] font-bold">용어 사전</p>
            <p className="text-[13px] text-sub">도달·전환·원가율… 어려운 말 30개를 한 줄로</p>
          </div>
          <span className="text-sub">›</span>
        </Panel>
      </Link>

      <p className="px-1 pt-2 text-center text-[11px] text-sub">MACO는 대신 로그인하거나 글을 올리지 않아요. 사장님 손으로 하도록 옆에서 안내만 해요.</p>
    </main>
  );
}
