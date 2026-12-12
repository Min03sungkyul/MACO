'use client';

/**
 * 홈 탭 (2026-12-12 5차: 한 화면에 "오늘 뭐 해요?"만).
 * ① 추천(파란 카드): AI 할 일 추천(코치 대화에서 추가) + 점검 빈칸, 최대 3개, 동그라미 체크
 * ② 점검·미션·결과 타일 ③ 이번 주 할 일 [오늘 할 일 | 다음 할 일] 탭 (요일이 지나면 저절로 넘어감).
 * 처음 온 사장님은 처음 만나기(/start)로 보낸다.
 */
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { DemoSheet } from '@/components/coach/DemoSheet';
import { Icon, IconBadge, Pic, type BadgeTone, type IconName } from '@/components/coach/glyphs';
import { MacoLogo } from '@/components/coach/MacoLogo';
import { Panel, Segmented } from '@/components/coach/ui';
import { instaMe, serverStatus } from '@/lib/connect/client';
import { useKeys } from '@/lib/connect/keys';
import { splitWeek, startPlan, statusText, streakWeeks, todayDay, todayTodos, useWeekPlan, type Todo } from '@/lib/coach/plan';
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
  const [weekTab, setWeekTab] = useState<'today' | 'next'>('today');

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

  const todos = todayTodos(s);
  const left = todos.filter((t) => !t.done);
  const leftMin = left.reduce((n, t) => n + t.minutes, 0);
  const wk = splitWeek(s, plan);
  const dayName = todayDay(s);
  const shown = weekTab === 'today' ? wk.today : wk.next;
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
          {isDemoStore(s) ? <Pic name="cafe" className="size-11" /> : <Icon name="store" className="size-6 text-accent" />}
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

      {/* 추천 (파란 카드): AI 할 일 추천 + 점검 빈칸 */}
      <Panel tone="accent" className="coach-rise relative overflow-hidden p-4">
        <span aria-hidden className="absolute -top-10 -right-10 size-32 rounded-full bg-bg/10" />
        <div className="relative flex items-center gap-2">
          <h1 className="text-[18px] font-bold">추천</h1>
          <span className="rounded-full bg-bg/20 px-2.5 py-0.5 text-[12px] font-bold">{left.length > 0 ? `${left.length}개 · 약 ${leftMin}분` : '다 했어요'}</span>
          <Link href="/check" className="ml-auto flex items-center text-[13px] font-semibold opacity-85">점검표<Icon name="chevron" className="size-4" /></Link>
        </div>
        {todos.length === 0 ? (
          <p className="relative mt-3 text-[14px] opacity-90">점검 빈칸을 다 채웠어요. AI 코치에게 이번 달 할 일을 물어보세요.</p>
        ) : (
          <ul className="relative mt-2 flex flex-col">
            {todos.map((t) => (
              <li key={t.id} className="flex items-center gap-3 border-b border-bg/20 py-2.5 last:border-0 last:pb-0">
                <button type="button" aria-label={t.done ? `${t.title} 되돌리기` : `${t.title} 했어요`} aria-pressed={t.done} disabled={!t.gap}
                  onClick={() => t.gap && setSelfFixed(t.id, !t.done)}
                  className={`flex size-7 shrink-0 items-center justify-center rounded-full border-2 transition ${t.done ? 'border-bg bg-bg text-accent' : 'border-bg/70'}`}>
                  {t.done && <Icon name="done" className="size-4" strokeWidth={3} />}
                </button>
                <button type="button" onClick={() => open(t)} className="flex min-w-0 flex-1 items-center gap-2 text-left">
                  <span className="min-w-0 flex-1">
                    <span className={`block truncate text-[15px] font-bold ${t.done ? 'line-through opacity-60' : ''}`}>{t.title}</span>
                    <span className="mt-0.5 flex items-center gap-1 text-[12px] opacity-85">
                      {t.coach && <span className="shrink-0 whitespace-nowrap rounded-[6px] bg-bg px-1.5 font-bold text-accent">AI 할 일 추천</span>}
                      <span className="truncate">{t.coach ? `약 ${t.minutes}분` : `${t.where} · ${t.minutes}분`}</span>
                    </span>
                  </span>
                  <Icon name="chevron" className="size-5 shrink-0 opacity-70" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      {/* 점검 · 미션 · 결과 한눈에 */}
      <div className="coach-rise grid grid-cols-3 gap-2">
        <Tile href="/check" icon="check" tone="accent" label="점검" value={sc.started ? `${sc.total}` : '-'} unit={sc.started ? '점' : ''} sub={sc.started ? `고칠 것 ${sc.all.gaps.length}개` : '가게 고르기'} />
        <Tile href="/mission" icon="mission" tone="highlight" label="미션" value={`${wk.done}/${wk.total}`} sub={`${lvl} · 이번 주`} />
        <Tile href="/result" icon="result" tone="good" label="결과" value={`${week.length}`} unit="건" sub="이번 주 올림" />
      </div>

      {/* 오늘 할 일 / 이번 주 할 일 */}
      <Panel className="coach-rise p-4">
        <div className="flex items-center justify-between">
          <span className="text-[16px] font-bold">이번 주 할 일</span>
          <Link href="/mission" className="flex items-center text-[13px] font-bold text-sub"><span className="text-accent">{wk.done}</span>/{wk.total}<Icon name="chevron" className="size-4" /></Link>
        </div>
        <div className="mt-2.5"><Segmented items={[{ id: 'today', label: `오늘 할 일 · ${dayName}` }, { id: 'next', label: `다음 할 일 ${wk.next.length}` }]} value={weekTab} onChange={setWeekTab} /></div>
        {shown.length === 0 ? (
          <p className="py-5 text-center text-[14px] text-sub">{weekTab === 'today' ? '오늘 할 미션은 없어요. 다음 할 일을 미리 해도 돼요.' : '이번 주 남은 미션이 없어요.'}</p>
        ) : (
          <ol className="mt-1 flex flex-col">
            {shown.map(({ it, st }) => {
              const xmas = it.id === 'xmas' && s.qr.length > 0;
              const pic = it.id === 'xmas' ? 'cake' : (it.kind as 'reels' | 'post' | 'news' | 'event' | 'fix');
              return (
                <li key={it.id} className="border-b border-line last:border-0">
                  <button type="button" onClick={() => router.push(startPlan(it))} className="flex w-full items-center gap-3 py-2.5 text-left">
                    <Pic name={st === 'posted' ? 'done' : pic} className="size-9" />
                    <span className="min-w-0 flex-1">
                      <span className={`block truncate text-[15px] font-bold ${st === 'posted' ? 'text-sub line-through' : ''}`}>{it.title}</span>
                      <span className="block text-[12px] text-sub">{it.day}요일{it.day !== dayName && weekTab === 'today' ? ' · 밀린 것' : ''}</span>
                    </span>
                    <span className={`shrink-0 text-[12px] font-bold ${st === 'posted' ? 'text-good' : 'text-accent'}`}>
                      {xmas ? `예약 ${qty}/${XMAS.limit}` : st === 'posted' ? '완료' : weekTab === 'today' ? '시작' : statusText(it, st)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        )}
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
