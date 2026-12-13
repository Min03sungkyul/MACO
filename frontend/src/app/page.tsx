'use client';

/**
 * 홈 탭 (2026-12-12 5차: 한 화면에 "오늘 뭐 해요?"만).
 * 2026-12-13 리뉴얼 시안 B: ① 파란 배너(오늘 할 일 n개 · 약 m분, 이번 주 진행, 첫 할 일 시작)
 * ② 점검·미션·결과 숫자 3칸 ③ 밑줄 탭 [추천 | 오늘 미션 | 다음] (추천 = AI 할 일 추천 + 점검 빈칸, 동그라미 체크).
 * 처음 온 사장님은 처음 만나기(/start)로 보낸다.
 */
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { isSignedIn } from '@/lib/coach/signin';
import { MarketingCalendar } from '@/components/coach/MarketingCalendar';
import { DemoSheet } from '@/components/coach/DemoSheet';
import { Icon, IconBadge, Pic, type BadgeTone, type IconName } from '@/components/coach/glyphs';
import { MacoLogo } from '@/components/coach/MacoLogo';
import { BTN, LineTabs, ListRow, Panel, Stat } from '@/components/coach/ui';
import { instaMe, serverStatus } from '@/lib/connect/client';
import { useKeys } from '@/lib/connect/keys';
import { splitWeek, startPlan, statusText, streakWeeks, todayDay, todayTodos, useWeekPlan, type Todo } from '@/lib/coach/plan';
import { SKILL_LABEL, skillOf, TASK_MIN } from '@/lib/coach/planRules';
import { checkScore } from '@/lib/coach/score';
import { XMAS } from '@/lib/coach/seed';
import { canLevelUp, contentsInWeek, demoToday, isDemoStore, setMetric, setSelfFixed, storeBrief, useCoach, useMounted, weekStart } from '@/lib/coach/state';

/** 미션 종류별 걸리는 시간 (분, 가정값): 릴스 = 찍기+만들기+올리기, 게시물 = 만들기+올리기 */
const MISSION_MIN: Record<'reels' | 'post' | 'news' | 'event' | 'fix', number> = { reels: TASK_MIN.shoot + TASK_MIN.make + TASK_MIN.post, post: TASK_MIN.make + TASK_MIN.post, news: TASK_MIN.news, event: TASK_MIN.event, fix: TASK_MIN.fix };
const TAB_HINT = {
  today: '이번 주 미션 중 오늘 할 것이에요. 끝내면 이번 주 미션 완료에 들어가요.',
  rec: '점검에서 찾은 2~3분짜리 빈칸이에요. 미션과 따로, 틈날 때 채워요.',
  next: '이번 주 남은 미션이에요. 그날 해도 되고 미리 해도 돼요.',
} as const;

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
  const [weekTab, setWeekTab] = useState<'rec' | 'today' | 'next'>('today');

  useEffect(() => {
    // 처음 온 사장님은 처음 만나기로, 기록이 있어도 이번에 앱을 새로 열었으면 로그인부터
    if (mounted && (!s.onboarded || !isSignedIn())) router.replace('/start');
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
  const wk = splitWeek(s, plan);
  // 오늘 할 일 = 오늘 미션 하나(오늘 요일 것, 없으면 남은 것 중 가장 이른 것) + 2~3분짜리 빈칸 고치기.
  // 지난 요일 미션을 한꺼번에 '밀린 것'으로 쌓지 않는다 (하루 10분 약속, 시연 12/13: 일요일에 플랜을 받으면 3개가 다 밀린 것이 됨)
  const openMissions = [...wk.today, ...wk.next].filter(({ st }) => st !== 'posted');
  const ofToday = openMissions.filter(({ it }) => it.day === todayDay(s));
  const todayMissions = ofToday.length ? ofToday : openMissions.slice(0, 1);
  const laterMissions = openMissions.filter((r) => !todayMissions.includes(r));
  // 아직 캡처·인스타 점검 전이면 점검부터 (빈칸을 알아야 미션이 우리 가게에 맞는다)
  const needCheck = !s.capture && !s.insta;
  const todoN = todayMissions.length + left.length;
  const leftMin = todayMissions.reduce((n, { it }) => n + MISSION_MIN[it.kind], 0) + left.reduce((n, t) => n + t.minutes, 0);
  const dayName = todayDay(s);
  const shown = weekTab === 'next' ? laterMissions : todayMissions;
  const streak = streakWeeks(s);
  const qty = s.qr.reduce((n, e) => n + e.qty, 0);

  // 오늘 할 일을 끝낸 뒤 다음 단계: 이번 주 남은 미션 → 없으면 결과 보기
  const nextUp = openMissions[0];
  const weekLeft = wk.total - wk.done;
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

      {/* 이번 주 진행 (파란 배너, 시안 B) */}
      <Panel tone="accent" className="coach-rise relative overflow-hidden p-5">
        <span aria-hidden className="absolute -top-12 -right-12 size-36 rounded-full bg-bg/10" />
        <p className="relative text-caption font-bold opacity-85">이번 주 진행</p>
        <h1 className="relative mt-1.5 text-title font-extrabold">
          {needCheck ? <>먼저 우리 가게를<br /><span className="text-highlight">점검</span>해요</>
            : todoN > 0 ? <>오늘 할 일 {todoN}개,<br /><span className="text-highlight">약 {leftMin}분</span>이면 끝나요</>
            : weekLeft > 0 ? <>오늘 할 일은 끝!<br />이번 주 미션 <span className="text-highlight">{weekLeft}개</span> 남았어요</>
            : wk.total > 0 ? <>이번 주 미션을<br /><span className="text-highlight">다 했어요</span></>
            : <>오늘 할 일을<br /><span className="text-highlight">다 했어요</span></>}
        </h1>
        {needCheck ? (
          <p className="relative mt-1.5 text-[13px] opacity-85">플레이스 화면 캡처 한 장이면 돼요 (약 {TASK_MIN.check}분). 빈칸을 알아야 이번 주 미션을 우리 가게에 맞게 짜요.</p>
        ) : todoN > 0 ? (
          <p className="relative mt-1.5 text-[13px] opacity-85">
            {[todayMissions.length && `미션 ${todayMissions.length}개`, left.length && `빈칸 고치기 ${left.length}개`].filter(Boolean).join(' + ')}
          </p>
        ) : (
          <p className="relative mt-1.5 text-[13px] opacity-85">
            {weekLeft > 0 ? <>다음 미션은 <b>{nextUp?.it.title ?? '미션 탭에서 확인'}</b>{nextUp ? `(${nextUp.it.day}요일)` : ''}. 그날 해도 되고 지금 미리 해도 돼요.</> : wk.total > 0 ? '결과 탭에서 이번 주 손님 반응을 확인해요.' : '미션 탭에서 이번 주 플랜을 받으면 할 일이 생겨요.'}
          </p>
        )}
        <div className="relative mt-4">
          <div className="flex items-center justify-between text-caption font-semibold"><span className="opacity-85">이번 주 미션</span><span><b>{wk.done}</b><span className="opacity-70">/{wk.total} 완료</span></span></div>
          <span className="mt-1.5 block h-2 overflow-hidden rounded-full bg-bg/25">
            <span className="block h-full rounded-full bg-bg transition-[width] duration-700" style={{ width: `${wk.total ? Math.max(4, (wk.done / wk.total) * 100) : 0}%` }} />
          </span>
        </div>
        {needCheck
          ? <Link href="/check#capture" className="relative mt-5 flex min-h-13 w-full items-center justify-center rounded-button bg-bg text-[16px] font-bold text-accent transition active:scale-[.98]">점검 시작하기</Link>
          : todoN > 0
          ? <button type="button" onClick={() => (todayMissions[0] ? router.push(startPlan(todayMissions[0].it)) : open(left[0]))} className="relative mt-5 flex min-h-13 w-full items-center justify-center rounded-button bg-bg text-[16px] font-bold text-accent transition active:scale-[.98]">첫 번째 할 일 시작하기</button>
          : nextUp
            ? <button type="button" onClick={() => router.push(startPlan(nextUp.it))} className="relative mt-5 flex min-h-13 w-full items-center justify-center rounded-button bg-bg px-4 text-[16px] font-bold text-accent transition active:scale-[.98]">다음 미션 미리 하기 →</button>
            : <Link href={wk.total > 0 ? '/result' : '/mission'} className="relative mt-5 flex min-h-13 w-full items-center justify-center rounded-button bg-bg text-[16px] font-bold text-accent transition active:scale-[.98]">{wk.total > 0 ? '이번 주 결과 보기' : '이번 주 플랜 받기'}</Link>}
      </Panel>

      {/* 점검 · 미션 · 결과 숫자 3칸 */}
      <div className="coach-rise grid grid-cols-3 gap-2">
        <Tile href="/check" icon="check" tone="accent" label="점검" value={sc.started ? `${sc.total}` : '-'} unit={sc.started ? '점' : ''} sub={sc.started ? `고칠 것 ${sc.all.gaps.length}개` : '가게 고르기'} />
        <Tile href="/mission" icon="mission" tone="highlight" label="미션" value={`${wk.done}/${wk.total}`} sub={`${lvl} · 이번 주`} />
        <Tile href="/result" icon="result" tone="good" label="결과" value={`${week.length}`} unit="건" sub="이번 주 올림" />
      </div>

      {/* 할 일 목록: [오늘 미션 | 빈칸 고치기 | 다음 미션] */}
      <Panel className="coach-rise px-4 pt-2 pb-2">
        <LineTabs items={[
          { id: 'today', label: `오늘 미션 ${todayMissions.length}` },
          { id: 'rec', label: `빈칸 고치기 ${left.length}` },
          { id: 'next', label: `남은 미션 ${laterMissions.length}` },
        ]} value={weekTab} onChange={setWeekTab} />
        <p className="pt-2 text-[12px] text-sub">{TAB_HINT[weekTab]}</p>
        {weekTab === 'rec' ? (
          todos.length === 0 ? (
            <p className="py-6 text-center text-[14px] text-sub">점검 빈칸을 다 채웠어요.<br />AI 코치에게 이번 달 할 일을 물어보세요.</p>
          ) : (
            <ul className="flex flex-col">
              {todos.map((t) => (
                <li key={t.id} className="flex items-center gap-3 border-b border-line last:border-0">
                  <button type="button" aria-label={t.done ? `${t.title} 되돌리기` : `${t.title} 했어요`} aria-pressed={t.done} disabled={!t.gap}
                    onClick={() => t.gap && setSelfFixed(t.id, !t.done)}
                    className={`flex size-11 shrink-0 items-center justify-center rounded-full transition disabled:opacity-40`}>
                    <span className={`flex size-7 items-center justify-center rounded-full ${t.done ? 'bg-accent text-bg' : 'border-2 border-line'}`}>{t.done && <Icon name="done" className="size-4" strokeWidth={3} />}</span>
                  </button>
                  <ListRow className="-ml-2 min-w-0 flex-1" chevron={false} onClick={() => open(t)}
                    title={<span className={`block truncate ${t.done ? 'text-sub line-through' : ''}`}>{t.title}</span>}
                    sub={<span className="flex items-center gap-1">
                      {t.coach && <span className="shrink-0 font-bold text-accent">AI 할 일 추천 ·</span>}
                      <span className="truncate">{t.coach ? `약 ${t.minutes}분` : `${t.where} · ${t.minutes}분`}</span>
                    </span>}
                    right={<span className={BTN.pill}>{t.done ? '완료' : '하기'}</span>} />
                </li>
              ))}
            </ul>
          )
        ) : shown.length === 0 ? (
          <p className="py-6 text-center text-[14px] text-sub">{weekTab === 'today' ? (wk.total ? '오늘 할 미션은 없어요. 다음 미션을 미리 해도 돼요.' : '아직 이번 주 플랜이 없어요. 미션 탭에서 받아요.') : '이번 주 남은 미션이 없어요.'}</p>
        ) : (
          <ul className="flex flex-col">
            {shown.map(({ it, st }) => {
              const xmas = it.id === 'xmas' && s.qr.length > 0;
              const pic = it.id === 'xmas' ? 'cake' : (it.kind as 'reels' | 'post' | 'news' | 'event' | 'fix');
              const posted = st === 'posted';
              return (
                <li key={it.id} className="border-b border-line last:border-0">
                  <ListRow chevron={false} onClick={() => router.push(startPlan(it))}
                    icon={<Pic name={posted ? 'done' : pic} className="size-10 shrink-0" />}
                    title={<span className={`block truncate ${posted ? 'text-sub line-through' : ''}`}>{it.title}</span>}
                    sub={`${it.day}요일${it.day !== dayName && weekTab === 'today' ? ' 미션 · 오늘 해도 돼요' : ''}`}
                    right={<span className={posted ? BTN.pill.replace('text-ink', 'text-good') : BTN.pill}>{xmas ? `예약 ${qty}/${XMAS.limit}` : posted ? '완료' : weekTab === 'today' ? '하기' : statusText(it, st)}</span>} />
                </li>
              );
            })}
          </ul>
        )}
      </Panel>

      {s.weekOffset >= 4 && (
        <Link href="/result#month" className="coach-rise flex items-center gap-3 rounded-card bg-deep px-4 py-3 text-bg">
          <Icon name="gift" className="size-6 shrink-0 text-highlight" />
          <span className="min-w-0 flex-1 text-[14px]"><b className="text-highlight">한 달 성적표 도착</b> · 실행률·매출</span>
          <span className="rounded-full bg-bg px-3 py-1 text-[13px] font-bold text-ink">열기</span>
        </Link>
      )}

      {/* 한 달 달력: 공휴일·마케팅 대목 + 우리 가게 실행 기록 (결과 탭에서 옮겨 옴) */}
      <MarketingCalendar s={s} />

      <DemoSheet open={demo} onClose={() => setDemo(false)} />
    </main>
  );
}

function Tile({ href, icon, tone, label, value, unit, sub }: { href: string; icon: IconName; tone: BadgeTone; label: string; value: string; unit?: string; sub: string }) {
  return (
    <Link href={href} className="flex flex-col rounded-card bg-bg p-3.5 shadow-card transition active:scale-[.97]">
      <Stat icon={<IconBadge name={icon} tone={tone} size="sm" />} label={label} value={value} unit={unit} />
      <span className="mt-1.5 truncate text-micro font-semibold text-sub">{sub}</span>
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
