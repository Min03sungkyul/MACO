'use client';

/**
 * ④ 레디셋 코스 (Figma ④): 레디 알려 주기 → 셋 같이 해 보기 → 고 혼자 해 보기.
 * P-5 소식 올리기만 끝까지 동작하고, 나머지 코스는 내용 카드와 [준비 중]을 보여 준다.
 */
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { COURSES, P5_EXAMPLES, P5_LEARN, P5_SKIP_QUIZ, P5_SOLO, P5_TOGETHER, type Course } from '@/lib/coach/content';
import { STORE, XMAS_POST } from '@/lib/coach/seed';
import { patch, update, useCoach, useMounted } from '@/lib/coach/state';
import { channelUrl } from './MissionRun';
import { BTN, CopyButton, Display, Panel, Sheet, Stamp, StuckButton } from './ui';

type Stage = 'learn' | 'together' | 'solo';
const STAGES: { id: Stage; ready: string; label: string }[] = [
  { id: 'learn', ready: '레디', label: '알려 주기' },
  { id: 'together', ready: '셋', label: '같이 해 보기' },
  { id: 'solo', ready: '고', label: '혼자 해 보기' },
];
/** 손님 여정 5칸 (쉬운 풀이) */
const JOURNEY_PILLS = [
  { label: '발견', say: '검색하다 우리 가게를 처음 봐요' },
  { label: '비교', say: '사진·리뷰를 다른 가게와 견줘 봐요' },
  { label: '결정', say: '"여기 가야지" 하고 마음먹어요' },
  { label: '방문', say: '길을 찾아 가게에 와요' },
  { label: '재방문', say: '좋았으면 다시 와요' },
];

export function CourseRun({ id }: { id: string }) {
  const course = COURSES.find((c) => c.id === id);
  if (!course) return <Missing />;
  if (!course.ready) return <CoursePreview course={course} />;
  return <P5Course course={course} />;
}

function Head({ course, onBack, right }: { course: Course; onBack: () => void; right?: ReactNode }) {
  return (
    <header className="flex h-14 items-center gap-1">
      <button type="button" aria-label="뒤로" onClick={onBack} className="-ml-2 flex size-10 items-center justify-center text-2xl text-sub">‹</button>
      <h1 className="flex-1 truncate text-[15px] text-sub">{course.title} · 같이 배우기</h1>
      {right}
    </header>
  );
}

// ───────── P-5 소식 올리기 ─────────

function P5Course({ course }: { course: Course }) {
  const s = useCoach();
  const mounted = useMounted();
  const router = useRouter();
  const c = s.course;
  const initial: Stage = c.togetherDone ? 'solo' : c.learnDone ? 'together' : 'learn';
  const [pick, setStage] = useState<Stage | null>(null);
  const stage = pick ?? initial;
  const back = () => router.push(s.mission.accepted ? '/mission/xmas' : '/mission#courses');
  const stageIdx = STAGES.findIndex((x) => x.id === stage);
  const goTo = (st: Stage) => {
    // 고 단계에 들어오면 혼자 해 보기 과제를 받은 것으로 친다 (따로 [과제로 받기]를 누르지 않게)
    if (st === 'solo' && !c.soloAssigned) patch.course({ soloAssigned: true });
    setStage(st);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <main className="flex flex-col gap-3 pb-6">
      <Head course={course} onBack={back} right={<StuckButton step="post" small />} />

      <p className="text-[14px] leading-relaxed text-body">처음 하는 일은 <b className="text-ink">레디</b>(1분 설명) → <b className="text-ink">셋</b>(화면 보며 같이 하기) → <b className="text-ink">고</b>(다음엔 혼자) 순서로 익혀요.</p>
      <div className="grid grid-cols-3 gap-2 rounded-[20px] bg-deep p-3" role="tablist" aria-label="코스 단계">
        {STAGES.map((st, i) => {
          const on = st.id === stage;
          const done = i < stageIdx || (st.id === 'solo' && c.soloDone);
          const open = i === 0 || (i === 1 && c.learnDone) || (i === 2 && c.togetherDone);
          const tone = on ? 'bg-highlight text-ink' : done ? 'bg-accent text-bg' : 'bg-bg/10 text-deep-sub';
          return (
            <button key={st.id} type="button" role="tab" aria-selected={on} disabled={!open} onClick={() => goTo(st.id)}
              className={`flex min-h-[72px] flex-col items-center justify-center rounded-[14px] transition ${tone}`}>
              <span className="glyph-mid font-display text-[26px] leading-none">{st.ready}</span>
              <span className="mt-1.5 text-[12px] font-semibold">{st.label}</span>
            </button>
          );
        })}
      </div>

      {stage === 'learn' && <Learn onNext={() => { patch.course({ learnDone: true }); goTo('together'); }} onSkip={() => { patch.course({ learnDone: true, togetherDone: true }); goTo('solo'); }} />}
      {stage === 'together' && mounted && <Together room={s.room} onNext={() => goTo('solo')} />}
      {stage === 'solo' && <Solo onBack={back} />}
    </main>
  );
}

/** 레디: 알려 주기 카드 3장 (왜 → 무엇 → 잘된 예·아쉬운 예) */
function Learn({ onNext, onSkip }: { onNext: () => void; onSkip: () => void }) {
  const [i, setI] = useState(0);
  const card = P5_LEARN[i];
  const last = i === P5_LEARN.length - 1;
  const rest = P5_LEARN.slice(i + 1);

  return (
    <>
      <div className="flex items-center justify-between">
        <p className="text-[14px] font-bold text-accent">카드 {i + 1}/{P5_LEARN.length}</p>
        <div className="flex gap-1.5" aria-hidden>{P5_LEARN.map((_, k) => <span key={k} className={`size-2 rounded-full ${k === i ? 'bg-accent' : 'bg-off'}`} />)}</div>
      </div>

      <Panel key={i} className="coach-fade">
        <p className="text-[13px] text-sub">{card.kicker}</p>
        <h2 className="mt-2 text-[22px] leading-snug font-extrabold">{card.title}</h2>
        <p className="mt-2 text-[15px] leading-relaxed text-body">{card.body}</p>

        {card.kind === 'journey' && (
          <>
            <p className="mt-4 text-[13px] font-bold text-sub">손님이 가게를 고르는 5단계</p>
            <div className="mt-1.5 grid grid-cols-5 gap-1.5">
              {JOURNEY_PILLS.map((p) => <span key={p.label} className={`flex min-h-10 items-center justify-center rounded-[10px] text-[13px] ${p.label === '결정' ? 'bg-accent font-bold text-bg' : 'bg-soft text-body'}`}>{p.label}</span>)}
            </div>
            <ul className="mt-2 flex flex-col gap-1 text-[13px] leading-relaxed text-body">
              {JOURNEY_PILLS.map((p) => <li key={p.label} className={p.label === '결정' ? 'font-bold text-accent' : ''}><b className={p.label === '결정' ? '' : 'text-ink'}>{p.label}</b> · {p.say}</li>)}
            </ul>
            <p className="mt-2 rounded-[12px] bg-accent-soft px-3.5 py-2.5 text-[13px] leading-relaxed text-ink">소식은 이 중 <b>결정</b> 칸을 채워요. 우리 가게를 보던 손님이 &ldquo;지금 예약할까?&rdquo; 마음먹게 만들어요.</p>
          </>
        )}

        {!card.kind && (
          <ol className="mt-4 flex flex-col gap-1.5">
            {P5_TOGETHER.map((t, k) => (
              <li key={t.title} className="flex items-center gap-2.5 rounded-[12px] bg-soft px-3 py-2.5 text-[14px]">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-highlight text-[12px] font-bold">{k + 1}</span>{t.title}
              </li>
            ))}
          </ol>
        )}

        {card.kind === 'compare' && (
          <div className="mt-4 flex flex-col gap-2">
            {(['a', 'b'] as const).map((k) => {
              const ex = P5_EXAMPLES[k];
              const good = 'hit' in ex;
              return (
                <div key={k} className={`rounded-[14px] border-[1.5px] p-4 ${good ? 'border-accent bg-accent-soft' : 'border-line bg-bg'}`}>
                  <p className="text-[12px] font-bold text-sub">{ex.label} · {good ? '잘된 예' : '아쉬운 예'}</p>
                  <p className="mt-1 text-[15px] leading-snug font-semibold">&ldquo;{ex.text}&rdquo;</p>
                  <ul className="mt-2 flex flex-wrap gap-1">
                    {(good ? ex.hit : ex.miss).map((t) => (
                      <li key={t} className={`rounded-full bg-bg px-2 py-0.5 text-[11px] font-bold ${good ? 'text-accent' : 'text-bad'}`}>{good ? '✓' : '✕'} {t}</li>
                    ))}
                  </ul>
                </div>
              );
            })}
            <p className="rounded-[14px] bg-soft p-4 text-[14px] leading-relaxed text-body">{P5_EXAMPLES.explain}</p>
          </div>
        )}
      </Panel>

      {rest.length > 0 && (
        <Panel>
          <p className="text-[14px] font-bold">다음 카드</p>
          <ol className="mt-2 flex flex-col gap-1 text-[14px] text-body">
            {rest.map((r, k) => <li key={r.title} className="flex gap-1.5"><span className="w-3 shrink-0 tabular-nums">{i + k + 2}</span><span>{r.kicker}: {r.title}</span></li>)}
          </ol>
        </Panel>
      )}

      <div className="grid grid-cols-[1fr_1.6fr] gap-2">
        <button type="button" disabled={i === 0} onClick={() => setI(i - 1)} className={`${BTN.outline} disabled:opacity-40`}>이전</button>
        {!last ? (
          <button type="button" onClick={() => setI(i + 1)} className={BTN.primary}>다음 카드</button>
        ) : (
          <button type="button" onClick={onNext} className={BTN.primary}>같이 해 보기로</button>
        )}
      </div>

      <SkipQuiz onPass={onSkip} />
    </>
  );
}

/** 이미 해 봤어요: 확인 질문 하나만 맞히면 바로 혼자 해 보기로 */
function SkipQuiz({ onPass }: { onPass: () => void }) {
  const [open, setOpen] = useState(false);
  const [ans, setAns] = useState<number | null>(null);
  const right = ans === P5_SKIP_QUIZ.answer;
  return (
    <Panel className="text-center">
      <p className="text-[15px] font-bold text-accent">이미 해 봤어요</p>
      <p className="mt-1 text-[14px] text-body">확인 질문 하나만 맞히면 바로 &lsquo;혼자 해 보기&rsquo;로 가요</p>
      {!open ? (
        <button type="button" onClick={() => setOpen(true)} className={`${BTN.outline} mt-3 w-full`}>확인 질문 풀기</button>
      ) : (
        <div className="coach-rise mt-3 text-left">
          <p className="text-[15px] font-bold">{P5_SKIP_QUIZ.q}</p>
          <div className="mt-2 flex flex-col gap-1.5">
            {P5_SKIP_QUIZ.options.map((o, k) => (
              <button key={o} type="button" onClick={() => setAns(k)} aria-pressed={ans === k}
                className={`rounded-[12px] border-[1.5px] px-3.5 py-3 text-left text-[14px] ${ans === k ? (right ? 'border-good bg-good-soft font-bold' : 'border-bad bg-bad-soft') : 'border-line'}`}>
                {o}
              </button>
            ))}
          </div>
          {ans !== null && (right ? (
            <button type="button" onClick={onPass} className={`${BTN.primary} coach-pop mt-3 w-full`}>맞아요! 혼자 해 보기로</button>
          ) : (
            <p className="coach-fade mt-3 rounded-[12px] bg-soft px-3.5 py-3 text-[14px] text-body">아쉬워요. 카드 3장을 같이 보고 가요. 금방 끝나요.</p>
          ))}
        </div>
      )}
    </Panel>
  );
}

/** 셋: 같이 해 보기 4단계 (번호 붙은 화면 그림 + 한 단계씩) */
function Together({ room, onNext }: { room: string; onNext: () => void }) {
  const s = useCoach();
  const total = P5_TOGETHER.length;
  const [step, setStep] = useState(Math.min(s.course.togetherStep, total - 1));
  const [diff, setDiff] = useState(false);
  const [checked, setChecked] = useState<'capture' | 'self' | null>(s.course.togetherDone ? 'capture' : null);
  const cur = P5_TOGETHER[step];
  const post = `${XMAS_POST[s.profile.tone]}\n\n예약 ▶ ${channelUrl('naver', room)}`;
  const last = step === total - 1;

  const move = (n: number) => {
    setStep(n);
    patch.course({ togetherStep: n });
  };

  const finish = (how: 'capture' | 'self') => {
    setChecked(how);
    update((st) => ({
      ...st,
      course: { ...st.course, togetherStep: total, togetherDone: true, selfCheck: how === 'self' },
      mission: { ...st.mission, accepted: true, posted: true },
      skills: { ...st.skills, xmas: st.skills.xmas === 'solo' ? 'solo' : 'together' },
    }));
  };

  return (
    <>
      <Panel key={step} className="coach-fade">
        <p className="text-[14px] font-bold text-accent">{step + 1} / {total} 단계</p>
        <h2 className="mt-2 text-[22px] leading-snug font-extrabold">{cur.title}</h2>
        <p className="mt-1.5 text-[15px] leading-relaxed text-body">{cur.hint}</p>
        <GuideSketch screen={cur.screen} store={STORE.name} />
        <p className="mt-2 text-[12px] text-sub">2026.12 화면 기준</p>

        {cur.screen === 'menu' && (
          <>
            <p className="mt-3 rounded-[14px] bg-soft p-4 text-[15px] leading-relaxed">{XMAS_POST[s.profile.tone]}</p>
            <div className="mt-3"><CopyButton text={post} label="초안 복사하기" variant="dashed" onCopied={() => patch.mission({ copied: true, accepted: true })} /></div>
          </>
        )}

        {last && (
          checked ? (
            <p className="coach-pop mt-4 flex items-center gap-2 rounded-[14px] bg-good-soft px-4 py-3.5 text-[15px] font-bold text-good">
              <span aria-hidden>✓</span>{checked === 'capture' ? '코치가 확인했어요. 소식이 잘 올라갔어요.' : '올렸다고 체크했어요.'}
            </p>
          ) : (
            <div className="mt-4 flex flex-col gap-2">
              <button type="button" onClick={() => finish('capture')} className={BTN.primary}>올린 화면 캡처 보내기</button>
              <button type="button" onClick={() => finish('self')} className="min-h-11 text-[14px] font-semibold text-sub">캡처 없이 &ldquo;올렸어요&rdquo;로 체크</button>
            </div>
          )
        )}
      </Panel>

      {!last ? (
        <div className="grid grid-cols-[1fr_1.6fr] gap-2">
          <button type="button" disabled={step === 0} onClick={() => move(step - 1)} className={`${BTN.outline} disabled:opacity-40`}>이전 단계</button>
          <button type="button" onClick={() => move(step + 1)} className={BTN.dark}>했어요</button>
        </div>
      ) : checked ? (
        <button type="button" onClick={onNext} className={`${BTN.primary} w-full`}>혼자 해 보기로</button>
      ) : (
        <button type="button" onClick={() => move(step - 1)} className={`${BTN.outline} w-full`}>이전 단계</button>
      )}
      <button type="button" onClick={() => setDiff(true)} className="min-h-10 text-[13px] font-semibold text-sub">화면이 그림과 달라요</button>

      <Sheet open={diff} onClose={() => setDiff(false)} title="화면이 그림과 다른가요?">
        <p className="text-[15px] leading-relaxed text-body">네이버가 메뉴 이름이나 위치를 바꿨을 수 있어요. 이렇게 해 보세요.</p>
        <ul className="mt-3 flex flex-col gap-2 text-[14px]">
          <li className="rounded-[12px] bg-soft p-3">&lsquo;소식&rsquo; 대신 <b>&lsquo;알림&rsquo;·&lsquo;새소식&rsquo;</b> 메뉴를 찾아보세요.</li>
          <li className="rounded-[12px] bg-soft p-3">앱 대신 <b>스마트플레이스 웹</b>에서 해도 순서는 같아요.</li>
          <li className="rounded-[12px] bg-soft p-3">그래도 다르면 지금 화면을 캡처해 주세요. 제보가 모이면 그림을 고쳐요.</li>
        </ul>
        <button type="button" onClick={() => setDiff(false)} className={`${BTN.dark} mt-4 w-full`}>알겠어요</button>
      </Sheet>
    </>
  );
}

function Num({ n }: { n: number }) {
  return <span className="mr-1 inline-flex size-5 items-center justify-center rounded-full border-[1.5px] border-ink text-[11px] font-bold">{n}</span>;
}

/** 같이 해 보기 화면 그림 (실제 앱 캡처 대신 번호를 붙인 간단한 그림. 메뉴 이름은 [확인 필요]) */
function GuideSketch({ screen, store }: { screen: (typeof P5_TOGETHER)[number]['screen']; store: string }) {
  const hot = 'border-2 border-ink bg-highlight font-bold';
  return (
    <div className="mt-4 rounded-[16px] bg-soft p-3.5" aria-label="스마트플레이스 화면 그림">
      <div className="mb-3 h-2.5 w-2/3 rounded-full bg-off" />
      {screen === 'home' && (
        <div className="flex flex-col gap-2">
          <div className={`flex min-h-12 items-center justify-between rounded-[10px] px-3 text-[14px] ${hot}`}><span><Num n={1} />내 가게 · {store}</span><span aria-hidden>›</span></div>
          <div className="flex min-h-10 items-center rounded-[10px] bg-bg px-3 text-[13px] text-sub">다른 가게 추가</div>
        </div>
      )}
      {screen === 'menu' && (
        <div className="flex flex-col gap-2">
          <div className="grid grid-cols-4 gap-1.5 text-center text-[13px]">
            {['홈', '정보', '소식', '리뷰'].map((m) => <span key={m} className={`flex min-h-10 items-center justify-center rounded-[10px] ${m === '소식' ? hot : 'bg-bg'}`}>{m === '소식' ? <><Num n={2} />소식</> : m}</span>)}
          </div>
          <div className="flex min-h-11 items-center rounded-[10px] border-2 border-ink bg-bg px-3 text-[14px] font-bold">새 소식 쓰기</div>
        </div>
      )}
      {screen === 'photo' && (
        <div className="flex flex-col gap-2">
          <div className="flex flex-col gap-1.5 rounded-[10px] bg-bg p-3">{[90, 100, 70].map((w) => <span key={w} className="h-2 rounded-full bg-off" style={{ width: `${w}%` }} />)}</div>
          <div className="grid grid-cols-[1fr_auto] gap-2">
            <span className="flex min-h-11 items-center justify-center rounded-[10px] border-[1.5px] border-dashed border-sub bg-bg text-[13px] text-sub">+ 케이크 사진</span>
            <span className={`flex min-h-11 items-center rounded-[10px] px-4 text-[14px] ${hot}`}><Num n={3} />등록</span>
          </div>
        </div>
      )}
      {screen === 'done' && (
        <div className="rounded-[10px] border-2 border-ink bg-bg p-3">
          <p className="text-[12px] text-sub">{store} · 소식 · 방금</p>
          <div className="mt-2 flex gap-2">
            <span className="size-12 shrink-0 rounded-[8px] bg-off" />
            <div className="flex flex-1 flex-col gap-1.5 pt-1">{[100, 80].map((w) => <span key={w} className="h-2 rounded-full bg-off" style={{ width: `${w}%` }} />)}</div>
          </div>
          <p className={`mt-2 inline-flex rounded-[8px] px-2 py-1 text-[12px] ${hot}`}><Num n={4} />이 화면을 캡처</p>
        </div>
      )}
    </div>
  );
}

/** 고: 혼자 해 보기 (초안 없이, 힌트는 하나씩) */
function Solo({ onBack }: { onBack: () => void }) {
  const s = useCoach();
  const shown = s.course.hints;
  const done = s.course.soloDone;
  // 혼자 올렸으면 미션 체크리스트의 '소식 올리기'도 같이 체크한다 (건너뛰기로 셋을 안 거친 경우)
  const solo = () => update((st) => ({ ...st, mission: { ...st.mission, accepted: true, posted: true }, course: { ...st.course, soloAssigned: true, soloDone: true }, skills: { ...st.skills, xmas: 'solo' } }));

  return (
    <>
      <section className="coach-rise rounded-card bg-highlight p-5 text-ink">
        <p className="text-[14px] font-bold">다음 주 과제 · 혼자 해 보기</p>
        <Display as="h2" className="mt-2 text-[26px]">{P5_SOLO.goal}</Display>
        <p className="mt-2 text-[15px] leading-relaxed">{s.mission.posted ? '이번 주 크리스마스 소식은 올렸어요. 다음 소식은' : '이미 해 보셨군요. 이번 주 크리스마스 소식은 체크리스트의 초안으로 올리고, 그다음 소식은'} 초안 없이 사장님이 직접 써서 올려 보세요. 막히면 힌트를 하나씩 열 수 있어요.</p>
      </section>
      {s.mission.posted && !done && (
        <p className="flex items-center gap-2 rounded-[14px] bg-good-soft px-4 py-3 text-[14px] font-bold text-good"><span aria-hidden>✓</span>이번 주 미션의 &lsquo;소식 올리기&rsquo;는 끝났어요</p>
      )}

      <Panel>
        <div className="flex items-center justify-between">
          <p className="text-[17px] font-bold">힌트</p>
          <span className="text-[13px] text-sub">연 힌트 {shown}/{P5_SOLO.hints.length}</span>
        </div>
        {shown > 0 && (
          <ol className="mt-2 flex flex-col gap-1.5">
            {P5_SOLO.hints.slice(0, shown).map((h, i) => <li key={h} className="coach-fade text-[14px] leading-relaxed text-body">{i + 1}. {h}</li>)}
          </ol>
        )}
        {shown < P5_SOLO.hints.length && (
          <button type="button" onClick={() => patch.course({ hints: shown + 1 })} className={`${BTN.outline} mt-3 w-full`}>힌트 하나 열기</button>
        )}
      </Panel>

      <Panel className="flex items-center gap-4">
        <Stamp label="혼자" size={56} tone={done ? 'accent' : 'line'} />
        <p className="text-[14px] leading-relaxed text-body">
          {done
            ? <><b className="text-ink">{shown === 0 ? '힌트 없이 해냈어요.' : '해냈어요.'}</b> 기본기 지도의 &lsquo;시즌 사전예약&rsquo; 칸이 &lsquo;혼자 함&rsquo;이 됐어요.</>
            : <>혼자 올리면 기본기 지도의 &lsquo;시즌 사전예약&rsquo; 칸에 &lsquo;혼자&rsquo; 도장이 찍혀요. 4칸이 모이면 2단계가 열려요.</>}
        </p>
      </Panel>

      {done ? (
        <button type="button" onClick={onBack} className={`${BTN.dark} w-full`}>미션으로 돌아가기</button>
      ) : (
        <div className="flex flex-col gap-2">
          <button type="button" onClick={onBack} className={`${BTN.primary} w-full`}>과제 받고 미션으로 돌아가기</button>
          <button type="button" onClick={solo} className={`${BTN.outline} w-full`}>벌써 혼자 올렸어요 (캡처 보내기)</button>
          <p className="text-center text-[12px] text-sub">과제는 홈과 결과 탭에서 다시 볼 수 있어요.</p>
        </div>
      )}
    </>
  );
}

// ───────── 다른 코스 (내용 카드) ─────────

function CoursePreview({ course }: { course: Course }) {
  const router = useRouter();
  return (
    <main className="flex flex-col gap-3 pb-6">
      <Head course={course} onBack={() => router.push('/mission#courses')} />
      <div>
        <p className="text-[13px] font-bold text-accent">{course.level}</p>
        <Display className="mt-1 text-[26px]">{course.title}</Display>
      </div>
      <Row stage="레디" label="알려 주기">{course.learn}</Row>
      <Row stage="셋" label="같이 해 보기">{course.together}</Row>
      <Row stage="고" label="혼자 해 보기">{course.solo}</Row>
      <Panel tone="soft" className="text-center">
        <p className="text-[14px] font-semibold">이 코스는 화면 그림을 준비 중이에요</p>
        <p className="mt-1 text-[13px] text-sub">지금은 &lsquo;소식·쿠폰 올리기&rsquo;를 끝까지 해 볼 수 있어요.</p>
        <Link href="/course/p5" className="mt-3 inline-block font-semibold text-accent">소식·쿠폰 올리기 ›</Link>
      </Panel>
    </main>
  );
}

function Row({ stage, label, children }: { stage: string; label: string; children: ReactNode }) {
  return (
    <Panel className="flex gap-3">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-ink font-display text-[15px] text-bg"><span className="glyph-mid">{stage}</span></span>
      <div>
        <p className="text-[13px] font-bold text-sub">{label}</p>
        <p className="mt-0.5 text-[15px] leading-relaxed">{children}</p>
      </div>
    </Panel>
  );
}

function Missing() {
  return (
    <main className="flex min-h-[60dvh] flex-col items-center justify-center gap-3">
      <p className="text-[17px] font-bold">코스를 찾을 수 없어요</p>
      <Link href="/mission#courses" className="font-semibold text-accent">레디셋 코스 목록 ›</Link>
    </main>
  );
}
