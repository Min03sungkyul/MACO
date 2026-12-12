'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type ReactElement, type ReactNode } from 'react';
import { CHANNELS, JUDGE, MISSIONS, POST_BADGES, STAFF_MESSAGE, STORE, TONES, XMAS, XMAS_POST, type Channel } from '@/lib/coach/seed';
import { Icon } from './glyphs';
import { demoToday, patch, qrByChannel, remaining, ticket, update, useCoach, useMounted } from '@/lib/coach/state';
import { PopPoster } from './PopPoster';
import { BTN, CH_BG, CH_TEXT, CopyButton, Display, Panel, QrImage, Segmented, Sheet, StuckButton, Term, copyText, useHash } from './ui';

/** 손님 예약 주소 (채널별). 손님 폰은 이 주소로 들어와 방 번호로 사장님 폰에 예약을 보낸다 */
export function channelUrl(ch: Channel, room: string) {
  const origin = typeof window === 'undefined' ? '' : window.location.origin;
  return `${origin}/c/${ch}?r=${room}`;
}

const CH_ORDER: Channel[] = ['pop', 'naver', 'insta'];
const CH_HINT: Record<Channel, string> = { pop: '계산대에서 바로', naver: '플레이스 소식', insta: '프로필 링크' };

/** 문구 안에서 "왜 이렇게 썼는지" 배지와 같은 색으로 칠할 부분 (한정 수량 · 마감 날짜 · 바로 예약 링크) */
const MARKS: [RegExp, string][] = [
  [/(딱 30개만|30개만)/, 'bg-accent-soft text-accent'],
  [/(12월 21일까지)/, 'bg-highlight-soft text-ink'],
  [/(아래 링크)/, 'bg-accent-soft text-accent'],
];

function Marked({ text }: { text: string }) {
  let parts: (string | ReactElement)[] = [text];
  MARKS.forEach(([re, cls], k) => {
    parts = parts.flatMap((p, i): (string | ReactElement)[] => {
      if (typeof p !== 'string') return [p];
      const m = p.split(re);
      return m.map((x, j) => (j % 2 === 1 ? <mark key={`${k}-${i}-${j}`} className={`rounded-[4px] px-0.5 font-semibold ${cls}`}>{x}</mark> : x));
    });
  });
  return <>{parts}</>;
}

type Tab = 'post' | 'pop' | 'race';

export function MissionRun({ id }: { id: string }) {
  const s = useCoach();
  const mounted = useMounted();
  const router = useRouter();
  const hash = useHash();
  const [tabPick, setTab] = useState<Tab | null>(null);
  const tab: Tab = tabPick ?? (hash === 'race' ? 'race' : hash === 'pop' ? 'pop' : hash === 'post' ? 'post' : s.mission.done ? 'race' : 'post');
  const [toneOpen, setToneOpen] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);
  const [whyOpen, setWhyOpen] = useState(false);
  const [storePrint, setStorePrint] = useState(false);
  const [counter, setCounter] = useState(false);
  const [finish, setFinish] = useState(false);
  const mission = MISSIONS.find((m) => m.id === id);

  if (!mission) return <Missing />;
  if (!mission.ready) {
    return (
      <main className="flex flex-col gap-4 pt-3">
        <Back />
        <Panel><p className="font-bold">{mission.title}</p><p className="mt-2 text-[14px] text-sub">이 미션은 준비 중이에요. 이번 주는 크리스마스 사전예약에 집중해요.</p></Panel>
        <Link href="/mission/xmas" className="text-center font-semibold text-accent">크리스마스 미션으로 ›</Link>
      </main>
    );
  }

  const m = s.mission;
  const body = m.customPost ?? XMAS_POST[s.profile.tone];
  const post = `${body}\n\n예약 ▶ ${mounted ? channelUrl('naver', s.room) : ''}`;
  // 체크리스트 3칸 (QR 예측은 선택 사항이라 세지 않는다)
  const doneN = [m.copied, m.posted, m.pop].filter(Boolean).length;
  const TOTAL = 3;
  const left = [!m.copied && '문구 복사', !m.posted && '소식 올리기', !m.pop && 'POP 붙이기'].filter(Boolean) as string[];
  const tone = TONES.find((t) => t.id === s.profile.tone) ?? TONES[0];

  const go = (t: Tab) => {
    setTab(t);
    requestAnimationFrame(() => document.getElementById('run-tabs')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  const complete = () => {
    update((st) => ({
      ...st,
      mission: { ...st.mission, accepted: true, done: true },
      doneDay: st.doneDay ?? demoToday(st),
      missionDay: st.missionDay ?? demoToday(st),
      // 결과 탭 "올린 콘텐츠"에 실행한 것을 남긴다
      contents: (st.contents ?? []).some((c) => c.id === 'xmas-news') ? st.contents : [
        ...(st.contents ?? []),
        { id: 'xmas-news', kind: 'news' as const, title: '크리스마스 케이크 사전예약 소식', how: 'copied' as const, day: demoToday(st), at: Date.now() },
        { id: 'xmas-pop', kind: 'event' as const, title: '크리스마스 사전예약 POP·QR', how: 'planned' as const, day: demoToday(st), at: Date.now() },
      ],
      skills: { ...st.skills, xmas: st.skills.xmas === 'solo' ? 'solo' : 'together', pop: st.skills.pop === 'none' ? 'learning' : st.skills.pop },
    }));
    setFinish(true);
  };

  return (
    <main className="flex flex-col gap-3 pb-4">
      <header className="flex items-start justify-between gap-3 pt-4">
        <div className="min-w-0">
          <button type="button" onClick={() => router.push('/mission')} className="-ml-1 flex min-h-8 items-center gap-1 text-[14px] text-sub">‹ 이번 주 미션</button>
          <Display className="mt-1 text-[28px]">크리스마스 사전예약</Display>
        </div>
        <button type="button" onClick={() => setWhyOpen(true)} className={`${BTN.pill} mt-6 shrink-0`}>왜 이 미션?</button>
      </header>

      <div id="run-tabs" className="scroll-mt-2">
        <Segmented items={[{ id: 'post', label: '소식 문구' }, { id: 'pop', label: '매장 POP' }, { id: 'race', label: 'QR 레이스' }]} value={tab} onChange={setTab} />
      </div>

      {m.done && (
        <Link href="/result" className="coach-fade flex min-h-12 items-center gap-2 rounded-[14px] bg-good-soft px-4 text-[14px] font-bold text-good">
          <span className="min-w-0 flex-1">✓ 이번 주 할 일 끝 · 다음은 결과 확인</span>
          <span aria-hidden>결과 탭 →</span>
        </Link>
      )}

      {tab === 'post' && (
        <Panel className="coach-fade">
          <div className="flex flex-wrap gap-1.5">
            {POST_BADGES.map((b) => <span key={b} className="rounded-full bg-accent-soft px-2.5 py-1 text-[12px] font-bold text-accent">{b}</span>)}
          </div>
          <div className="mt-3 rounded-[14px] bg-soft p-4 text-[15px] leading-relaxed">
            {m.customPost ? <span className="whitespace-pre-line">{m.customPost}</span> : <Marked text={XMAS_POST[s.profile.tone]} />}
          </div>
          <p className="mt-2 text-[12px] text-sub">색칠한 곳이 손님을 &ldquo;지금 예약&rdquo;하게 만드는 <Term t="오퍼" />예요. 마감일·픽업일은 [조금 고치기]에서 바꿀 수 있어요.</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setToneOpen(true)} className={BTN.outline}>조금 고치기</button>
            <CopyButton text={post} variant="dark" onCopied={() => patch.mission({ copied: true, accepted: true })} />
          </div>
          <p className="mt-2 text-[13px] text-sub">{m.customPost ? '직접 고친 문구' : `말투: ${tone.label}`} · 예약 링크는 복사할 때 함께 붙어요</p>
        </Panel>
      )}

      {tab === 'pop' && (
        <Panel className="coach-fade">
          {mounted && <PopPoster url={channelUrl('pop', s.room)} print />}
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button type="button" onClick={() => window.print()} className={BTN.dark}>인쇄하기</button>
            <button type="button" onClick={() => patch.mission({ pop: true, accepted: true })} className={`${BTN.outline} ${m.pop ? 'text-good' : ''}`}>{m.pop ? '✓ 붙였어요' : '붙였어요'}</button>
          </div>
          <p className="mt-5 text-[15px] font-bold">프린터가 없으세요?</p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button type="button" aria-expanded={storePrint} onClick={() => setStorePrint(!storePrint)} className={`${BTN.outline} ${storePrint ? 'border-accent text-accent' : ''}`}>편의점 출력</button>
            <button type="button" onClick={() => setCounter(true)} className={BTN.outline}>계산대 화면 모드</button>
          </div>
          {storePrint && (
            <p className="coach-rise mt-2 rounded-[14px] bg-soft px-4 py-3 text-[14px] leading-relaxed text-body">편의점 무인 출력기에서 &lsquo;파일 출력&rsquo;을 고르고, 문자로 받은 번호를 입력하면 A4로 나와요. POP는 [인쇄하기] → PDF로 저장해 보내면 돼요.</p>
          )}
        </Panel>
      )}

      {tab === 'race' && <QrRace />}

      {/* 순서대로 하기 */}
      <Panel className="coach-rise">
        <div className="flex items-center justify-between">
          <p className="text-[17px] font-bold">체크리스트</p>
          <span className="text-[15px] font-bold text-accent tabular-nums">{doneN}/{TOTAL}</span>
        </div>
        <ol className="mt-3 flex flex-col gap-2">
          <CheckRow done={m.copied} title="문구 복사" stuck="copy" onOpen={() => go('post')} />
          <CheckRow done={m.posted} title="스마트플레이스에 소식 올리기" stuck="post">
            {!m.posted && (
              <div className="mt-3 flex flex-col gap-2">
                <div className="rounded-[14px] bg-bg p-3.5">
                  <p className="text-[14px] font-bold">처음이면 화면을 보며 같이 올려요 · 약 3분</p>
                  <ol className="mt-2 grid grid-cols-3 gap-1.5 text-center text-[12px] leading-tight text-body">
                    <li className="rounded-[10px] bg-soft px-1 py-2"><b className="block text-ink">1분 설명</b>잘 쓴 소식 보기</li>
                    <li className="rounded-[10px] bg-soft px-1 py-2"><b className="block text-ink">같이 올리기</b>화면 그림 따라</li>
                    <li className="rounded-[10px] bg-soft px-1 py-2"><b className="block text-ink">다음엔 혼자</b>다음 주 과제</li>
                  </ol>
                </div>
                <Link href="/course/p5" onClick={() => patch.mission({ accepted: true })} className="flex min-h-14 items-center justify-between rounded-[14px] bg-accent px-4 text-bg">
                  <span className="flex flex-col leading-tight"><span className="text-[12px] opacity-85">처음이에요</span><span className="text-[16px] font-bold">화면 보며 같이 올리기</span></span><span aria-hidden className="text-lg">→</span>
                </Link>
                <button type="button" onClick={() => patch.mission({ posted: true, accepted: true })} className="min-h-10 text-[13px] font-semibold text-sub underline underline-offset-2">올릴 줄 알아요 · 혼자 올렸어요 (코스 건너뛰기)</button>
              </div>
            )}
          </CheckRow>
          <CheckRow done={m.pop} title="POP 출력해 계산대에 붙이기" stuck="pop" onOpen={() => go('pop')} />
        </ol>
        <p className="mt-2 text-[12px] text-sub">순서는 상관없어요. 3개를 다 하면 [고! 실행 완료]가 켜지고, 누르면 도장이 찍혀요.{!m.predict && !m.done ? ' QR 레이스 예측은 해도 되고 안 해도 돼요.' : ''}</p>
        {!m.done ? (
          <button type="button" disabled={doneN < TOTAL} onClick={complete} className={`${BTN.primary} mt-4 w-full`}>
            {doneN < TOTAL ? `남은 것: ${left.join(' · ')}` : '고! 실행 완료'}
          </button>
        ) : tab !== 'race' ? (
          <button type="button" onClick={() => go('race')} className="mt-4 min-h-13 w-full rounded-button bg-good-soft font-bold text-good">✓ 출발했어요 · QR 레이스 보기</button>
        ) : (
          <p className="mt-4 flex min-h-13 items-center justify-center rounded-button bg-good-soft font-bold text-good">✓ 이번 주 할 일을 다 했어요</p>
        )}
      </Panel>

      {/* 미션을 끝낸 뒤 다음 단계: 결과 */}
      {m.done && (
        <Panel tone="deep" className="coach-rise">
          <p className="text-[13px] font-bold text-highlight">다음 단계 · 결과</p>
          <p className="mt-1.5 text-[18px] leading-snug font-bold">이제 손님 반응을 기다려요</p>
          <p className="mt-1.5 text-[14px] leading-relaxed text-deep-sub">손님이 QR로 예약할 때마다 결과 탭에 쌓여요. 채널별 성적과 이번 주에 배운 점을 거기서 확인해요.</p>
          <Link href="/result" className="mt-4 flex min-h-13 w-full items-center justify-center rounded-button bg-bg text-[16px] font-bold text-ink">결과 보러 가기 →</Link>
        </Panel>
      )}

      {/* 왜 이 미션? */}
      <Sheet open={whyOpen} onClose={() => setWhyOpen(false)} title="왜 이 미션인가요?">
        <ol className="flex flex-col gap-2">
          {XMAS.why.map((w, i) => (
            <li key={w.title} className="flex gap-3 rounded-[14px] bg-soft p-4">
              <span className="glyph-num font-display text-[22px] leading-none text-accent">{i + 1}</span>
              <div><p className="font-bold">{w.title}</p><p className="mt-0.5 text-[14px] text-body">{w.body}</p></div>
            </li>
          ))}
        </ol>
        <p className="mt-3 rounded-[14px] bg-highlight-soft px-4 py-3 text-[14px]"><b>원리 · <Term t={XMAS.principle.term} /></b> {XMAS.principle.body}</p>
      </Sheet>

      {/* 조금 고치기: 말투 고르기 + 내용 직접 고치기 */}
      <Sheet open={toneOpen} onClose={() => { setToneOpen(false); setDraft(null); }} title="조금 고치기">
        <p className="text-[14px] font-bold">말투</p>
        <div className="mt-2 flex flex-col gap-2">
          {TONES.map((t) => (
            <button key={t.id} type="button" onClick={() => { patch.profile({ tone: t.id }); patch.mission({ customPost: undefined }); setDraft(null); }} aria-pressed={!m.customPost && s.profile.tone === t.id}
              className={`rounded-[14px] border-[1.5px] p-3.5 text-left ${!m.customPost && s.profile.tone === t.id ? 'border-accent bg-accent-soft' : 'border-line'}`}>
              <p className="font-bold">{t.label}</p>
              <p className="mt-0.5 text-[13px] text-sub">{t.sample}</p>
            </button>
          ))}
        </div>
        <label htmlFor="post-edit" className="mt-5 block text-[14px] font-bold">내용 직접 고치기</label>
        <textarea id="post-edit" rows={6} value={draft ?? body} onChange={(e) => setDraft(e.target.value)}
          className="mt-2 w-full min-w-0 rounded-[14px] border-[1.5px] border-off bg-bg p-3.5 text-[15px] leading-relaxed outline-none focus:border-accent" />
        <p className="mt-1 text-[12px] text-sub">한정 수량·마감 날짜는 남겨 두는 게 좋아요. 예약 링크는 복사할 때 저절로 붙어요.</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button type="button" onClick={() => { setToneOpen(false); setDraft(null); }} className={BTN.outline}>닫기</button>
          <button type="button" disabled={draft === null || !draft.trim()} onClick={() => { patch.mission({ customPost: draft!.trim() }); setToneOpen(false); setDraft(null); }} className={BTN.primary}>이대로 저장</button>
        </div>
      </Sheet>

      {counter && mounted && (
        <div className="coach-fade fixed inset-0 z-[70] flex flex-col items-center justify-center gap-4 bg-deep p-6">
          <PopPoster url={channelUrl('pop', s.room)} big />
          <button type="button" onClick={() => { setCounter(false); patch.mission({ pop: true, accepted: true }); }} className="rounded-full bg-bg/15 px-5 py-2.5 text-[14px] font-semibold text-bg">세워 뒀어요 · 닫기</button>
        </div>
      )}

      {finish && <Finish onClose={() => setFinish(false)} onRace={() => { setFinish(false); go('race'); }} />}
    </main>
  );
}

function CheckRow({ done, title, sub, stuck, onOpen, children }: { done: boolean; title: string; sub?: string; stuck?: 'post' | 'pop' | 'copy'; onOpen?: () => void; children?: ReactNode }) {
  return (
    <li className="rounded-[16px] bg-soft p-3.5">
      <div className="flex items-center gap-3">
        <span className={`flex size-8 shrink-0 items-center justify-center rounded-full ${done ? 'coach-pop bg-accent text-bg' : 'border-2 border-off bg-bg'}`} aria-label={done ? '했어요' : '아직'}>
          {done && <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden><path d="m3.5 8.5 3 3 6-7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>}
        </span>
        <button type="button" onClick={onOpen} disabled={!onOpen} className="min-w-0 flex-1 text-left">
          <p className={`text-[15px] ${done ? 'text-sub' : 'font-semibold text-ink'}`}>{title}</p>
          {sub && <p className="text-[12px] text-sub">{sub}</p>}
        </button>
        {stuck && !done && <StuckButton step={stuck} small />}
      </div>
      {children}
    </li>
  );
}

// ───────── QR 레이스 ─────────

/**
 * 채널마다 다른 QR 3개가 달리는 경주. 먼저 우승선(JUDGE.good건)에 닿는 채널이 이긴다.
 * 출발 전에 사장님이 우승 채널을 찍어 둘 수 있다(선택). 찍었으면 결과 탭에서 예측과 실제를 맞춰 본다.
 */
function QrRace() {
  const s = useCoach();
  const mounted = useMounted();
  const [qrOpen, setQrOpen] = useState<Channel | null>(null);
  const by = qrByChannel(s.qr);
  const total = s.qr.length;
  const left = remaining(s);
  const goal = Math.max(JUDGE.good, ...Object.values(by));
  const top = Math.max(...Object.values(by));
  const leaders = top > 0 ? CH_ORDER.filter((c) => by[c] === top) : [];
  const locked = s.qr.some((e) => !e.example) || s.weekOffset > 0;
  const list = [...s.qr].sort((a, b) => (a.seq ?? 0) - (b.seq ?? 0));

  return (
    <div id="race" className="coach-fade flex scroll-mt-2 flex-col gap-3">
      <Panel>
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[12px] font-bold text-accent">QR 레이스 · {XMAS.deadlineLabel}</p>
            <Display as="h2" className="mt-1 text-[24px]">어느 QR이 손님을<br />가장 많이 데려올까요?</Display>
          </div>
          {s.mission.accepted && s.weekOffset === 0 && (
            <span className="mt-1 flex shrink-0 items-center gap-1.5 rounded-full bg-good-soft px-2.5 py-1 text-[12px] font-bold text-good">
              <span className="relative flex size-2"><span className="coach-ping absolute inset-0 rounded-full bg-good" /><span className="relative size-2 rounded-full bg-good" /></span>
              실시간
            </span>
          )}
        </div>
        <p className="mt-2 text-[14px] text-body">채널마다 QR이 달라서 어디서 온 손님인지 저절로 나뉘어요. 먼저 {JUDGE.good}건에 닿는 채널이 우승이에요.</p>

        <div className="mt-4 flex flex-col gap-3" role="list" aria-label="채널별 예약 경주">
          {CH_ORDER.map((ch) => {
            const n = by[ch];
            const ratio = Math.min(1, n / goal);
            return (
              <div key={ch} role="listitem" aria-label={`${CHANNELS[ch].label} ${n}건`}>
                <div className="mb-1 flex items-center justify-between text-[13px]">
                  <span className="flex items-center gap-1.5 font-bold">
                    <span className={`size-2.5 rounded-full ${CH_BG[ch]}`} />{CHANNELS[ch].label}
                    {s.mission.predict === ch && <span className="rounded-full bg-highlight px-1.5 py-0.5 text-[10px] font-bold text-ink">내 예측</span>}
                    {leaders.includes(ch) && <span className="rounded-full bg-ink px-1.5 py-0.5 text-[10px] font-bold text-bg">선두</span>}
                  </span>
                  <span className={`glyph-num font-display text-[18px] tabular-nums ${CH_TEXT[ch]}`}>{n}<span className="ml-0.5 font-sans text-[12px] text-sub">건</span></span>
                </div>
                <div className="relative h-9 overflow-hidden rounded-full bg-soft">
                  <div aria-hidden className="absolute inset-y-0 right-0 w-2.5 bg-[repeating-linear-gradient(0deg,var(--color-ink)_0_4.5px,var(--color-bg)_4.5px_9px)] opacity-80" />
                  <div aria-hidden className={`absolute inset-y-0 left-0 rounded-full opacity-20 transition-[width] duration-700 ${CH_BG[ch]}`} style={{ width: `calc((100% - 10px) * ${ratio} + ${ratio > 0 ? 24 : 0}px)` }} />
                  <span key={n} className={`coach-pop absolute top-1/2 -mt-3.5 flex size-7 items-center justify-center rounded-full text-[11px] font-bold text-bg shadow-[0_2px_6px_rgb(0_0_0/0.2)] transition-[left] duration-700 ${CH_BG[ch]}`}
                    style={{ left: `calc((100% - 46px) * ${ratio} + 4px)` }}>
                    {n}
                  </span>
                </div>
              </div>
            );
          })}
          <div className="flex justify-between text-[11px] text-sub"><span>출발</span><span>우승선 {goal}건</span></div>
        </div>

        <div className="mt-3 flex items-center justify-between rounded-[14px] bg-highlight-soft px-4 py-3">
          <span className="text-[14px] font-semibold">케이크 {XMAS.limit}개 중</span>
          <span className="text-[14px]"><b className="font-display text-[20px] tabular-nums">{total}</b>건 예약 · <b>{left}</b>개 남음</span>
        </div>
      </Panel>

      <Panel>
        <p className="text-[15px] font-bold">{s.mission.predict ? '사장님 예측' : '재미로 찍어 보기'} <span className="text-[12px] font-medium text-sub">· 선택</span></p>
        <p className="mt-0.5 text-[13px] text-sub">{locked ? (s.mission.predict ? '예약이 들어오기 시작해서 예측을 잠갔어요. 결과 탭에서 맞혔는지 알려 드려요.' : '예약이 들어오기 시작해서 예측은 닫혔어요.') : '안 찍어도 미션은 끝낼 수 있어요. 찍어 두면 결과 탭에서 맞혔는지 알려 드려요.'}</p>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {CH_ORDER.map((ch) => {
            const on = s.mission.predict === ch;
            return (
              <button key={ch} type="button" disabled={locked && !on} aria-pressed={on} onClick={() => patch.mission({ predict: ch, accepted: true })}
                className={`flex min-h-[76px] flex-col items-center justify-center rounded-[14px] border-[1.5px] px-1 text-center transition active:scale-[.97] disabled:opacity-40 ${on ? 'border-accent bg-accent-soft' : 'border-off bg-bg'}`}>
                <span className={`size-3 rounded-full ${CH_BG[ch]}`} />
                <span className={`mt-1 text-[14px] font-bold ${on ? 'text-accent' : ''}`}>{CHANNELS[ch].label}</span>
                <span className="text-[11px] leading-tight text-sub">{CH_HINT[ch]}</span>
              </button>
            );
          })}
        </div>
      </Panel>

      <Panel>
        <p className="text-[15px] font-bold">채널별 QR</p>
        <p className="mt-0.5 text-[13px] text-sub">손님 폰으로 찍으면 위 경주에 바로 더해져요.</p>
        <ul className="mt-3 flex flex-col gap-2">
          {CH_ORDER.map((ch) => (
            <li key={ch} className="rounded-[14px] border-[1.5px] border-line p-3">
              <div className="flex items-center gap-3">
                <span className={`size-3 shrink-0 rounded-full ${CH_BG[ch]}`} />
                <div className="min-w-0 flex-1">
                  <p className="font-bold">{CHANNELS[ch].label}</p>
                  <p className="text-[12px] text-sub">{CHANNELS[ch].where}</p>
                </div>
                <button type="button" aria-expanded={qrOpen === ch} onClick={() => setQrOpen(qrOpen === ch ? null : ch)} className={BTN.pill}>{qrOpen === ch ? '접기' : 'QR 보기'}</button>
              </div>
              {qrOpen === ch && mounted && (
                <div className="coach-rise mt-3 flex items-center gap-3">
                  <QrImage value={channelUrl(ch, s.room)} size={104} label={`${CHANNELS[ch].label} QR`} />
                  <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <button type="button" onClick={() => copyText(channelUrl(ch, s.room))} className="min-h-10 rounded-full bg-soft text-[13px] font-bold">링크 복사</button>
                    <Link href={`/c/${ch}?r=${s.room}`} className="flex min-h-10 items-center justify-center rounded-full bg-soft text-[13px] font-bold">이 폰에서 손님 화면</Link>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      </Panel>

      <Panel>
        <div className="flex items-center justify-between">
          <p className="text-[15px] font-bold">예약 명단</p>
          <span className="text-[12px] text-sub">{XMAS.pickupLabel} 픽업</span>
        </div>
        {list.length === 0 ? (
          <div className="mt-3 rounded-[14px] border-[1.5px] border-dashed border-off px-4 py-6 text-center">
            <p className="text-[14px] font-semibold">아직 예약이 없어요</p>
            <p className="mt-1 text-[13px] text-sub">손님 폰으로 위 QR을 찍어 보세요. 첫 예약이 오면 이름과 픽업 시간이 여기 떠요.</p>
          </div>
        ) : (
          <ul className="mt-2 flex flex-col divide-y divide-line">
            {list.map((e) => (
              <li key={e.id} className="flex items-center gap-3 py-2.5">
                <span className={`size-2.5 shrink-0 rounded-full ${CH_BG[e.channel]}`} aria-label={CHANNELS[e.channel].label} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline gap-1.5">
                    <span className="truncate text-[14px] font-semibold">{e.name || '이름 없음'}</span>
                    <span className="shrink-0 text-[11px] font-bold text-sub tabular-nums">{ticket(e.seq)}</span>
                  </span>
                  <span className="block text-[12px] text-sub tabular-nums">{e.phone ?? '번호 없음'} · {e.qty}개 · {e.pickup}</span>
                </span>
                {e.phone && !e.phone.includes('*') ? (
                  <a href={smsHref(e.phone, `${STORE.name}입니다. ${XMAS.pickupLabel} ${e.pickup} 케이크 ${e.qty}개 픽업 예약 확인드려요. 예약 번호 ${ticket(e.seq)}`)}
                    className="shrink-0 rounded-full bg-accent-soft px-3 py-1.5 text-[12px] font-bold text-accent">확인 문자</a>
                ) : null}
              </li>
            ))}
          </ul>
        )}
        <p className="mt-2 flex items-start gap-1.5 text-[12px] leading-relaxed text-sub"><Icon name="phone" className="mt-0.5 size-4 shrink-0 text-accent" />예약할 때 휴대폰 번호를 받아요. 픽업 전날 [확인 문자]를 보내면 노쇼가 줄어요.</p>
      </Panel>
    </div>
  );
}

/** 문자 앱을 여는 주소 (?&body= 는 아이폰·안드로이드 모두 읽는다) */
function smsHref(phone: string, body: string) {
  return `sms:${phone.replace(/-/g, '')}?&body=${encodeURIComponent(body)}`;
}

// ───────── 실행 완료 ─────────

function Finish({ onClose, onRace }: { onClose: () => void; onRace: () => void }) {
  const s = useCoach();
  const [sent, setSent] = useState(false);
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ text: STAFF_MESSAGE });
      else await copyText(STAFF_MESSAGE);
    } catch {
      await copyText(STAFF_MESSAGE);
    }
    setSent(true);
    patch.mission({ staffSent: true });
  };
  return (
    <div className="coach-fade fixed inset-0 z-[60] flex items-end justify-center bg-overlay">
      <div role="dialog" aria-modal="true" aria-label="실행 완료" className="coach-sheet max-h-[92dvh] w-full max-w-app overflow-y-auto rounded-t-[28px] bg-bg px-5 pt-8 pb-[calc(env(safe-area-inset-bottom)+24px)] text-center">
        <div className="coach-pop mx-auto flex size-20 -rotate-6 items-center justify-center rounded-full bg-highlight font-display text-[30px] text-ink"><span className="glyph-mid">고!</span></div>
        <Display as="h2" className="mt-4 text-[26px]">사장님이 직접 출발했어요</Display>
        <p className="mt-2 text-[15px] text-body">
          {s.mission.predict ? <>예측은 <b>{CHANNELS[s.mission.predict].label}</b>. </> : null}
          이제 손님이 QR을 찍으면 레이스와 결과 탭에 바로 세어져요.
        </p>

        <div className="mt-5 rounded-[16px] bg-soft p-4 text-left">
          <p className="text-[13px] font-bold">직원에게 카톡 3줄</p>
          <p className="mt-1.5 text-[13px] leading-relaxed whitespace-pre-line text-body">{STAFF_MESSAGE.split('\n').slice(1).join('\n')}</p>
          <button type="button" onClick={share} className="mt-3 min-h-11 w-full rounded-button bg-kakao font-semibold text-ink">{sent ? '✓ 보냈어요' : '직원에게 카톡 보내기'}</button>
        </div>

        <p className="mt-5 text-left text-[13px] font-bold text-sub">다음은 이렇게 해요</p>
        <ol className="mt-1.5 flex flex-col gap-1 text-left text-[14px] text-body">
          <li>1. QR 레이스에서 손님 예약이 들어오는지 지켜봐요.</li>
          <li>2. 결과 탭에서 어느 채널이 잘됐는지 확인해요.</li>
        </ol>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Link href="/result" className={BTN.outline}>결과 탭으로</Link>
          <button type="button" onClick={onRace} className={BTN.primary}>QR 레이스 보기</button>
        </div>
        <button type="button" onClick={onClose} className="mt-2 min-h-11 w-full text-[14px] text-sub">닫기</button>
      </div>
    </div>
  );
}

function Back() {
  const router = useRouter();
  return <button type="button" aria-label="뒤로" onClick={() => router.push('/mission')} className="-ml-2 flex size-10 items-center justify-center text-2xl">‹</button>;
}

function Missing() {
  return (
    <main className="flex min-h-[60dvh] flex-col items-center justify-center gap-3">
      <p className="text-[17px] font-bold">미션을 찾을 수 없어요</p>
      <Link href="/mission" className="font-semibold text-accent">미션 탭으로 ›</Link>
    </main>
  );
}
