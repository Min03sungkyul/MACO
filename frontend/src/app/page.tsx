'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { DemoSheet } from '@/components/coach/DemoSheet';
import { Eyebrow, Ex, Panel, SectionTitle, Term } from '@/components/coach/ui';
import { CHANNELS, LEVEL_UP_SOLO, STORE, XMAS } from '@/lib/coach/seed';
import { canLevelUp, dDay, dateLabel, demoToday, patch, qrByChannel, remaining, soloCount, useCoach, useMounted } from '@/lib/coach/state';

/**
 * 홈 탭 (최종 기획서 5장): 오늘 할 일 한 줄, 이번 주 미션 카드 하나, 손님 QR 알림, 마감 기록 카드.
 * 처음 온 사장님은 ① 처음 만나기로 보낸다.
 */
export default function HomePage() {
  const s = useCoach();
  const mounted = useMounted();
  const router = useRouter();
  const [demo, setDemo] = useState(false);

  useEffect(() => {
    if (mounted && !s.onboarded) router.replace('/start');
  }, [mounted, s.onboarded, router]);

  if (!mounted || !s.onboarded) return <Splash />;

  const m = s.mission;
  const stepsDone = [m.copied, m.posted, m.pop, m.done].filter(Boolean).length;
  const live = s.qr.filter((e) => !e.example);
  const by = qrByChannel(s.qr);
  const month = s.weekOffset >= 4;
  const solo = soloCount(s);
  const d = dDay(s, XMAS.deadline);
  const last = s.qr[s.qr.length - 1];

  const today = !m.accepted ? '이번 주 할 일이 준비됐어요'
    : m.restWeek ? '이번 주는 쉬어 가요'
    : !m.done ? `따라 하기 ${stepsDone}/4 · 조금만 더 하면 끝나요`
    : month ? '한 달 리포트가 도착했어요'
    : '실행 완료! 손님 반응을 기다리는 중이에요';

  return (
    <main className="flex flex-col gap-3 pt-3">
      <header className="flex h-12 items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="rounded-[8px] bg-accent px-1.5 py-0.5 text-[12px] font-black tracking-tight text-bg">MACO</span>
          <span className="text-[17px] font-bold">{STORE.name}</span>
        </div>
        <div className="flex items-center gap-1">
          <Link href="/result#month" className="rounded-full bg-bg px-3 py-1.5 text-[12px] font-bold text-accent shadow-[0_1px_3px_rgb(0_0_0/0.06)]">
            {canLevelUp(s) ? '🎉 2단계 열림' : `1단계 · 2단계까지 ${Math.min(solo, LEVEL_UP_SOLO)}/${LEVEL_UP_SOLO}`}
          </Link>
          <button type="button" aria-label="시연 도구" onClick={() => setDemo(true)} className="flex size-9 items-center justify-center rounded-full text-xl text-sub">⋯</button>
        </div>
      </header>

      <div className="coach-rise px-1 pt-1">
        <p className="text-[13px] text-sub">{dateLabel(demoToday(s))} · 사장님, 오늘 할 일은 하나예요</p>
        <h1 className="mt-1 text-[22px] leading-snug font-bold">{today}</h1>
      </div>

      {/* 한 달 리포트 */}
      {month && (
        <Link href="/result#month" className="coach-pop block">
          <Panel tone="deep" className="relative overflow-hidden">
            <Eyebrow tone="onDark">⑦ 한 달 리포트 · {dateLabel('2026-12-07')}~{dateLabel('2027-01-03')}</Eyebrow>
            <p className="mt-2 text-[20px] leading-snug font-bold">확인된 추가 이익과<br />2단계가 기다리고 있어요</p>
            <p className="mt-3 inline-flex rounded-full bg-achieve px-3 py-1.5 text-[13px] font-bold">리포트 열기 ›</p>
            <span aria-hidden className="absolute -right-3 -bottom-4 text-[88px] opacity-20">🏁</span>
          </Panel>
        </Link>
      )}

      {/* 이번 주 미션 */}
      <Panel tone={m.accepted && !m.done ? 'plain' : 'accent'} className="coach-rise relative overflow-hidden">
        <div className="flex items-center justify-between">
          <Eyebrow tone={m.accepted && !m.done ? 'accent' : 'onDark'}>이번 주 베스트 1안</Eyebrow>
          <span className={`rounded-full px-2 py-0.5 text-[12px] font-bold ${m.accepted && !m.done ? 'bg-accent-soft text-accent' : 'bg-bg/20'}`}>{d > 0 ? `마감 D-${d}` : '예약 마감'}</span>
        </div>
        <h2 className="mt-2 text-[20px] leading-snug font-bold">크리스마스 한정 사전예약</h2>
        <p className={`mt-1 text-[14px] ${m.accepted && !m.done ? 'text-sub' : 'opacity-85'}`}>케이크 한정 {XMAS.limit}개 · {XMAS.deadlineLabel}</p>

        {m.accepted && !m.restWeek && (
          <div className="mt-4">
            <div className="flex gap-1.5">
              {['문구 복사', '소식 올리기', 'POP 붙이기', '실행 완료'].map((t, i) => (
                <div key={t} className="flex-1">
                  <div className={`h-1.5 rounded-full ${i < stepsDone ? (m.done ? 'bg-bg' : 'bg-accent') : m.done ? 'bg-bg/30' : 'bg-line'}`} />
                  <p className={`mt-1.5 text-[11px] ${m.done ? 'opacity-85' : i < stepsDone ? 'font-semibold text-accent' : 'text-sub'}`}>{t}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-4 flex gap-2">
          {!m.accepted ? (
            <Link href="/mission" className="inline-flex min-h-12 flex-1 items-center justify-center rounded-button bg-bg text-base font-bold text-accent">왜 이게 1순위인지 보기</Link>
          ) : m.restWeek ? (
            <button type="button" onClick={() => patch.mission({ restWeek: false })} className="inline-flex min-h-12 flex-1 items-center justify-center rounded-button bg-bg text-base font-bold text-accent">다시 시작하기</button>
          ) : !m.done ? (
            <>
              <Link href="/mission/xmas" className="inline-flex min-h-12 flex-1 items-center justify-center rounded-button bg-accent text-base font-bold text-bg">이어서 하기</Link>
              <button type="button" onClick={() => patch.mission({ restWeek: true })} className="inline-flex min-h-12 items-center justify-center rounded-button bg-soft px-4 text-[14px] font-semibold text-body">이번 주 쉬기</button>
            </>
          ) : (
            <Link href="/result" className="inline-flex min-h-12 flex-1 items-center justify-center rounded-button bg-bg text-base font-bold text-accent">손님 반응 보기</Link>
          )}
        </div>
        {m.restWeek && <p className="mt-3 text-[13px] opacity-90">괜찮아요. 다음 주 월요일에 이어서 할 수 있게 그대로 둘게요.</p>}
      </Panel>

      {/* 손님 QR */}
      {m.accepted && (
        <Panel className="coach-rise">
          <div className="flex items-center justify-between">
            <Eyebrow>⑤ 손님 반응 · QR로 확인된 예약</Eyebrow>
            {!month && m.done && (
              <span className="flex items-center gap-1.5 text-[12px] font-semibold text-good">
                <span className="relative flex size-2"><span className="coach-ping absolute inset-0 rounded-full bg-good" /><span className="relative size-2 rounded-full bg-good" /></span>
                실시간
              </span>
            )}
          </div>
          <div className="mt-2 flex items-end gap-2">
            <p className="text-[34px] leading-none font-black tabular-nums">{s.qr.length}</p>
            <p className="pb-1 text-[14px] text-sub">건 · 남은 수량 {remaining(s)}개 {s.qr.some((e) => e.example) && <Ex />}</p>
          </div>
          <div className="mt-3 flex gap-2">
            {(Object.keys(CHANNELS) as (keyof typeof CHANNELS)[]).map((ch) => (
              <div key={ch} className="flex-1 rounded-[12px] bg-soft px-3 py-2">
                <p className="text-[11px] text-sub">{CHANNELS[ch].label}</p>
                <p className="text-[17px] font-bold tabular-nums">{by[ch]}</p>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[13px] text-sub">
            {last ? `마지막 예약: ${CHANNELS[last.channel].label} QR · ${last.pickup} 픽업` : live.length === 0 && m.done ? '손님이 QR을 찍으면 여기에 바로 세어져요.' : 'POP를 붙이면 손님 QR이 여기에 세어져요.'}
          </p>
        </Panel>
      )}

      {/* 마감 기록 */}
      <Link href="/close" className="coach-rise block">
        <Panel className="flex items-center gap-4">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-[14px] bg-warm text-2xl" aria-hidden>🌙</span>
          <div className="min-w-0 flex-1">
            <p className="text-[12px] text-sub">마감 무렵 · {s.profile.lastOrder} 라스트오더</p>
            <p className="text-[16px] font-bold">오늘 30초 마감 기록</p>
            <p className="text-[13px] text-sub">{s.closeLogs.length ? `${s.closeLogs.length}일 기록됨 · 빠진 날은 포스 파일로 채워져요` : '선택이에요. 안 해도 괜찮아요'}</p>
          </div>
          <span className="text-sub">›</span>
        </Panel>
      </Link>

      <SectionTitle>오늘의 코치 한마디</SectionTitle>
      <Panel tone="warm" className="coach-rise">
        <p className="text-[12px] font-bold text-achieve-text">☔ 비 소식 · 라스트오더 2시간 전 <Ex /></p>
        <p className="mt-1.5 text-[15px] leading-relaxed">비 오는 저녁엔 퇴근길 손님이 &ldquo;오늘 빵&rdquo;을 찾아요. <Term t="스토리" />에 남은 빵 수량을 올려 볼까요?</p>
        <p className="mt-3 rounded-[12px] bg-bg px-3 py-2 text-[14px] text-body">&ldquo;비 오는 저녁, 우유식빵 5개 남았어요 🍞 {STORE.lastOrder}까지 기다릴게요&rdquo;</p>
      </Panel>

      {s.course.soloAssigned && (
        <Link href="/coach#courses" className="coach-rise block">
          <Panel className="flex items-center gap-4">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-[14px] bg-accent-soft text-lg font-black text-accent" aria-hidden>고</span>
            <div className="min-w-0 flex-1">
              <p className="text-[12px] text-sub">레디셋 코스 P-5 · 혼자 해 보기</p>
              <p className="text-[15px] font-bold">{month ? '혼자 올리기 성공 → 혼자 함' : '다음 주 소식 1개를 혼자 올려 보기'}</p>
            </div>
            <span className={`rounded-full px-2 py-0.5 text-[12px] font-bold ${month ? 'bg-good-soft text-good' : 'bg-soft text-sub'}`}>{month ? '완료' : '과제'}</span>
          </Panel>
        </Link>
      )}

      <DemoSheet open={demo} onClose={() => setDemo(false)} />
    </main>
  );
}

function Splash() {
  return (
    <main className="flex min-h-[80dvh] flex-col items-center justify-center gap-3">
      <span className="rounded-[12px] bg-accent px-3 py-1.5 text-2xl font-black text-bg">MACO</span>
      <p className="text-sm text-sub">같이하는 가치성장</p>
    </main>
  );
}
