'use client';

/**
 * 홈 탭 (2026-12-12 4차: "오늘 뭐 해요?"에 짧게 답한다).
 * ① 오늘 할 일: 점검에서 나온 빈칸을 오늘 바로 할 일로 (최대 3개, [했어요] 체크, 코치 대화에서 추가한 일은 맨 위)
 * ② 점검·미션·결과 타일 ③ 이번 주 미션 목록.
 * 처음 온 사장님은 처음 만나기(/start)로 보낸다.
 */
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { DemoSheet } from '@/components/coach/DemoSheet';
import { Icon, IconBadge, KIND_ICON, Pic, type BadgeTone, type IconName } from '@/components/coach/glyphs';
import { MacoLogo } from '@/components/coach/MacoLogo';
import { Panel } from '@/components/coach/ui';
import { instaMe, serverStatus } from '@/lib/connect/client';
import { useKeys } from '@/lib/connect/keys';
import { planStatus, startPlan, statusText, streakWeeks, todayTodos, useWeekPlan, type Todo } from '@/lib/coach/plan';
import { SKILL_LABEL, skillOf } from '@/lib/coach/planRules';
import { checkScore } from '@/lib/coach/score';
import { XMAS } from '@/lib/coach/seed';
import { canLevelUp, contentsInWeek, demoToday, isDemoStore, setMetric, setSelfFixed, storeBrief, useCoach, useMounted, weekStart } from '@/lib/coach/state';

const ORD = ['첫째', '둘째', '셋째', '넷째', '다섯째'];
function weekLabel(iso: string) {
  const d = new Date(`${iso}T00:00:00Z`);
  return `${d.getUTCMonth() + 1}월 ${ORD[Math.floor((d.getUTCDate() - 1) / 7)]} 주`;
}

export default function HomePage() {
  const s = useCoach();
  const mounted = useMounted();
  const router = useRouter();
  const keys = useKeys();
  const [demo, setDemo] = useState(false);

  useEffect(() => {
    if (mounted && !s.onboarded) router.replace('/start');
  }, [mounted, s.onboarded, router]);

  // 인스타가 연결돼 있으면 팔로워를 가져와 이번 주 숫자로 기록한다
  useEffect(() => {
    if (!mounted) return;
    let alive = true;
    (async () => {
      const st = keys.igToken ? null : await serverStatus();
      if (!keys.igToken && !st?.env.instagram) return;
      const r = await instaMe();
      if (!alive) return;
      if (r.source === 'api') {
        setMetric(weekStart(demoToday(s)), 'followers', r.data.followers, 'api');
      }
    })();
    return () => { alive = false; };
    // 키가 바뀌거나 처음 열 때만
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted, keys.igToken]);

  const plan = useWeekPlan(s, mounted);
  if (!mounted || !s.onboarded) return <Splash />;

  const today = demoToday(s);
  const week = contentsInWeek(s);
  const brief = storeBrief(s);

  const todos = todayTodos(s, plan);
  const left = todos.filter((t) => !t.done);
  const leftMin = left.reduce((n, t) => n + t.minutes, 0);
  const rows = plan.items.map((it) => ({ it, st: planStatus(s, it, plan.gaps) }));
  const planDone = rows.filter((r) => r.st === 'posted').length;
  const streak = streakWeeks(s);
  const qty = s.qr.reduce((n, e) => n + e.qty, 0);

  const sc = checkScore(s);
  const lvl = SKILL_LABEL[skillOf(s.profile.experience)];
  const open = (t: Todo) => {
    if (t.id === 'coach-xmas') {
      const it = plan.items.find((i) => i.id === 'xmas');
      if (it) return router.push(startPlan(it));
    }
    router.push(t.href);
  };

  return (
    <main className="flex flex-col gap-3 pt-5">
      <header className="flex items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-bg">
          {isDemoStore(s) ? <Pic name="cafe" className="size-8" /> : <Icon name="store" className="size-6 text-accent" />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[17px] font-bold">{brief.name}</p>
          <p className="truncate text-[13px] text-sub">{weekLabel(today)} · 마케팅 {lvl}</p>
        </div>
        <Link href="/result" className={`flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-[13px] font-bold ${streak ? 'bg-highlight text-ink' : 'bg-bg text-sub'}`}>
          <Icon name="fire" className="size-4" />{streak ? `${streak}주 연속` : canLevelUp(s) ? '2단계' : '1주째'}
        </Link>
        <button type="button" aria-label="시연 도구" onClick={() => setDemo(true)} className="-mr-2 flex size-8 shrink-0 items-center justify-center text-lg text-sub">⋯</button>
      </header>

      {/* 오늘 할 일: 점검에서 나온 빈칸을 오늘 바로 할 일로 (최대 3개) */}
      <Panel className="coach-rise p-4">
        <div className="flex items-center gap-2">
          <h1 className="text-[18px] font-bold">오늘 할 일</h1>
          {left.length > 0 ? (
            <span className="flex items-center gap-1 rounded-full bg-accent-soft px-2.5 py-0.5 text-[12px] font-bold text-accent"><Icon name="clock" className="size-3.5" />{left.length}개 · 약 {leftMin}분</span>
          ) : (
            <span className="rounded-full bg-good-soft px-2.5 py-0.5 text-[12px] font-bold text-good">오늘 할 일 끝</span>
          )}
          <Link href="/check" className="ml-auto flex items-center text-[13px] font-semibold text-sub">점검표<Icon name="chevron" className="size-4" /></Link>
        </div>
        <ul className="mt-2 flex flex-col">
          {todos.map((t) => (
            <li key={t.id} className="flex items-center gap-3 border-b border-line py-2.5 last:border-0 last:pb-0.5">
              <button type="button" aria-label={t.done ? `${t.title} 되돌리기` : `${t.title} 했어요`} aria-pressed={t.done} disabled={!t.gap}
                onClick={() => t.gap && setSelfFixed(t.id, !t.done)}
                className={`flex size-7 shrink-0 items-center justify-center rounded-full border-2 transition ${t.done ? 'border-good bg-good text-bg' : t.coach ? 'border-accent' : 'border-off'}`}>
                {t.done && <Icon name="done" className="size-4" strokeWidth={3} />}
              </button>
              <button type="button" onClick={() => open(t)} className="flex min-w-0 flex-1 items-center gap-2 text-left">
                <span className="min-w-0 flex-1">
                  <span className={`flex items-center gap-1.5 text-[15px] font-bold ${t.done ? 'text-sub line-through' : ''}`}>
                    <span className="truncate">{t.title}</span>
                  </span>
                  <span className="mt-0.5 flex items-center gap-1 text-[12px] text-sub">
                    {t.coach && <span className="shrink-0 whitespace-nowrap rounded-[6px] bg-accent-soft px-1.5 font-bold text-accent">AI 코치 추천</span>}
                    <span className="truncate">{t.coach ? `약 ${t.minutes}분` : `${t.where} · ${t.minutes}분`}</span>
                  </span>
                </span>
                {t.coach ? <Pic name="cake" className="size-8" /> : <Icon name="chevron" className="size-5 shrink-0 text-off" />}
              </button>
            </li>
          ))}
        </ul>
      </Panel>

      {/* 점검 · 미션 · 결과 한눈에 */}
      <div className="coach-rise grid grid-cols-3 gap-2">
        <Tile href="/check" icon="check" tone="accent-soft" label="점검" value={sc.started ? `${sc.total}` : '-'} unit={sc.started ? '점' : ''} sub={sc.started ? `고칠 것 ${sc.all.gaps.length}개` : '가게 고르기'} />
        <Tile href="/mission" icon="mission" tone="highlight" label="미션" value={`${planDone}/${rows.length}`} sub={`${lvl} · 이번 주`} />
        <Tile href="/result" icon="result" tone="good-soft" label="결과" value={`${week.length}`} unit="건" sub="이번 주 올림" />
      </div>

      {/* 이번 주 할 일 */}
      <Panel className="coach-rise p-4">
        <Link href="/mission" className="flex items-center justify-between">
          <span className="text-[16px] font-bold">이번 주 미션</span>
          <span className="flex items-center text-[13px] font-bold text-sub"><span className="text-accent">{planDone}</span>/{rows.length}<Icon name="chevron" className="size-4" /></span>
        </Link>
        <ol className="mt-2 flex flex-col">
          {rows.map(({ it, st }) => {
            const now = st !== 'posted' && rows.find((r) => r.st !== 'posted')?.it.id === it.id;
            const xmas = it.id === 'xmas' && s.qr.length > 0;
            const k = KIND_ICON[it.kind as keyof typeof KIND_ICON] ?? KIND_ICON.post;
            return (
              <li key={it.id} className="border-b border-line last:border-0">
                <button type="button" onClick={() => router.push(startPlan(it))} className="flex w-full items-center gap-3 py-2.5 text-left">
                  {st === 'posted' ? <IconBadge name="done" tone="good" size="sm" /> : <IconBadge name={k.icon} tone={now ? 'accent' : 'soft'} size="sm" />}
                  <span className="min-w-0 flex-1">
                    <span className={`block truncate text-[15px] ${st === 'posted' ? 'text-sub line-through' : now ? 'font-bold' : 'font-semibold'}`}>{it.title}</span>
                    <span className="block text-[12px] text-sub">{it.day}요일</span>
                  </span>
                  <span className={`shrink-0 text-[12px] font-bold ${now ? 'text-accent' : st === 'posted' ? 'text-good' : 'text-sub'}`}>
                    {now ? '지금' : xmas ? `예약 ${qty}/${XMAS.limit}` : statusText(it, st)}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </Panel>

      {s.weekOffset >= 4 && (
        <Link href="/result#month" className="coach-rise flex items-center gap-3 rounded-card bg-deep px-4 py-3 text-bg">
          <Icon name="gift" className="size-6 shrink-0 text-highlight" />
          <span className="min-w-0 flex-1 text-[14px]"><b className="text-highlight">한 달 성적표 도착</b> · 실행률·매출</span>
          <span className="rounded-full bg-bg px-3 py-1 text-[13px] font-bold text-ink">열기</span>
        </Link>
      )}

      <DemoSheet open={demo} onClose={() => setDemo(false)} />
    </main>
  );
}

function Tile({ href, icon, tone, label, value, unit, sub }: { href: string; icon: IconName; tone: BadgeTone; label: string; value: string; unit?: string; sub: string }) {
  return (
    <Link href={href} className="flex flex-col gap-2 rounded-card bg-bg p-3.5 transition active:scale-[.97]">
      <span className="flex items-center justify-between">
        <IconBadge name={icon} tone={tone} size="sm" />
        <Icon name="chevron" className="size-4 text-off" />
      </span>
      <span className="text-[14px] font-bold">{label}</span>
      <span className="-mt-1 font-display text-[26px] leading-none tabular-nums">{value}<span className="ml-0.5 font-sans text-[13px] font-bold text-sub">{unit}</span></span>
      <span className="truncate text-[11px] font-semibold text-sub">{sub}</span>
    </Link>
  );
}

function Splash() {
  return (
    <main className="-mx-4 -mb-10 flex min-h-dvh flex-col items-center justify-center gap-4 bg-accent text-bg">
      <MacoLogo className="h-12 w-auto" />
      <p className="text-[14px] opacity-80">매일 10분, 우리 가게 마케팅 코치</p>
    </main>
  );
}
