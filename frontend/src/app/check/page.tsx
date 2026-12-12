'use client';

import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import { BTN, Display, Ex, Panel, SectionTitle, Sheet, SIGNAL_TEXT, SignalDot } from '@/components/coach/ui';
import { DIAGNOSIS, JOURNEY, MISSIONS, RADAR, STORE } from '@/lib/coach/seed';

/** 여정 칸별 근거 (어디를 보고 판정했는지) */
const SOURCE: Record<string, string> = {
  find: '지도 위치 · 리뷰 수',
  compare: '플레이스 대표 사진 순서',
  decide: '플레이스 소식 · 예약 메뉴',
  visit: '플레이스 편의 정보',
  return: '카카오 채널 · 스탬프 유무',
};
import { patch, useCoach, useMounted } from '@/lib/coach/state';

/**
 * ② 점검 탭 (최종 기획서 6장 ②, 8장 상권 레이더). 우리 가게 숫자로 납득 → 이번 주 1순위 전략으로 넘긴다.
 * 가게 이름 검색만으로 1차 진단, 캡처는 선택 (올리면 진단 정확도가 오른다).
 */
export default function CheckPage() {
  const s = useCoach();
  const mounted = useMounted();
  const [pick, setPick] = useState('decide');
  const [capOpen, setCapOpen] = useState(false);
  const [more, setMore] = useState<string | null>(null);
  const [reading, setReading] = useState(false);
  const first = mounted && !s.check.seen && !s.mission.accepted;
  
  const upload = () => {
    setReading(true);
    setTimeout(() => {
      patch.check({ captured: true });
      setReading(false);
      setCapOpen(false);
    }, 1400);
  };

  const cur = JOURNEY.find((j) => j.id === pick) ?? JOURNEY[2];
  const curMission = MISSIONS.find((m) => m.id === cur.missionId);

  return (
    <main className="flex flex-col gap-3 pt-5">
      <header>
        <p className="text-[15px] text-body">점검 · 우리 가게 빈칸 찾기</p>
        <Display className="mt-1.5 text-[27px]">손님이 찾는 힘은 강해요.<br />첫인상만 다듬으면 돼요.</Display>
      </header>

      {/* 한 줄 진단 */}
      <Panel className="coach-rise">
        <p className="text-[16px] leading-relaxed">{DIAGNOSIS.oneLine}</p>
      </Panel>

      {/* 손님 여정 5칸 */}
      <Panel className="coach-rise">
        <p className="text-[18px] font-bold">손님 여정 5칸</p>
        <p className="mt-1 text-[13px] text-body">손님이 우리 가게를 찾고 → 오기까지 5단계예요. ✓ 좋아요 · ! 살펴봐요 · ✕ 비었어요. 칸을 누르면 이유와 고치는 미션이 나와요.</p>
        <div className="mt-3 grid grid-cols-5 gap-1.5" role="tablist" aria-label="손님 여정">
          {JOURNEY.map((j) => (
            <button key={j.id} type="button" role="tab" aria-selected={cur.id === j.id} onClick={() => setPick(j.id)}
              className={`flex flex-col items-center gap-1 rounded-[14px] border-[1.5px] py-3 transition ${cur.id === j.id ? 'border-accent bg-bg' : 'border-transparent bg-soft'}`}>
              <SignalDot signal={j.signal} size={22} />
              <span className="mt-1 text-[14px] font-bold">{j.label}</span>
              <span className="text-[11px] text-body">{SIGNAL_TEXT[j.signal]}</span>
            </button>
          ))}
        </div>
        <div key={cur.id} className="coach-fade mt-3 rounded-[16px] bg-soft p-4">
          <p className="text-[15px] font-bold">{cur.label}, {SIGNAL_TEXT[cur.signal]}</p>
          <p className="mt-1.5 text-[15px] leading-relaxed text-body">{cur.evidence} {cur.fix}</p>
          <p className="mt-2 text-[13px] text-sub">근거: {SOURCE[cur.id]}</p>
          {curMission && (
            <Link href={curMission.id === 'xmas' ? '/mission' : '/mission/all'} onClick={() => patch.check({ seen: true })} className="mt-2 inline-block text-[15px] font-bold text-accent">
              고치는 미션 보기: {curMission.title.replace(/[‘’']/g, '')}
            </Link>
          )}
        </div>
        <p className="mt-3 text-[12px] text-sub">예시 판정이에요. 파일럿에서 실제 값으로 바뀌어요.</p>
      </Panel>

      {/* 더 알아보기: 처음엔 접어 두고 궁금한 것만 펼친다 (점검 탭이 너무 길다는 피드백, 12/12) */}
      <SectionTitle right={<span className="text-[12px] text-sub">궁금하면 눌러 보세요</span>}>더 알아보기</SectionTitle>
      <Panel className="coach-rise p-2">
        <ul className="divide-y divide-line">
          <Fold id="acc" open={more} onToggle={setMore} title="진단 정확도" badge={s.check.captured ? '높음' : '기본'}>
        <div className="mt-3 flex gap-1.5">
          {[0, 1, 2].map((i) => <span key={i} className={`h-2 flex-1 rounded-full ${i < (s.check.captured ? 3 : 1) ? 'bg-accent' : 'bg-off'}`} />)}
        </div>
        <p className="mt-2.5 text-[14px] leading-relaxed text-body">{s.check.captured ? '스마트플레이스 통계 캡처까지 반영했어요.' : '가게 이름으로 공개 정보만 봤어요. 통계 캡처를 올리면 유입 키워드·길찾기·저장 숫자까지 봐요.'}</p>
        {!s.check.captured && <button type="button" onClick={() => setCapOpen(true)} className={`${BTN.outline} mt-3 w-full`}>통계 캡처 올리기 (선택)</button>}
          </Fold>
          <Fold id="fact" open={more} onToggle={setMore} title="몰랐던 사실 하나" badge="AI 요약">
        <p className="mt-2 text-[16px] leading-relaxed">
          네이버 AI 요약은 우리 가게를 <b>&lsquo;{STORE.aiSummary}&rsquo;</b>으로 소개해요. 사장님이 앞에 세우고 싶은 빵과 같은가요?
        </p>
        {!s.check.factAnswer ? (
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={() => patch.check({ factAnswer: 'same' })} className={`${BTN.outline} min-h-12 flex-[1.4] px-3 text-[15px]`}>네, 우유식빵이에요</button>
            <button type="button" onClick={() => patch.check({ factAnswer: 'diff' })} className={`${BTN.outline} min-h-12 flex-1 px-3 text-[15px]`}>다른 빵이에요</button>
          </div>
        ) : (
          <p className="coach-fade mt-3 rounded-[12px] bg-soft px-4 py-3 text-[14px] leading-relaxed text-body">
            {s.check.factAnswer === 'same'
              ? '좋아요. 소식과 사진도 우유식빵을 앞에 세워 같은 이야기를 하게 맞출게요.'
              : '대표 사진과 소식에 그 빵을 앞에 세우면 AI 요약도 천천히 따라와요. "3초 첫인상" 미션에서 같이 해요.'}
          </p>
        )}
        <p className="mt-3 border-t border-line pt-3 text-[14px] text-body">
          <b className="text-ink">&lsquo;{DIAGNOSIS.keyword.word}&rsquo;</b>은 한 달에 <b className="text-ink">{DIAGNOSIS.keyword.monthly.toLocaleString()}번</b> 검색돼요<Ex /> <span className="text-[12px] text-sub">· 검색광고 도구 월간 검색 수</span>
        </p>
          </Fold>
          <Fold id="radar" open={more} onToggle={setMore} title="우리 동네 상권 레이더" badge="새 가게 1 · 폐업 1">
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
          </Fold>
        </ul>
      </Panel>

      {/* 첫 점검 뒤: 미션으로 */}
      {first ? (
        <div className="sticky bottom-[calc(var(--spacing-tabbar)+12px)] z-20 mt-2">
          <Link href="/mission" onClick={() => patch.check({ seen: true })} className="coach-pop flex min-h-14 w-full items-center justify-center rounded-button bg-accent text-[17px] font-bold text-bg shadow-[0_8px_20px_rgb(35_64_232/0.35)]">
            이번 주 할 일 하나 받기 →
          </Link>
        </div>
      ) : (
        <Link href="/mission" className="mt-1 text-center text-[14px] font-semibold text-accent">이번 주 1순위 전략 보기 ›</Link>
      )}

      <Sheet open={capOpen} onClose={() => setCapOpen(false)} title="스마트플레이스 통계 캡처">
        <p className="text-[15px] leading-relaxed text-body">통계 화면을 캡처해 올리면 유입 키워드·길찾기·저장 숫자로 진단이 더 정확해져요. 사장님 동의 후, 닉네임·전화번호는 지우고 읽어요.</p>
        <ol className="mt-3 flex flex-col gap-2 text-[14px] leading-relaxed text-body">
          <li><b className="text-ink">1.</b> 휴대폰에서 <b className="text-ink">네이버 스마트플레이스</b> 앱(또는 smartplace.naver.com)을 열어요.</li>
          <li><b className="text-ink">2.</b> 가게를 고르고 <b className="text-ink">통계</b> 메뉴로 들어가요.</li>
          <li><b className="text-ink">3.</b> <b className="text-ink">유입 키워드</b> 목록 화면을 1장, <b className="text-ink">유입 채널</b> 목록 화면을 1장 캡처해요. 기간은 &lsquo;최근 4주&rsquo;로 골라 주세요.</li>
          <li><b className="text-ink">4.</b> 아래 버튼으로 2장을 올려요.</li>
        </ol>
        <p className="mt-3 rounded-[12px] bg-soft px-3 py-2 text-[12px] text-sub">프로토타입은 예시 값으로 읽어요.</p>
        <button type="button" disabled={reading || s.check.captured} onClick={upload} className="mt-4 min-h-13 w-full rounded-button bg-accent font-bold text-bg disabled:bg-off">
          {s.check.captured ? '반영 완료 · 정확도 80%' : reading ? '읽는 중…' : '캡처 올리기 (예시 파일)'}
        </button>
      </Sheet>
    </main>
  );
}

/** 접히는 한 줄 (하나만 펼친다) */
function Fold({ id, open, onToggle, title, badge, children }: { id: string; open: string | null; onToggle: (v: string | null) => void; title: string; badge: string; children: ReactNode }) {
  const on = open === id;
  return (
    <li>
      <button type="button" onClick={() => onToggle(on ? null : id)} aria-expanded={on} className="flex w-full items-center gap-3 px-3 py-3.5 text-left">
        <span className="min-w-0 flex-1 text-[16px] font-bold">{title}</span>
        <span className="shrink-0 rounded-full bg-soft px-2.5 py-1 text-[12px] font-bold text-body">{badge}</span>
        <span aria-hidden className="w-4 text-center text-sub">{on ? '−' : '+'}</span>
      </button>
      {on && <div className="coach-fade px-3 pb-4">{children}</div>}
    </li>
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
