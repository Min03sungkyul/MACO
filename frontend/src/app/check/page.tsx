'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Eyebrow, Ex, Panel, SectionTitle, Sheet, SIGNAL_TEXT, SignalDot, Term } from '@/components/coach/ui';
import { DIAGNOSIS, JOURNEY, MISSIONS, RADAR, STORE, type JourneyStep } from '@/lib/coach/seed';
import { patch, useCoach, useMounted } from '@/lib/coach/state';

/**
 * ② 점검 탭 (최종 기획서 6장 ②, 8장 상권 레이더). 우리 가게 숫자로 납득 → 이번 주 1순위 전략으로 넘긴다.
 * 가게 이름 검색만으로 1차 진단, 캡처는 선택 (올리면 진단 정확도가 오른다).
 */
export default function CheckPage() {
  const s = useCoach();
  const mounted = useMounted();
  const [step, setStep] = useState<JourneyStep | null>(null);
  const [capOpen, setCapOpen] = useState(false);
  const [reading, setReading] = useState(false);
  const first = mounted && !s.check.seen && !s.mission.accepted;
  const accuracy = s.check.captured ? 80 : 60;

  const upload = () => {
    setReading(true);
    setTimeout(() => {
      patch.check({ captured: true });
      setReading(false);
      setCapOpen(false);
    }, 1400);
  };

  return (
    <main className="flex flex-col gap-3 pt-3">
      <header className="flex h-12 items-center justify-between">
        <h1 className="text-[20px] font-bold">점검</h1>
        <span className="text-[12px] text-sub">{STORE.name} · 12/7 기준</span>
      </header>

      {/* 한 줄 진단 */}
      <Panel tone="deep" className="coach-rise">
        <div className="flex items-center justify-between">
          <Eyebrow tone="onDark">레디 · 우리 가게 한 줄 진단</Eyebrow>
          <button type="button" onClick={() => setCapOpen(true)} className="rounded-full bg-bg/15 px-2.5 py-1 text-[12px] font-semibold">진단 정확도 {accuracy}%</button>
        </div>
        <p className="mt-3 text-[17px] leading-relaxed font-semibold">{DIAGNOSIS.oneLine}</p>
        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-bg/15">
          <div className="h-full rounded-full bg-achieve transition-all duration-700" style={{ width: `${accuracy}%` }} />
        </div>
        <p className="mt-2 text-[12px] text-deep-sub">{s.check.captured ? '스마트플레이스 통계 캡처까지 반영했어요' : '공개 정보로만 봤어요 · 통계 캡처를 올리면 더 정확해져요'}</p>
      </Panel>

      {/* 몰랐던 사실 하나 */}
      <Panel className="coach-rise">
        <Eyebrow tone="achieve">💡 몰랐던 사실 하나</Eyebrow>
        <p className="mt-2 text-[16px] leading-relaxed">
          네이버 AI 요약은 우리 가게를 <b className="text-accent">&lsquo;{STORE.aiSummary}&rsquo;</b>으로 소개해요. 사장님이 앞에 세우고 싶은 빵과 같은가요?
        </p>
        {!s.check.factAnswer ? (
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={() => patch.check({ factAnswer: 'same' })} className="min-h-11 flex-1 rounded-button border border-line text-[15px] font-semibold">네, 우유식빵이에요</button>
            <button type="button" onClick={() => patch.check({ factAnswer: 'diff' })} className="min-h-11 flex-1 rounded-button border border-line text-[15px] font-semibold">다른 빵이에요</button>
          </div>
        ) : (
          <p className="coach-fade mt-3 rounded-[12px] bg-soft px-4 py-3 text-[14px] leading-relaxed text-body">
            {s.check.factAnswer === 'same'
              ? '좋아요. 소식과 사진도 우유식빵을 앞에 세워 같은 이야기를 하게 맞출게요.'
              : '대표 사진과 소식에 그 빵을 앞에 세우면 AI 요약도 천천히 따라와요. "3초 첫인상" 미션에서 같이 해요.'}
          </p>
        )}
      </Panel>

      {/* 키워드 한 줄 */}
      <Panel className="coach-rise flex items-center gap-4">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-[14px] bg-accent-soft text-xl" aria-hidden>🔎</span>
        <div className="min-w-0">
          <p className="text-[12px] text-sub">키워드 한 줄 · 검색광고 도구 월간 검색 수</p>
          <p className="text-[16px] leading-snug"><b>&lsquo;{DIAGNOSIS.keyword.word}&rsquo;</b>은 한 달에 <b>{DIAGNOSIS.keyword.monthly.toLocaleString()}번</b> 검색돼요 <Ex /></p>
        </div>
      </Panel>

      {/* 손님 여정 5칸 */}
      <SectionTitle right={<span className="text-[12px] text-sub">칸을 눌러 보세요 <Ex /></span>}>손님 여정 신호등</SectionTitle>
      <Panel className="coach-rise">
        <div className="relative flex justify-between">
          <div className="absolute top-[22px] right-6 left-6 h-0.5 bg-line" aria-hidden />
          {JOURNEY.map((j) => (
            <button key={j.id} type="button" onClick={() => setStep(j)} className="relative flex w-14 flex-col items-center gap-1.5">
              <span className={`flex size-11 items-center justify-center rounded-full border-4 border-bg ${j.signal === 'good' ? 'bg-good-soft' : j.signal === 'mid' ? 'bg-caution-soft' : 'bg-bad-soft'} shadow-[0_0_0_1px_var(--color-line)]`}>
                <SignalDot signal={j.signal} size={14} />
              </span>
              <span className="text-[13px] font-bold">{j.label}</span>
              <span className={`text-[11px] ${j.signal === 'good' ? 'text-good' : j.signal === 'mid' ? 'text-caution' : 'text-bad'}`}>{SIGNAL_TEXT[j.signal]}</span>
            </button>
          ))}
        </div>
        <p className="mt-4 rounded-[12px] bg-soft px-4 py-3 text-[14px] leading-relaxed text-body">
          찾고(발견) 믿는(비교) 힘은 강해요. <b>결정</b>과 <b>재방문</b> 칸이 비어 있어요 → 지금은 <b>시즌 예약</b>으로 결정 칸부터 채워요.
        </p>
      </Panel>

      {/* 상권 레이더 */}
      <SectionTitle right={<span className="text-[12px] text-sub">주 1회 확인 <Ex /></span>}>우리 동네 상권 레이더</SectionTitle>
      <Panel className="coach-rise">
        <div className="flex items-center gap-4">
          <Radar />
          <div className="min-w-0 flex-1">
            <p className="text-[12px] text-sub">반경 {RADAR.radius}m · 지난 한 달</p>
            <p className="mt-1 text-[15px] leading-snug font-semibold">새 가게 1곳, 문 닫은 가게 1곳이 있어요</p>
          </div>
        </div>
        <ul className="mt-4 flex flex-col gap-2">
          {RADAR.events.map((e) => (
            <li key={e.id} className="rounded-[14px] border border-line p-3.5">
              <p className="text-[14px] font-bold">{e.kind} <span className="font-normal text-sub">· {e.distance}m</span></p>
              <p className="mt-1 text-[13px] text-body">{e.read}</p>
              <p className="mt-1.5 text-[13px] font-semibold text-accent">→ {e.action}</p>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-[11px] text-sub">{RADAR.checkedLabel}. 실시간이 아니에요.</p>
      </Panel>

      {/* 캡처 */}
      <button type="button" onClick={() => setCapOpen(true)} className="coach-rise block text-left">
        <Panel tone="soft" className="flex items-center gap-4 shadow-none">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-[14px] bg-bg text-xl" aria-hidden>📷</span>
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-bold">{s.check.captured ? '통계 캡처 반영 완료' : '통계 캡처 올리기 (선택)'}</p>
            <p className="text-[13px] text-sub"><Term t="유입 키워드" />·<Term t="길찾기" />·<Term t="저장" /> 숫자로 더 정확하게</p>
          </div>
          <span className="text-sub">›</span>
        </Panel>
      </button>

      {/* 첫 점검 뒤: 미션으로 */}
      {first ? (
        <div className="sticky bottom-[calc(var(--spacing-tabbar)+12px)] z-20 mt-2">
          <Link href="/mission" onClick={() => patch.check({ seen: true })} className="coach-pop flex min-h-14 w-full items-center justify-center rounded-button bg-accent text-[17px] font-bold text-bg shadow-[0_8px_20px_rgb(110_79_224/0.35)]">
            이번 주 할 일 하나 받기 →
          </Link>
        </div>
      ) : (
        <Link href="/mission" className="mt-1 text-center text-[14px] font-semibold text-accent">이번 주 1순위 전략 보기 ›</Link>
      )}

      <Sheet open={!!step} onClose={() => setStep(null)} title={step ? `${step.label} · ${SIGNAL_TEXT[step.signal]}` : ''}>
        {step && (
          <div className="flex flex-col gap-3">
            <p className="text-[15px] text-body">{step.why}</p>
            <div className="rounded-[14px] bg-soft p-4">
              <p className="text-[12px] font-bold text-sub">근거 <Ex /></p>
              <p className="mt-1 text-[15px]">{step.evidence}</p>
            </div>
            <div className="rounded-[14px] bg-accent-soft p-4">
              <p className="text-[12px] font-bold text-accent">이렇게 고쳐요</p>
              <p className="mt-1 text-[15px]">{step.fix}</p>
            </div>
            {step.missionId && (
              <Link href="/mission" className="mt-1 flex min-h-12 items-center justify-center rounded-button bg-ink font-semibold text-bg">
                고치는 미션 보기 · {MISSIONS.find((m) => m.id === step.missionId)?.title}
              </Link>
            )}
          </div>
        )}
      </Sheet>

      <Sheet open={capOpen} onClose={() => setCapOpen(false)} title="스마트플레이스 통계 캡처">
        <p className="text-[15px] leading-relaxed text-body">통계 화면을 캡처해 올리면 유입 키워드·길찾기·저장 숫자로 진단이 더 정확해져요. 사장님 동의 후, 닉네임·전화번호는 지우고 읽어요.</p>
        <ol className="mt-3 flex flex-col gap-1.5 text-[14px] text-body">
          <li>1. 스마트플레이스 → 통계</li>
          <li>2. &lsquo;유입 키워드&rsquo;와 &lsquo;유입 채널&rsquo; 화면 캡처</li>
          <li>3. 아래 버튼으로 올리기</li>
        </ol>
        <p className="mt-3 rounded-[12px] bg-soft px-3 py-2 text-[12px] text-sub">프로토타입은 예시 값으로 읽어요.</p>
        <button type="button" disabled={reading || s.check.captured} onClick={upload} className="mt-4 min-h-13 w-full rounded-button bg-accent font-bold text-bg disabled:bg-off">
          {s.check.captured ? '반영 완료 · 정확도 80%' : reading ? '읽는 중…' : '캡처 올리기 (예시 파일)'}
        </button>
      </Sheet>
    </main>
  );
}

/** 반경 300m 레이더 그림 */
function Radar() {
  return (
    <svg width="96" height="96" viewBox="0 0 96 96" aria-label="반경 300m 레이더: 새 가게 1곳, 폐업 1곳">
      <circle cx="48" cy="48" r="44" className="fill-accent-soft" />
      <circle cx="48" cy="48" r="30" fill="none" className="stroke-accent/30" strokeDasharray="3 3" />
      <circle cx="48" cy="48" r="15" fill="none" className="stroke-accent/30" strokeDasharray="3 3" />
      <circle cx="48" cy="48" r="7" className="fill-accent" />
      <text x="48" y="51" textAnchor="middle" fontSize="8" className="fill-bg" fontWeight="700">우리</text>
      <circle cx="74" cy="30" r="6" className="fill-bad" />
      <circle cx="24" cy="70" r="6" className="fill-off" />
      <path d="M21 67l6 6M27 67l-6 6" className="stroke-bg" strokeWidth="1.6" />
    </svg>
  );
}
