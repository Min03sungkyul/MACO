'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type ReactElement, type ReactNode } from 'react';
import { CHANNELS, MISSIONS, POST_BADGES, STAFF_MESSAGE, TONES, XMAS_POST, type Channel } from '@/lib/coach/seed';
import { patch, update, useCoach, useMounted } from '@/lib/coach/state';
import { PopPoster } from './PopPoster';
import { CopyButton, Eyebrow, Panel, QrImage, Segmented, Sheet, StuckButton, Term, copyText } from './ui';

/** 손님 예약 주소 (채널별). 손님 폰은 이 주소로 들어와 방 번호로 사장님 폰에 예약을 보낸다 */
export function channelUrl(ch: Channel, room: string) {
  const origin = typeof window === 'undefined' ? '' : window.location.origin;
  return `${origin}/c/${ch}?r=${room}`;
}

/** 문구 안에서 "왜 이렇게 썼는지" 배지와 같은 색으로 칠할 부분 */
const MARKS: [RegExp, string][] = [
  [/(한정 30개|딱 30개만|30개만)/, 'bg-bad-soft text-bad'],
  [/(12\/20\(일\)까지|12\/20\(일\))/, 'bg-caution-soft text-caution'],
  [/(아래 링크)/, 'bg-good-soft text-good'],
];
const BADGE_TONE = ['bg-bad-soft text-bad', 'bg-caution-soft text-caution', 'bg-good-soft text-good'];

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

export function MissionRun({ id }: { id: string }) {
  const s = useCoach();
  const mounted = useMounted();
  const router = useRouter();
  const [tab, setTab] = useState<'post' | 'pop' | 'qr'>('post');
  const [toneOpen, setToneOpen] = useState(false);
  const [noPrinter, setNoPrinter] = useState(false);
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
  const post = `${XMAS_POST[s.profile.tone]}\n\n예약 ▶ ${mounted ? channelUrl('naver', s.room) : ''}`;
  const ready3 = m.copied && m.posted && m.pop;
  const stepsDone = [m.copied, m.posted, m.pop, m.done].filter(Boolean).length;

  const complete = () => {
    update((st) => ({
      ...st,
      mission: { ...st.mission, accepted: true, done: true },
      skills: { ...st.skills, xmas: st.skills.xmas === 'solo' ? 'solo' : 'together', pop: st.skills.pop === 'none' ? 'learning' : st.skills.pop },
    }));
    setFinish(true);
  };

  return (
    <main className="flex flex-col gap-3 pb-4">
      <header className="sticky top-0 z-20 -mx-4 flex h-14 items-center gap-2 bg-page/95 px-4 backdrop-blur">
        <button type="button" aria-label="뒤로" onClick={() => router.push('/mission')} className="-ml-2 flex size-10 items-center justify-center text-2xl">‹</button>
        <h1 className="flex-1 truncate text-[16px] font-bold">따라 하기</h1>
        <StuckButton step="post" />
      </header>

      <div className="coach-rise px-1">
        <Eyebrow tone="achieve">고 · 사장님 손으로 올려요</Eyebrow>
        <h2 className="mt-1 text-[22px] leading-snug font-bold">크리스마스 케이크 사전예약</h2>
        <div className="mt-3 flex gap-1.5">
          {['문구 복사', '소식 올리기', 'POP 붙이기', '실행 완료'].map((t, i) => (
            <div key={t} className="flex-1">
              <div className={`h-1.5 rounded-full transition-colors ${i < stepsDone ? 'bg-accent' : 'bg-line'}`} />
              <p className={`mt-1 text-[11px] ${i < stepsDone ? 'font-semibold text-accent' : 'text-sub'}`}>{t}</p>
            </div>
          ))}
        </div>
      </div>

      {/* 완성품 */}
      <Panel className="coach-rise">
        <div className="mb-3 flex items-center justify-between">
          <p className="text-[15px] font-bold">코치가 만든 완성품</p>
          <span className="text-[12px] text-sub">베스트 1안 하나만</span>
        </div>
        <Segmented items={[{ id: 'post', label: '소식 문구' }, { id: 'pop', label: '매장 POP' }, { id: 'qr', label: '채널별 QR' }]} value={tab} onChange={setTab} />

        {tab === 'post' && (
          <div className="coach-fade mt-4">
            <div className="flex flex-wrap gap-1.5">
              {POST_BADGES.map((b, i) => <span key={b} className={`rounded-full px-2.5 py-1 text-[12px] font-bold ${BADGE_TONE[i]}`}>{b}</span>)}
            </div>
            <p className="mt-1.5 text-[12px] text-sub">색칠한 부분이 손님을 &ldquo;지금 예약&rdquo;하게 만드는 <Term t="오퍼" />예요</p>
            <div className="mt-3 rounded-[14px] bg-soft p-4 text-[15px] leading-relaxed whitespace-pre-line">
              <Marked text={XMAS_POST[s.profile.tone]} />
              <p className="mt-3 truncate text-[12px] text-sub">예약 ▶ 네이버 소식용 예약 링크 (자동으로 붙어요)</p>
            </div>
            <div className="mt-3 flex gap-2">
              <div className="flex-1"><CopyButton text={post} onCopied={() => patch.mission({ copied: true, accepted: true })} /></div>
              <button type="button" onClick={() => setToneOpen(true)} className="min-h-12 shrink-0 rounded-button border border-line bg-bg px-4 text-[14px] font-semibold">조금 고치기</button>
            </div>
          </div>
        )}

        {tab === 'pop' && (
          <div className="coach-fade mt-4">
            {mounted && <PopPoster url={channelUrl('pop', s.room)} />}
            <div className="mt-4 flex gap-2">
              <button type="button" onClick={() => window.print()} className="min-h-12 flex-1 rounded-button bg-ink font-semibold text-bg">인쇄하기</button>
              <button type="button" onClick={() => setNoPrinter(true)} className="min-h-12 flex-1 rounded-button border border-line bg-bg font-semibold">프린터가 없어요</button>
            </div>
          </div>
        )}

        {tab === 'qr' && mounted && (
          <div className="coach-fade mt-4 flex flex-col gap-2">
            <p className="text-[13px] text-sub">채널마다 QR이 달라서, 어디서 온 손님인지 저절로 나뉘어 세어져요.</p>
            {(Object.keys(CHANNELS) as Channel[]).map((ch) => (
              <div key={ch} className="flex items-center gap-3 rounded-[14px] border border-line p-3">
                <QrImage value={channelUrl(ch, s.room)} size={64} label={`${CHANNELS[ch].label} QR`} />
                <div className="min-w-0 flex-1">
                  <p className="font-bold">{CHANNELS[ch].label}</p>
                  <p className="text-[12px] text-sub">{CHANNELS[ch].where}</p>
                </div>
                <div className="flex flex-col gap-1">
                  <button type="button" onClick={() => copyText(channelUrl(ch, s.room))} className="rounded-full bg-soft px-3 py-1.5 text-[12px] font-semibold">링크 복사</button>
                  <Link href={`/c/${ch}?r=${s.room}`} className="rounded-full bg-soft px-3 py-1.5 text-center text-[12px] font-semibold">손님 화면</Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </Panel>

      {/* 순서 */}
      <Panel className="coach-rise">
        <p className="text-[15px] font-bold">순서대로 하면 끝나요</p>
        <ol className="mt-3 flex flex-col">
          <StepRow n={1} done={m.copied} title="문구 복사" desc="위 [문구 복사]를 누르면 체크돼요" />
          <StepRow n={2} done={m.posted} title="스마트플레이스에 소식 올리기" desc={m.posted ? (s.course.togetherDone ? '레디셋 코스로 같이 올렸어요' : '올렸어요') : '처음이라면 같이 해요'} stuck="post">
            {!m.posted && (
              <div className="mt-2.5 flex flex-col gap-2">
                <Link href="/course/p5" onClick={() => patch.mission({ accepted: true })} className="flex min-h-12 items-center justify-between rounded-[14px] bg-accent px-4 font-bold text-bg">
                  처음이에요 · 레디셋 코스로 같이 하기<span>→</span>
                </Link>
                <button type="button" onClick={() => patch.mission({ posted: true, accepted: true })} className="min-h-11 rounded-[14px] border border-line text-[14px] font-semibold">이미 해 봤어요 · 올렸어요</button>
              </div>
            )}
          </StepRow>
          <StepRow n={3} done={m.pop} title="POP 출력해 계산대에 붙이기" desc={m.pop ? '붙였어요' : '프린터가 없으면 계산대 화면 모드'} stuck="pop" last>
            {!m.pop && (
              <div className="mt-2.5 flex gap-2">
                <button type="button" onClick={() => setTab('pop')} className="min-h-11 flex-1 rounded-[14px] border border-line text-[14px] font-semibold">POP 보기</button>
                <button type="button" onClick={() => patch.mission({ pop: true, accepted: true })} className="min-h-11 flex-1 rounded-[14px] bg-ink text-[14px] font-semibold text-bg">붙였어요</button>
              </div>
            )}
          </StepRow>
        </ol>
        {!m.done ? (
          <button type="button" disabled={!ready3} onClick={complete}
            className="mt-4 min-h-14 w-full rounded-button bg-achieve text-[17px] font-bold text-bg transition active:scale-[.98] disabled:bg-off">
            {ready3 ? '실행 완료!' : `${3 - [m.copied, m.posted, m.pop].filter(Boolean).length}단계 남았어요`}
          </button>
        ) : (
          <button type="button" onClick={() => setFinish(true)} className="mt-4 min-h-13 w-full rounded-button bg-good-soft font-bold text-good">✓ 실행 완료 · 손님 반응 확인 중</button>
        )}
      </Panel>

      {/* 말투 */}
      <Sheet open={toneOpen} onClose={() => setToneOpen(false)} title="말투만 조금 고치기">
        <div className="flex flex-col gap-2">
          {TONES.map((t) => (
            <button key={t.id} type="button" onClick={() => { patch.profile({ tone: t.id }); setToneOpen(false); }} aria-pressed={s.profile.tone === t.id}
              className={`rounded-[14px] border p-3.5 text-left ${s.profile.tone === t.id ? 'border-accent bg-accent-soft' : 'border-line'}`}>
              <p className="font-bold">{t.label}</p>
              <p className="mt-0.5 text-[13px] text-sub">{t.sample}</p>
            </button>
          ))}
        </div>
        <p className="mt-3 text-[12px] text-sub">한정 수량·마감 날짜·예약 링크는 말투가 바뀌어도 그대로 남아요.</p>
      </Sheet>

      {/* 프린터 없음 */}
      <Sheet open={noPrinter} onClose={() => setNoPrinter(false)} title="프린터가 없어도 괜찮아요">
        <ol className="flex flex-col gap-2 text-[15px]">
          <li className="rounded-[14px] bg-soft p-4"><b>편의점 무인 출력</b><br /><span className="text-[14px] text-body">POP 화면을 이미지로 저장 → 편의점 무인 출력기에서 휴대폰 파일 출력 (A4 컬러)</span></li>
          <li className="rounded-[14px] bg-soft p-4"><b>계산대 화면 모드</b><br /><span className="text-[14px] text-body">태블릿이나 안 쓰는 폰에 POP를 크게 띄워 계산대에 세워 둬요</span></li>
        </ol>
        <button type="button" onClick={() => { setNoPrinter(false); setCounter(true); }} className="mt-4 min-h-13 w-full rounded-button bg-ink font-bold text-bg">계산대 화면 모드 켜기</button>
      </Sheet>

      {counter && mounted && (
        <div className="coach-fade fixed inset-0 z-[70] flex flex-col items-center justify-center gap-4 bg-deep p-6">
          <PopPoster url={channelUrl('pop', s.room)} big />
          <button type="button" onClick={() => { setCounter(false); patch.mission({ pop: true, accepted: true }); }} className="rounded-full bg-bg/15 px-5 py-2.5 text-[14px] font-semibold text-bg">세워 뒀어요 · 닫기</button>
        </div>
      )}

      {finish && <Finish onClose={() => setFinish(false)} />}
    </main>
  );
}

function StepRow({ n, done, title, desc, children, stuck, last }: { n: number; done: boolean; title: string; desc: string; children?: ReactNode; stuck?: 'post' | 'pop'; last?: boolean }) {
  return (
    <li className="relative flex gap-3 pb-4">
      {!last && <span aria-hidden className={`absolute top-8 bottom-0 left-[13px] w-0.5 ${done ? 'bg-accent' : 'bg-line'}`} />}
      <span className={`relative z-10 flex size-7 shrink-0 items-center justify-center rounded-full text-[13px] font-bold ${done ? 'coach-pop bg-accent text-bg' : 'border-2 border-line bg-bg text-sub'}`}>{done ? '✓' : n}</span>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className={`text-[15px] font-bold ${done ? 'text-sub line-through decoration-1' : ''}`}>{title}</p>
            <p className="text-[13px] text-sub">{desc}</p>
          </div>
          {stuck && !done && <StuckButton step={stuck} className="shrink-0" />}
        </div>
        {children}
      </div>
    </li>
  );
}

function Finish({ onClose }: { onClose: () => void }) {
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
      <div role="dialog" aria-modal="true" aria-label="실행 완료" className="coach-sheet w-full max-w-app rounded-t-[28px] bg-bg px-5 pt-8 pb-[calc(env(safe-area-inset-bottom)+24px)] text-center">
        <div className="coach-pop mx-auto flex size-20 items-center justify-center rounded-full bg-achieve text-[34px] font-black text-bg shadow-[0_10px_30px_rgb(255_107_26/0.45)]">고!</div>
        <h2 className="mt-4 text-[24px] font-bold">사장님이 직접 출발했어요</h2>
        <p className="mt-2 text-[15px] text-body">이제 손님이 QR을 찍으면 홈과 결과 탭에 바로 세어져요.</p>

        <div className="mt-5 rounded-[16px] bg-soft p-4 text-left">
          <p className="text-[13px] font-bold">💬 직원에게 카톡 3줄</p>
          <p className="mt-1.5 text-[13px] leading-relaxed whitespace-pre-line text-body">{STAFF_MESSAGE.split('\n').slice(1).join('\n')}</p>
          <button type="button" onClick={share} className="mt-3 min-h-11 w-full rounded-button bg-kakao font-semibold text-ink">{sent ? '✓ 보냈어요' : '직원에게 카톡 보내기'}</button>
        </div>

        {s.course.soloAssigned && (
          <div className="mt-3 rounded-[16px] border border-line p-4 text-left">
            <p className="text-[13px] font-bold text-accent">레디셋 코스 · 혼자 해 보기 과제</p>
            <p className="mt-1 text-[14px]">다음 주에 소식 1개를 초안 없이 혼자 올려 보세요</p>
          </div>
        )}

        <div className="mt-5 flex gap-2">
          <button type="button" onClick={onClose} className="min-h-13 flex-1 rounded-button border border-line font-semibold">닫기</button>
          <Link href="/" className="flex min-h-13 flex-[2] items-center justify-center rounded-button bg-accent font-bold text-bg">손님 반응 보러 가기</Link>
        </div>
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
