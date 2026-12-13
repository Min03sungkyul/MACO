'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { markSignedIn } from '@/lib/coach/signin';
import { Bar, BrandLogo, Icon, IconBadge, Pic, ScoreRing, type IconName, type PicName } from '@/components/coach/glyphs';
import { MacoLogo } from '@/components/coach/MacoLogo';
import { SourceTag } from '@/components/coach/SourceTag';
import { StoreFind } from '@/components/coach/start/StoreFind';
import { BTN, Display, Panel, Stat } from '@/components/coach/ui';
import { STICKY_CTA } from '@/components/ui/Button';
import { DIAG, SKILL_INFO, scoreDiag } from '@/lib/coach/diag';
import type { Skill } from '@/lib/coach/planRules';
import { realToday, update, useCoach, useMounted } from '@/lib/coach/state';
import { EXAMPLE_PLACE } from '@/lib/connect/examples';
import type { Place, Source } from '@/lib/connect/types';

/**
 * ① 처음 만나기 (2026-12-12 3차). 파란 첫 화면 → 로그인(시연용) → 가게 있음/없음
 * → (있음) 지도에서 고르기 / (없음) 예시 가게 '안양 카페'로 테스트 → 마케팅 수준 진단 6문항 → 결과 → 홈.
 * 진단 점수로 초급·중급·고급을 정하고, 이번 주 미션 난이도와 코치에게 맡기는 정도를 맞춘다.
 */
type Screen = 'splash' | 'login' | 'store' | 'find' | 'confirm' | 'diag' | 'reading' | 'result';
type PickedPlace = Place & { source: Source };

/** 진단 보기를 누른 뒤 다음 질문으로 넘어가기까지 (ms) */
const AUTO_NEXT_MS = 260;

export default function StartPage() {
  const router = useRouter();
  const s = useCoach();
  const mounted = useMounted();
  const [screen, setScreen] = useState<Screen>('splash');
  const [mode, setMode] = useState<'start' | 'login'>('start');
  const [place, setPlace] = useState<PickedPlace | null>(null);
  const [signature, setSignature] = useState('');
  const [answers, setAnswers] = useState<number[]>([]);
  const [qi, setQi] = useState(0);

  const lock = useRef(false);
  const hashRead = useRef(false);

  const goLogin = (m: 'start' | 'login') => { setMode(m); setScreen('login'); };
  const afterLogin = () => {
    markSignedIn();
    // 기록이 있는 사장님은 '시작하기'로 들어와도 처음부터 다시 하지 않고 홈으로 이어 간다
    if (s.onboarded) router.replace('/');
    else setScreen('store');
  };

  // 설정의 [다시 진단하기] (/start#diag): 고른 가게 그대로 진단 질문부터
  useEffect(() => {
    if (!mounted || hashRead.current) return;
    hashRead.current = true;
    if (window.location.hash !== '#diag' || !s.onboarded) return;
    const t = setTimeout(() => {
      if (s.place) setPlace(s.place);
      setSignature(s.profile.signature ?? '');
      setQi(0);
      setScreen('diag');
    }, 0);
    return () => clearTimeout(t);
  }, [mounted, s.onboarded, s.place, s.profile.signature]);

  const pickExample = () => {
    setPlace({ ...EXAMPLE_PLACE, source: 'example' });
    setSignature('딸기 케이크');
    setScreen('confirm');
  };

  const answer = (i: number) => {
    if (lock.current) return;
    lock.current = true;
    setAnswers([...answers.slice(0, qi), i]);
    setTimeout(() => {
      lock.current = false;
      if (qi < DIAG.length - 1) setQi(qi + 1);
      else setScreen('reading');
    }, AUTO_NEXT_MS);
  };

  const result = scoreDiag(answers);

  const finish = () => {
    const info = SKILL_INFO[result.skill];
    const worry = DIAG[0].options[answers[0] ?? 3]?.label ?? '';
    const day = realToday();
    update((st) => ({
      ...st,
      onboarded: true,
      startDay: st.startDay ?? day,
      place: place ?? st.place,
      checkDay: st.checkDay ?? day,
      radar: undefined,
      plan: undefined,
      profile: {
        ...st.profile,
        storeId: place?.id ?? st.profile.storeId,
        storeName: place?.id === 'example' ? undefined : st.profile.storeName,
        signature: signature.trim() || undefined,
        worry,
        experience: result.skill,
        level: info.level,
        diag: { answers, score: result.score, day },
      },
    }));
    markSignedIn();
    router.replace('/');
  };

  if (screen === 'splash') return <Splash onStart={() => goLogin('start')} onLogin={() => goLogin('login')} />;
  if (screen === 'login') return <Login mode={mode} onBack={() => setScreen('splash')} onDone={afterLogin} />;
  if (screen === 'reading') return <Reading name={place?.name ?? '우리 가게'} onDone={() => setScreen('result')} />;
  if (screen === 'result') return <Result name={place?.name ?? '우리 가게'} skill={result.skill} score={result.score} areas={result.areas} onDone={finish} onRetry={() => { setAnswers([]); setQi(0); setScreen('diag'); }} />;

  // 가게 고르기 · 확인 · 진단 (위에 진행 막대)
  const stepNo = screen === 'diag' ? 2 : 1;
  const back = () => {
    if (screen === 'store') setScreen('login');
    else if (screen === 'find') setScreen('store');
    else if (screen === 'confirm') setScreen(place?.id === 'example' ? 'store' : 'find');
    else if (screen === 'diag') {
      if (qi > 0) setQi(qi - 1);
      else setScreen('confirm');
    }
  };
  const progress = screen === 'diag' ? (qi + (answers[qi] !== undefined ? 1 : 0)) / DIAG.length : screen === 'confirm' ? 1 : 0.5;

  return (
    <main className="flex min-h-dvh flex-col pt-4 pb-6">
      <div className="flex h-10 items-center gap-3">
        <button type="button" onClick={back} aria-label="이전" className="-ml-2 flex size-10 items-center justify-center rounded-full text-ink">
          <Icon name="chevron" className="size-6 rotate-180" />
        </button>
        <div className="flex flex-1 gap-1.5" aria-label={`2단계 중 ${stepNo}단계`}>
          {[1, 2].map((n) => (
            <span key={n} className="h-1.5 flex-1 overflow-hidden rounded-full bg-off">
              <span className="block h-full rounded-full bg-accent transition-[width] duration-300" style={{ width: `${n < stepNo ? 100 : n === stepNo ? progress * 100 : 0}%` }} />
            </span>
          ))}
        </div>
        <span className="w-14 text-right text-caption font-bold text-sub tabular-nums">{screen === 'diag' ? <><b className="text-accent">{qi + 1}</b> / {DIAG.length}</> : '가게'}</span>
      </div>

      {screen === 'store' && (
        <div className="coach-rise mt-6 flex flex-1 flex-col">
          <Display className="text-[28px]">운영하는 <span className="text-accent">가게</span>가<br />있으신가요?</Display>
          <p className="mt-2.5 text-copy text-body">가게에 맞춰 점검하고 이번 주 할 일을 골라 드려요.</p>
          <div className="mt-8 flex flex-col gap-3">
            <BigChoice pic="pin" title="네, 우리 가게가 있어요" sub="네이버 지도에서 바로 찾아요" badge="추천" onClick={() => setScreen('find')} />
            <BigChoice pic="cafe" title="안양 카페로 둘러보기" sub="동네 카페 사장님이 되어 체험해요" onClick={pickExample} />
          </div>
          <p className="mt-auto flex items-center justify-center gap-1.5 pt-8 text-caption text-sub"><Icon name="shield" className="size-4" />가게 공개 정보만 읽어요. 비밀번호는 받지 않아요.</p>
        </div>
      )}

      {screen === 'find' && (
        <div className="coach-rise mt-6 flex flex-col">
          <Display className="text-[28px]">우리 가게를<br /><span className="text-accent">지도에서</span> 찾아 주세요</Display>
          <p className="mt-2.5 mb-6 text-copy text-body">이름을 치고 목록에서 골라요.</p>
          <StoreFind onPick={(p) => { if (p.id === 'example') pickExample(); else { setPlace(p); setSignature(''); setScreen('confirm'); } }} onDemo={pickExample} />
        </div>
      )}

      {screen === 'confirm' && place && (
        <div className="coach-rise mt-6 flex flex-1 flex-col">
          <Display className="text-[28px]"><span className="text-accent">이 가게</span>로<br />시작할게요</Display>
          <Panel className="mt-7 flex flex-col gap-4">
            <div className="flex items-center gap-3.5">
              <Pic name={place.id === 'example' ? 'cafe' : 'pin'} className="size-14" />
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 text-[19px] font-bold"><span className="truncate">{place.name}</span><SourceTag source={place.source} /></p>
                <p className="mt-0.5 truncate text-[13px] text-sub">{place.category || '업종 없음'}</p>
              </div>
            </div>
            <p className="flex items-center gap-2 rounded-input bg-soft px-3 py-2.5 text-[14px] text-body"><Icon name="pin" className="size-5 shrink-0 text-sub" /><span className="truncate">{place.roadAddress || place.address}</span></p>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="start-menu" className="text-[14px] font-bold">대표 메뉴 한 가지 <span className="font-normal text-sub">(선택)</span></label>
              <div className="flex min-h-13 items-center rounded-input bg-soft pr-1.5 pl-4 focus-within:ring-2 focus-within:ring-accent">
                <input id="start-menu" value={signature} onChange={(e) => setSignature(e.target.value)} maxLength={20} placeholder="예: 딸기 케이크"
                  className="min-w-0 flex-1 bg-transparent text-[16px] outline-none" />
                {signature && (
                  <button type="button" aria-label="메뉴 지우기" onClick={() => setSignature('')} className="flex size-10 shrink-0 items-center justify-center text-sub">
                    <span className="flex size-5 items-center justify-center rounded-full bg-off text-bg"><Icon name="close" className="size-3" strokeWidth={3} /></span>
                  </button>
                )}
              </div>
              <span className="flex justify-between text-caption text-sub"><span>글과 영상 주제에 이 메뉴를 써요.</span><span className="tabular-nums">{signature.length}/20</span></span>
            </div>
          </Panel>
          <div className={`mt-auto ${STICKY_CTA} -mb-6`}>
            <button type="button" onClick={() => { setQi(0); setScreen('diag'); }} className={`${BTN.primary} w-full`}>다음: 마케팅 수준 진단</button>
            <p className="mt-2 text-center text-caption text-sub">질문 6개 · 1분이면 끝나요</p>
          </div>
        </div>
      )}

      {screen === 'diag' && <DiagStep key={qi} qi={qi} picked={answers[qi]} onPick={answer} />}
    </main>
  );
}

// ───────── 첫 화면 ─────────

function Splash({ onStart, onLogin }: { onStart: () => void; onLogin: () => void }) {
  const tiles: { icon: IconName; label: string }[] = [
    { icon: 'check', label: '점검' },
    { icon: 'mission', label: '미션' },
    { icon: 'result', label: '결과' },
  ];
  return (
    <main className="-mx-4 -mb-10 flex min-h-dvh flex-col bg-accent px-6 pt-[16dvh] pb-[calc(env(safe-area-inset-bottom)+28px)] text-bg">
      <div className="flex flex-1 flex-col items-center text-center">
        <div className="coach-pop"><MacoLogo className="h-[52px] w-auto" /></div>
        <p className="coach-rise mt-7 font-display text-[26px] leading-[1.3]" style={{ animationDelay: '150ms' }}>매일 10분,<br /><span className="text-highlight">우리 가게 마케팅 코치</span></p>
        <p className="coach-rise mt-3 text-copy opacity-80" style={{ animationDelay: '250ms' }}>점검하고, 만들고, 결과를 봐요</p>
        <div className="mt-12 flex gap-3">
          {tiles.map((t, i) => (
            <span key={t.label} className="coach-rise flex w-[84px] flex-col items-center gap-2 rounded-card bg-bg/15 py-4" style={{ animationDelay: `${350 + i * 110}ms` }}>
              <span className="flex size-11 items-center justify-center rounded-full bg-bg text-accent"><Icon name={t.icon} className="size-6" /></span>
              <span className="text-[14px] font-bold">{t.label}</span>
            </span>
          ))}
        </div>
      </div>
      <div className="coach-rise flex flex-col gap-3" style={{ animationDelay: '600ms' }}>
        <button type="button" onClick={onStart} className="min-h-13 w-full rounded-button bg-bg text-[16px] font-bold text-accent shadow-float transition active:scale-[.98]">시작하기</button>
        <button type="button" onClick={onLogin} className="min-h-11 w-full text-[15px] font-semibold text-bg/85 transition active:opacity-70">이미 계정이 있어요 · <span className="underline underline-offset-4">로그인하기</span></button>
        <p className="mt-1 text-center text-micro opacity-60">같이하는 가치성장 · 팀 레디셋</p>
      </div>
    </main>
  );
}

// ───────── 로그인 (시연용) ─────────

function Login({ mode, onBack, onDone }: { mode: 'start' | 'login'; onBack: () => void; onDone: () => void }) {
  const [busy, setBusy] = useState<'kakao' | 'google' | null>(null);
  const go = (provider: 'kakao' | 'google' | 'guest') => {
    if (busy) return;
    const save = () => update((st) => ({ ...st, profile: { ...st.profile, account: { provider, name: '사장님' } } }));
    if (provider === 'guest') { save(); onDone(); return; }
    setBusy(provider);
    setTimeout(() => { save(); setBusy(null); onDone(); }, 700);
  };
  return (
    <main className="flex min-h-dvh flex-col pt-4 pb-[calc(env(safe-area-inset-bottom)+24px)]">
      <button type="button" onClick={onBack} aria-label="이전" className="-ml-2 flex size-10 items-center justify-center rounded-full"><Icon name="chevron" className="size-6 rotate-180" /></button>
      <div className="coach-rise flex flex-1 flex-col items-center justify-center text-center">
        <span className="flex size-20 items-center justify-center rounded-sheet bg-accent text-bg shadow-float"><MacoLogo className="h-3.5 w-auto" /></span>
        <Display className="mt-6 text-[28px]">{mode === 'login' ? <>다시 오셨군요!<br /><span className="text-accent">이어서</span> 해요</> : <><span className="text-accent">3초</span> 만에<br />시작해요</>}</Display>
        <p className="mt-2.5 text-copy text-body">가게 정보와 진단 결과를 계정에 저장해요.</p>
      </div>
      <div className="coach-rise flex flex-col gap-3" style={{ animationDelay: '120ms' }}>
        <button type="button" onClick={() => go('kakao')} disabled={!!busy}
          className="relative flex min-h-13 w-full items-center justify-center rounded-button bg-highlight text-[16px] font-bold text-ink transition active:scale-[.98] disabled:opacity-70" aria-busy={busy === 'kakao'}>
          <BrandLogo name="kakao" className="absolute left-5 size-[22px]" />
          {busy === 'kakao' ? '카카오 계정 확인 중…' : '카카오로 계속하기'}
        </button>
        <button type="button" onClick={() => go('google')} disabled={!!busy}
          className="relative flex min-h-13 w-full items-center justify-center rounded-button border border-line bg-bg text-[16px] font-bold text-ink transition active:scale-[.98] disabled:opacity-70" aria-busy={busy === 'google'}>
          <BrandLogo name="google" className="absolute left-5 size-[22px]" />
          {busy === 'google' ? 'Google 계정 확인 중…' : 'Google로 계속하기'}
        </button>
        <button type="button" onClick={() => go('guest')} disabled={!!busy} className="min-h-11 text-[15px] font-semibold text-sub underline underline-offset-4">로그인 없이 둘러보기</button>
        <p className="text-center text-caption text-sub">시연용 로그인이에요. 실제 계정 정보는 받지 않아요.</p>
      </div>
    </main>
  );
}

// ───────── 가게 고르기 큰 카드 ─────────

function BigChoice({ pic, title, sub, badge, onClick }: { pic: PicName; title: string; sub: string; badge?: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex min-h-[96px] items-center gap-4 rounded-card bg-bg p-5 text-left shadow-card transition active:scale-[.98]">
      <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-soft"><Pic name={pic} className="size-10" /></span>
      <span className="min-w-0 flex-1">
        {badge && <span className="mb-1 inline-block rounded-tag bg-accent-soft px-1.5 py-0.5 text-micro font-bold text-accent">{badge}</span>}
        <span className="block text-heading font-bold">{title}</span>
        <span className="mt-0.5 block text-[14px] text-sub">{sub}</span>
      </span>
      <Icon name="chevron" className="size-5 shrink-0 text-off" />
    </button>
  );
}

// ───────── 진단 질문 ─────────

function DiagStep({ qi, picked, onPick }: { qi: number; picked?: number; onPick: (i: number) => void }) {
  const q = DIAG[qi];
  return (
    <div className="coach-rise mt-6 flex flex-col">
      <div className="flex items-center gap-2">
        <IconBadge name={q.icon} tone={q.icon === 'insta' || q.icon === 'reels' ? 'insta' : q.icon === 'naver' ? 'good' : 'accent'} size="sm" />
        <span className="text-[14px] font-bold text-sub">{q.area}</span>
      </div>
      <Display className="mt-3 text-[27px]">{q.title}</Display>
      <ul className="mt-6 flex flex-col gap-2.5">
        {q.options.map((o, i) => {
          const on = picked === i;
          return (
            <li key={o.label}>
              <button type="button" onClick={() => onPick(i)} aria-pressed={on}
                className={`flex min-h-[68px] w-full items-center gap-3.5 rounded-card border bg-bg px-4 py-3 text-left transition active:scale-[.99] ${on ? 'border-accent bg-accent-soft ring-1 ring-accent' : 'border-transparent shadow-card'}`}>
                <span className={`flex size-11 shrink-0 items-center justify-center rounded-full ${on ? 'bg-accent text-bg' : 'bg-soft text-ink'}`}><Icon name={o.icon} className="size-6" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[16px] font-bold leading-snug">{o.label}</span>
                  {o.sub && <span className="mt-0.5 block text-[13px] text-sub">{o.sub}</span>}
                </span>
                <span className={`flex size-6 shrink-0 items-center justify-center rounded-full ${on ? 'bg-accent text-bg' : 'bg-soft text-off'}`}>{on && <Icon name="done" className="size-4" strokeWidth={3} />}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {qi === 0 && <p className="mt-4 text-center text-caption text-sub">이 답은 점수에 들어가지 않아요. 코치가 거기부터 도와요.</p>}
    </div>
  );
}

// ───────── 계산 중 ─────────

function Reading({ name, onDone }: { name: string; onDone: () => void }) {
  const lines = ['답변 6개 정리', '수준에 맞는 미션 고르기', '이번 주 플랜 만들기'];
  const [n, setN] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setN((x) => x + 1), 650);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (n > lines.length) onDone();
  }, [n, lines.length, onDone]);
  return (
    <main className="flex min-h-dvh flex-col justify-center gap-7 pb-20">
      <div className="relative mx-auto flex size-24 items-center justify-center">
        <span className="coach-ping absolute inset-0 rounded-full bg-accent/30" />
        <span className="relative flex size-20 items-center justify-center rounded-full bg-accent text-bg"><Icon name="spark" className="size-9" /></span>
      </div>
      <Display as="p" className="text-center text-[23px]">{name}의<br />마케팅 수준을 재고 있어요</Display>
      <ul className="mx-auto flex w-full max-w-xs flex-col gap-3">
        {lines.map((l, i) => (
          <li key={l} className={`flex items-center gap-3 text-[15px] font-semibold transition ${i < n ? 'text-ink' : 'text-off'}`}>
            <span className={`flex size-6 items-center justify-center rounded-full ${i < n ? 'bg-good text-bg' : 'bg-bg'}`}>{i < n && <Icon name="done" className="size-4" strokeWidth={3} />}</span>{l}
          </li>
        ))}
      </ul>
    </main>
  );
}

// ───────── 진단 결과 ─────────

/** 수준 그림: 초급 새싹 → 중급 나무 → 고급 트로피 */
const LEVEL_PIC: Record<Skill, PicName> = { beginner: 'seedling', intermediate: 'tree', advanced: 'trophy' };

function Result({ name, skill, score, areas, onDone, onRetry }: {
  name: string; skill: Skill; score: number; areas: { label: string; icon: IconName; value: number }[]; onDone: () => void; onRetry: () => void;
}) {
  const info = SKILL_INFO[skill];
  const steps: Skill[] = ['beginner', 'intermediate', 'advanced'];
  return (
    <main className="flex min-h-dvh flex-col gap-3 pt-8 pb-6">
      <div className="coach-rise">
        <p className="text-caption font-bold text-accent">진단 결과</p>
        <div className="mt-1.5 flex items-end justify-between gap-3">
          <Display className="text-[27px]">{name} 사장님은<br /><span className="text-accent">{info.label}</span>이에요</Display>
          <Pic name={LEVEL_PIC[skill]} className="coach-pop size-[72px]" />
        </div>
      </div>

      <Panel className="coach-rise" as="div">
        <div className="flex items-center gap-5">
          <Stat label="진단 점수" value={score} unit="/ 100점" size="lg" className="flex-1" />
          <ScoreRing value={score} size={84} />
        </div>
        <div className="mt-4 grid grid-cols-3 gap-1 rounded-chip bg-soft p-1" aria-label={`수준 ${info.label}`}>
          {steps.map((k) => (
            <span key={k} className={`flex h-9 items-center justify-center rounded-chip text-[14px] font-bold ${k === skill ? 'bg-accent text-bg' : 'text-sub'}`}>{SKILL_INFO[k].label}</span>
          ))}
        </div>
        <p className="mt-4 text-[16px] font-bold">{info.title}</p>
        <p className="mt-1 text-[14px] leading-relaxed text-body">{info.text}</p>
      </Panel>

      <Panel className="coach-rise" as="div">
        <p className="text-[15px] font-bold">영역별 수준</p>
        <ul className="mt-3.5 flex flex-col gap-3.5">
          {areas.map((a) => (
            <li key={a.label} className="flex items-center gap-3">
              <Icon name={a.icon} className="size-5 shrink-0 text-sub" />
              <span className="w-[74px] shrink-0 text-[14px] font-semibold">{a.label}</span>
              <span className="flex-1"><Bar value={a.value / 100} tone={a.value >= 100 ? 'good' : 'accent'} /></span>
              <span className="w-10 shrink-0 text-right text-[13px] font-bold text-sub">{a.value >= 100 ? '잘함' : a.value > 0 ? '가끔' : '시작'}</span>
            </li>
          ))}
        </ul>
      </Panel>

      <Panel className="coach-rise" as="div">
        <p className="text-[15px] font-bold">코치가 이렇게 도와요</p>
        <ul className="mt-3 flex flex-col gap-2.5">
          {info.help.map((h) => (
            <Row key={h.text} icon={h.icon}>{h.text}</Row>
          ))}
        </ul>
      </Panel>

      <div className={`mt-auto ${STICKY_CTA} -mb-6`}>
        <button type="button" onClick={onDone} className={`${BTN.primary} w-full`}>홈으로 시작하기</button>
        <button type="button" onClick={onRetry} className="mt-1 min-h-11 w-full text-[14px] font-semibold text-sub">다시 진단하기</button>
      </div>
    </main>
  );
}

function Row({ icon, children }: { icon: IconName; children: ReactNode }) {
  return (
    <li className="flex items-center gap-3">
      <IconBadge name={icon} tone="accent-soft" size="sm" />
      <span className="text-[15px] font-semibold">{children}</span>
    </li>
  );
}
