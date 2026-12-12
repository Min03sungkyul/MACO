'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { DemoSheet } from '@/components/coach/DemoSheet';
import { LevelDots, MissionBib } from '@/components/coach/MissionBib';
import { BTN, Display, Ex, Panel } from '@/components/coach/ui';
import { LEVEL_UP_SOLO, STORE, XMAS } from '@/lib/coach/seed';
import { addDays, canLevelUp, dDay, dateLabel, startDayOf, demoToday, patch, qrByChannel, remaining, soloCount, useCoach, useMounted } from '@/lib/coach/state';

const ORD = ['첫째', '둘째', '셋째', '넷째', '다섯째'];
function weekLabel(iso: string) {
  const d = new Date(`${iso}T00:00:00Z`);
  return `${d.getUTCMonth() + 1}월 ${ORD[Math.floor((d.getUTCDate() - 1) / 7)]} 주`;
}

/**
 * 홈 탭 (최종 기획서 5장, Figma 홈): 이번 주 흐름(점검 → 미션 → 실행 → 결과), 이번 주 할 일 "배번" 하나, 손님 QR 소식, 마감 기록.
 * 오늘의 10초 소식은 사용자 평가 피드백(12/11)에 따라 홈에서 뺐다 (할 일을 하나로 보이게).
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
  const by = qrByChannel(s.qr);
  const month = s.weekOffset >= 4;
  const solo = soloCount(s);
  const up = canLevelUp(s);
  const d = dDay(s, XMAS.deadline);
  const today = demoToday(s);
  // 이번 주 흐름에서 지금 단계 (0 점검 · 1 미션 · 2 실행 · 3 결과)
  const flow = month && up ? 1 : !s.check.seen && !m.accepted ? 0 : !m.accepted ? 1 : !m.done ? 2 : 3;
  const next = !m.copied ? '먼저 소식 문구를 복사해요.' : !m.posted ? '문구 확인 끝. 다음은 소식 올리기예요.' : !m.pop ? '문구 확인, 소식 올리기 끝. 다음은 POP 붙이기예요.' : !m.done ? '거의 다 왔어요. 실행 완료만 누르면 돼요.' : '실행 완료! 이제 손님 QR을 기다려요.';

  return (
    <main className="flex flex-col gap-3 pt-5">
      <header className="flex items-start justify-between">
        <div>
          <p className="text-[15px] text-body">{STORE.name} 사장님</p>
          <Display className="mt-1 text-[25px]">{month ? '한 달 리포트가 왔어요' : '오늘 할 일은 하나예요'}</Display>
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <div className="flex items-center gap-1">
            <Link href="/result#month" className="rounded-full bg-highlight px-3 py-1 text-[13px] font-bold text-ink">{up ? '2단계' : '1단계'}</Link>
            <button type="button" aria-label="시연 도구" onClick={() => setDemo(true)} className="-mr-2 flex size-8 items-center justify-center text-lg text-sub">⋯</button>
          </div>
          <LevelDots n={Math.min(solo, LEVEL_UP_SOLO)} total={LEVEL_UP_SOLO} />
          <p className="text-[12px] text-body">{up ? '2단계 열림' : `2단계까지 ${Math.min(solo, LEVEL_UP_SOLO)}/${LEVEL_UP_SOLO}`}</p>
        </div>
      </header>

      <FlowRow step={flow} runHref={month ? '/mission' : '/mission/xmas'} />

      {/* 한 달 리포트 */}
      {month && (
        <Link href="/result#month" className="coach-pop block">
          <Panel tone="deep" className="relative overflow-hidden">
            <p className="text-[13px] font-bold text-highlight">한 달 리포트 · {dateLabel(startDayOf(s))}~{dateLabel(addDays(startDayOf(s), 27))}</p>
            <p className="mt-2 text-[19px] leading-snug font-bold">확인된 추가 이익과<br />2단계가 기다리고 있어요</p>
            <span className="mt-3 inline-flex rounded-full bg-bg px-3 py-1.5 text-[13px] font-bold text-ink">리포트 열기 ›</span>
            <span aria-hidden className="absolute -right-2 -bottom-3 font-display text-[84px] text-bg/10">GO</span>
          </Panel>
        </Link>
      )}

      {/* 이번 주 할 일 배번 */}
      <div className="coach-rise">
        {month && up ? (
          <MissionBib head="다음 할 일" week={weekLabel(today)} big="NEW" title="비는 시간을 채우는 타임 오퍼" sub="평일 오후 2~5시 · 혜택은 사장님이 골라요" note="2단계: 코치 1안 대신 핵심 조건을 직접 골라요." />
        ) : (
          <MissionBib
            head="이번 주 할 일" week={weekLabel(today)}
            big={d > 0 ? `D-${d}` : d === 0 ? 'D-DAY' : '마감'}
            title="크리스마스 케이크 사전예약" sub={`한정 ${XMAS.limit}개, 매장·네이버·인스타 QR로 받기`}
            steps={m.accepted ? { total: 4, done: stepsDone } : undefined}
            note={!m.accepted ? '우리 가게 점검에서 고른 이번 주 베스트 1안이에요.' : m.restWeek ? '이번 주는 쉬어 가요. 다음 주에 그대로 이어서 해요.' : next}
            tone={m.restWeek ? 'rest' : m.done ? 'done' : 'accent'}
            stamp={m.done ? '고!' : undefined}
          />
        )}
      </div>

      <div className="flex gap-2">
        {month && up ? (
          <Link href="/mission" className={`${BTN.primary} flex-1`}>{s.level2Confirmed ? '2단계 미션 이어서 하기' : '2단계 미션 보기'}</Link>
        ) : !m.accepted && !s.check.seen ? (
          <Link href="/check" className={`${BTN.primary} flex-1`}>우리 가게 점검 결과 보기</Link>
        ) : !m.accepted ? (
          <Link href="/mission" className={`${BTN.primary} flex-1`}>왜 이게 1순위인지 보기</Link>
        ) : m.restWeek ? (
          <button type="button" onClick={() => patch.mission({ restWeek: false })} className={`${BTN.primary} flex-1`}>다시 시작하기</button>
        ) : !m.done ? (
          <>
            <Link href="/mission/xmas" className={`${BTN.primary} flex-[1.4]`}>이어서 하기</Link>
            <button type="button" onClick={() => patch.mission({ restWeek: true })} className={`${BTN.outline} flex-1`}>이번 주 쉬기</button>
          </>
        ) : (
          <Link href="/result" className={`${BTN.primary} flex-1`}>결과 확인하기</Link>
        )}
      </div>

      {/* 손님 QR (4주가 지나면 크리스마스는 끝났으니 한 달 리포트로 대신한다) */}
      {m.accepted && !month && (
        <Link href="/mission/xmas#race" className="coach-rise block">
          <Panel className="flex items-center gap-3 py-4">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-[12px] bg-accent-soft text-[13px] font-black text-accent">QR</span>
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-semibold">{s.qr.length ? `QR 예약이 ${s.qr.length}건 들어왔어요` : 'POP를 붙이면 손님 QR이 여기에 세어져요'}</p>
              <p className="text-[12px] text-sub">{s.qr.length ? `매장 POP ${by.pop} · 네이버 ${by.naver} · 인스타 ${by.insta} · 남은 수량 ${remaining(s)}개` : `한정 ${XMAS.limit}개 · ${XMAS.deadlineLabel}`}</p>
            </div>
            {s.qr.some((e) => e.example) ? <Ex /> : m.done && !month && (
              <span className="flex items-center gap-1.5 text-[12px] font-semibold text-good">
                <span className="relative flex size-2"><span className="coach-ping absolute inset-0 rounded-full bg-good" /><span className="relative size-2 rounded-full bg-good" /></span>실시간
              </span>
            )}
          </Panel>
        </Link>
      )}

      {/* 혼자 해 보기 과제 */}
      {s.course.soloAssigned && !s.course.soloDone && (
        <Link href="/result#solo" className="coach-rise block">
          <Panel className="flex items-center gap-3 py-4">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-[12px] bg-highlight font-display text-[17px] text-ink"><span className="glyph-mid">고</span></span>
            <div className="min-w-0 flex-1">
              <p className="text-[12px] text-sub">레디셋 코스 P-5 · 혼자 해 보기 과제</p>
              <p className="text-[15px] font-bold">소식 1개를 초안 없이 올려 보기</p>
            </div>
            <span className="text-sub">›</span>
          </Panel>
        </Link>
      )}

      {/* 마감 기록 */}
      <Link href="/close" className="coach-rise block">
        <Panel className="flex items-center gap-3 py-4">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-[12px] bg-ink text-xl" aria-hidden>🌙</span>
          <div className="min-w-0 flex-1">
            <p className="text-[12px] text-sub">마감 무렵 · {s.profile.lastOrder} 라스트오더 · 선택</p>
            <p className="text-[15px] font-bold">오늘 30초 마감 기록</p>
            <p className="text-[12px] text-sub">{s.closeLogs.length ? `${s.closeLogs.length}일 기록됨 · 빠진 날은 포스 파일로 채워져요` : '안 해도 괜찮아요. 쌓이면 매출 주기를 알려 드려요'}</p>
          </div>
          <span className="text-sub">›</span>
        </Panel>
      </Link>

      <DemoSheet open={demo} onClose={() => setDemo(false)} />
    </main>
  );
}

const FLOW = [
  { label: '점검', sub: '빈칸 찾기', href: '/check' },
  { label: '미션', sub: '할 일 하나', href: '/mission' },
  { label: '실행', sub: '올리고 붙이기', href: '/mission/xmas' },
  { label: '결과', sub: '돈이 됐나', href: '/result' },
] as const;

/** 이번 주 흐름: 앱이 매주 도는 4단계와 지금 위치. 누르면 그 단계 화면으로 간다 */
function FlowRow({ step, runHref }: { step: number; runHref: string }) {
  return (
    <nav aria-label="이번 주 흐름" className="coach-rise rounded-card bg-bg px-4 pt-3.5 pb-3">
      <p className="text-[13px] font-bold text-body">매주 이렇게 돌아가요</p>
      <ol className="mt-2.5 grid grid-cols-4 gap-1.5">
        {FLOW.map((f, i) => {
          const cur = i === step;
          return (
            <li key={f.label}>
              <Link href={f.label === '실행' ? runHref : f.href} aria-current={cur ? 'step' : undefined} className="flex flex-col gap-1.5">
                <span className={`h-1.5 rounded-full ${i < step ? 'bg-accent' : cur ? 'bg-highlight' : 'bg-off'}`} />
                <span className={`text-[14px] leading-tight ${cur ? 'font-bold text-ink' : i < step ? 'font-semibold text-body' : 'text-sub'}`}>
                  {i < step ? '✓ ' : ''}{f.label}
                </span>
                <span className="text-[11px] leading-tight text-sub">{cur ? '지금 여기' : f.sub}</span>
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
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
