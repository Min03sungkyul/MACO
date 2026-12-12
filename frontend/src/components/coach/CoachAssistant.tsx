'use client';

/**
 * AI 코치 (2026-12-12 4차). 탭 첫 화면 오른쪽 아래에 떠 있는 버튼 → 누르면 코치와 대화하는 창.
 * 대화는 Claude(서버 경로 /connect/coach)로 하고, 키가 없으면 미리 써 둔 답으로 대신한다.
 * 이번 달 행사·주의할 점을 물으면 코치가 시즌 행사를 제안하고, 답 아래 [할 일에 추가]로 홈 오늘 할 일에 넣는다.
 * 광고 문자 감별 · 레디셋 코스 · 용어 사전은 창 위의 바로가기로 연다. 주소 #coach 는 이 창을 연다.
 */
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Icon, Pic } from '@/components/coach/glyphs';
import { coachChat } from '@/lib/connect/client';
import { summary } from '@/lib/coach/checkRules';
import { planNow } from '@/lib/coach/plan';
import { SKILL_LABEL, skillOf } from '@/lib/coach/planRules';
import { rowsOf } from '@/lib/coach/score';
import { addCoachTodo, demoToday, storeBrief, useCoach, useMounted, type CoachState, type CoachTodo } from '@/lib/coach/state';
import { Courses } from './CoachTools';

const FAB_PATHS = ['/', '/check', '/mission', '/result', '/settings'];

type Msg = { role: 'user' | 'assistant'; content: string };

/** 질문 바로가기 (가게 상황에 따라 빈칸 질문을 하나 더한다) */
const SAMPLE = ['이번 달에 할 만한 이벤트 있을까요?', '이번 주에 뭐부터 하면 돼요?', '릴스는 몇 초가 좋아요?', '광고 대행 전화가 자꾸 와요'];

/** 이번 달 행사·주의할 점을 묻는 말 */
const SEASON_Q = /이번\s*달|이달|이벤트|행사|주의|시즌|크리스마스|연말|할 만한/;

type Offer = Omit<CoachTodo, 'addedDay'>;

/** 코치가 제안할 시즌 행사: 12월 크리스마스 전이면 케이크 사전 예약, 그 밖은 평일 오후 타임 세일. 이미 넣었으면 없음 */
function seasonOffer(s: CoachState): Offer | null {
  const today = demoToday(s);
  const month = Number(today.slice(5, 7));
  const day = Number(today.slice(8, 10));
  const has = (id: CoachTodo['id']) => s.coachTodos?.some((t) => t.id === id);
  if (month === 12 && day <= 24 && !s.mission.done) {
    return has('xmas') ? null : { id: 'xmas', title: '크리스마스 케이크 예약 받기', sub: 'QR 예약 · 전화번호로 노쇼 방지', href: '/mission/xmas', minutes: 10 };
  }
  return has('event') ? null : { id: 'event', title: '평일 오후 타임 세일 열기', sub: '한가한 시간 채우기 · QR로 효과 확인', href: '/mission/event', minutes: 10 };
}

export function CoachAssistant() {
  const s = useCoach();
  const mounted = useMounted();
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<'chat' | 'courses'>('chat');
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  /** 시즌 행사 제안을 붙일 답 번호와 그 제안 (추가했으면 added) */
  const [offer, setOffer] = useState<{ at: number; item: Offer; added?: boolean } | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const abort = useRef<AbortController | null>(null);

  // 주소에 #coach 가 있으면 연다 (예전 링크 호환)
  useEffect(() => {
    const sync = () => {
      if (window.location.hash === '#coach') {
        setOpen(true);
        setView('chat');
      }
    };
    const t = setTimeout(sync, 0);
    window.addEventListener('hashchange', sync);
    return () => {
      clearTimeout(t);
      window.removeEventListener('hashchange', sync);
    };
  }, [path]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [msgs, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open]);

  if (!mounted || !s.onboarded) return null;
  const showFab = FAB_PATHS.includes(path);
  const brief = storeBrief(s);
  const { placeRows, igRows } = rowsOf(s);
  const gaps = summary([...placeRows, ...igRows]).gaps.map((g) => g.label);
  const plan = planNow(s);

  const context = () => {
    const ps = summary(placeRows);
    const is = summary(igRows);
    return {
      store: { name: brief.name, category: brief.category, near: brief.near, signature: brief.signature },
      skill: SKILL_LABEL[skillOf(s.profile.experience)],
      worry: s.profile.worry,
      gaps: gaps.slice(0, 6),
      plan: plan.items.map((i) => i.title),
      scores: { place: s.place ? `${ps.good}/${ps.total}` : '', insta: s.insta ? `${is.good}/${is.total}` : '' },
      today: demoToday(s),
      added: (s.coachTodos ?? []).map((t) => t.title),
    };
  };

  const send = async (text: string) => {
    const q = text.trim().slice(0, 600);
    if (!q || busy) return;
    const history: Msg[] = [...msgs, { role: 'user', content: q }];
    setMsgs([...history, { role: 'assistant', content: '' }]);
    setDraft('');
    setBusy(true);
    abort.current = new AbortController();
    try {
      let answer = '';
      await coachChat(history, context(), (t) => { answer = t; setMsgs([...history, { role: 'assistant', content: t }]); }, abort.current.signal);
      const item = seasonOffer(s);
      if (item && (SEASON_Q.test(q) || /할 일에 추가/.test(answer))) setOffer({ at: history.length, item });
    } catch {
      setMsgs([...history, { role: 'assistant', content: '답을 받는 중에 멈췄어요. 다시 물어봐 주세요.' }]);
    } finally {
      setBusy(false);
    }
  };

  const close = () => {
    setOpen(false);
    if (window.location.hash === '#coach') history.replaceState(null, '', window.location.pathname);
  };

  const first = gaps[0] ? `'${gaps[0]}' 어떻게 고쳐요?` : null;
  const samples = first ? [SAMPLE[0], first, ...SAMPLE.slice(1, 3)] : SAMPLE;

  return (
    <>
      {/* 떠 있는 버튼이 페이지 맨 아래 버튼을 가리지 않게 그 높이만큼 끝에 여백을 둔다 */}
      {showFab && <div aria-hidden className="h-[60px]" />}
      {showFab && !open && (
        <button type="button" onClick={() => { setOpen(true); setView('chat'); }} aria-label="코치에게 묻기"
          className="coach-rise fixed right-[max(16px,calc(50%-var(--container-app)/2+16px))] bottom-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom)+14px)] z-40 flex h-[52px] items-center gap-1.5 rounded-full border border-line bg-bg pr-4 pl-1.5 text-ink shadow-[0_8px_24px_rgb(0_0_0/0.16)] transition active:scale-95">
          <span className="relative flex size-10 items-center justify-center rounded-full bg-accent-soft">
            <Pic name="coach" className="size-8" />
            <span className="absolute right-0 bottom-0.5 size-2.5 rounded-full border-2 border-bg bg-good" aria-hidden />
          </span>
          <span className="text-[14px] font-bold">AI 코치</span>
        </button>
      )}

      {open && (
        <div className="coach-fade fixed inset-0 z-[70] flex items-end justify-center bg-overlay" onClick={close}>
          <div role="dialog" aria-modal="true" aria-label="코치에게 묻기" onClick={(e) => e.stopPropagation()}
            className="coach-sheet flex h-[88dvh] w-full max-w-app flex-col overflow-hidden rounded-t-[24px] bg-bg">
            {/* 머리 */}
            <div className="flex items-center gap-3 border-b border-line px-4 py-3">
              <span className="flex size-11 items-center justify-center rounded-full bg-accent-soft"><Pic name="coach" className="size-9" /></span>
              <div className="min-w-0 flex-1">
                <p className="text-[16px] font-bold">MACO AI 코치</p>
                <p className="flex items-center gap-1 text-[12px] text-sub">
                  <span className="size-2 rounded-full bg-good" />
                  {brief.name} 점검 결과와 이번 주 할 일을 알고 있어요
                </p>
              </div>
              <button type="button" onClick={close} aria-label="닫기" className="flex size-10 items-center justify-center rounded-full text-sub"><Icon name="close" className="size-5" /></button>
            </div>

            {/* 바로가기 */}
            <div className="flex gap-2 overflow-x-auto px-4 py-2.5">
              <Short icon="spark" label="코치 대화" on={view === 'chat'} onClick={() => setView('chat')} />
              <Short icon="book" label="레디셋 코스" on={view === 'courses'} onClick={() => setView('courses')} />
              <Short icon="shield" label="광고 문자 감별" href="/coach/ad-check" onClick={close} />
              <Short icon="dict" label="용어 사전" href="/coach/glossary" onClick={close} />
            </div>

            {view === 'courses' ? (
              <div className="flex-1 overflow-y-auto px-5 pb-6"><Courses /></div>
            ) : (
              <>
                <div ref={listRef} className="flex-1 overflow-y-auto px-4 py-3" aria-live="polite">
                  <Bubble role="assistant">
                    안녕하세요, {brief.name} 사장님. 마케팅에서 막히는 건 무엇이든 물어보세요. 우리 가게 점검 결과와 이번 주 할 일을 보고 답할게요.
                  </Bubble>
                  {msgs.length === 0 && (
                    <div className="mt-3 flex flex-col items-start gap-2">
                      {samples.map((t) => (
                        <button key={t} type="button" onClick={() => void send(t)} className="rounded-full border-[1.5px] border-accent bg-accent-soft px-3.5 py-2 text-left text-[14px] font-semibold text-accent">{t}</button>
                      ))}
                    </div>
                  )}
                  {msgs.map((m, i) => (
                    <div key={i}>
                      <Bubble role={m.role}>{m.content || <span className="inline-flex gap-1 py-1"><Dot d={0} /><Dot d={150} /><Dot d={300} /></span>}</Bubble>
                      {offer && offer.at === i && !busy && (
                        <OfferCard item={offer.item} added={!!offer.added}
                          onAdd={() => { addCoachTodo(offer.item); setOffer({ ...offer, added: true }); }}
                          onSkip={() => setOffer(null)}
                          onGo={() => { close(); if (path !== '/') router.push('/'); }} />
                      )}
                    </div>
                  ))}
                </div>
                <form className="flex items-end gap-2 border-t border-line px-3 pt-2.5 pb-[calc(env(safe-area-inset-bottom)+12px)]" onSubmit={(e) => { e.preventDefault(); void send(draft); }}>
                  <label htmlFor="coach-chat" className="sr-only">코치에게 질문</label>
                  <textarea id="coach-chat" value={draft} rows={1} maxLength={600} placeholder="코치에게 물어보세요"
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(draft); } }}
                    className="max-h-28 min-h-12 flex-1 resize-none rounded-[16px] bg-soft px-4 py-3 text-[15px] leading-snug outline-none focus:ring-2 focus:ring-accent" />
                  <button type="submit" disabled={busy || !draft.trim()} aria-label="보내기"
                    className="flex size-12 shrink-0 items-center justify-center rounded-full bg-accent text-bg disabled:bg-off"><Icon name="send" className="size-5" /></button>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}

/** 코치 제안 카드: [할 일에 추가] → 홈 오늘 할 일 맨 위 */
function OfferCard({ item, added, onAdd, onSkip, onGo }: { item: Offer; added: boolean; onAdd: () => void; onSkip: () => void; onGo: () => void }) {
  return (
    <div className="coach-pop mt-2 ml-11 rounded-[18px] border-[1.5px] border-accent bg-bg p-3.5 shadow-[0_6px_18px_rgb(0_0_0/0.08)]">
      <div className="flex items-center gap-3">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-[14px] bg-soft"><Pic name={item.id === 'xmas' ? 'cake' : 'event'} className="size-9" /></span>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-bold text-accent">AI 코치 제안</p>
          <p className="text-[15px] leading-snug font-bold">{item.title}</p>
          <p className="text-[12px] text-sub">{item.sub} · 약 {item.minutes}분</p>
        </div>
      </div>
      {added ? (
        <div className="mt-3 flex items-center gap-2">
          <span className="flex flex-1 items-center gap-1.5 text-[14px] font-bold text-good"><Icon name="done" className="size-5" />오늘 할 일에 넣었어요</span>
          <button type="button" onClick={onGo} className="rounded-full bg-soft px-3.5 py-2 text-[13px] font-bold">홈에서 보기</button>
        </div>
      ) : (
        <div className="mt-3 grid grid-cols-[1fr_auto] gap-2">
          <button type="button" onClick={onAdd} className="min-h-11 rounded-[12px] bg-accent text-[15px] font-bold text-bg">할 일에 추가</button>
          <button type="button" onClick={onSkip} className="min-h-11 rounded-[12px] bg-soft px-4 text-[14px] font-semibold text-sub">괜찮아요</button>
        </div>
      )}
    </div>
  );
}

function Bubble({ role, children }: { role: Msg['role']; children: React.ReactNode }) {
  const me = role === 'user';
  return (
    <div className={`mt-3 flex ${me ? 'justify-end' : 'justify-start'} gap-2`}>
      {!me && <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent-soft"><Pic name="coach" className="size-7" /></span>}
      <p className={`max-w-[80%] rounded-[18px] px-4 py-2.5 text-[15px] leading-relaxed whitespace-pre-wrap ${me ? 'rounded-br-[6px] bg-accent text-bg' : 'rounded-tl-[6px] bg-soft text-ink'}`}>{children}</p>
    </div>
  );
}

function Dot({ d }: { d: number }) {
  return <span className="size-2 animate-bounce rounded-full bg-sub" style={{ animationDelay: `${d}ms` }} />;
}

function Short({ icon, label, on, href, onClick }: { icon: 'spark' | 'book' | 'shield' | 'dict'; label: string; on?: boolean; href?: string; onClick: () => void }) {
  const cls = `flex shrink-0 items-center gap-1.5 rounded-full px-3 py-2 text-[13px] font-bold ${on ? 'bg-ink text-bg' : 'bg-soft text-ink'}`;
  const inner = <><Icon name={icon} className="size-4" />{label}</>;
  return href ? <Link href={href} onClick={onClick} className={cls}>{inner}</Link> : <button type="button" onClick={onClick} className={cls}>{inner}</button>;
}
