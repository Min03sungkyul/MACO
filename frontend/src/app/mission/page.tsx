'use client';

/**
 * 미션 탭 (2026-12-12 개편: 미션 + 코치).
 * ① 코치 추천: 점검 판정표의 빈칸과 계절을 보고 이번 주 미션 3개 (AI mission-pick, 키가 없으면 규칙)
 * ② 만들기: 인스타 릴스 자동 편집 · 사진 게시물 · 플레이스 소식 · 가게 행사 · 플레이스 정보 채우기
 * ③ 이번 주 만든 것 ④ 코치 도구 (코치에게 묻기 · 광고 문자 감별 · 레디셋 코스 · 용어 사전)
 */
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { CoachTools, KIND_HREF } from '@/components/coach/CoachTools';
import { SourceTag } from '@/components/coach/SourceTag';
import { BTN, Display, Panel, SectionTitle, Term } from '@/components/coach/ui';
import { runAiTask } from '@/lib/connect/client';
import type { MissionKind, MissionPick } from '@/lib/connect/types';
import { judge, summary } from '@/lib/coach/checkRules';
import { LEVEL2_OPTIONS, XMAS } from '@/lib/coach/seed';
import { canLevelUp, contentsInWeek, dDay, demoToday, remaining, storeBrief, update, useCoach, useMounted, weekStart } from '@/lib/coach/state';

const KIND_BADGE: Record<MissionKind, { label: string; cls: string }> = {
  reels: { label: '릴스', cls: 'bg-insta text-bg' },
  post: { label: '게시물', cls: 'bg-insta/15 text-insta' },
  news: { label: '소식', cls: 'bg-good-soft text-good' },
  event: { label: '행사', cls: 'bg-highlight text-ink' },
  fix: { label: '플레이스', cls: 'bg-accent-soft text-accent' },
};

const MAKE: { href: string; kind: MissionKind; title: string; sub: string }[] = [
  { href: '/mission/reels', kind: 'reels', title: '인스타 릴스', sub: '영상만 넣으면 자막·편집·캡션 자동' },
  { href: '/mission/post', kind: 'post', title: '인스타 게시물', sub: '사진 한 장에 문구 얹기' },
  { href: '/mission/news', kind: 'news', title: '플레이스 소식', sub: '주제만 고르면 글은 코치가' },
  { href: '/mission/event', kind: 'event', title: '가게 행사·이벤트', sub: '혜택·POP·공지 글 한 번에' },
  { href: '/mission/fix', kind: 'fix', title: '플레이스 정보 채우기', sub: '판정표 빈칸 고치는 곳 안내' },
];

const HOW_LABEL = { instagram: '인스타 게시', saved: '저장', shared: '올림', copied: '복사', planned: '기획' } as const;

export default function MissionPage() {
  const s = useCoach();
  const mounted = useMounted();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const rows = judge(s.place, s.capture);
  const gaps = summary(rows).gaps;
  const today = demoToday(s);
  const month = Number(today.slice(5, 7));
  const key = `${gaps.map((g) => g.id).join(',')}|${month}|${weekStart(today)}`;
  const level2 = canLevelUp(s);

  const refresh = async () => {
    setBusy(true);
    const r = await runAiTask('mission-pick', { gaps: gaps.map((g) => g.id), gapLabels: gaps.map((g) => `${g.label}(${g.value})`), month, store: storeBrief(s), done: (s.contents ?? []).slice(-5).map((c) => c.title) });
    update((st) => ({ ...st, picks: { list: r.data.picks.slice(0, 3), source: r.source, day: demoToday(st), key } }));
    setBusy(false);
  };

  // 빈칸·달·주가 바뀌면 다시 추천받는다
  useEffect(() => {
    if (!mounted || busy || s.picks?.key === key) return;
    const t = setTimeout(() => void refresh(), 0);
    return () => clearTimeout(t);
    // refresh 는 key 기준
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted, key]);

  const start = (p: MissionPick) => {
    update((st) => ({
      ...st,
      pickedId: p.id,
      missionDay: st.missionDay ?? demoToday(st),
      check: { ...st.check, seen: true },
      mission: p.id === 'xmas' ? { ...st.mission, accepted: true, restWeek: false } : st.mission,
    }));
    router.push(p.id === 'xmas' ? '/mission/xmas' : KIND_HREF[p.kind]);
  };

  if (!mounted) return <main className="pt-5"><div className="h-60 animate-pulse rounded-card bg-bg" /></main>;
  const week = contentsInWeek(s);
  const d = dDay(s, XMAS.deadline);

  return (
    <main className="flex flex-col gap-3 pt-5">
      <header>
        <p className="text-[15px] text-body">미션 · 이번 주 할 일</p>
        <Display className="mt-1.5 text-[26px]">코치가 고른<br />이번 주 미션이에요</Display>
      </header>

      {s.weekOffset >= 4 && level2 && <Level2 />}

      <Panel className="coach-rise">
        <div className="flex items-center justify-between">
          <p className="text-[17px] font-bold">코치 추천</p>
          {s.picks && <SourceTag source={s.picks.source} />}
        </div>
        <p className="mt-0.5 text-[12px] text-sub">{s.place ? `점검 빈칸 ${gaps.length}개와 ${month}월을 보고 골랐어요` : '점검 탭에서 가게를 고르면 우리 가게 빈칸으로 골라요'}</p>
        {!s.picks || busy ? <div className="mt-3 h-40 animate-pulse rounded-[12px] bg-soft" /> : (
          <ol className="mt-3 flex flex-col gap-2">
            {s.picks.list.map((p, i) => {
              const picked = s.pickedId === p.id || (p.id === 'xmas' && s.mission.accepted);
              const b = KIND_BADGE[p.kind] ?? KIND_BADGE.fix;
              return (
                <li key={p.id}>
                  <button type="button" onClick={() => start(p)} className={`flex w-full items-start gap-3 rounded-[16px] border-[1.5px] p-3.5 text-left transition active:scale-[.99] ${i === 0 ? 'border-accent bg-accent-soft' : 'border-line bg-bg'}`}>
                    <span className="mt-0.5 w-5 shrink-0 font-display text-[22px] leading-none text-accent">{i + 1}</span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5">
                        <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${b.cls}`}>{b.label}</span>
                        {p.id === 'xmas' && <span className="text-[11px] font-bold text-accent">{d > 0 ? `마감 D-${d}` : '마감'}</span>}
                        {picked && <span className="text-[11px] font-bold text-good">· 진행 중</span>}
                      </span>
                      <span className="mt-1 block text-[16px] font-bold">{p.title}</span>
                      <span className="mt-0.5 block text-[13px] leading-snug text-body">{p.why}</span>
                    </span>
                    <span className="mt-1 shrink-0 text-[13px] font-bold text-accent">{picked ? '이어서' : '시작'} ›</span>
                  </button>
                </li>
              );
            })}
          </ol>
        )}
        <button type="button" disabled={busy} onClick={() => void refresh()} className="mt-2 min-h-10 w-full text-[13px] font-semibold text-sub">{busy ? '고르는 중…' : '다시 추천받기'}</button>
      </Panel>

      {s.mission.accepted && s.weekOffset < 4 && (
        <Link href={s.mission.done ? '/mission/xmas#race' : '/mission/xmas'} className="coach-rise block">
          <Panel tone="warm" className="flex items-center gap-3 py-4">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-[12px] bg-ink text-[13px] font-black text-highlight">QR</span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-bold">크리스마스 사전예약 {s.mission.done ? '실행 중' : '준비 중'}</span>
              <span className="block text-[12px] text-sub">예약 {s.qr.length}건 · 남은 수량 {remaining(s)}개 · <Term t="한정 수량" /></span>
            </span>
            <span className="text-sub">›</span>
          </Panel>
        </Link>
      )}

      <SectionTitle right={<span className="text-[12px] text-sub">AI가 만들고 바로 올려요</span>}>만들기</SectionTitle>
      <div className="grid grid-cols-2 gap-2">
        {MAKE.map((m, i) => (
          <Link key={m.href} href={m.href} className={`coach-rise flex flex-col rounded-card bg-bg p-4 transition active:scale-[.98] ${i === 0 ? 'col-span-2 flex-row items-center gap-3' : ''}`}>
            <span className={`inline-flex w-fit rounded-full px-2 py-0.5 text-[11px] font-bold ${KIND_BADGE[m.kind].cls}`}>{KIND_BADGE[m.kind].label}</span>
            <span className={i === 0 ? 'min-w-0 flex-1' : 'mt-2'}>
              <span className="block text-[16px] font-bold">{m.title}</span>
              <span className="mt-0.5 block text-[12px] leading-snug text-sub">{m.sub}</span>
            </span>
            {i === 0 && <span className="text-[14px] font-bold text-accent">›</span>}
          </Link>
        ))}
      </div>

      <SectionTitle right={<Link href="/result" className="text-[12px] font-bold text-accent">결과에서 보기 ›</Link>}>이번 주 만든 것 {week.length}건</SectionTitle>
      <Panel className="coach-rise py-3">
        {week.length === 0 ? (
          <p className="py-2 text-center text-[14px] text-sub">아직 없어요. 위 만들기에서 하나 올려 보세요.</p>
        ) : (
          <ul className="divide-y divide-line">
            {week.slice(-4).reverse().map((c) => (
              <li key={c.id} className="flex items-center gap-2 py-2.5">
                <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${KIND_BADGE[c.kind === 'event' ? 'event' : c.kind].cls}`}>{KIND_BADGE[c.kind === 'event' ? 'event' : c.kind].label}</span>
                <span className="min-w-0 flex-1 truncate text-[14px] font-semibold">{c.title}</span>
                <span className="shrink-0 text-[12px] text-sub">{HOW_LABEL[c.how]}{c.example ? ' · 예시' : ''}</span>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <CoachTools />
    </main>
  );
}

function Level2() {
  const s = useCoach();
  const [pick, setPick] = useState<string | undefined>(s.level2Choice);
  const confirmed = !!s.level2Confirmed && !!s.level2Choice;
  const chosen = LEVEL2_OPTIONS.find((o) => o.id === s.level2Choice);
  return (
    <Panel className="coach-pop ring-2 ring-accent">
      <p className="text-[12px] font-bold text-accent">2단계 열림 · 핵심 조건 직접 고르기</p>
      <h3 className="mt-2 text-[18px] leading-snug font-bold">새해 첫 미션: 비는 시간을 채우는 <Term t="타임 오퍼" /></h3>
      <p className="mt-1 text-[14px] text-sub">매출 기록에서 평일 오후 2~5시가 비었어요 (예시). 혜택은 사장님이 골라 주세요.</p>
      {confirmed && chosen ? (
        <div className="coach-fade mt-3">
          <div className="rounded-[14px] border-[1.5px] border-accent bg-accent-soft p-3.5">
            <p className="text-[12px] font-bold text-accent">사장님이 고른 조건</p>
            <p className="mt-1 font-bold">{chosen.label}</p>
            <p className="mt-1 text-[13px] text-body">코치: {chosen.coach}</p>
          </div>
          <Link href="/mission/event" className={`${BTN.primary} mt-3 w-full`}>이 조건으로 행사 만들기</Link>
          <button type="button" onClick={() => update((st) => ({ ...st, level2Confirmed: false }))} className="mt-2 min-h-11 w-full text-[14px] font-semibold text-sub">다시 고르기</button>
        </div>
      ) : (
        <>
          <div className="mt-3 flex flex-col gap-2">
            {LEVEL2_OPTIONS.map((o) => (
              <button key={o.id} type="button" onClick={() => setPick(o.id)} aria-pressed={pick === o.id}
                className={`rounded-[14px] border-[1.5px] p-3.5 text-left transition ${pick === o.id ? 'border-accent bg-accent-soft' : 'border-line bg-bg'}`}>
                <p className="font-bold">{o.label}</p>
                {pick === o.id && <p className="coach-fade mt-1 text-[13px] text-body">코치: {o.coach}</p>}
              </button>
            ))}
          </div>
          <button type="button" disabled={!pick} onClick={() => update((st) => ({ ...st, level2Choice: pick, level2Confirmed: true }))} className={`${BTN.primary} mt-3 w-full`}>
            {pick ? '이걸로 시작할게요' : '조건을 하나 골라 주세요'}
          </button>
        </>
      )}
    </Panel>
  );
}
