'use client';

/** 정보 채우기: 판정표(플레이스·인스타)의 빈칸을 어디서 고치는지 하나씩 안내하고, 고친 뒤 다시 판정한다 */
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { StatusDot } from '@/components/coach/check/AuditTable';
import { BTN, Display, Panel } from '@/components/coach/ui';
import { FIX_GUIDE, judge, judgeInsta, STATUS_TEXT, summary } from '@/lib/coach/checkRules';
import { demoToday, setSelfFixed, update, useCoach, useMounted } from '@/lib/coach/state';

export default function FixPage() {
  const s = useCoach();
  const mounted = useMounted();
  const router = useRouter();
  const { gaps } = summary([...judge(s.place, s.capture), ...judgeInsta(s.insta)]);

  useEffect(() => {
    if (!mounted) return;
    const id = window.location.hash.slice(1);
    if (!id) return;
    const t = setTimeout(() => document.getElementById(`fix-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 150);
    return () => clearTimeout(t);
  }, [mounted]);

  if (!mounted) return <main className="pt-5"><div className="h-60 animate-pulse rounded-card bg-bg shadow-card" /></main>;

  return (
    <main className="flex flex-col gap-3 pt-4">
      <button type="button" onClick={() => router.push('/mission')} className="-ml-1 flex min-h-8 items-center gap-1 self-start text-[14px] text-sub">‹ 미션</button>
      <header>
        <p className="text-[14px] text-sub">정보 채우기 · 플레이스 · 인스타</p>
        <Display className="mt-1.5 text-[26px]">{gaps.length ? <>빈칸 <span className="text-accent">{gaps.length}개</span>,<br />급한 것부터 채워요</> : <>채울 빈칸이 없어요</>}</Display>
        <p className="mt-2 text-[13px] text-sub">스마트플레이스·인스타 앱에서 직접 고치고 [고쳤어요]를 눌러요. 점수에 바로 반영되고, 캡처를 다시 올리면 캡처 값으로 다시 판정해요.</p>
      </header>

      {!s.place && !s.insta && (
        <Panel className="text-center">
          <p className="text-[15px]">먼저 점검 탭에서 우리 가게를 골라 주세요.</p>
          <Link href="/check#pick" className={`${BTN.primary} mt-3 w-full`}>점검 탭으로</Link>
        </Panel>
      )}

      {gaps.map((r, i) => {
        const g = FIX_GUIDE[r.id];
        const on = !!s.selfFixed?.[r.id];
        return (
          <Panel key={r.id} className={`coach-rise ${on ? 'opacity-60' : ''}`}>
            <div id={`fix-${r.id}`} className="scroll-mt-20" />
            <div className="flex items-center gap-3">
              <span className="w-5 font-display text-title text-accent">{i + 1}</span>
              <StatusDot status={r.status} />
              <div className="min-w-0 flex-1">
                <p className="text-[16px] font-bold">{r.label} <span className="text-[13px] font-semibold text-sub">· {STATUS_TEXT[r.status]}</span></p>
                <p className="truncate text-[12px] text-sub">지금: {r.value}</p>
              </div>
            </div>
            <p className="mt-2 text-[14px] leading-relaxed text-body">{r.why}</p>
            {g ? (
              <div className="mt-3 rounded-input bg-soft p-3">
                <p className="text-[13px] font-bold">{g.where}</p>
                <ol className="mt-1.5 flex flex-col gap-1 text-[13px] leading-relaxed text-body">
                  {g.steps.map((t, j) => <li key={t}>{j + 1}. {t}</li>)}
                </ol>
              </div>
            ) : r.fix && r.fix.href !== '/mission/fix' ? (
              <Link href={r.fix.href} className={`${BTN.dark} mt-3 w-full`}>{r.fix.label} ›</Link>
            ) : null}
            <div className="mt-3 grid grid-cols-2 gap-2">
              {r.group.startsWith('ig') ? (
                <a href="https://www.instagram.com/accounts/edit/" target="_blank" rel="noreferrer" className={`${BTN.outline} min-h-12 text-[14px]`}>인스타 열기 ↗</a>
              ) : (
                <a href="https://new.smartplace.naver.com/" target="_blank" rel="noreferrer" className={`${BTN.outline} min-h-12 text-[14px]`}>스마트플레이스 ↗</a>
              )}
              <button type="button" onClick={() => { setSelfFixed(r.id, !on); update((st) => ({ ...st, missionDay: st.missionDay ?? demoToday(st) })); }} className={`${on ? BTN.outline : BTN.dark} min-h-12 text-[14px]`}>{on ? '✓ 고쳤어요' : '고쳤어요'}</button>
            </div>
          </Panel>
        );
      })}

      {gaps.some((g) => s.selfFixed?.[g.id]) && (
        <Link href="/check#capture" className={`${BTN.primary} w-full`}>캡처 다시 올려 판정 확인하기</Link>
      )}
    </main>
  );
}
