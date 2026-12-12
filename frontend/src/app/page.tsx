'use client';

/**
 * 홈 탭 (2026-12-12 2차: "오늘 뭐 해요?"에 답하는 한 화면).
 * 오늘의 10분(이번 주 플랜에서 다음 할 일 하나 + 걸리는 시간) → 이번 주 4칸(점검 · 미션 · 실행 · 리포트)
 * → 숫자 2×2(QR·예약 또는 플랜, 인스타 팔로워, 이번 주 올린 것, 코치가 줄인 시간). 마감 기록은 결과 탭으로 옮겼다.
 * 처음 온 사장님은 처음 만나기(/start)로 보낸다.
 */
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { DemoSheet } from '@/components/coach/DemoSheet';
import { SourceTag } from '@/components/coach/SourceTag';
import { CH_BG, Display, Panel } from '@/components/coach/ui';
import { instaMe, serverStatus } from '@/lib/connect/client';
import { useKeys } from '@/lib/connect/keys';
import { markPosted, minutesText, planStatus, promiseLine, savedMinutes, startPlan, streakWeeks, todayTask, useWeekPlan } from '@/lib/coach/plan';
import { growthSeries, lastChange, recentWeeks } from '@/lib/coach/report';
import { XMAS, type Channel } from '@/lib/coach/seed';
import {
  addDays, canLevelUp, contentsInWeek, dateLabel, demoToday, qrByChannel, remaining, setMetric, storeBrief, useCoach, useMounted, weekStart,
} from '@/lib/coach/state';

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
  const [ig, setIg] = useState<{ n: number; source: 'api' | 'example' } | null>(null);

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
        setIg({ n: r.data.followers, source: 'api' });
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
  const sunday = addDays(monday, 6);
  const week = contentsInWeek(s);
  const brief = storeBrief(s);
  const runDay = [...week].sort((a, b) => b.day.localeCompare(a.day))[0]?.day ?? (s.mission.done ? s.doneDay : undefined);
  const checked = !!s.capture || !!s.insta;
  const steps = [
    { label: '점검', done: checked, partial: !!s.place, date: s.checkDay, todo: s.place ? '캡처 올리기' : '가게 고르기', href: s.place ? '/check#capture' : '/check#pick' },
    { label: '미션', done: !!s.missionDay || s.mission.accepted, date: s.missionDay, todo: '플랜 보기', href: '/mission' },
    { label: '실행', done: week.length > 0 || s.mission.done, date: runDay, todo: '하나 올리기', href: '/mission' },
    { label: '리포트', done: s.reportSeen === monday, ready: week.length > 0 || s.mission.done, date: s.reportSeen === monday ? today : undefined, todo: `${dateLabel(sunday).slice(0, -3)} 도착`, href: '/result' },
  ];

  const task = todayTask(s, plan);
  const go = () => {
    if (task.postId) {
      markPosted(task.postId);
      return;
    }
    if (task.item) router.push(startPlan(task.item));
    else if (task.href) router.push(task.href);
  };
  const planDone = plan.items.filter((it) => planStatus(s, it, plan.gaps) === 'posted').length;
  const streak = streakWeeks(s);
  const savedWeek = savedMinutes(s, monday);
  const savedAll = savedMinutes(s);

  const by = qrByChannel(s.qr);
  const qty = s.qr.reduce((n, e) => n + e.qty, 0);
  const followers = growthSeries(s, 'followers', recentWeeks(s, 2));
  const fl = lastChange(followers.values);
  const igConnected = !!keys.igToken || ig?.source === 'api';
  const kinds = { reels: 0, post: 0, news: 0, event: 0 };
  week.forEach((c) => (kinds[c.kind] += 1));
  const xmasOn = s.mission.accepted || s.qr.length > 0;

  return (
    <main className="flex flex-col gap-3 pt-5">
      <header className="flex items-start justify-between">
        <div className="min-w-0">
          <p className="truncate text-[15px] text-body">{brief.name} 사장님 · {weekLabel(today)}</p>
          <Display className="mt-1 text-[25px]">{task.done ? <>이번 주 할 일을<br />다 했어요</> : <>오늘은 {task.minutes}분이면<br />돼요</>}</Display>
        </div>
        <div className="flex items-center gap-1">
          <Link href="/result" className={`rounded-full px-3 py-1 text-[13px] font-bold ${streak ? 'bg-highlight text-ink' : 'bg-bg text-sub'}`}>{streak ? `연속 ${streak}주` : canLevelUp(s) ? '2단계' : '1주째'}</Link>
          <button type="button" aria-label="시연 도구" onClick={() => setDemo(true)} className="-mr-2 flex size-8 items-center justify-center text-lg text-sub">⋯</button>
        </div>
      </header>

      {/* 오늘의 10분 */}
      <Panel tone="accent" className="coach-rise">
        <div className="flex items-center justify-between">
          <p className="text-[13px] font-bold opacity-85">오늘의 10분{task.minutes ? ` · 약 ${task.minutes}분` : ''}</p>
          <span className="text-[12px] font-semibold opacity-80">플랜 {planDone}/{plan.items.length}</span>
        </div>
        <p className="mt-1 text-[19px] leading-snug font-bold">{task.title}</p>
        <p className="mt-1 text-[13px] leading-snug opacity-90">{task.sub}</p>
        <p className="mt-2 text-[12px] font-semibold opacity-80">“{promiseLine(s.profile.worry)}”</p>
        <button type="button" onClick={go} className="mt-3 inline-flex min-h-10 items-center rounded-full bg-bg px-4 text-[14px] font-bold text-accent">{task.cta} ›</button>
      </Panel>

      {/* 이번 주 4칸 */}
      <nav aria-label="이번 주 진행" className="coach-rise grid grid-cols-4 gap-1.5">
        {steps.map((x, i) => {
          const firstOpen = steps.findIndex((y) => !y.done);
          return (
            <Link key={x.label} href={x.href} className={`flex flex-col items-center gap-0.5 rounded-[14px] px-1 py-2.5 text-center ${x.done ? 'bg-bg' : i === firstOpen ? 'bg-bg ring-2 ring-accent' : 'bg-bg/60'}`}>
              <span className={`flex size-7 items-center justify-center rounded-full text-[13px] font-bold ${x.done ? 'bg-accent text-bg' : 'partial' in x && x.partial ? 'bg-accent-soft text-accent' : 'ready' in x && x.ready ? 'bg-highlight text-ink' : 'bg-soft text-sub'}`}>{x.done ? '✓' : i + 1}</span>
              <span className={`text-[13px] font-bold ${x.done ? 'text-ink' : 'text-body'}`}>{x.label}</span>
              <span className="text-[11px] leading-tight text-sub">{x.done && x.date ? dateLabel(x.date) : 'ready' in x && x.ready && !x.done ? '도착' : x.todo}</span>
            </Link>
          );
        })}
      </nav>

      {/* 숫자 2×2 */}
      <div className="grid grid-cols-2 gap-2">
        {xmasOn ? (
          <Tile label="QR 예약" value={`${s.qr.length}건 · ${qty}개`} href="/mission/xmas#race" ex={s.qr.some((e) => e.example)}>
            <div className="mt-2 flex h-1.5 overflow-hidden rounded-full bg-soft">
              {(['pop', 'naver', 'insta'] as Channel[]).map((c) => <span key={c} className={CH_BG[c]} style={{ width: `${s.qr.length ? (by[c] / s.qr.length) * 100 : 0}%` }} />)}
            </div>
            <p className="mt-1 text-[11px] text-sub">한정 {XMAS.limit}개 중 남은 {remaining(s)}개</p>
          </Tile>
        ) : (
          <Tile label="이번 주 플랜" value={`${planDone}/${plan.items.length}`} href="/mission">
            <p className="mt-2 text-[11px] text-sub">미션 탭에서 이어서 해요</p>
          </Tile>
        )}
        <Tile label="인스타 팔로워" value={fl.last != null ? fl.last.toLocaleString() : '-'} href={igConnected ? '/result#month' : '/settings'} tag={<SourceTag source={followers.src === 'api' ? 'api' : followers.src === 'input' ? 'input' : 'example'} />}>
          <p className="mt-2 text-[11px] text-sub">{!igConnected ? '설정에서 연결하면 자동으로 세요' : fl.pct != null ? `지난주보다 ${fl.pct >= 0 ? '+' : ''}${fl.pct}%` : '다음 주부터 변화가 보여요'}</p>
        </Tile>
        <Tile label="이번 주 올린 것" value={`${week.length}건`} href="/result" ex={week.some((c) => c.example)}>
          <p className="mt-2 text-[11px] text-sub">릴스 {kinds.reels} · 게시물 {kinds.post} · 소식 {kinds.news}</p>
        </Tile>
        <Tile label="코치가 줄인 시간" value={minutesText(savedWeek)} href="/result" tag={<span className="text-[11px] text-sub">예상</span>}>
          <p className="mt-2 text-[11px] text-sub">지금까지 {minutesText(savedAll)} (혼자 할 때 대비)</p>
        </Tile>
      </div>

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

function Tile({ label, value, href, ex, tag, children }: { label: string; value: string; href: string; ex?: boolean; tag?: ReactNode; children?: ReactNode }) {
  return (
    <Link href={href} className="coach-rise flex flex-col rounded-card bg-bg p-4">
      <span className="flex items-center justify-between gap-1">
        <span className="text-[12px] font-semibold text-sub">{label}</span>
        {tag ?? (ex ? <SourceTag source="example" /> : null)}
      </span>
      <span className="mt-1 font-display text-[28px] leading-none tabular-nums">{value}</span>
      {children}
    </Link>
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
