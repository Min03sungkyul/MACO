'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Badge, Button, Card, ProgressBar, QuestionCard } from '@/components/ui';
import { toItem } from '@/lib/uxtest/items';
import {
  AI_ITEMS, BACKGROUND, INTERVIEW, LIKERT5, PRICE_ITEMS, RESULT_LABEL, SEQ_LABELS, SEQ_QUESTION, SUS_ITEMS, TASKS, VALUE_ITEMS,
  type TaskResult,
} from '@/lib/uxtest/protocol';
import {
  avg, createSession, formFor, formItems, gradeAnswer, nextParticipant, recordTask, resetAppData, setActive, startTask,
  susScore, updateSession, type Db, type Session,
} from '@/lib/uxtest/store';
import { Counter, Likert } from './Likert';

/** 이벤트 처리에서 쓰는 현재 시각 (렌더 중에는 부르지 않는다) */
const nowMs = () => Date.now();

/** 진행자만 보는 영역 (참가자에게 화면을 넘기기 전에 접어 둔다) */
function Facilitator({ title = '진행자용', children, defaultOpen = false }: { title?: string; children: React.ReactNode; defaultOpen?: boolean }) {
  return (
    <details open={defaultOpen} className="rounded-card border border-dashed border-line bg-soft p-3 text-sm">
      <summary className="cursor-pointer font-semibold text-sub">🔒 {title}</summary>
      <div className="mt-2 flex flex-col gap-2">{children}</div>
    </details>
  );
}

// ───────── 0. 준비 (진행자) ─────────

export function Setup({ db }: { db: Db }) {
  const realCount = db.sessions.filter((s) => !s.pilot).length;
  const [participant, setParticipant] = useState(nextParticipant(db));
  const [userType, setUserType] = useState<Session['userType']>('OWNER');
  const [pilot, setPilot] = useState(false);
  const [order, setOrder] = useState<Session['order']>(realCount % 2 === 0 ? 'AB' : 'BA');
  const [reset, setReset] = useState(true);
  const inProgress = db.sessions.filter((s) => s.step !== 'done');

  const start = () => {
    if (reset) resetAppData();
    createSession({ participant: pilot ? `PILOT-${participant}` : participant, userType, pilot, order });
    // 새로고침해서 목업 모드의 화면 상태(XP·시험 등)도 처음으로 돌린다
    window.location.reload();
  };

  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="text-xs font-semibold text-accent">MACO 사용자 평가</p>
        <h1 className="text-2xl font-bold">참가자 준비</h1>
        <p className="mt-1 text-sm text-sub">진행자가 설정한 뒤 참가자에게 기기를 건네요. 진행 방법: docs/08_사용자평가_계획.md</p>
      </div>
      <Card className="flex flex-col gap-3">
        <label className="flex flex-col gap-1 text-sm font-semibold">
          참가자 번호
          <input value={participant} onChange={(e) => setParticipant(e.target.value)} className="rounded-option border border-line bg-bg px-3 py-2 font-normal" />
        </label>
        <div className="flex flex-col gap-1 text-sm font-semibold">
          참가자 유형
          <div className="grid grid-cols-2 gap-2">
            {(['OWNER', 'PREP'] as const).map((t) => (
              <button key={t} type="button" onClick={() => setUserType(t)} aria-pressed={userType === t}
                className={`rounded-option border-2 py-2 ${userType === t ? 'border-accent bg-accent-soft' : 'border-line'}`}>
                {t === 'OWNER' ? '사장님' : '예비 창업자'}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-1 text-sm font-semibold">
          시험 순서 (평행형, 순서 효과 상쇄)
          <div className="grid grid-cols-2 gap-2">
            {(['AB', 'BA'] as const).map((o) => (
              <button key={o} type="button" onClick={() => setOrder(o)} aria-pressed={order === o}
                className={`rounded-option border-2 py-2 ${order === o ? 'border-accent bg-accent-soft' : 'border-line'}`}>
                사전 {o[0]}형 → 사후 {o[1]}형
              </button>
            ))}
          </div>
          <p className="text-xs font-normal text-sub">자동: 홀수 번째 참가자 A→B, 짝수 번째 B→A</p>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={pilot} onChange={(e) => setPilot(e.target.checked)} className="size-5" />
          파일럿 (절차 점검용, 결과 요약에서 따로 표시)
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={reset} onChange={(e) => setReset(e.target.checked)} className="size-5" />
          앱 기록 초기화 (앞 참가자의 트레이닝 진행 상황 지우기)
        </label>
        <Button variant="accent" onClick={start} disabled={!participant.trim()}>평가 시작</Button>
      </Card>
      {inProgress.length > 0 && (
        <Card>
          <h2 className="mb-2 font-bold">진행 중인 참가자</h2>
          <ul className="flex flex-col gap-2">
            {inProgress.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-2">
                <span className="text-sm">{s.participant} · {s.step}</span>
                <Button variant="secondary" full={false} onClick={() => setActive(s.id)}>이어서</Button>
              </li>
            ))}
          </ul>
        </Card>
      )}
      <Link href="/uxtest/results" className="text-center text-sm font-semibold text-accent underline">결과 보기·내보내기 ({db.sessions.length}명)</Link>
    </div>
  );
}

// ───────── 1. 안내·동의 ─────────

export function Consent({ s }: { s: Session }) {
  const [participate, setParticipate] = useState(false);
  const [record, setRecord] = useState(false);
  const [runsStore, setRunsStore] = useState(s.userType === 'OWNER');
  const [experience, setExperience] = useState<number>();
  const [appUse, setAppUse] = useState<boolean>();
  const ok = participate && record && experience !== undefined && appUse !== undefined;
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold">평가에 참여해 주셔서 감사해요</h1>
      <Card className="flex flex-col gap-2 text-[15px] leading-relaxed">
        <p><b>MACO</b>는 매일 10분씩 가게 마케팅을 트레이닝하는 앱이에요. 오늘은 <b>앱을 평가</b>하는 것이지, 여러분을 평가하는 것이 아니에요.</p>
        <ul className="list-disc pl-5 text-sm text-body">
          <li>순서: 짧은 문제 10개 → 앱으로 과업 5개 → 문제 10개 → 설문 → 인터뷰 (약 45분)</li>
          <li>과업을 하는 동안 <b>생각나는 것을 소리 내어 말해 주세요.</b> 헷갈리면 헷갈린다고 말해 주시면 돼요.</li>
          <li>화면과 목소리를 녹화해요. 결과는 이름 없이 번호(예: {s.participant})로만 정리해요.</li>
          <li>언제든 그만두실 수 있고, 그래도 불이익은 없어요.</li>
        </ul>
      </Card>
      <Card className="flex flex-col gap-3">
        <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-0.5 size-5" checked={participate} onChange={(e) => setParticipate(e.target.checked)} />위 내용을 이해했고 평가에 참여하는 데 동의해요.</label>
        <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-0.5 size-5" checked={record} onChange={(e) => setRecord(e.target.checked)} />화면·음성 녹화와 익명 기록에 동의해요.</label>
      </Card>
      <Card className="flex flex-col gap-3">
        <h2 className="font-bold">시작 전에 세 가지만 여쭤볼게요</h2>
        <div className="flex items-center justify-between gap-2 text-sm">지금 가게를 운영하고 있나요?
          <span className="flex shrink-0 gap-1">
            {[true, false].map((v) => (
              <button key={String(v)} type="button" onClick={() => setRunsStore(v)} aria-pressed={runsStore === v}
                className={`whitespace-nowrap rounded-option border-2 px-3 py-1 ${runsStore === v ? 'border-accent bg-accent-soft' : 'border-line'}`}>{v ? '네' : '아니요'}</button>
            ))}
          </span>
        </div>
        <div className="flex flex-col gap-2 text-sm">{BACKGROUND.experience}
          <Likert value={experience} onChange={setExperience} count={5} labels={BACKGROUND.experienceLabels} name="마케팅 경험" />
        </div>
        <div className="flex items-center justify-between gap-2 text-sm">{BACKGROUND.appUse}
          <span className="flex shrink-0 gap-1">
            {[true, false].map((v) => (
              <button key={String(v)} type="button" onClick={() => setAppUse(v)} aria-pressed={appUse === v}
                className={`whitespace-nowrap rounded-option border-2 px-3 py-1 ${appUse === v ? 'border-accent bg-accent-soft' : 'border-line'}`}>{v ? '있음' : '없음'}</button>
            ))}
          </span>
        </div>
      </Card>
      <Button variant="accent" disabled={!ok} onClick={() => updateSession(s.id, {
        consent: { participate, record, at: Date.now() },
        background: { runsStore, experience: experience!, appUse: appUse! },
        step: 'pre',
      })}>시작하기</Button>
    </div>
  );
}

// ───────── 2·4. 사전·사후 시험 ─────────

export function TestRunner({ s, phase }: { s: Session; phase: 'pre' | 'post' }) {
  const form = formFor(s, phase);
  const items = formItems(form);
  const rec = s[phase];
  const index = rec?.answers.length ?? 0;
  const shownAt = useRef(0);
  const [intro, setIntro] = useState(!rec);

  useEffect(() => {
    shownAt.current = performance.now();
  }, [index, intro]);

  if (intro) {
    return (
      <div className="flex flex-col gap-4">
        <Badge tone="accent">{phase === 'pre' ? '사전 시험' : '사후 시험'} · {form}형</Badge>
        <h1 className="text-2xl font-bold">{phase === 'pre' ? '먼저 지금 알고 있는 만큼 풀어 볼게요' : '마지막으로 문제 10개를 다시 풀어 볼게요'}</h1>
        <Card className="text-[15px] leading-relaxed">
          <p>가게 마케팅 상황 문제 10개예요. <b>정답은 끝날 때까지 알려 드리지 않아요.</b></p>
          <p className="mt-2 text-sm text-sub">모르면 가장 그럴듯한 것을 골라 주세요. 시험 점수가 아니라 앱이 도움이 되는지 보려는 거예요.</p>
        </Card>
        <Button variant="accent" onClick={() => {
          if (!rec) updateSession(s.id, { [phase]: { form, answers: [], score: 0, total: items.length, startedAt: nowMs() } });
          setIntro(false);
        }}>시작</Button>
      </div>
    );
  }

  if (index >= items.length) {
    return (
      <div className="flex flex-col gap-4">
        <h1 className="text-2xl font-bold">수고하셨어요!</h1>
        <p className="text-sub">{phase === 'pre' ? '이제 앱을 직접 써 보는 과업으로 넘어가요.' : '이제 짧은 설문만 남았어요.'}</p>
        <Facilitator title="진행자용 점수" defaultOpen>
          <p>{form}형 {rec?.score}/{items.length}점</p>
        </Facilitator>
        <Button variant="accent" onClick={() => updateSession(s.id, { step: phase === 'pre' ? 'tasks' : 'survey' })}>다음</Button>
      </div>
    );
  }

  const item = items[index];
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between text-sm text-sub">
        <span>{phase === 'pre' ? '사전 시험' : '사후 시험'}</span>
        <span>{index + 1} / {items.length}</span>
      </div>
      <ProgressBar value={index / items.length} label="시험 진행" />
      <QuestionCard key={item.id} item={toItem(item)} submitLabel={index + 1 === items.length ? '마치기' : '다음'}
        onSubmit={(a) => {
          const ans = gradeAnswer(item, a.answer ?? '', performance.now() - shownAt.current);
          updateSession(s.id, (cur) => {
            const r = cur[phase]!;
            const answers = [...r.answers, ans];
            const done = answers.length >= items.length;
            return { [phase]: { ...r, answers, score: answers.filter((x) => x.correct).length, endedAt: done ? Date.now() : undefined } };
          });
        }} />
    </div>
  );
}

// ───────── 3. 과업 수행 ─────────

export function Tasks({ s }: { s: Session }) {
  const router = useRouter();
  const current = TASKS.find((t) => !s.tasks.find((r) => r.taskId === t.id && r.seq));
  const rec = current ? s.tasks.find((r) => r.taskId === current.id) : undefined;
  const [result, setResult] = useState<TaskResult>();
  const [help, setHelp] = useState(0);
  const [errors, setErrors] = useState(0);
  const [notes, setNotes] = useState('');
  const [seq, setSeq] = useState<number>();

  if (!current) {
    return (
      <div className="flex flex-col gap-4">
        <h1 className="text-2xl font-bold">과업을 모두 마쳤어요</h1>
        <Facilitator title="진행자용 과업 결과" defaultOpen>
          {s.tasks.map((t) => <p key={t.taskId}>{t.taskId} · {t.result ? RESULT_LABEL[t.result] : '-'} · {t.timeSec ?? '-'}초 · SEQ {t.seq ?? '-'}</p>)}
        </Facilitator>
        <Button variant="accent" onClick={() => updateSession(s.id, { step: 'post' })}>사후 시험으로</Button>
      </div>
    );
  }

  const ended = !!rec?.endedAt;
  const progress = (
    <div className="flex items-center justify-between text-sm text-sub">
      <span>과업 {TASKS.indexOf(current) + 1} / {TASKS.length}</span>
      <span>{TASKS.map((t) => (s.tasks.find((r) => r.taskId === t.id && r.seq) ? '●' : t.id === current.id ? '◉' : '○')).join(' ')}</span>
    </div>
  );

  // 과업 시작 전: 목표만 보여 준다
  if (!ended) {
    return (
      <div className="flex flex-col gap-4">
        {progress}
        <Badge tone="accent">{current.id} · {current.title}</Badge>
        <Card className="bg-accent-soft">
          <p className="whitespace-pre-line text-xl font-bold leading-snug">{current.goal}</p>
        </Card>
        <p className="text-sm text-sub">시작을 누르면 앱 화면으로 바뀌어요. 하면서 생각나는 것을 소리 내어 말해 주세요. 다 했다고 생각되면 &quot;다 했어요&quot;라고 말해 주세요.</p>
        <Facilitator title="진행자용 (성공 기준·관찰)">
          <p><b>성공 기준</b> {current.success}</p>
          <p><b>제한 시간</b> {Math.round(current.limitSec / 60)}분 (넘으면 위 막대가 빨갛게 바뀜)</p>
          <ul className="list-disc pl-5">{current.observe.map((o) => <li key={o}>{o}</li>)}</ul>
          {current.ai && <p className="text-accent">AI 과업: 피드백을 읽는가·믿는가·고치는가를 관찰</p>}
        </Facilitator>
        <Button variant="accent" onClick={() => { startTask(s.id, current.id); router.push(current.start); }}>시작</Button>
      </div>
    );
  }

  // 과업 끝: 진행자 기록 → 참가자 SEQ
  const save = () => {
    recordTask(s.id, current.id, { result, help, errors, notes, seq });
    setResult(undefined); setHelp(0); setErrors(0); setNotes(''); setSeq(undefined);
  };
  return (
    <div className="flex flex-col gap-4">
      {progress}
      <Badge tone="accent">{current.id} · {current.title} 끝 · {rec?.timeSec}초 ({rec?.endedBy === 'done' ? '다 했어요' : rec?.endedBy === 'timeout' ? '시간 초과' : '그만하기'})</Badge>
      <Facilitator title="진행자 기록 (참가자에게 넘기기 전에)" defaultOpen>
        <p><b>성공 기준</b> {current.success}</p>
        <div className="grid grid-cols-3 gap-1">
          {(['SUCCESS', 'PARTIAL', 'FAIL'] as const).map((r) => (
            <button key={r} type="button" onClick={() => setResult(r)} aria-pressed={result === r}
              className={`rounded-option border-2 py-2 font-semibold ${result === r ? (r === 'SUCCESS' ? 'border-good bg-good-soft' : r === 'FAIL' ? 'border-bad bg-bad-soft' : 'border-accent bg-accent-soft') : 'border-line bg-bg'}`}>
              {RESULT_LABEL[r]}
            </button>
          ))}
        </div>
        <Counter label="도움 요청" value={help} onChange={setHelp} />
        <Counter label="오류 (잘못 누름·길 잃음)" value={errors} onChange={setErrors} />
        <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} placeholder="행동·발화 메모 (예: 시험 탭을 못 찾고 트레이닝을 2번 누름, '이건 뭐지?')"
          className="rounded-option border border-line bg-bg p-2" />
      </Facilitator>
      <Card className="flex flex-col gap-3">
        <p className="font-bold">{SEQ_QUESTION}</p>
        <Likert value={seq} onChange={setSeq} count={7} labels={SEQ_LABELS} name="과업 난이도" />
      </Card>
      <Button variant="accent" disabled={!result || !seq} onClick={save}>{TASKS.indexOf(current) + 1 === TASKS.length ? '과업 마치기' : '다음 과업'}</Button>
      <button type="button" className="text-sm text-sub underline" onClick={() => { startTask(s.id, current.id); router.push(current.start); }}>이 과업 다시 하기</button>
    </div>
  );
}

// ───────── 5. 설문 ─────────

export function Survey({ s }: { s: Session }) {
  const [sus, setSus] = useState<number[]>(s.sus ?? Array(SUS_ITEMS.length).fill(0));
  const [ai, setAi] = useState<Record<string, number>>(s.ai ?? {});
  const [value, setValue] = useState<Record<string, number>>(s.value ?? {});
  const [price, setPrice] = useState<Record<string, string>>({});
  const ok = sus.every((v) => v > 0) && AI_ITEMS.every((q) => ai[q.key]) && VALUE_ITEMS.every((q) => value[q.key]);

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold">마지막 설문</h1>
      <p className="text-sm text-sub">맞고 틀린 답은 없어요. 느낀 그대로 골라 주세요. (1 전혀 그렇지 않다 ~ 5 매우 그렇다)</p>
      <Card className="flex flex-col gap-4">
        <h2 className="font-bold">사용성 (SUS)</h2>
        {SUS_ITEMS.map((q, i) => (
          <div key={q} className="flex flex-col gap-2">
            <p className="text-[15px]">{i + 1}. {q}</p>
            <Likert value={sus[i] || undefined} onChange={(v) => setSus(sus.map((x, k) => (k === i ? v : x)))} count={5} labels={LIKERT5} name={`SUS ${i + 1}`} />
          </div>
        ))}
      </Card>
      <Card className="flex flex-col gap-4">
        <h2 className="font-bold">AI 기능 (상황극 손님·가게 진단)</h2>
        {AI_ITEMS.map((q) => (
          <div key={q.key} className="flex flex-col gap-2">
            <p className="text-[15px]">{q.text}</p>
            <Likert value={ai[q.key]} onChange={(v) => setAi({ ...ai, [q.key]: v })} count={5} labels={LIKERT5} name={q.label} />
          </div>
        ))}
      </Card>
      <Card className="flex flex-col gap-4">
        <h2 className="font-bold">서비스 가치</h2>
        {VALUE_ITEMS.map((q) => (
          <div key={q.key} className="flex flex-col gap-2">
            <p className="text-[15px]">{q.text}</p>
            <Likert value={value[q.key]} onChange={(v) => setValue({ ...value, [q.key]: v })} count={5} labels={LIKERT5} name={q.key} />
          </div>
        ))}
      </Card>
      <Card className="flex flex-col gap-3">
        <h2 className="font-bold">이용료 (선택)</h2>
        <p className="text-xs text-sub">유료라면 한 달에 얼마가 적당할지 원 단위로 적어 주세요. 비워 둬도 돼요.</p>
        {PRICE_ITEMS.map((q) => (
          <label key={q.key} className="flex items-center justify-between gap-2 text-sm">
            <span className="flex-1">{q.text}</span>
            <input inputMode="numeric" value={price[q.key] ?? ''} onChange={(e) => setPrice({ ...price, [q.key]: e.target.value.replace(/[^0-9]/g, '') })}
              placeholder="원" className="w-24 rounded-option border border-line bg-bg px-2 py-1 text-right" />
          </label>
        ))}
      </Card>
      {!ok && <p className="text-center text-sm text-sub">빠진 문항이 있으면 다음으로 넘어갈 수 없어요.</p>}
      <Button variant="accent" disabled={!ok} onClick={() => updateSession(s.id, {
        sus, ai, value,
        price: Object.fromEntries(PRICE_ITEMS.map((q) => [q.key, price[q.key] ? Number(price[q.key]) : null])),
        step: 'interview',
      })}>설문 마치기</Button>
    </div>
  );
}

// ───────── 6. 사후 인터뷰 (진행자) ─────────

export function Interview({ s }: { s: Session }) {
  const [notes, setNotes] = useState<Record<string, string>>(s.interview ?? {});
  const [observer, setObserver] = useState(s.observerNotes ?? '');
  return (
    <div className="flex flex-col gap-4">
      <Badge tone="accent">사후 인터뷰 · 진행자</Badge>
      <h1 className="text-2xl font-bold">몇 가지만 이야기 나눌게요</h1>
      <p className="text-sm text-sub">진행자가 질문을 읽고 답을 요약해 적어요. 참가자의 말을 그대로 옮긴 인용이 보고서에 가장 쓸모 있어요.</p>
      {INTERVIEW.map((q, i) => (
        <Card key={q.key} className="flex flex-col gap-2">
          <p className="font-semibold">Q{i + 1}. {q.q}</p>
          <textarea value={notes[q.key] ?? ''} onChange={(e) => setNotes({ ...notes, [q.key]: e.target.value })} rows={3}
            className="rounded-option border border-line bg-bg p-2" placeholder="답 요약·인용" />
        </Card>
      ))}
      <Card className="flex flex-col gap-2">
        <p className="font-semibold">관찰자 메모 (반복된 문제·심각도 후보)</p>
        <textarea value={observer} onChange={(e) => setObserver(e.target.value)} rows={4} className="rounded-option border border-line bg-bg p-2"
          placeholder="예: [Major] T2 시험 탭을 찾지 못함 — 하단 탭이 트레이닝 화면에서 잘 안 보임" />
      </Card>
      <Button variant="accent" onClick={() => updateSession(s.id, { interview: notes, observerNotes: observer, step: 'done' })}>평가 마치기</Button>
    </div>
  );
}

// ───────── 7. 완료 ─────────

export function Done({ s }: { s: Session }) {
  const pre = s.pre?.score ?? 0;
  const post = s.post?.score ?? 0;
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold">참여해 주셔서 감사합니다 🙏</h1>
      <Facilitator title={`진행자용 요약 · ${s.participant}`} defaultOpen>
        <p>사전 {s.pre?.form}형 <b>{pre}</b>/10 → 사후 {s.post?.form}형 <b>{post}</b>/10 ({post - pre >= 0 ? '+' : ''}{post - pre})</p>
        <p>과업 성공 {s.tasks.filter((t) => t.result === 'SUCCESS').length}/{TASKS.length} · SEQ 평균 {avg(s.tasks.map((t) => t.seq ?? NaN)) ?? '-'}</p>
        <p>SUS {susScore(s.sus) ?? '-'}점 (평균 68 기준)</p>
        <table className="w-full text-left text-xs">
          <thead><tr><th>과업</th><th>결과</th><th>시간</th><th>SEQ</th></tr></thead>
          <tbody>
            {TASKS.map((d) => {
              const t = s.tasks.find((x) => x.taskId === d.id);
              return <tr key={d.id}><td>{d.id} {d.title}</td><td>{t?.result ? RESULT_LABEL[t.result] : '-'}</td><td>{t?.timeSec ?? '-'}초</td><td>{t?.seq ?? '-'}</td></tr>;
            })}
          </tbody>
        </table>
      </Facilitator>
      <Link href="/uxtest/results" className="text-center font-semibold text-accent underline">전체 결과·내보내기</Link>
      <Button variant="secondary" onClick={() => setActive(null)}>다음 참가자 준비</Button>
    </div>
  );
}

/** 현재 단계 표시 */
export function StepBar({ s }: { s: Session }) {
  const labels = ['안내', '사전', '과업', '사후', '설문', '인터뷰', '완료'];
  const order = ['consent', 'pre', 'tasks', 'post', 'survey', 'interview', 'done'];
  const i = order.indexOf(s.step);
  return (
    <div className="flex items-center justify-between gap-1 py-2 text-[11px]">
      {labels.map((l, k) => (
        <span key={l} className={`flex-1 rounded-full py-1 text-center ${k < i ? 'bg-good-soft text-good' : k === i ? 'bg-accent text-bg font-bold' : 'bg-soft text-sub'}`}>{l}</span>
      ))}
    </div>
  );
}

