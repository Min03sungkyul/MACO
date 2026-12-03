'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import QRCode from 'qrcode';
import { useEffect, useRef, useState } from 'react';
import { Badge, Button, Card, ProgressBar, QuestionCard } from '@/components/ui';
import { toItem } from '@/lib/uxtest/items';
import {
  ACTION_ITEM, AI_ITEMS, AI_WHY, BACKGROUND, CRITICAL, INTERVIEW_TOPICS, LEARN_ITEM, LIKERT5, LIKERT7, NPS_ITEM, PRICE_ITEM, RESULT_LABEL,
  SCENARIO, SEQ_LABELS, SEQ_QUESTION, SEVERITY, TASKS, UMUX_ITEMS, type TaskResult,
} from '@/lib/uxtest/protocol';
import {
  avg, conceptChanges, createSession, fetchPhoneUrls, fetchRemoteMaxNumber, formFor, formItems, getDb, gradeAnswer, nextParticipant, orderFor,
  resetAppData, setActive, startFlow, STEPS, syncInfo, useSyncStatus, type SyncMode,
  susScore, umuxLite, updateSession, useUxDb, type Db, type Session, type Survey as SurveyAnswers, type TaskRecord,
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
  const [participant, setParticipant] = useState(() => nextParticipant(db.sessions));
  const [userType, setUserType] = useState<Session['userType']>('OWNER');
  const [pilot, setPilot] = useState(false);
  const [order, setOrder] = useState<Session['order']>(() => orderFor(nextParticipant(db.sessions)));
  const [reset, setReset] = useState(true);
  const [phone, setPhone] = useState<{ url: string; qr: string; mode: SyncMode } | null>(null);
  const edited = useRef(false);
  const inProgress = db.sessions.filter((s) => s.step !== 'done');
  const onLaptop = ['localhost', '127.0.0.1'].includes(window.location.hostname);

  // 기록 모으기가 켜져 있으면: 번호를 모인 기록 기준으로 매기고(기기끼리 P01이 겹치지 않게), 휴대폰 접속 QR을 띄운다
  useEffect(() => {
    let alive = true;
    syncInfo().then(async (info) => {
      if (!alive || !info.enabled) return;
      const max = await fetchRemoteMaxNumber();
      if (alive && !edited.current) {
        const p = nextParticipant(getDb().sessions, max);
        setParticipant(p);
        setOrder(orderFor(p));
      }
      const urls = await fetchPhoneUrls();
      if (!alive || !urls[0]) return;
      const qr = await QRCode.toDataURL(urls[0], { margin: 1, width: 220 });
      if (alive) setPhone({ url: urls[0], qr, mode: info.mode });
    });
    return () => { alive = false; };
  }, []);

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
          <input value={participant} onChange={(e) => { edited.current = true; setParticipant(e.target.value); }} className="rounded-option border border-line bg-bg px-3 py-2 font-normal" />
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
          <p className="text-xs font-normal text-sub">자동: 홀수 번호 A→B, 짝수 번호 B→A{phone ? ' (모인 기록 기준)' : ''}</p>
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
      {phone && (phone.mode === 'blob' || onLaptop) && (
        <Card className="flex flex-col items-center gap-2 text-center">
          <h2 className="font-bold">휴대폰으로 접속하기</h2>
          {/* eslint-disable-next-line @next/next/no-img-element -- QR 데이터 URL */}
          <img src={phone.qr} alt={`휴대폰 접속 QR: ${phone.url}`} width={220} height={220} className="rounded-option bg-bg" />
          <p className="break-all text-sm font-semibold">{phone.url}</p>
          <p className="text-xs text-sub">{phone.mode === 'fs'
            ? '같은 와이파이의 휴대폰 카메라로 찍으세요. 기록은 이 노트북의 uxtest-data 폴더에 자동으로 모여요.'
            : '휴대폰 카메라로 찍으세요. 기록은 Vercel 저장소에 자동으로 모이고, 결과 화면에서 진행자 키로 볼 수 있어요.'}</p>
        </Card>
      )}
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

// ───────── 3. 과업 수행 (T1~T5를 한 번에 이어서) ─────────

const fmtSec = (sec?: number) => (sec === undefined ? '-' : sec >= 60 ? `${Math.floor(sec / 60)}분 ${sec % 60}초` : `${sec}초`);

/** 결과 제안: 건너뜀·시간 초과 → 실패, 다 했지만 제한 시간을 넘기거나 도움을 받음 → 부분 성공 */
function suggestResult(t?: TaskRecord): TaskResult | undefined {
  if (!t?.endedBy) return undefined;
  if (t.endedBy !== 'done') return 'FAIL';
  const def = TASKS.find((d) => d.id === t.taskId);
  if ((def && (t.timeSec ?? 0) > def.limitSec) || (t.help ?? 0) > 0) return 'PARTIAL';
  return 'SUCCESS';
}

export function Tasks({ s }: { s: Session }) {
  const db = useUxDb();
  const router = useRouter();
  const running = db.activeTask?.sessionId === s.id ? db.activeTask : null;
  const allEnded = s.tasks.length === TASKS.length && s.tasks.every((t) => t.endedAt);

  // 진행 중 (새로고침해도 이어진다)
  if (running) {
    const idx = TASKS.findIndex((t) => t.id === running.taskId);
    return (
      <div className="flex flex-col gap-4">
        <Badge tone="accent">과업 진행 중 · {idx + 1}/{TASKS.length} {TASKS[idx]?.title}</Badge>
        <h1 className="text-2xl font-bold">앱으로 돌아가서 이어서 해 주세요</h1>
        <p className="text-sm text-sub">위쪽 막대에서 다음 과업으로 넘기거나 건너뛸 수 있어요.</p>
        <Button variant="accent" onClick={() => router.push(TASKS[idx]?.start ?? '/training')}>앱으로 돌아가기</Button>
        <Facilitator title="진행자용">
          <button type="button" className="text-left text-sm text-bad underline" onClick={() => {
            if (window.confirm('과업을 처음(T1)부터 다시 시작할까요? 지금까지 과업 기록은 지워져요.')) { startFlow(s.id); router.push(TASKS[0].start); }
          }}>과업 처음부터 다시</button>
        </Facilitator>
      </div>
    );
  }

  if (allEnded) return <TaskWrapUp key={s.tasks.map((t) => t.endedAt).join()} s={s} />;

  // 시작 전: 시나리오와 목표 5개를 한 번에 보여 준다
  return (
    <div className="flex flex-col gap-4">
      <Badge tone="accent">과업 수행 · 5개를 이어서</Badge>
      <h1 className="text-2xl font-bold">오늘 사장님이 할 일</h1>
      <p className="text-[15px] leading-relaxed">{SCENARIO}</p>
      <ol className="flex flex-col gap-2">
        {TASKS.map((t, i) => (
          <li key={t.id}>
            <Card className="flex gap-3 p-3">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-accent-soft text-sm font-bold text-accent">{i + 1}</span>
              <p className="whitespace-pre-line text-sm leading-snug">{t.goal}</p>
            </Card>
          </li>
        ))}
      </ol>
      <Card className="text-sm leading-relaxed text-body">
        <ul className="list-disc pl-5">
          <li>지금 할 목표는 화면 맨 위 막대에 계속 보여요. 막대를 누르면 접고 펼칠 수 있어요.</li>
          <li>하면서 생각나는 것을 <b>소리 내어</b> 말해 주세요.</li>
          <li>하나를 다 했다고 생각되면 &quot;다 했어요&quot;라고 말해 주세요. 어디로 가야 할지는 직접 찾아보시면 돼요.</li>
        </ul>
      </Card>
      <Facilitator title="진행자용 (성공 기준·관찰)">
        {TASKS.map((t) => (
          <div key={t.id} className="border-t border-line pt-2 first:border-0 first:pt-0">
            <p className="font-semibold">{t.id} {t.title} · 제한 {Math.round(t.limitSec / 60)}분{t.ai ? ' · AI' : ''}</p>
            <p><b>성공</b> {t.success}</p>
            <ul className="list-disc pl-5">{t.observe.map((o) => <li key={o}>{o}</li>)}</ul>
          </div>
        ))}
        <p className="text-accent">막대: 참가자가 &quot;다 했어요&quot; → [다음 과업 ▶], 포기·시간 초과 → [건너뛰기]. 도움을 요청하거나 잘못 누르면 바로 +1.</p>
      </Facilitator>
      <Button variant="accent" onClick={() => { startFlow(s.id); router.push(TASKS[0].start); }}>시작</Button>
    </div>
  );
}

/** 과업을 모두 마친 뒤: 참가자 SEQ 5개 + 진행자 결과 5개를 한 화면에서 */
function TaskWrapUp({ s }: { s: Session }) {
  const router = useRouter();
  const rec = (id: string) => s.tasks.find((t) => t.taskId === id);
  const [seq, setSeq] = useState<Record<string, number>>(() => Object.fromEntries(s.tasks.filter((t) => t.seq).map((t) => [t.taskId, t.seq!])));
  const [result, setResult] = useState<Record<string, TaskResult>>(() =>
    Object.fromEntries(TASKS.map((d) => [d.id, rec(d.id)?.result ?? suggestResult(rec(d.id))]).filter(([, v]) => v)));
  const [notes, setNotes] = useState<Record<string, string>>(() => Object.fromEntries(s.tasks.map((t) => [t.taskId, t.notes ?? ''])));
  const [counts, setCounts] = useState<Record<string, { help: number; errors: number }>>(() =>
    Object.fromEntries(s.tasks.map((t) => [t.taskId, { help: t.help ?? 0, errors: t.errors ?? 0 }])));
  const ok = TASKS.every((d) => seq[d.id] && result[d.id]);

  const save = () => updateSession(s.id, (cur) => ({
    tasks: cur.tasks.map((t) => ({ ...t, seq: seq[t.taskId], result: result[t.taskId], notes: notes[t.taskId]?.trim() || undefined, ...counts[t.taskId] })),
    tasksDone: true,
    step: 'post',
  }));

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold">수고하셨어요! 과업마다 한 번씩만 골라 주세요</h1>
      <Card className="flex flex-col gap-4">
        <p className="font-bold">{SEQ_QUESTION}</p>
        {TASKS.map((d, i) => (
          <div key={d.id} className="flex flex-col gap-1">
            <p className="text-[15px] font-semibold">{i + 1}. {d.title}</p>
            <Likert value={seq[d.id]} onChange={(v) => setSeq({ ...seq, [d.id]: v })} count={7} labels={SEQ_LABELS} name={`${d.title} 난이도`} />
          </div>
        ))}
      </Card>
      <Facilitator title="진행자 기록 (결과는 제안값, 성공 기준을 보고 고쳐 주세요)" defaultOpen>
        {TASKS.map((d) => {
          const t = rec(d.id);
          const over = (t?.timeSec ?? 0) > d.limitSec;
          const c = counts[d.id] ?? { help: 0, errors: 0 };
          return (
            <div key={d.id} className="flex flex-col gap-2 border-t border-line pt-2 first:border-0 first:pt-0">
              <p className="font-semibold">{d.id} {d.title}
                <span className={`ml-1 font-normal ${over ? 'text-bad' : 'text-sub'}`}>· {fmtSec(t?.timeSec)}{t?.endedBy === 'skip' ? ' · 건너뜀' : t?.endedBy === 'timeout' ? ' · 시간 초과' : ''}</span>
              </p>
              <p className="text-xs text-sub">성공: {d.success}</p>
              <div className="grid grid-cols-3 gap-1">
                {(['SUCCESS', 'PARTIAL', 'FAIL'] as const).map((r) => (
                  <button key={r} type="button" onClick={() => setResult({ ...result, [d.id]: r })} aria-pressed={result[d.id] === r}
                    className={`rounded-option border-2 py-2 font-semibold ${result[d.id] === r ? (r === 'SUCCESS' ? 'border-good bg-good-soft' : r === 'FAIL' ? 'border-bad bg-bad-soft' : 'border-accent bg-accent-soft') : 'border-line bg-bg'}`}>
                    {RESULT_LABEL[r]}
                  </button>
                ))}
              </div>
              <Counter label="도움 요청" value={c.help} onChange={(v) => setCounts({ ...counts, [d.id]: { ...c, help: v } })} />
              <Counter label="오류" value={c.errors} onChange={(v) => setCounts({ ...counts, [d.id]: { ...c, errors: v } })} />
              <textarea value={notes[d.id] ?? ''} onChange={(e) => setNotes({ ...notes, [d.id]: e.target.value })} rows={2}
                placeholder="행동·발화 (예: 시험 탭을 못 찾고 트레이닝을 2번 누름, '이건 뭐지?')" className="rounded-option border border-line bg-bg p-2" />
            </div>
          );
        })}
        <button type="button" className="text-left text-sm text-bad underline" onClick={() => {
          if (window.confirm('과업을 처음(T1)부터 다시 할까요? 지금 과업 기록은 지워져요.')) { startFlow(s.id); router.push(TASKS[0].start); }
        }}>과업 처음부터 다시</button>
      </Facilitator>
      {!ok && <p className="text-center text-sm text-sub">과업마다 쉬움 정도{'·'}결과를 모두 골라야 넘어갈 수 있어요.</p>}
      <Button variant="accent" disabled={!ok} onClick={save}>사후 시험으로</Button>
    </div>
  );
}

// ───────── 5. 설문 (짧고 깊게) ─────────

function Chips({ value, onChange, options, name }: { value?: string; onChange: (v: string) => void; options: string[]; name: string }) {
  return (
    <div role="radiogroup" aria-label={name} className="flex flex-wrap gap-1">
      {options.map((o) => (
        <button key={o} type="button" role="radio" aria-checked={value === o} onClick={() => onChange(o)}
          className={`min-h-11 rounded-option border-2 px-3 py-2 text-sm font-semibold ${value === o ? 'border-accent bg-accent-soft' : 'border-line bg-bg'}`}>{o}</button>
      ))}
    </div>
  );
}

function Question({ n, text, children }: { n: number; text: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-[15px] font-semibold leading-snug">{n}. {text}</p>
      {children}
    </div>
  );
}

const inputClass = 'rounded-option border border-line bg-bg px-3 py-2 text-[15px]';

export function Survey({ s }: { s: Session }) {
  const v = s.survey;
  const [umux, setUmux] = useState<[number, number]>(v?.umux ?? [0, 0]);
  const [learn, setLearn] = useState<number | undefined>(v?.learn);
  const [ai, setAi] = useState<Record<string, number>>(v?.ai ?? {});
  const [aiWhy, setAiWhy] = useState(v?.aiWhy ?? '');
  const [best, setBest] = useState(v?.best ?? { task: '', why: '' });
  const [worst, setWorst] = useState(v?.worst ?? { task: '', why: '' });
  const [npsScore, setNps] = useState<number | undefined>(v?.nps);
  const [action, setAction] = useState(v?.action ?? '');
  const [price, setPrice] = useState(v?.price ? String(v.price) : '');
  const taskNames = TASKS.map((t) => t.title);
  const needWhy = AI_ITEMS.some((q) => ai[q.key] && ai[q.key] <= 3);
  const ok = umux[0] > 0 && umux[1] > 0 && !!learn && AI_ITEMS.every((q) => ai[q.key]) && (!needWhy || aiWhy.trim())
    && best.task && best.why.trim() && worst.task && worst.why.trim() && npsScore !== undefined;

  const submit = () => updateSession(s.id, {
    survey: {
      umux, learn: learn!,
      ai: { understand: ai.understand, trust: ai.trust, control: ai.control },
      aiWhy: aiWhy.trim() || undefined,
      best: { task: best.task, why: best.why.trim() },
      worst: { task: worst.task, why: worst.why.trim() },
      nps: npsScore!,
      action: action.trim() || undefined,
      price: price ? Number(price) : null,
    },
    step: 'interview',
  });

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold">마지막 설문 (약 3분)</h1>
      <p className="text-sm text-sub">맞고 틀린 답은 없어요. 오늘 해 본 그대로 골라 주세요.</p>

      <Card className="flex flex-col gap-4">
        <h2 className="font-bold">앱 전체</h2>
        {UMUX_ITEMS.map((q, i) => (
          <Question key={q} n={i + 1} text={q}>
            <Likert value={umux[i] || undefined} onChange={(x) => setUmux(i === 0 ? [x, umux[1]] : [umux[0], x])} count={7} labels={LIKERT7} name={`사용성 ${i + 1}`} />
          </Question>
        ))}
        <Question n={3} text={LEARN_ITEM}>
          <Likert value={learn} onChange={setLearn} count={5} labels={LIKERT5} name="학습 효과" />
        </Question>
      </Card>

      <Card className="flex flex-col gap-4">
        <h2 className="font-bold">AI 기능 (상황극 손님·가게 진단)</h2>
        {AI_ITEMS.map((q, i) => (
          <Question key={q.key} n={4 + i} text={q.text}>
            <Likert value={ai[q.key]} onChange={(x) => setAi({ ...ai, [q.key]: x })} count={5} labels={LIKERT5} name={q.label} />
          </Question>
        ))}
        {needWhy && (
          <label className="flex flex-col gap-1 rounded-option bg-accent-soft p-3 text-sm font-semibold">
            {AI_WHY}
            <input value={aiWhy} onChange={(e) => setAiWhy(e.target.value)} className={inputClass} placeholder="예: 손님 대답이 제 말과 상관없어 보였어요" />
          </label>
        )}
      </Card>

      <Card className="flex flex-col gap-4">
        <h2 className="font-bold">오늘의 결정적 순간</h2>
        <Question n={7} text={CRITICAL.best}>
          <Chips value={best.task} onChange={(t) => setBest({ ...best, task: t })} options={taskNames} name="가장 도움" />
          {best.task && <input value={best.why} onChange={(e) => setBest({ ...best, why: e.target.value })} className={inputClass} placeholder={CRITICAL.why} aria-label="가장 도움이 된 이유" />}
        </Question>
        <Question n={8} text={CRITICAL.worst}>
          <Chips value={worst.task} onChange={(t) => setWorst({ ...worst, task: t })} options={taskNames} name="가장 막힘" />
          {worst.task && <input value={worst.why} onChange={(e) => setWorst({ ...worst, why: e.target.value })} className={inputClass} placeholder={CRITICAL.why} aria-label="가장 막힌 이유" />}
        </Question>
      </Card>

      <Card className="flex flex-col gap-4">
        <h2 className="font-bold">앞으로</h2>
        <Question n={9} text={NPS_ITEM}>
          <div role="radiogroup" aria-label="추천 의향" className="flex flex-col gap-1">
            <div className="grid grid-cols-11 gap-0.5">
              {Array.from({ length: 11 }, (_, i) => i).map((x) => (
                <button key={x} type="button" role="radio" aria-checked={npsScore === x} aria-label={`${x}점`} onClick={() => setNps(x)}
                  className={`h-11 rounded-option border-2 text-sm font-bold ${npsScore === x ? 'border-accent bg-accent text-bg' : 'border-line bg-bg'}`}>{x}</button>
              ))}
            </div>
            <div className="flex justify-between text-[11px] text-sub"><span>전혀 아니다</span><span>매우 그렇다</span></div>
          </div>
        </Question>
        <Question n={10} text={ACTION_ITEM}>
          <input value={action} onChange={(e) => setAction(e.target.value)} className={inputClass} placeholder="예: 대표 사진을 메뉴 사진으로 바꾸기 (선택)" />
        </Question>
        <label className="flex items-center justify-between gap-2 text-sm text-sub">
          <span className="flex-1">{PRICE_ITEM}</span>
          <input inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value.replace(/[^0-9]/g, ''))} placeholder="원"
            className="w-28 rounded-option border border-line bg-bg px-2 py-2 text-right" />
        </label>
      </Card>

      {!ok && <p className="text-center text-sm text-sub">빠진 답이 있으면 넘어갈 수 없어요. (내일 해 볼 것·이용료는 선택)</p>}
      <Button variant="accent" disabled={!ok} onClick={submit}>설문 마치기</Button>
    </div>
  );
}

// ───────── 6. 사후 인터뷰 (진행자) — 기록을 보고 질문을 만든다 ─────────

/** 받침 유무에 따라 조사를 고른다 (마지막 한글 글자 기준) */
function josa(word: string, withFinal: string, withoutFinal: string): string {
  const ch = [...word].reverse().find((c) => c >= '가' && c <= '힣');
  if (!ch) return withFinal;
  return (ch.charCodeAt(0) - 0xac00) % 28 ? withFinal : withoutFinal;
}

const AI_PROBE: Record<string, string> = {
  understand: 'AI가 왜 그 점수·피드백을 줬는지 알기 어려웠던 장면이 있었나요? 무엇이 더 보였으면 했나요?',
  trust: 'AI 피드백을 믿기 어려웠던 순간은 언제였나요? 실제 손님이라면 다르게 반응했을까요?',
  control: 'AI가 읽은 값이 틀렸을 때 고칠 방법을 찾으셨나요? 못 찾았다면 어디를 먼저 보셨나요?',
};

/** 참가자 기록으로 인터뷰 질문을 만든다 (진행자가 그대로 읽으면 된다) */
export function interviewProbes(s: Session): Record<string, string[]> {
  const v = s.survey;
  // 실패·건너뜀 → 도움 요청 → 낮은 SEQ 순으로 많아야 3개
  const weight = (t: TaskRecord) => (t.endedBy === 'skip' || t.endedBy === 'timeout' || t.result === 'FAIL' ? 3 : 0)
    + (t.result === 'PARTIAL' ? 2 : 0) + (t.help ? 1 : 0) + (t.seq && t.seq <= 3 ? 1 : 0);
  const stuck = [...s.tasks].filter((t) => weight(t) > 0 || (t.timeSec ?? 0) > (TASKS.find((x) => x.id === t.taskId)?.limitSec ?? Infinity))
    .sort((a, b) => weight(b) - weight(a)).slice(0, 3).flatMap((t) => {
      const d = TASKS.find((x) => x.id === t.taskId);
      if (!d) return [];
      const facts: string[] = [];
      if (t.endedBy === 'skip' || t.endedBy === 'timeout') facts.push('건너뛰셨고');
      else {
        if ((t.timeSec ?? 0) > d.limitSec) facts.push(`${fmtSec(t.timeSec)}${josa(fmtSec(t.timeSec), '이', '가')} 걸렸고`);
        if (t.result === 'FAIL' || t.result === 'PARTIAL') facts.push(`결과가 ${RESULT_LABEL[t.result]}${josa(RESULT_LABEL[t.result], '이었고', '였고')}`);
      }
      if (t.help) facts.push(`도움을 ${t.help}번 요청하셨고`);
      if (t.seq && t.seq <= 3) facts.push(`쉬움 정도는 ${t.seq}점이었어요`);
      const said = facts.join(' ').replace(/고$/, '어요');
      return [`"${d.title}"에서 ${said}. 그때 무엇을 찾고 계셨고, 어떻게 될 거라고 기대하셨나요?`];
    });
  if (v?.worst?.task) stuck.push(`가장 막힌 것으로 "${v.worst.task}"${josa(v.worst.task, '을', '를')} 고르셨어요 ("${v.worst.why}"). 그 장면을 조금 더 자세히 말씀해 주세요.`);

  const { gained, missed, lost } = conceptChanges(s);
  const learned: string[] = [];
  if (gained.length) learned.push(`"${gained.join('", "')}"은(는) 처음엔 틀렸는데 이번엔 맞히셨어요. 오늘 어디서 알게 되셨나요?`);
  if (missed.length) learned.push(`"${missed.join('", "')}"은(는) 두 번 다 어려우셨어요. 어떤 점이 헷갈리셨나요?`);
  if (lost.length) learned.push(`"${lost.join('", "')}"은(는) 처음엔 맞혔는데 이번엔 다르게 고르셨어요. 앱에서 본 내용과 다르게 느끼셨나요?`);
  if (v?.action) learned.push(`내일 해 볼 것으로 "${v.action}"${josa(v.action, '을', '를')} 적으셨어요. 오늘 어느 장면에서 그 생각이 드셨나요?`);

  const ai: string[] = [];
  if (v) {
    ai.push(`설문 AI 점수: 이해 ${v.ai.understand} · 신뢰 ${v.ai.trust} · 통제 ${v.ai.control} (5점)${v.aiWhy ? ` — "${v.aiWhy}"` : ''}`);
    const low = AI_ITEMS.filter((q) => v.ai[q.key as keyof SurveyAnswers['ai']] <= 3).map((q) => AI_PROBE[q.key]);
    ai.push(...(low.length ? low : ['AI 피드백(손님 반응·진단 카드) 중 가장 설득력 있었던 것과 그 이유는 무엇인가요?']));
  }

  const habit: string[] = [];
  if (v) {
    habit.push(v.nps >= 9 ? `추천 ${v.nps}점을 주셨어요. 다른 사장님께 소개한다면 뭐라고 말씀하시겠어요?`
      : v.nps >= 7 ? `추천 ${v.nps}점을 주셨어요. 10점이 되려면 무엇이 바뀌어야 할까요?`
        : `추천 ${v.nps}점을 주셨어요. 추천하기 어려운 가장 큰 이유는 무엇인가요?`);
    if (v.best?.task) habit.push(`가장 도움이 된 것으로 "${v.best.task}"${josa(v.best.task, '을', '를')} 고르셨어요 ("${v.best.why}"). 매일 10분이라면 무엇을 가장 먼저 하실 것 같나요?`);
  }

  const out: Record<string, string[]> = { stuck, learned, ai, habit };
  INTERVIEW_TOPICS.forEach((t) => { if (!out[t.key].length || (t.key === 'ai' && !v)) out[t.key] = [...out[t.key], t.fallback]; });
  return out;
}

export function Interview({ s }: { s: Session }) {
  const [notes, setNotes] = useState<Record<string, string>>(s.interview ?? {});
  const [observer, setObserver] = useState(s.observerNotes ?? '');
  const probes = interviewProbes(s);
  const tag = (sev: string) => setObserver((o) => `${o}${o && !o.endsWith('\n') ? '\n' : ''}[${sev}] `);
  return (
    <div className="flex flex-col gap-4">
      <Badge tone="accent">사후 인터뷰 · 진행자 (약 10분)</Badge>
      <h1 className="text-2xl font-bold">몇 가지만 이야기 나눌게요</h1>
      <p className="text-sm text-sub">질문은 이 참가자의 기록으로 만들었어요. 그대로 읽고, &quot;왜요?&quot;로 한 번 더 파고든 뒤 참가자 말을 그대로 적어 주세요.</p>
      {INTERVIEW_TOPICS.map((t, i) => (
        <Card key={t.key} className="flex flex-col gap-2">
          <p className="font-bold">Q{i + 1}. {t.title}</p>
          <ul className="flex list-disc flex-col gap-1 pl-5 text-[15px] leading-snug">
            {probes[t.key].map((p) => <li key={p}>{p}</li>)}
          </ul>
          <textarea value={notes[t.key] ?? ''} onChange={(e) => setNotes({ ...notes, [t.key]: e.target.value })} rows={3}
            className="rounded-option border border-line bg-bg p-2" placeholder="답 요약·인용 (&quot;…&quot;)" aria-label={`${t.title} 메모`} />
        </Card>
      ))}
      <Card className="flex flex-col gap-2">
        <p className="font-bold">관찰자 메모 (문제와 심각도)</p>
        <div className="flex flex-wrap gap-1">
          {SEVERITY.map((sev) => (
            <button key={sev} type="button" onClick={() => tag(sev)} className="min-h-10 rounded-option border border-line px-3 text-sm font-semibold">+ {sev}</button>
          ))}
        </div>
        <textarea value={observer} onChange={(e) => setObserver(e.target.value)} rows={5} className="rounded-option border border-line bg-bg p-2"
          placeholder="[Major] T2 시험 탭을 찾지 못함 — 트레이닝 화면에서 하단 탭이 잘 안 보임" aria-label="관찰자 메모" />
        <p className="text-xs text-sub">Critical 과업 실패 · Major 큰 지연·도움 필요 · Minor 잠깐 헷갈림 · Cosmetic 표현·디자인</p>
      </Card>
      <Button variant="accent" onClick={() => updateSession(s.id, { interview: notes, observerNotes: observer, step: 'done' })}>평가 마치기</Button>
    </div>
  );
}

// ───────── 7. 완료 ─────────

export function Done({ s }: { s: Session }) {
  const pre = s.pre?.score ?? 0;
  const post = s.post?.score ?? 0;
  const { gained } = conceptChanges(s);
  const v = s.survey;
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold">참여해 주셔서 감사합니다 🙏</h1>
      <Facilitator title={`진행자용 요약 · ${s.participant}`} defaultOpen>
        <p>사전 {s.pre?.form}형 <b>{pre}</b>/10 → 사후 {s.post?.form}형 <b>{post}</b>/10 ({post - pre >= 0 ? '+' : ''}{post - pre})</p>
        {gained.length > 0 && <p>새로 맞힌 개념: {gained.join(', ')}</p>}
        <p>과업 성공 {s.tasks.filter((t) => t.result === 'SUCCESS').length}/{TASKS.length} · SEQ 평균 {avg(s.tasks.map((t) => t.seq ?? NaN)) ?? '-'}</p>
        <p>사용성 UMUX-Lite {umuxLite(s) ?? '-'} → SUS 환산 <b>{susScore(s) ?? '-'}</b> (평균 68)</p>
        {v && <p>학습 자각 {v.learn}/5 · AI 이해 {v.ai.understand} 신뢰 {v.ai.trust} 통제 {v.ai.control} · 추천 {v.nps}/10</p>}
        <table className="w-full text-left text-xs">
          <thead><tr><th>과업</th><th>결과</th><th>시간</th><th>SEQ</th></tr></thead>
          <tbody>
            {TASKS.map((d) => {
              const t = s.tasks.find((x) => x.taskId === d.id);
              return <tr key={d.id}><td>{d.id} {d.title}</td><td>{t?.result ? RESULT_LABEL[t.result] : '-'}</td><td>{fmtSec(t?.timeSec)}</td><td>{t?.seq ?? '-'}</td></tr>;
            })}
          </tbody>
        </table>
      </Facilitator>
      <Link href="/uxtest/results" className="text-center font-semibold text-accent underline">전체 결과·내보내기</Link>
      <Button variant="secondary" onClick={() => setActive(null)}>다음 참가자 준비</Button>
    </div>
  );
}

const hhmm = (ms?: number) => (ms ? new Date(ms).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }) : '');

/** 노트북 저장 상태 (노트북 모드에서만) */
export function SyncBadge() {
  const st = useSyncStatus();
  if (st.state === 'off') return null;
  const [cls, text] = st.state === 'error'
    ? ['bg-bad-soft text-bad', '기록 서버 연결 안 됨 · 이 기기에 저장 중']
    : st.state === 'pending' ? ['bg-soft text-sub', '기록 보내는 중…'] : ['bg-good-soft text-good', `${st.mode === 'fs' ? '노트북' : '서버'} 저장 ✓ ${hhmm(st.at)}`];
  return <span role="status" className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${cls}`}>{text}</span>;
}

/** 현재 단계 표시 */
export function StepBar({ s }: { s: Session }) {
  const i = STEPS.findIndex((x) => x.step === s.step);
  return (
    <div className="flex items-center justify-between gap-1 py-2 text-[11px]">
      {STEPS.map((x, k) => (
        <span key={x.step} className={`flex-1 rounded-full py-1 text-center ${k < i ? 'bg-good-soft text-good' : k === i ? 'bg-accent text-bg font-bold' : 'bg-soft text-sub'}`}>{x.label}</span>
      ))}
    </div>
  );
}
