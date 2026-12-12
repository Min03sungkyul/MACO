'use client';

/**
 * 코치 AI 비서 (2026-12-12 3차). 탭 첫 화면 오른쪽 아래에 떠 있는 버튼 → 누르면 코치와 대화하는 창.
 * 대화는 Claude(서버 경로 /connect/coach)로 하고, 키가 없으면 미리 써 둔 답으로 대신한다.
 * 광고 문자 감별 · 레디셋 코스 · 용어 사전은 창 위의 바로가기로 연다. 주소 #coach 는 이 창을 연다.
 */
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Icon, IconBadge } from '@/components/coach/glyphs';
import { coachChat } from '@/lib/connect/client';
import { judge, judgeInsta, summary } from '@/lib/coach/checkRules';
import { planNow } from '@/lib/coach/plan';
import { SKILL_LABEL, skillOf } from '@/lib/coach/planRules';
import { storeBrief, useCoach, useMounted } from '@/lib/coach/state';
import { Courses } from './CoachTools';

const FAB_PATHS = ['/', '/check', '/mission', '/result', '/settings'];

type Msg = { role: 'user' | 'assistant'; content: string };

/** 질문 예시 (가게 상황에 따라 앞에 하나를 더한다) */
const SAMPLE = ['이번 주에 뭐부터 하면 돼요?', '릴스는 몇 초가 좋아요?', '리뷰 답글은 어떻게 써요?', '광고 대행 전화가 자꾸 와요'];

export function CoachAssistant() {
  const s = useCoach();
  const mounted = useMounted();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<'chat' | 'courses'>('chat');
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [source, setSource] = useState<{ src: 'claude' | 'example'; note?: string } | null>(null);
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
  const placeRows = judge(s.place, s.capture);
  const igRows = judgeInsta(s.insta);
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
      const r = await coachChat(history, context(), (t) => setMsgs([...history, { role: 'assistant', content: t }]), abort.current.signal);
      setSource({ src: r.source, note: r.note });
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
  const samples = first ? [first, ...SAMPLE.slice(0, 3)] : SAMPLE;

  return (
    <>
      {showFab && !open && (
        <button type="button" onClick={() => { setOpen(true); setView('chat'); }} aria-label="코치에게 묻기"
          className="coach-rise fixed right-[max(16px,calc(50%-var(--container-app)/2+16px))] bottom-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom)+14px)] z-40 flex h-14 items-center gap-2 rounded-full bg-deep pr-4 pl-3 text-bg shadow-[0_10px_28px_rgb(0_0_0/0.28)] transition active:scale-95">
          <span className="flex size-9 items-center justify-center rounded-full bg-accent"><Icon name="spark" className="size-5" /></span>
          <span className="text-[14px] font-bold">코치</span>
        </button>
      )}

      {open && (
        <div className="coach-fade fixed inset-0 z-[70] flex items-end justify-center bg-overlay" onClick={close}>
          <div role="dialog" aria-modal="true" aria-label="코치에게 묻기" onClick={(e) => e.stopPropagation()}
            className="coach-sheet flex h-[88dvh] w-full max-w-app flex-col overflow-hidden rounded-t-[24px] bg-bg">
            {/* 머리 */}
            <div className="flex items-center gap-3 border-b border-line px-4 py-3">
              <span className="flex size-10 items-center justify-center rounded-full bg-accent text-bg"><Icon name="spark" className="size-5" /></span>
              <div className="min-w-0 flex-1">
                <p className="text-[16px] font-bold">MACO 코치</p>
                <p className="flex items-center gap-1 text-[12px] text-sub">
                  <span className={`size-2 rounded-full ${source?.src === 'example' ? 'bg-off' : 'bg-good'}`} />
                  {source?.src === 'example' ? '예시 답 (Claude 키를 넣으면 실제 대화)' : source?.src === 'claude' ? 'Claude와 대화 중' : `${brief.name} 상황을 알고 있어요`}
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
                    <Bubble key={i} role={m.role}>{m.content || <span className="inline-flex gap-1 py-1"><Dot d={0} /><Dot d={150} /><Dot d={300} /></span>}</Bubble>
                  ))}
                  {source?.note && !busy && <p className="mt-2 text-center text-[11px] text-sub">{source.note}</p>}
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

function Bubble({ role, children }: { role: Msg['role']; children: React.ReactNode }) {
  const me = role === 'user';
  return (
    <div className={`mt-3 flex ${me ? 'justify-end' : 'justify-start'} gap-2`}>
      {!me && <IconBadge name="spark" tone="accent-soft" size="sm" />}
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
