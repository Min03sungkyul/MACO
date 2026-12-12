'use client';

/**
 * 홈 탭 (2026-12-12 3차: "오늘 뭐 해요?" 하나만 크게).
 * 오늘 할 일 카드(제목·걸리는 분·큰 버튼 하나)가 첫 화면의 주인공이다.
 * 그 아래 점검·미션·결과 큰 타일 3개(점수·이번 주 진행·올린 것), 이번 주 할 일 목록, 숫자 두 칸(팔로워·줄인 시간).
 * 처음 온 사장님은 처음 만나기(/start)로 보낸다.
 */
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { DemoSheet } from '@/components/coach/DemoSheet';
import { Icon, IconBadge, KIND_ICON, type BadgeTone, type IconName } from '@/components/coach/glyphs';
import { MacoLogo } from '@/components/coach/MacoLogo';
import { Panel } from '@/components/coach/ui';
import { instaMe, serverStatus } from '@/lib/connect/client';
import { useKeys } from '@/lib/connect/keys';
import { markPosted, minutesText, planStatus, promiseLine, savedMinutes, startPlan, statusText, streakWeeks, todayTask, useWeekPlan } from '@/lib/coach/plan';
import { SKILL_LABEL, skillOf } from '@/lib/coach/planRules';
import { growthSeries, lastChange, recentWeeks } from '@/lib/coach/report';
import { checkScore } from '@/lib/coach/score';
import { XMAS } from '@/lib/coach/seed';
import { canLevelUp, contentsInWeek, demoToday, setMetric, storeBrief, useCoach, useMounted, weekStart } from '@/lib/coach/state';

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
  const monday = weekStart(today);
  const week = contentsInWeek(s);
  const brief = storeBrief(s);

  const task = todayTask(s, plan);
  const go = () => {
    if (task.postId) {
      markPosted(task.postId);
      return;
    }
    if (task.item) router.push(startPlan(task.item));
    else if (task.href) router.push(task.href);
  };
  const rows = plan.items.map((it) => ({ it, st: planStatus(s, it, plan.gaps) }));
  const planDone = rows.filter((r) => r.st === 'posted').length;
  const streak = streakWeeks(s);

  const followers = growthSeries(s, 'followers', recentWeeks(s, 2));
  const fl = lastChange(followers.values);
  const qty = s.qr.reduce((n, e) => n + e.qty, 0);

  const sc = checkScore(s);
  const lvl = SKILL_LABEL[skillOf(s.profile.experience)];
  const kind = task.item ? KIND_ICON[task.item.kind as keyof typeof KIND_ICON] : null;

  return (
    <main className="flex flex-col gap-3 pt-5">
      <header className="flex items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-bg text-accent"><Icon name="store" className="size-6" /></span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[17px] font-bold">{brief.name}</p>
          <p className="truncate text-[13px] text-sub">{weekLabel(today)} · 마케팅 {lvl}</p>
        </div>
        <Link href="/result" className={`flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-[13px] font-bold ${streak ? 'bg-highlight text-ink' : 'bg-bg text-sub'}`}>
          <Icon name="fire" className="size-4" />{streak ? `${streak}주 연속` : canLevelUp(s) ? '2단계' : '1주째'}
        </Link>
        <button type="button" aria-label="시연 도구" onClick={() => setDemo(true)} className="-mr-2 flex size-8 shrink-0 items-center justify-center text-lg text-sub">⋯</button>
      </header>

      {/* 오늘 할 일: 첫 화면의 주인공 */}
      <Panel tone="accent" className="coach-rise relative overflow-hidden px-5 pt-5 pb-4">
        <span aria-hidden className="absolute -top-8 -right-8 size-32 rounded-full bg-bg/10" />
        <div className="relative flex items-center gap-2 text-[14px] font-bold">
          <span className="rounded-full bg-bg px-2.5 py-0.5 text-accent">{task.done ? '이번 주 끝' : '오늘 할 일'}</span>
          {task.minutes > 0 && <span className="flex items-center gap-1 opacity-90"><Icon name="clock" className="size-4" />약 {task.minutes}분</span>}
        </div>
        <div className="relative mt-3 flex items-start gap-3">
          <h1 className="min-w-0 flex-1 font-display text-[27px] leading-[1.22] text-bg">{task.title}</h1>
          {kind && <span className="flex size-12 shrink-0 items-center justify-center rounded-[16px] bg-bg/20"><Icon name={kind.icon} className="size-7" /></span>}
        </div>
        <p className="relative mt-2 text-[15px] leading-snug opacity-90">{task.sub}</p>
        <button type="button" onClick={go} className="relative mt-5 flex min-h-14 w-full items-center justify-center gap-1.5 rounded-[16px] bg-bg text-[17px] font-bold text-accent transition active:scale-[.98]">
          {task.cta}<Icon name="chevron" className="size-5" />
        </button>
        <p className="relative mt-3 text-center text-[13px] opacity-85">{promiseLine(s.profile.worry)}</p>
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
          <span className="text-[16px] font-bold">이번 주 할 일</span>
          <span className="flex items-center text-[13px] font-bold text-sub"><span className="text-accent">{planDone}</span>/{rows.length}<Icon name="chevron" className="size-4" /></span>
        </Link>
        <ol className="mt-2 flex flex-col">
          {rows.map(({ it, st }) => {
            const now = !task.done && task.item?.id === it.id;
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

      {/* 숫자 두 칸 */}
      <div className="coach-rise grid grid-cols-2 gap-2">
        <Link href="/result" className="flex items-center gap-3 rounded-card bg-bg p-4">
          <IconBadge name="insta" tone="insta" size="sm" />
          <span className="min-w-0">
            <span className="block text-[12px] font-semibold text-sub">인스타 팔로워</span>
            <span className="block text-[19px] leading-tight font-bold tabular-nums">{fl.last != null ? fl.last.toLocaleString() : '-'}</span>
            <span className="block text-[11px] text-sub">{followers.src === 'example' ? '예시' : fl.pct != null ? `지난주보다 ${fl.pct >= 0 ? '+' : ''}${fl.pct}%` : '연결하면 실제 숫자'}</span>
          </span>
        </Link>
        <Link href="/result" className="flex items-center gap-3 rounded-card bg-bg p-4">
          <IconBadge name="clock" tone="accent-soft" size="sm" />
          <span className="min-w-0">
            <span className="block text-[12px] font-semibold text-sub">코치가 줄인 시간</span>
            <span className="block text-[19px] leading-tight font-bold tabular-nums">{minutesText(savedMinutes(s, monday))}</span>
            <span className="block text-[11px] text-sub">이번 주 · 예상</span>
          </span>
        </Link>
      </div>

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
