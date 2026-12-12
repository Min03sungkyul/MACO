'use client';

/**
 * 홈 탭 (2026-12-12 개편, 가운데 탭): 이번 주 4칸(점검 · 미션 · 실행 · 리포트)과 날짜,
 * 지금 할 일 하나, 손님 데이터 한눈에(QR 참여 · 예약 수량 · 올린 콘텐츠 · 인스타 팔로워), 마감 기록.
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
import { judge, summary } from '@/lib/coach/checkRules';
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

  if (!mounted || !s.onboarded) return <Splash />;

  const today = demoToday(s);
  const monday = weekStart(today);
  const sunday = addDays(monday, 6);
  const week = contentsInWeek(s);
  const sum = summary(judge(s.place, s.capture));
  const brief = storeBrief(s);
  const runDay = [...week].sort((a, b) => b.day.localeCompare(a.day))[0]?.day ?? (s.mission.done ? s.doneDay : undefined);
  const steps = [
    { label: '점검', done: !!s.place && !!s.capture, partial: !!s.place, date: s.checkDay, todo: s.place ? '캡처 올리기' : '가게 고르기', href: s.place ? '/check#capture' : '/check#pick' },
    { label: '미션', done: !!s.missionDay || s.mission.accepted, date: s.missionDay, todo: '코치 추천 보기', href: '/mission' },
    { label: '실행', done: week.length > 0 || s.mission.done, date: runDay, todo: '하나 올리기', href: '/mission/reels' },
    { label: '리포트', done: s.reportSeen === monday, ready: week.length > 0 || s.mission.done, date: s.reportSeen === monday ? today : undefined, todo: `${dateLabel(sunday).slice(0, -3)} 도착`, href: '/result' },
  ];
  const doneCount = steps.filter((x) => x.done).length;

  // 지금 할 일 하나
  const next = !s.place
    ? { t: '지도에서 우리 가게를 골라요', sub: '이름·주소·전화가 자동으로 채워지고 기본 6칸을 판정해요', cta: '점검 시작', href: '/check#pick' }
    : !s.capture
      ? { t: '플레이스 캡처 1장을 올려요', sub: '가격표·영업시간·사진·리뷰·소식 등 10칸을 AI가 판정해요', cta: '캡처 올리기', href: '/check#capture' }
      : !s.missionDay && !s.mission.accepted
        ? { t: `빈칸 ${sum.gaps.length}개를 채울 미션을 골라요`, sub: '코치가 이번 주 미션 3개를 골라 뒀어요', cta: '미션 보기', href: '/mission' }
        : s.mission.accepted && !s.mission.done && s.weekOffset < 4
          ? { t: '크리스마스 사전예약을 이어서 해요', sub: `소식 → POP → 실행 완료 · 마감 ${XMAS.deadlineLabel}`, cta: '이어서 하기', href: '/mission/xmas' }
          : week.length === 0
            ? { t: '이번 주 콘텐츠 하나를 올려요', sub: '영상만 넣으면 릴스 편집·캡션은 코치가 해요', cta: '릴스 만들기', href: '/mission/reels' }
            : s.reportSeen !== monday
              ? { t: '이번 주 결과를 확인해요', sub: `올린 콘텐츠 ${week.length}건 · QR 예약 ${s.qr.length}건`, cta: '결과 보기', href: '/result' }
              : { t: '오늘 마감 기록 30초', sub: '쌓이면 비는 요일·시간을 알려 드려요', cta: '기록하기', href: '/close' };

  const by = qrByChannel(s.qr);
  const qty = s.qr.reduce((n, e) => n + e.qty, 0);
  const followers = growthSeries(s, 'followers', recentWeeks(s, 2));
  const fl = lastChange(followers.values);
  const igConnected = !!keys.igToken || ig?.source === 'api';
  const kinds = { reels: 0, post: 0, news: 0, event: 0 };
  week.forEach((c) => (kinds[c.kind] += 1));

  return (
    <main className="flex flex-col gap-3 pt-5">
      <header className="flex items-start justify-between">
        <div className="min-w-0">
          <p className="truncate text-[15px] text-body">{brief.name} 사장님 · {weekLabel(today)}</p>
          <Display className="mt-1 text-[25px]">이번 주 할 일<br />{doneCount}/4 했어요</Display>
        </div>
        <div className="flex items-center gap-1">
          <Link href="/result#month" className="rounded-full bg-highlight px-3 py-1 text-[13px] font-bold text-ink">{canLevelUp(s) ? '2단계' : '1단계'}</Link>
          <button type="button" aria-label="시연 도구" onClick={() => setDemo(true)} className="-mr-2 flex size-8 items-center justify-center text-lg text-sub">⋯</button>
        </div>
      </header>

      {/* 이번 주 4칸 */}
      <nav aria-label="이번 주 진행" className="coach-rise grid grid-cols-4 gap-1.5">
        {steps.map((x, i) => (
          <Link key={x.label} href={x.href} className={`flex flex-col items-center gap-1 rounded-[16px] px-1 py-3 text-center ${x.done ? 'bg-bg' : i === doneCount ? 'bg-bg ring-2 ring-accent' : 'bg-bg/60'}`}>
            <span className={`flex size-8 items-center justify-center rounded-full text-[14px] font-bold ${x.done ? 'bg-accent text-bg' : 'partial' in x && x.partial ? 'bg-accent-soft text-accent' : 'ready' in x && x.ready ? 'bg-highlight text-ink' : 'bg-soft text-sub'}`}>{x.done ? '✓' : i + 1}</span>
            <span className={`text-[14px] font-bold ${x.done ? 'text-ink' : 'text-body'}`}>{x.label}</span>
            <span className="text-[11px] leading-tight text-sub">{x.done && x.date ? dateLabel(x.date) : 'ready' in x && x.ready && !x.done ? '도착' : x.todo}</span>
          </Link>
        ))}
      </nav>

      {/* 지금 할 일 */}
      <Link href={next.href} className="coach-rise block">
        <Panel tone="accent">
          <p className="text-[13px] font-bold opacity-80">지금 할 일</p>
          <p className="mt-1 text-[19px] leading-snug font-bold">{next.t}</p>
          <p className="mt-1 text-[13px] leading-snug opacity-85">{next.sub}</p>
          <span className="mt-3 inline-flex rounded-full bg-bg px-3.5 py-1.5 text-[14px] font-bold text-accent">{next.cta} ›</span>
        </Panel>
      </Link>

      {/* 손님 데이터 한눈에 */}
      <div className="flex items-end justify-between px-1 pt-1">
        <h2 className="text-[15px] font-bold">손님 데이터 한눈에</h2>
        <Link href="/result" className="text-[12px] font-bold text-accent">결과 ›</Link>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Tile label="QR 참여" value={`${s.qr.length}건`} href="/mission/xmas#race" ex={s.qr.some((e) => e.example)}>
          <div className="mt-2 flex h-2 overflow-hidden rounded-full bg-soft">
            {(['pop', 'naver', 'insta'] as Channel[]).map((c) => <span key={c} className={CH_BG[c]} style={{ width: `${s.qr.length ? (by[c] / s.qr.length) * 100 : 0}%` }} />)}
          </div>
          <p className="mt-1 text-[11px] text-sub">매장 {by.pop} · 네이버 {by.naver} · 인스타 {by.insta}</p>
        </Tile>
        <Tile label="예약 수량" value={`${qty}개`} href="/mission/xmas#race" ex={s.qr.some((e) => e.example)}>
          <p className="mt-2 text-[11px] text-sub">한정 {XMAS.limit}개 중 남은 {remaining(s)}개</p>
        </Tile>
        <Tile label="이번 주 올린 콘텐츠" value={`${week.length}건`} href="/result" ex={week.some((c) => c.example)}>
          <p className="mt-2 text-[11px] text-sub">릴스 {kinds.reels} · 게시물 {kinds.post} · 소식 {kinds.news}</p>
        </Tile>
        <Tile label="인스타 팔로워" value={fl.last != null ? fl.last.toLocaleString() : '-'} href={igConnected ? '/result#month' : '/settings'} tag={<SourceTag source={followers.src === 'api' ? 'api' : followers.src === 'input' ? 'input' : 'example'} />}>
          <p className="mt-2 text-[11px] text-sub">{!igConnected ? '설정에서 연결하면 자동으로 세요' : fl.pct != null ? `지난주보다 ${fl.pct >= 0 ? '+' : ''}${fl.pct}%` : '다음 주부터 변화가 보여요'}</p>
        </Tile>
      </div>

      {/* 마감 기록 */}
      <Link href="/close" className="coach-rise block">
        <Panel className="flex items-center gap-3 py-4">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-[12px] bg-ink text-xl" aria-hidden>🌙</span>
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-bold">오늘 30초 마감 기록</p>
            <p className="text-[12px] text-sub">{s.closeLogs.length ? `${s.closeLogs.length}일 기록됨 · ${s.profile.lastOrder} 라스트오더` : '선택이에요. 쌓이면 매출 주기를 알려 드려요'}</p>
          </div>
          <span className="text-sub">›</span>
        </Panel>
      </Link>

      {s.weekOffset >= 4 && (
        <Link href="/result#month" className="coach-rise block">
          <Panel tone="deep" className="flex items-center gap-3 py-4">
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] font-bold text-highlight">한 달 리포트 도착</span>
              <span className="block text-[15px] font-bold">실행률·성장 추이·늘어난 이익</span>
            </span>
            <span className="rounded-full bg-bg px-3 py-1.5 text-[13px] font-bold text-ink">열기 ›</span>
          </Panel>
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
