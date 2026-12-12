'use client';

/**
 * 미션 탭 (2026-12-12 2차: "이번 주 뭐 올려요?"에 답하는 한 화면).
 * ① 이번 주 플랜 3개: 점검 빈칸·계절·잘된 주제로 코치가 짠다 (규칙 → AI week-plan 으로 다듬음). 상태 찍기 전/만듦/올림
 * ② 크리스마스 진행 한 줄 ③ 직접 만들기 5개 ④ 코치 도구 목록 (묻기·광고 문자·레디셋 코스·용어)
 * 이번 주 만든 것 목록은 결과 탭으로 옮겼다.
 */
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { CoachTools } from '@/components/coach/CoachTools';
import { SourceTag } from '@/components/coach/SourceTag';
import { BTN, Display, Panel, SectionTitle, Term } from '@/components/coach/ui';
import type { MissionKind, PlanItem } from '@/lib/connect/types';
import { planStatus, refreshPlan, startPlan, statusText, todayIndex, useWeekPlan } from '@/lib/coach/plan';
import { LEVEL2_OPTIONS, XMAS } from '@/lib/coach/seed';
import { canLevelUp, dDay, remaining, update, useCoach, useMounted } from '@/lib/coach/state';

const KIND_BADGE: Record<MissionKind, { label: string; cls: string }> = {
  reels: { label: '릴스', cls: 'bg-insta text-bg' },
  post: { label: '게시물', cls: 'bg-insta/15 text-insta' },
  news: { label: '소식', cls: 'bg-good-soft text-good' },
  event: { label: '행사', cls: 'bg-highlight text-ink' },
  fix: { label: '정보', cls: 'bg-accent-soft text-accent' },
};

const MAKE: { href: string; kind: MissionKind; label: string }[] = [
  { href: '/mission/reels', kind: 'reels', label: '릴스' },
  { href: '/mission/post', kind: 'post', label: '게시물' },
  { href: '/mission/news', kind: 'news', label: '소식' },
  { href: '/mission/event', kind: 'event', label: '행사' },
  { href: '/mission/fix', kind: 'fix', label: '정보 채우기' },
];

const DAYS = ['월', '화', '수', '목', '금', '토', '일'];

export default function MissionPage() {
  const s = useCoach();
  const mounted = useMounted();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const plan = useWeekPlan(s, mounted);
  const level2 = canLevelUp(s);

  if (!mounted) return <main className="pt-5"><div className="h-60 animate-pulse rounded-card bg-bg" /></main>;
  const ti = todayIndex(s);
  const d = dDay(s, XMAS.deadline);
  const statuses = plan.items.map((it) => planStatus(s, it, plan.gaps));
  const doneN = statuses.filter((x) => x === 'posted').length;

  const start = (it: PlanItem) => router.push(startPlan(it));
  const again = async () => {
    setBusy(true);
    await refreshPlan(s, plan.gaps);
    setBusy(false);
  };

  return (
    <main className="flex flex-col gap-3 pt-5">
      <header>
        <p className="text-[15px] text-body">미션 · 이번 주 할 일</p>
        <Display className="mt-1.5 text-[26px]">이번 주는 이 3개만<br />하면 돼요</Display>
      </header>

      {s.weekOffset >= 4 && level2 && <Level2 />}

      <Panel className="coach-rise p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[15px] font-bold">이번 주 플랜 <span className="text-accent">{doneN}/{plan.items.length}</span></p>
          {plan.source !== 'rule' ? <SourceTag source={plan.source} /> : <span className="text-[11px] text-sub">코치가 짜는 중…</span>}
        </div>
        <p className="mt-0.5 text-[12px] text-sub">{s.place || s.insta ? `점검 빈칸 ${plan.gaps.length}개${s.worked && !s.worked.example ? `와 잘된 주제(${s.worked.topic})` : ''}를 보고 짰어요` : '점검을 하면 우리 가게에 맞게 다시 짜요'}</p>
        <ol className="mt-3 flex flex-col gap-2">
          {plan.items.map((it, i) => {
            const st = statuses[i];
            const b = KIND_BADGE[it.kind] ?? KIND_BADGE.fix;
            const today = DAYS.indexOf(it.day) === ti;
            return (
              <li key={it.id}>
                <button type="button" onClick={() => start(it)}
                  className={`flex w-full items-center gap-3 rounded-[14px] border-[1.5px] p-3 text-left transition active:scale-[.99] ${st === 'posted' ? 'border-line bg-soft' : today || (i === 0 && st === 'todo') ? 'border-accent bg-accent-soft' : 'border-line bg-bg'}`}>
                  <span className={`flex size-10 shrink-0 flex-col items-center justify-center rounded-full text-[13px] font-bold ${st === 'posted' ? 'bg-good text-bg' : today ? 'bg-accent text-bg' : 'bg-soft text-ink'}`}>
                    {st === 'posted' ? '✓' : it.day}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5">
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${b.cls}`}>{b.label}</span>
                      {it.id === 'xmas' && d > 0 && <span className="text-[11px] font-bold text-accent">마감 D-{d}</span>}
                      <span className={`text-[11px] font-bold ${st === 'posted' ? 'text-good' : st === 'made' ? 'text-accent' : 'text-sub'}`}>{statusText(it, st)}</span>
                    </span>
                    <span className={`mt-0.5 block text-[15px] leading-snug font-bold ${st === 'posted' ? 'text-sub' : ''}`}>{it.title}</span>
                    <span className="block truncate text-[12px] text-body">{it.why}</span>
                  </span>
                  <span className="shrink-0 text-[13px] font-bold text-accent">{st === 'todo' ? '시작' : '보기'} ›</span>
                </button>
              </li>
            );
          })}
        </ol>
        <button type="button" disabled={busy} onClick={() => void again()} className="mt-1 min-h-10 w-full text-[13px] font-semibold text-sub">{busy ? '다시 짜는 중…' : '플랜 다시 짜기'}</button>
      </Panel>

      {s.mission.accepted && s.weekOffset < 4 && (
        <Link href={s.mission.done ? '/mission/xmas#race' : '/mission/xmas'} className="coach-rise flex items-center gap-3 rounded-card bg-warm px-4 py-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-ink text-[12px] font-black text-highlight">QR</span>
          <span className="min-w-0 flex-1 truncate text-[14px]"><b>크리스마스 예약 {s.qr.length}건</b> · 남은 {remaining(s)}개 · <Term t="한정 수량" /></span>
          <span className="text-sub">›</span>
        </Link>
      )}

      <SectionTitle right={<span className="text-[12px] text-sub">플랜 밖에서 더 만들기</span>}>직접 만들기</SectionTitle>
      <div className="coach-rise grid grid-cols-5 gap-1.5">
        {MAKE.map((m) => (
          <Link key={m.href} href={m.href} className="flex flex-col items-center gap-1.5 rounded-[14px] bg-bg px-1 py-3 transition active:scale-[.97]">
            <span className={`flex size-9 items-center justify-center rounded-full text-[11px] font-black ${KIND_BADGE[m.kind].cls}`}>{m.label.slice(0, 2)}</span>
            <span className="text-center text-[12px] leading-tight font-semibold">{m.label}</span>
          </Link>
        ))}
      </div>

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
