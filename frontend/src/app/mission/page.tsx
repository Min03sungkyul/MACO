'use client';

/**
 * 미션 탭 (2026-12-12 3차: "이번 주 뭐 올려요?"에 답하는 한 화면).
 * ① 이번 주 플랜: 진단 수준(초급·중급·고급)·점검 빈칸·계절·잘된 주제로 코치가 짠다 (규칙 → AI week-plan 으로 다듬음)
 * ② 크리스마스 진행 한 줄 ③ 직접 만들기 (인스타·네이버 아이콘 카드, 코치가 자동으로 만든다)
 * 코치 도구(묻기·광고 문자·코스·용어)는 화면 오른쪽 아래 코치 버튼으로 옮겼다.
 */
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Bar, Icon, KIND_ICON, Pic, type IconName, type PicName } from '@/components/coach/glyphs';
import { BTN, Display, Panel, Term } from '@/components/coach/ui';
import type { MissionKind, PlanItem } from '@/lib/connect/types';
import { markPosted, planContents, planStatus, refreshPlan, startPlan, statusText, todayIndex, useWeekPlan } from '@/lib/coach/plan';
import { SKILL_LABEL, skillOf } from '@/lib/coach/planRules';
import { LEVEL2_OPTIONS, XMAS } from '@/lib/coach/seed';
import { canLevelUp, dDay, remaining, update, useCoach, useMounted } from '@/lib/coach/state';

const KIND_LABEL: Record<MissionKind, string> = { reels: '릴스', post: '게시물', news: '플레이스 소식', event: '행사', fix: '정보 채우기' };

/** 직접 만들기: 코치가 자동으로 만들어 주는 도구 */
const MAKE: { href: string; kind: MissionKind; label: string; sub: string; where: 'insta' | 'naver' | 'store' }[] = [
  { href: '/mission/reels', kind: 'reels', label: '릴스', sub: '찍기만 하면 자동 편집·자막', where: 'insta' },
  { href: '/mission/post', kind: 'post', label: '게시물', sub: '사진 한 장 → 글·해시태그', where: 'insta' },
  { href: '/mission/news', kind: 'news', label: '플레이스 소식', sub: '소식 글 자동 작성', where: 'naver' },
  { href: '/mission/event', kind: 'event', label: '행사', sub: '문구·QR 예약 자동', where: 'store' },
  { href: '/mission/fix', kind: 'fix', label: '정보 채우기', sub: '빈칸 고치는 순서', where: 'naver' },
];
const WHERE: Record<'insta' | 'naver' | 'store', { icon: IconName; cls: string; label: string }> = {
  insta: { icon: 'insta', cls: 'text-insta', label: '인스타' },
  naver: { icon: 'naver', cls: 'text-good', label: '네이버' },
  store: { icon: 'store', cls: 'text-ink', label: '매장' },
};

const DAYS = ['월', '화', '수', '목', '금', '토', '일'];

/** 플랜 항목 그림 (크리스마스는 케이크) */
const picOf = (it: { id: string; kind: MissionKind }): PicName => (it.id === 'xmas' ? 'cake' : it.kind);

export default function MissionPage() {
  const s = useCoach();
  const mounted = useMounted();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const plan = useWeekPlan(s, mounted);
  const level2 = canLevelUp(s);

  if (!mounted) return <main className="pt-5"><div className="h-60 animate-pulse rounded-card bg-bg shadow-card" /></main>;
  const ti = todayIndex(s);
  const d = dDay(s, XMAS.deadline);
  const statuses = plan.items.map((it) => planStatus(s, it, plan.gaps));
  // 만들고 휴대폰에 저장만 한 콘텐츠 (올렸어요를 누르면 완료)
  const saved = plan.items.map((it, i) => (statuses[i] === 'made' && it.kind !== 'event' ? planContents(s, it).find((c) => c.how === 'saved' || c.how === 'copied') : undefined));
  const doneN = statuses.filter((x) => x === 'posted').length;
  const skill = skillOf(s.profile.experience);

  const start = (it: PlanItem) => router.push(startPlan(it));
  const again = async () => {
    setBusy(true);
    await refreshPlan(s, plan.gaps);
    setBusy(false);
  };

  return (
    <main className="flex flex-col gap-3 pt-5">
      <header className="flex items-end justify-between gap-2">
        <div>
          <p className="text-[14px] font-bold text-accent">이번 주 미션</p>
          <Display className="mt-1 text-[26px]">이 <span className="text-accent">{plan.items.length}개</span>만<br />하면 돼요</Display>
        </div>
        <Link href="/settings" className="mb-1 flex shrink-0 items-center gap-1.5 rounded-full bg-bg px-3 py-1.5 text-[13px] font-bold">
          <span className="size-2 rounded-full bg-accent" />{SKILL_LABEL[skill]} 미션
        </Link>
      </header>

      {s.weekOffset >= 4 && level2 && <Level2 />}

      <Panel className="coach-rise p-4">
        <div className="flex items-center gap-3">
          <span className="min-w-0 flex-1"><Bar value={plan.items.length ? doneN / plan.items.length : 0} tone="good" /></span>
          <span className="shrink-0 text-[14px] font-bold tabular-nums"><span className="text-good">{doneN}</span>/{plan.items.length} 완료</span>
          {plan.source === 'claude' || plan.source === 'gemini' ? <span className="shrink-0 rounded-full bg-accent-soft px-2 py-0.5 text-micro font-bold text-accent">AI 코치</span> : plan.source === 'rule' ? <span className="shrink-0 text-micro text-sub">코치가 짜는 중…</span> : null}
        </div>
        <ol className="mt-2 flex flex-col">
          {plan.items.map((it, i) => {
            const st = statuses[i];
            const k = KIND_ICON[it.kind] ?? KIND_ICON.fix;
            const w = WHERE[k.where];
            const today = DAYS.indexOf(it.day) === ti;
            const hot = st !== 'posted' && (today || (i === 0 && st === 'todo'));
            return (
              <li key={it.id} className="flex items-center gap-2 border-b border-line last:border-0">
                <button type="button" onClick={() => start(it)}
                  className="flex min-h-16 min-w-0 flex-1 items-center gap-3 py-3 text-left transition active:opacity-70">
                  <Pic name={st === 'posted' ? 'done' : picOf(it)} className="size-11" />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 text-[12px] font-bold">
                      <span className={`flex items-center gap-0.5 ${w.cls}`}><Icon name={w.icon} className="size-3.5" />{KIND_LABEL[it.kind]}</span>
                      <span className="text-sub">· {it.day}요일</span>
                      {it.id === 'xmas' && d > 0 && <span className="text-accent">· D-{d}</span>}
                    </span>
                    <span className={`mt-0.5 block text-[16px] leading-snug font-bold ${st === 'posted' ? 'text-sub line-through' : ''}`}>{it.title}</span>
                    <span className="mt-0.5 block truncate text-[12px] text-sub">{it.why}</span>
                  </span>
                  {!saved[i] && <span className={`shrink-0 ${st === 'posted' ? BTN.pill.replace('text-ink', 'text-good') : hot ? BTN.pill.replace('bg-soft text-ink', 'bg-accent text-bg') : BTN.pill}`}>
                    {st === 'posted' ? '완료' : st === 'made' ? statusText(it, st) : '하기'}
                  </span>}
                </button>
                {/* 만들어 저장만 한 콘텐츠: 여기서 바로 [올렸어요] (결과 탭까지 가지 않게) */}
                {saved[i] && (
                  <button type="button" onClick={() => markPosted(saved[i]!.id)} className="shrink-0 rounded-full bg-ink px-3 py-2 text-[13px] font-bold text-bg">올렸어요</button>
                )}
              </li>
            );
          })}
        </ol>
        <p className="mt-2.5 text-[12px] text-sub">{s.place || s.insta ? `${SKILL_LABEL[skill]} 수준 · 점검 빈칸 ${plan.gaps.length}개${s.worked && !s.worked.example ? ` · 잘된 주제(${s.worked.topic})` : ''}로 짰어요` : `${SKILL_LABEL[skill]} 수준으로 짰어요 · 점검을 하면 우리 가게에 맞게 다시 짜요`}</p>
        <button type="button" disabled={busy} onClick={() => void again()} className="mt-1 min-h-10 w-full text-[13px] font-semibold text-sub">{busy ? '다시 짜는 중…' : '플랜 다시 짜기'}</button>
      </Panel>

      {s.mission.accepted && s.weekOffset < 4 && (
        <Link href={s.mission.done ? '/mission/xmas#race' : '/mission/xmas'} className="coach-rise flex items-center gap-3 rounded-card bg-warm px-4 py-3">
          <Pic name="cake" className="size-9" />
          <span className="min-w-0 flex-1 truncate text-[14px]"><b>크리스마스 예약 {s.qr.length}건</b> · 남은 {remaining(s)}개 · <Term t="한정 수량" /></span>
          <Icon name="chevron" className="size-5 text-sub" />
        </Link>
      )}

      <div className="mt-2 flex items-end justify-between px-1">
        <h2 className="text-heading font-bold">직접 만들기</h2>
        <span className="text-[12px] font-semibold text-sub">코치가 자동으로 만들어요</span>
      </div>
      <div className="coach-rise grid grid-cols-2 gap-2">
        {MAKE.map((m, i) => {
          const w = WHERE[m.where];
          return (
            <Link key={m.href} href={m.href}
              className={`relative flex flex-col gap-2.5 overflow-hidden rounded-card bg-bg shadow-card p-4 transition active:scale-[.97] ${i === 0 ? 'col-span-2 flex-row items-center' : ''}`}>
              <Pic name={m.kind} className={i === 0 ? 'size-14' : 'size-11'} />
              <span className="min-w-0 flex-1">
                <span className={`flex items-center gap-1 text-micro font-bold ${w.cls}`}><Icon name={w.icon} className="size-3.5" />{w.label}</span>
                <span className="mt-0.5 block text-[17px] font-bold">{m.label}</span>
                <span className="mt-0.5 block text-[12px] leading-snug text-sub">{m.sub}</span>
              </span>
              {i === 0 && <span className={`shrink-0 ${BTN.pill.replace('bg-soft text-ink', 'bg-accent text-bg')}`}>만들기</span>}
            </Link>
          );
        })}
      </div>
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
      <h3 className="mt-2 text-heading leading-snug font-bold">새해 첫 미션: 비는 시간을 채우는 <Term t="타임 오퍼" /></h3>
      <p className="mt-1 text-[14px] text-sub">매출 기록에서 평일 오후 2~5시가 비었어요. 혜택은 사장님이 골라 주세요.</p>
      {confirmed && chosen ? (
        <div className="coach-fade mt-3">
          <div className="rounded-input border border-accent bg-accent-soft p-3.5">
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
                className={`rounded-input border p-3.5 text-left transition ${pick === o.id ? 'border-accent bg-accent-soft' : 'border-line bg-bg'}`}>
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
