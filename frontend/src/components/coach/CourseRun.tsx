'use client';

/**
 * ⑤ 레디셋 코스 (최종 기획서 7장): 알려 주기(레디) → 같이 해 보기(셋) → 혼자 해 보기(고).
 * P-5 소식 올리기만 끝까지 동작하고, 나머지 코스는 내용 카드와 [준비 중]을 보여 준다.
 */
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { COURSES, P5_EXAMPLES, P5_LEARN, P5_SOLO, P5_TOGETHER, type Course } from '@/lib/coach/content';
import { STORE, XMAS_POST } from '@/lib/coach/seed';
import { patch, update, useCoach, useMounted } from '@/lib/coach/state';
import { channelUrl } from './MissionRun';
import { PhoneGuide } from './PhoneGuide';
import { CopyButton, Eyebrow, Panel, Sheet, StuckButton } from './ui';

type Stage = 'learn' | 'together' | 'solo';
const STAGES: { id: Stage; ready: string; label: string }[] = [
  { id: 'learn', ready: '레디', label: '알려 주기' },
  { id: 'together', ready: '셋', label: '같이 해 보기' },
  { id: 'solo', ready: '고', label: '혼자 해 보기' },
];

export function CourseRun({ id }: { id: string }) {
  const course = COURSES.find((c) => c.id === id);
  if (!course) return <Missing />;
  if (!course.ready) return <CoursePreview course={course} />;
  return <P5Course course={course} />;
}

// ───────── P-5 소식 올리기 ─────────

function P5Course({ course }: { course: Course }) {
  const s = useCoach();
  const mounted = useMounted();
  const router = useRouter();
  const c = s.course;
  const initial: Stage = c.togetherDone ? 'solo' : c.learnDone ? 'together' : 'learn';
  const [stage, setStage] = useState<Stage>(initial);
  const back = () => router.push(s.mission.accepted ? '/mission/xmas' : '/coach#courses');
  const stageIdx = STAGES.findIndex((x) => x.id === stage);

  return (
    <main className="flex flex-col gap-3 pb-6">
      <header className="sticky top-0 z-20 -mx-4 flex h-14 items-center gap-2 bg-page/95 px-4 backdrop-blur">
        <button type="button" aria-label="뒤로" onClick={back} className="-ml-2 flex size-10 items-center justify-center text-2xl">‹</button>
        <h1 className="flex-1 truncate text-[16px] font-bold">레디셋 코스 · {course.code}</h1>
        <StuckButton step="post" />
      </header>

      <div className="px-1">
        <Eyebrow tone="accent">{course.title}</Eyebrow>
        <div className="mt-3 grid grid-cols-3 gap-1.5" role="tablist" aria-label="코스 단계">
          {STAGES.map((st, i) => {
            const done = i < stageIdx || (st.id === 'solo' && c.soloAssigned);
            const on = st.id === stage;
            const open = i === 0 || (i === 1 && c.learnDone) || (i === 2 && c.togetherDone);
            return (
              <button key={st.id} type="button" role="tab" aria-selected={on} disabled={!open} onClick={() => setStage(st.id)}
                className={`flex flex-col items-center rounded-[14px] py-2.5 transition ${on ? 'bg-ink text-bg' : done ? 'bg-accent-soft text-accent' : 'bg-bg text-sub'} disabled:opacity-50`}>
                <span className={`text-[18px] font-black ${on ? '' : ''}`}>{done && !on ? '✓' : st.ready}</span>
                <span className="text-[12px] font-semibold">{st.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {stage === 'learn' && <Learn onNext={() => { patch.course({ learnDone: true }); setStage('together'); window.scrollTo({ top: 0 }); }} />}
      {stage === 'together' && mounted && <Together room={s.room} onNext={() => { setStage('solo'); window.scrollTo({ top: 0 }); }} />}
      {stage === 'solo' && <Solo onDone={() => router.push(s.mission.accepted ? '/mission/xmas' : '/')} />}
    </main>
  );
}

/** 레디: 알려 주기 (카드 3장, 마지막은 A·B 예측) */
function Learn({ onNext }: { onNext: () => void }) {
  const s = useCoach();
  const [i, setI] = useState(0);
  const card = P5_LEARN[i];
  const pick = s.course.predict;
  const last = i === P5_LEARN.length - 1;

  return (
    <Panel className="coach-rise flex flex-col">
      <div className="flex items-center justify-between">
        <Eyebrow>레디 · 알려 주기 {i + 1}/{P5_LEARN.length}</Eyebrow>
        <div className="flex gap-1">{P5_LEARN.map((_, k) => <span key={k} className={`h-1.5 rounded-full ${k === i ? 'w-5 bg-accent' : 'w-1.5 bg-line'}`} />)}</div>
      </div>
      <h2 key={card.title} className="coach-fade mt-3 text-[21px] font-bold">{card.title}</h2>
      <p className="mt-2 text-[15px] leading-relaxed text-body"><Bold text={card.body} /></p>
      {card.point && <p className="mt-3 rounded-[12px] bg-soft px-4 py-3 text-[14px] font-semibold">{card.point}</p>}

      {last && (
        <div className="coach-fade mt-4 flex flex-col gap-2">
          {(['a', 'b'] as const).map((k) => {
            const ex = P5_EXAMPLES[k];
            const chosen = pick === k;
            const right = pick && k === P5_EXAMPLES.answer;
            return (
              <button key={k} type="button" onClick={() => patch.course({ predict: k })} aria-pressed={chosen}
                className={`rounded-[14px] border-2 p-4 text-left transition ${right ? 'border-good bg-good-soft' : chosen ? 'border-bad bg-bad-soft' : 'border-line bg-bg'}`}>
                <p className="text-[12px] font-bold text-sub">{ex.label}의 소식</p>
                <p className="mt-1 text-[15px] leading-snug font-semibold">&ldquo;{ex.text}&rdquo;</p>
                {pick && (
                  <ul className="coach-fade mt-2 flex flex-wrap gap-1">
                    {('hit' in ex ? ex.hit : ex.miss).map((t) => (
                      <li key={t} className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${'hit' in ex ? 'bg-bg text-good' : 'bg-bg text-bad'}`}>{'hit' in ex ? '✓' : '✕'} {t}</li>
                    ))}
                  </ul>
                )}
              </button>
            );
          })}
          <p className="mt-1 text-center text-[14px] font-bold">{P5_EXAMPLES.question}</p>
          {pick && (
            <p className="coach-rise rounded-[12px] bg-accent-soft p-4 text-[14px] leading-relaxed text-ink">
              <b className="text-accent">{pick === P5_EXAMPLES.answer ? '맞아요! ' : '정답은 B예요. '}</b>{P5_EXAMPLES.explain}
            </p>
          )}
        </div>
      )}

      <div className="mt-5 flex gap-2">
        {i > 0 && <button type="button" onClick={() => setI(i - 1)} className="min-h-12 rounded-button border border-line px-5 font-semibold">이전</button>}
        {!last ? (
          <button type="button" onClick={() => setI(i + 1)} className="min-h-12 flex-1 rounded-button bg-ink font-bold text-bg">다음</button>
        ) : (
          <button type="button" disabled={!pick} onClick={onNext} className="min-h-12 flex-1 rounded-button bg-accent font-bold text-bg disabled:bg-off">
            {pick ? '이제 같이 해 봐요 →' : 'A·B 중 하나를 골라 주세요'}
          </button>
        )}
      </div>
    </Panel>
  );
}

/** 셋: 같이 해 보기 (안내 그림 + 한 단계씩) */
function Together({ room, onNext }: { room: string; onNext: () => void }) {
  const s = useCoach();
  const [step, setStep] = useState(Math.min(s.course.togetherStep, P5_TOGETHER.length - 1));
  const [diff, setDiff] = useState(false);
  const [check, setCheck] = useState(s.course.togetherDone);
  const cur = P5_TOGETHER[step];
  const post = `${XMAS_POST[s.profile.tone]}\n\n예약 ▶ ${channelUrl('naver', room)}`;

  const did = () => {
    if (step < P5_TOGETHER.length - 1) {
      setStep(step + 1);
      patch.course({ togetherStep: step + 1 });
    } else {
      setCheck(true);
    }
  };

  const finish = (how: 'capture' | 'self') => {
    update((st) => ({
      ...st,
      course: { ...st.course, togetherStep: P5_TOGETHER.length, togetherDone: true, selfCheck: how === 'self' },
      mission: { ...st.mission, accepted: true, posted: true },
      skills: { ...st.skills, xmas: st.skills.xmas === 'solo' ? 'solo' : 'together' },
    }));
    onNext();
  };

  if (check) {
    return (
      <Panel className="coach-rise text-center">
        <div className="coach-pop mx-auto flex size-16 items-center justify-center rounded-full bg-good text-[28px] text-bg">✓</div>
        <h2 className="mt-3 text-[20px] font-bold">소식을 올렸나요?</h2>
        <p className="mt-1.5 text-[14px] text-body">{STORE.name} 소식 화면에서 방금 올린 글이 보이면 성공이에요.</p>
        <div className="mt-5 flex flex-col gap-2">
          <button type="button" onClick={() => finish('capture')} className="min-h-13 rounded-button bg-accent font-bold text-bg">📷 올린 화면 캡처로 확인받기</button>
          <button type="button" onClick={() => finish('self')} className="min-h-12 rounded-button border border-line font-semibold">캡처 없이 &ldquo;올렸어요&rdquo;로 체크</button>
          <button type="button" onClick={() => setCheck(false)} className="mt-1 text-[13px] text-sub">아직이에요 · 다시 보기</button>
        </div>
        <p className="mt-3 text-[11px] text-sub">프로토타입은 캡처를 저장하지 않고 체크만 해요.</p>
      </Panel>
    );
  }

  return (
    <>
      <Panel className="coach-rise">
        <div className="flex items-center justify-between">
          <Eyebrow>셋 · 같이 해 보기</Eyebrow>
          <span className="text-[13px] font-bold text-accent">{step + 1} / {P5_TOGETHER.length}</span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-accent transition-all duration-500" style={{ width: `${((step + 1) / P5_TOGETHER.length) * 100}%` }} /></div>
        <div className="mt-4 flex justify-center"><PhoneGuide screen={cur.screen} store={STORE.name} post={XMAS_POST[s.profile.tone]} /></div>
        <p key={step} className="coach-fade mt-4 text-[18px] leading-snug font-bold"><span className="mr-1.5 text-achieve-text">{step + 1}</span>{cur.title}</p>
        <p className="mt-1.5 text-[14px] leading-relaxed text-sub">{cur.hint}</p>
        {cur.screen === 'text' && <div className="mt-3"><CopyButton text={post} variant="secondary" onCopied={() => patch.mission({ copied: true, accepted: true })} /></div>}
      </Panel>

      <div className="sticky bottom-[calc(env(safe-area-inset-bottom)+8px)] z-10 flex flex-col gap-2 rounded-card bg-page/95 pt-1 backdrop-blur">
        <button type="button" onClick={did} className="min-h-14 w-full rounded-button bg-ink text-[17px] font-bold text-bg transition active:scale-[.98]">
          {step < P5_TOGETHER.length - 1 ? '했어요 →' : '등록했어요!'}
        </button>
        <div className="flex gap-2">
          {step > 0 && <button type="button" onClick={() => setStep(step - 1)} className="min-h-11 flex-1 rounded-button border border-line bg-bg text-[14px] font-semibold">이전 단계</button>}
          <button type="button" onClick={() => setDiff(true)} className="min-h-11 flex-1 rounded-button border border-line bg-bg text-[14px] font-semibold">화면이 달라요</button>
        </div>
      </div>

      <Sheet open={diff} onClose={() => setDiff(false)} title="화면이 그림과 다른가요?">
        <p className="text-[15px] leading-relaxed text-body">네이버가 메뉴 이름이나 위치를 바꿨을 수 있어요. 이렇게 해 보세요.</p>
        <ul className="mt-3 flex flex-col gap-2 text-[14px]">
          <li className="rounded-[12px] bg-soft p-3">&lsquo;소식&rsquo; 대신 <b>&lsquo;알림&rsquo;·&lsquo;새소식&rsquo;</b> 메뉴를 찾아보세요.</li>
          <li className="rounded-[12px] bg-soft p-3">앱 대신 <b>스마트플레이스 웹</b>에서 해도 순서는 같아요.</li>
          <li className="rounded-[12px] bg-soft p-3">그래도 다르면 지금 화면을 캡처해 주세요. 다음 업데이트에 그림을 고쳐요.</li>
        </ul>
        <button type="button" onClick={() => setDiff(false)} className="mt-4 min-h-12 w-full rounded-button bg-ink font-semibold text-bg">알겠어요</button>
      </Sheet>
    </>
  );
}

/** 고: 혼자 해 보기 (초안 없이, 힌트는 하나씩) */
function Solo({ onDone }: { onDone: () => void }) {
  const s = useCoach();
  const shown = s.course.hints;
  return (
    <Panel className="coach-rise">
      <Eyebrow tone="achieve">고 · 혼자 해 보기</Eyebrow>
      <h2 className="mt-2 text-[20px] leading-snug font-bold">{P5_SOLO.goal}</h2>
      <p className="mt-1.5 text-[14px] text-sub">이번엔 초안을 드리지 않아요. 막히면 힌트를 하나씩 열어 보세요.</p>
      <ol className="mt-4 flex flex-col gap-2">
        {P5_SOLO.hints.map((h, i) => (
          <li key={h}>
            {i < shown ? (
              <p className="coach-fade rounded-[12px] bg-warm p-3.5 text-[14px] leading-relaxed"><b className="mr-1 text-achieve-text">힌트 {i + 1}</b>{h}</p>
            ) : i === shown ? (
              <button type="button" onClick={() => patch.course({ hints: shown + 1 })} className="w-full rounded-[12px] border border-dashed border-line p-3.5 text-left text-[14px] font-semibold text-sub">💡 힌트 {i + 1} 열기</button>
            ) : null}
          </li>
        ))}
      </ol>
      <div className="mt-4 rounded-[12px] bg-soft p-3.5 text-[13px] leading-relaxed text-body">
        혼자 해 보기를 끝내면 기본기 지도의 &lsquo;소식 올리기&rsquo;가 <b>같이 함 → 혼자 함</b>으로 바뀌어요. 혼자 함이 4칸이 되면 2단계 미션이 열려요.
      </div>
      {s.course.soloAssigned ? (
        <button type="button" onClick={onDone} className="mt-4 min-h-13 w-full rounded-button bg-good-soft font-bold text-good">✓ 과제를 받았어요 · 돌아가기</button>
      ) : (
        <button type="button" onClick={() => { patch.course({ soloAssigned: true }); onDone(); }} className="mt-4 min-h-13 w-full rounded-button bg-accent font-bold text-bg">다음 주 과제로 받기</button>
      )}
    </Panel>
  );
}

// ───────── 다른 코스 (내용 카드) ─────────

function CoursePreview({ course }: { course: Course }) {
  const router = useRouter();
  return (
    <main className="flex flex-col gap-3 pb-6">
      <header className="sticky top-0 z-20 -mx-4 flex h-14 items-center gap-2 bg-page/95 px-4 backdrop-blur">
        <button type="button" aria-label="뒤로" onClick={() => router.push('/coach#courses')} className="-ml-2 flex size-10 items-center justify-center text-2xl">‹</button>
        <h1 className="flex-1 truncate text-[16px] font-bold">레디셋 코스 · {course.code}</h1>
      </header>
      <div className="px-1">
        <Eyebrow>{course.level}</Eyebrow>
        <h2 className="mt-1 text-[22px] font-bold">{course.title}</h2>
      </div>
      <Row stage="레디" label="알려 주기">{course.learn}</Row>
      <Row stage="셋" label="같이 해 보기">{course.together}</Row>
      <Row stage="고" label="혼자 해 보기">{course.solo}</Row>
      <Panel tone="soft" className="text-center">
        <p className="text-[14px] font-semibold">이 코스는 화면 그림을 준비 중이에요</p>
        <p className="mt-1 text-[13px] text-sub">지금은 P-5 소식 올리기를 끝까지 해 볼 수 있어요.</p>
        <Link href="/course/p5" className="mt-3 inline-block font-semibold text-accent">P-5 소식 올리기 ›</Link>
      </Panel>
    </main>
  );
}

function Row({ stage, label, children }: { stage: string; label: string; children: ReactNode }) {
  return (
    <Panel className="flex gap-3">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-soft text-[14px] font-black">{stage}</span>
      <div>
        <p className="text-[13px] font-bold text-sub">{label}</p>
        <p className="mt-0.5 text-[15px] leading-relaxed">{children}</p>
      </div>
    </Panel>
  );
}

/** **굵게** 표시만 처리 */
function Bold({ text }: { text: string }) {
  return <>{text.split(/\*\*(.+?)\*\*/).map((t, i) => (i % 2 ? <b key={i} className="text-ink">{t}</b> : t))}</>;
}

function Missing() {
  return (
    <main className="flex min-h-[60dvh] flex-col items-center justify-center gap-3">
      <p className="text-[17px] font-bold">코스를 찾을 수 없어요</p>
      <Link href="/coach#courses" className="font-semibold text-accent">레디셋 코스 목록 ›</Link>
    </main>
  );
}
