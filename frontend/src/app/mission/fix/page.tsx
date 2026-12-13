'use client';

/**
 * 정보 채우기: 판정표(플레이스·인스타)의 빈칸을 어디서 고치는지 하나씩 안내하고, 고친 뒤 다시 판정한다.
 * 주소에 빈칸 id(#price 등)가 있으면 그 빈칸 하나만 "이번 미션"으로 보여 주고, 나머지는 접어 둔다
 * (사용자 평가 12/13: [가격표 채우기]를 눌렀는데 빈칸 7개가 다 나와 무엇을 해야 하는지 헷갈림).
 */
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { StatusDot } from '@/components/coach/check/AuditTable';
import { BTN, Display, Panel, useHash } from '@/components/coach/ui';
import { FIX_GUIDE, judge, judgeInsta, STATUS_TEXT, summary, type Row } from '@/lib/coach/checkRules';
import { useGoBack } from '@/lib/coach/nav';
import { demoToday, setSelfFixed, update, useCoach, useMounted } from '@/lib/coach/state';

/** 플랜의 'ig-bio'(인스타 소개 채우기)는 인스타 프로필 빈칸 여러 개를 한 미션으로 묶는다 */
const isIgProfile = (id: string) => id.startsWith('ig-') && id !== 'ig-posts' && id !== 'ig-last';

export default function FixPage() {
  const s = useCoach();
  const mounted = useMounted();
  const goBack = useGoBack('/mission');
  const hash = useHash();
  const [showOthers, setShowOthers] = useState(false);
  const { gaps } = summary([...judge(s.place, s.capture), ...judgeInsta(s.insta)]);

  const focus = hash ? gaps.filter((g) => (hash === 'ig-bio' ? isIgProfile(g.id) : g.id === hash)) : [];
  // 주소에 빈칸이 있으면 그 빈칸만 보는 화면 (그 빈칸이 목록에 없으면: 인스타 점검 전이거나 이미 채워짐)
  const focusMode = !!hash;
  const needInstaCheck = hash === 'ig-bio' && !s.insta;
  const others = focusMode ? gaps.filter((g) => !focus.includes(g)) : gaps;
  const focusDone = focus.length > 0 && focus.every((g) => s.selfFixed?.[g.id]);

  useEffect(() => {
    if (!mounted || !hash || focusMode) return;
    const t = setTimeout(() => document.getElementById(`fix-${hash}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 150);
    return () => clearTimeout(t);
  }, [mounted, hash, focusMode]);

  if (!mounted) return <main className="pt-5"><div className="h-60 animate-pulse rounded-card bg-bg shadow-card" /></main>;

  const fixed = (r: Row) => !!s.selfFixed?.[r.id];
  const toggle = (r: Row) => {
    setSelfFixed(r.id, !fixed(r));
    update((st) => ({ ...st, missionDay: st.missionDay ?? demoToday(st) }));
  };

  return (
    <main className="flex flex-col gap-3 pt-4">
      <button type="button" onClick={goBack} className="-ml-1 flex min-h-8 items-center gap-1 self-start text-[14px] text-sub">‹ 이전</button>

      {focusMode ? (
        <>
          <header>
            <p className="text-[14px] font-bold text-accent">이번 미션 · 정보 채우기</p>
            {needInstaCheck ? (
              <Display className="mt-1.5 text-[26px]">먼저 <span className="text-accent">인스타 프로필</span>을<br />점검해요</Display>
            ) : focus.length ? (
              <Display className="mt-1.5 text-[26px]"><span className="text-accent">{focus.map((g) => g.label).join('·')}</span><br />이것만 채우면 돼요</Display>
            ) : (
              <Display className="mt-1.5 text-[26px]">이 빈칸은<br /><span className="text-accent">이미 채워졌어요</span></Display>
            )}
            <p className="mt-2 text-[13px] text-sub">
              {needInstaCheck ? '프로필 화면을 캡처해 올리면 소개·사진·링크 중 빈칸을 찾아 드려요. 그다음 여기서 채워요.'
                : focus.length ? '아래 순서대로 스마트플레이스·인스타 앱에서 직접 고치고 [고쳤어요]를 눌러요. 누르면 이 미션이 완료돼요.'
                : '점검 결과에 이 빈칸이 없어요. 이 미션은 완료로 쳐요.'}
            </p>
          </header>
          {needInstaCheck && <Link href="/check#insta" className={`${BTN.primary} w-full`}>인스타 프로필 점검하기 →</Link>}
          {!needInstaCheck && !focus.length && <Link href="/mission" className={`${BTN.primary} w-full`}>이번 주 미션으로</Link>}
          {focus.map((r) => <FixCard key={r.id} r={r} on={fixed(r)} onToggle={() => toggle(r)} />)}
          {focusDone && (
            <Panel tone="soft" className="coach-rise p-4">
              <p className="text-[15px] font-bold text-good">✓ 이번 미션을 끝냈어요</p>
              <p className="mt-1 text-[13px] text-body">점수에 바로 반영돼요. 캡처를 다시 올리면 바뀐 화면으로 다시 판정해요.</p>
              <Link href="/mission" className={`${BTN.primary} mt-3 w-full`}>이번 주 미션으로</Link>
            </Panel>
          )}
          {others.length > 0 && (
            <button type="button" onClick={() => setShowOthers(!showOthers)} className="min-h-11 text-[14px] font-semibold text-sub">
              {showOthers ? '다른 빈칸 접기' : `다른 빈칸 ${others.length}개도 보기 (이번 미션 아님)`}
            </button>
          )}
          {showOthers && others.map((r, i) => <FixCard key={r.id} r={r} n={i + 1} on={fixed(r)} onToggle={() => toggle(r)} />)}
        </>
      ) : (
        <>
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

          {others.map((r, i) => <FixCard key={r.id} r={r} n={i + 1} on={fixed(r)} onToggle={() => toggle(r)} />)}
        </>
      )}

      {gaps.some((g) => s.selfFixed?.[g.id]) && (
        <Link href="/check#capture" className={`${focusDone ? BTN.outline : BTN.primary} w-full`}>캡처 다시 올려 판정 확인하기</Link>
      )}
    </main>
  );
}

/** 빈칸 하나: 이유 · 고치는 곳 · [고쳤어요] */
function FixCard({ r, n, on, onToggle }: { r: Row; n?: number; on: boolean; onToggle: () => void }) {
  const g = FIX_GUIDE[r.id];
  return (
    <Panel className={`coach-rise ${on ? 'opacity-60' : ''}`}>
      <div id={`fix-${r.id}`} className="scroll-mt-20" />
      <div className="flex items-center gap-3">
        {n !== undefined && <span className="w-5 font-display text-title text-accent">{n}</span>}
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
        <button type="button" onClick={onToggle} className={`${on ? BTN.outline : BTN.dark} min-h-12 text-[14px]`}>{on ? '✓ 고쳤어요' : '고쳤어요'}</button>
      </div>
    </Panel>
  );
}
