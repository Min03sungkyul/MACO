'use client';

/**
 * 홈 탭 (2026-12-12 3차: "오늘 뭐 해요?" 하나만 크게).
 * 오늘 할 일 카드(제목·걸리는 분·큰 버튼 하나)가 첫 화면의 주인공이다.
 * 그 아래 이번 주 플랜 3개 체크 목록, 숫자는 한 줄(올린 것 · 팔로워 · 줄인 시간)로 작게 둔다.
 * 처음 온 사장님은 처음 만나기(/start)로 보낸다.
 */
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { DemoSheet } from '@/components/coach/DemoSheet';
import { Panel } from '@/components/coach/ui';
import { instaMe, serverStatus } from '@/lib/connect/client';
import { useKeys } from '@/lib/connect/keys';
import { markPosted, minutesText, planStatus, promiseLine, savedMinutes, startPlan, statusText, streakWeeks, todayTask, useWeekPlan } from '@/lib/coach/plan';
import { growthSeries, lastChange, recentWeeks } from '@/lib/coach/report';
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

  return (
    <main className="flex flex-col gap-3 pt-5">
      <header className="flex items-center justify-between gap-2">
        <p className="min-w-0 truncate text-[15px] text-body">{brief.name} 사장님 · {weekLabel(today)}</p>
        <div className="flex shrink-0 items-center gap-1">
          <Link href="/result" className={`rounded-full px-3 py-1 text-[13px] font-bold ${streak ? 'bg-highlight text-ink' : 'bg-bg text-sub'}`}>{streak ? `연속 ${streak}주` : canLevelUp(s) ? '2단계' : '1주째'}</Link>
          <button type="button" aria-label="시연 도구" onClick={() => setDemo(true)} className="-mr-2 flex size-8 items-center justify-center text-lg text-sub">⋯</button>
        </div>
      </header>

      {/* 오늘 할 일: 첫 화면의 주인공 */}
      <Panel tone="accent" className="coach-rise px-5 pt-5 pb-4">
        <p className="flex items-center gap-2 text-[14px] font-bold">
          <span className="rounded-full bg-bg px-2.5 py-0.5 text-accent">{task.done ? '이번 주 끝' : '오늘 할 일'}</span>
          {task.minutes > 0 && <span className="opacity-90">약 {task.minutes}분</span>}
        </p>
        <h1 className="mt-3 font-display text-[28px] leading-[1.2] text-bg">{task.title}</h1>
        <p className="mt-2 text-[15px] leading-snug opacity-90">{task.sub}</p>
        <button type="button" onClick={go} className="mt-5 flex min-h-14 w-full items-center justify-center rounded-[16px] bg-bg text-[17px] font-bold text-accent transition active:scale-[.98]">
          {task.cta}
        </button>
        <p className="mt-3 text-center text-[13px] opacity-85">{promiseLine(s.profile.worry)}</p>
      </Panel>

      {/* 이번 주 3개 */}
      <Panel className="coach-rise p-4">
        <Link href="/mission" className="flex items-center justify-between">
          <span className="text-[15px] font-bold">이번 주 할 일</span>
          <span className="text-[13px] font-bold text-sub"><span className="text-accent">{planDone}</span>/{rows.length} ›</span>
        </Link>
        <ol className="mt-2 flex flex-col">
          {rows.map(({ it, st }) => {
            const now = !task.done && task.item?.id === it.id;
            const xmas = it.id === 'xmas' && s.qr.length > 0;
            return (
              <li key={it.id} className="border-b border-line last:border-0">
                <button type="button" onClick={() => router.push(startPlan(it))} className="flex w-full items-center gap-3 py-2.5 text-left">
                  <span className={`flex size-7 shrink-0 items-center justify-center rounded-full text-[12px] font-bold ${st === 'posted' ? 'bg-good text-bg' : now ? 'bg-accent text-bg' : 'bg-soft text-sub'}`}>{st === 'posted' ? '✓' : it.day}</span>
                  <span className={`min-w-0 flex-1 truncate text-[15px] ${st === 'posted' ? 'text-sub line-through' : now ? 'font-bold' : ''}`}>{it.title}</span>
                  <span className={`shrink-0 text-[12px] font-bold ${now ? 'text-accent' : st === 'posted' ? 'text-good' : 'text-sub'}`}>
                    {now ? '지금' : xmas ? `예약 ${qty}/${XMAS.limit}` : statusText(it, st)}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </Panel>

      {/* 숫자 한 줄 */}
      <Link href="/result" className="coach-rise grid grid-cols-3 divide-x divide-line rounded-card bg-bg py-3">
        <Stat label="이번 주 올린 것" value={`${week.length}건`} />
        <Stat label="인스타 팔로워" value={fl.last != null ? fl.last.toLocaleString() : '-'} note={followers.src === 'example' ? '예시' : fl.pct != null ? `${fl.pct >= 0 ? '+' : ''}${fl.pct}%` : undefined} />
        <Stat label="코치가 줄인 시간" value={minutesText(savedMinutes(s, monday))} note="예상" />
      </Link>

      {s.weekOffset >= 4 && (
        <Link href="/result#month" className="coach-rise flex items-center gap-3 rounded-card bg-deep px-4 py-3 text-bg">
          <span className="min-w-0 flex-1 text-[14px]"><b className="text-highlight">한 달 리포트 도착</b> · 실행률·성장 추이·이익</span>
          <span className="rounded-full bg-bg px-3 py-1 text-[13px] font-bold text-ink">열기 ›</span>
        </Link>
      )}

      <DemoSheet open={demo} onClose={() => setDemo(false)} />
    </main>
  );
}

function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <span className="flex flex-col items-center gap-0.5 px-1 text-center">
      <span className="text-[11px] font-semibold text-sub">{label}</span>
      <span className="text-[18px] leading-tight font-bold tabular-nums">{value}</span>
      {note && <span className="text-[11px] text-sub">{note}</span>}
    </span>
  );
}

function Splash() {
  return (
    <main className="flex min-h-[80dvh] flex-col items-center justify-center gap-3">
      <span className="rounded-[12px] bg-accent px-3 py-1.5 font-display text-[28px] text-bg"><span className="glyph-mid">MACO</span></span>
      <p className="text-sm text-sub">같이하는 가치성장</p>
    </main>
  );
}
