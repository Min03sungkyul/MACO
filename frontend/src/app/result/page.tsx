'use client';

/**
 * ⑥·⑦ 결과 탭 (최종 기획서 6장 ⑥⑦, 8장 정직한 결과).
 * - 이번 주: 채널별 QR 성적표 → ⚪🟡🟢 판단 → 다음 주 제안
 * - 캘린더·매출 주기: 마감 기록·포스 파일로 요일·시간대 매출 주기 (4주 1차 요약 = 신뢰도 낮음, 8주 = 높음)
 * - 한 달·기본기: 확인된 추가 이익(최소값), 플레이스 변화(참고), 기본기 지도 12칸, 2단계 열림
 * QR로 확인된 것만 "효과"라고 말하고, 재지 않은 숫자에는 [예시]를 붙인다.
 */
import Link from 'next/link';
import { useState } from 'react';
import { Bars, Eyebrow, Ex, Panel, Segmented, SectionTitle, Sheet, Term, Won, useHash } from '@/components/coach/ui';
import {
  CHANNELS, DEMO_START, DEMO_TODAY_OFFSET, JUDGE, LEVEL_UP_SOLO, MONTH_EXAMPLE, SALES_SLOT, SALES_WEEKDAY, SKILLS, XMAS, type Channel, type SkillState,
} from '@/lib/coach/seed';
import {
  addDays, canLevelUp, confirmedProfit, dateLabel, demoToday, qrByChannel, recordWeeks, skipFourWeeks, soloCount, update, useCoach, useMounted,
  type CoachState,
} from '@/lib/coach/state';

type Tab = 'week' | 'calendar' | 'month';
const TABS: { id: Tab; label: string }[] = [
  { id: 'week', label: '이번 주' },
  { id: 'calendar', label: '캘린더·매출 주기' },
  { id: 'month', label: '한 달·기본기' },
];

export default function ResultPage() {
  const s = useCoach();
  const mounted = useMounted();
  const hash = useHash();
  const [picked, setPicked] = useState<Tab | null>(null);
  const fromHash = TABS.some((t) => t.id === hash) ? (hash as Tab) : null;
  const tab: Tab = picked ?? fromHash ?? (s.weekOffset >= 4 ? 'month' : 'week');

  const choose = (t: Tab) => {
    setPicked(t);
    try {
      history.replaceState(null, '', `#${t}`);
    } catch {
      /* 무시 */
    }
  };

  return (
    <main className="flex flex-col gap-3 pt-3">
      <header className="flex h-12 items-center justify-between">
        <h1 className="text-[20px] font-bold">결과</h1>
        <span className="text-[12px] text-sub">{mounted ? `${dateLabel(demoToday(s))} 기준` : ''}</span>
      </header>
      <Segmented items={TABS} value={tab} onChange={choose} />
      {!mounted ? <div className="h-60 animate-pulse rounded-card bg-bg" /> : tab === 'week' ? <Week s={s} /> : tab === 'calendar' ? <Calendar s={s} /> : <Month s={s} goCalendar={() => choose('calendar')} />}
    </main>
  );
}

// ───────── 이번 주 ─────────

function Week({ s }: { s: CoachState }) {
  const by = qrByChannel(s.qr);
  const total = s.qr.length;
  const max = Math.max(1, ...Object.values(by));
  const best = (Object.keys(by) as Channel[]).sort((a, b) => by[b] - by[a])[0];
  const weakest = (Object.keys(by) as Channel[]).sort((a, b) => by[a] - by[b])[0];
  const month = s.weekOffset >= 4;
  const ex = s.qr.some((e) => e.example);
  const from = addDays(DEMO_START, month ? 0 : s.weekOffset * 7);
  const to = addDays(DEMO_START, month ? 27 : s.weekOffset * 7 + 6);
  const judge = total >= JUDGE.good ? { dot: '🟢', t: '잘되고 있어요', d: '예약이 꾸준히 들어와요. 같은 방식으로 마감까지 이어 가요.' }
    : total >= JUDGE.watch ? { dot: '🟡', t: '반응이 보여요', d: '손님이 반응하기 시작했어요. 약한 채널 하나만 보강해 봐요.' }
    : { dot: '⚪', t: '아직 판단하기 일러요', d: `예약이 ${JUDGE.watch}건 넘게 쌓이면 어느 채널이 좋은지 말씀드릴게요.` };

  if (!s.mission.accepted) {
    return (
      <Panel className="coach-rise text-center">
        <p className="text-[36px]" aria-hidden>🌱</p>
        <p className="mt-2 text-[17px] font-bold">아직 시작한 미션이 없어요</p>
        <p className="mt-1 text-[14px] text-sub">이번 주 할 일을 받으면 손님 반응이 여기에 쌓여요.</p>
        <Link href="/mission" className="mt-4 inline-flex min-h-12 items-center rounded-button bg-accent px-6 font-bold text-bg">이번 주 할 일 받기</Link>
      </Panel>
    );
  }

  return (
    <>
      <Panel className="coach-rise">
        <div className="flex items-center justify-between">
          <Eyebrow>{month ? '4주 합계' : '이번 주'} · {dateLabel(from)}~{dateLabel(to)}</Eyebrow>
          {ex && <Ex />}
        </div>
        <p className="mt-2 text-[15px] font-bold">채널별 QR 성적표</p>
        <ul className="mt-3 flex flex-col gap-3">
          {(Object.keys(CHANNELS) as Channel[]).map((ch) => (
            <li key={ch}>
              <div className="flex items-center justify-between text-[14px]">
                <span className="font-semibold">{CHANNELS[ch].label} {ch === best && by[ch] > 0 && <span className="ml-1 rounded-full bg-accent-soft px-1.5 py-0.5 text-[11px] font-bold text-accent">1위</span>}</span>
                <span className="tabular-nums"><b className="text-[17px]">{by[ch]}</b>건</span>
              </div>
              <div className="mt-1.5 h-3 overflow-hidden rounded-full bg-soft">
                <div className={`coach-bar h-full rounded-full ${ch === best && by[ch] > 0 ? 'bg-accent' : 'bg-off'}`} style={{ width: `${(by[ch] / max) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-4 flex items-baseline justify-between border-t border-line pt-3">
          <span className="text-[14px] text-sub">QR로 확인된 예약</span>
          <span><b className="text-[24px] tabular-nums">{total}</b>건</span>
        </p>
        <p className="mt-1 text-[12px] text-sub">전화·현장 예약은 빠져 있어요. 그래서 실제보다 적게 보일 수 있어요.</p>
      </Panel>

      <Panel className="coach-rise">
        <Eyebrow>판단</Eyebrow>
        <div className="mt-2 flex items-center gap-3">
          <span className="text-[32px]" aria-hidden>{judge.dot}</span>
          <div>
            <p className="text-[18px] font-bold">{judge.t}</p>
            <p className="text-[14px] text-body">{judge.d}</p>
          </div>
        </div>
        <p className="mt-3 text-[12px] text-sub">기준 [가정값]: {JUDGE.watch}건 미만 ⚪ · {JUDGE.watch}~{JUDGE.good - 1}건 🟡 · {JUDGE.good}건 이상 🟢</p>
      </Panel>

      <Panel tone="warm" className="coach-rise">
        <Eyebrow tone="achieve">다음 주 제안 하나</Eyebrow>
        {total === 0 ? (
          <p className="mt-2 text-[15px] leading-relaxed">POP를 계산대 눈높이에 세우고, 직원에게 &ldquo;계산대 QR로 예약하시면 돼요&rdquo;라고 안내해 달라고 해 보세요.</p>
        ) : (
          <p className="mt-2 text-[15px] leading-relaxed">
            <b>{CHANNELS[best].label}</b>에서 가장 많이 왔어요. <b>{CHANNELS[weakest].label}</b>는 적으니, {weakest === 'insta' ? <><Term t="스토리" />에 남은 수량을 올려 보세요.</> : weakest === 'naver' ? <><Term t="소식" />을 한 번 더 올려 마감 날짜를 알려 보세요.</> : <>계산대 POP 위치를 손님 눈높이로 옮겨 보세요.</>}
          </p>
        )}
      </Panel>

      {s.weekOffset < 4 && (
        <button type="button" onClick={() => { skipFourWeeks(); window.scrollTo({ top: 0 }); }}
          className="mt-1 min-h-12 rounded-button border-2 border-dashed border-line text-[14px] font-semibold text-sub">
          ⏩ 시연 도구 · 4주 넘기기
        </button>
      )}
    </>
  );
}

// ───────── 캘린더·매출 주기 ─────────

function Calendar({ s }: { s: CoachState }) {
  const weeks = recordWeeks(s);
  const [pos, setPos] = useState(false);
  return (
    <>
      <SalesCycle s={s} weeks={weeks} onPos={() => setPos(true)} />
      <ExecCalendar s={s} />
      <Sheet open={pos} onClose={() => setPos(false)} title="포스 파일로 한 번에 채우기">
        <p className="text-[15px] leading-relaxed text-body">포스에서 &lsquo;기간별 매출&rsquo;을 엑셀로 내려받아 올리면 지난 8주 매출 주기를 바로 볼 수 있어요. 마감 기록을 빠뜨린 날도 채워져요.</p>
        <ol className="mt-3 flex flex-col gap-2 text-[14px]">
          {['포스 관리 화면 → 매출 → 기간별 매출', '기간: 지난 8주 · 시간대별 체크', '엑셀 내려받기 → 이 화면에 올리기'].map((t, i) => (
            <li key={t} className="flex gap-2 rounded-[12px] bg-soft p-3"><b className="text-accent">{i + 1}</b>{t}</li>
          ))}
        </ol>
        <button type="button" onClick={() => { update((st) => ({ ...st, posUploaded: true })); setPos(false); }} className="mt-4 min-h-13 w-full rounded-button bg-accent font-bold text-bg">
          예시 포스 파일 올리기
        </button>
        <p className="mt-2 text-center text-[12px] text-sub">시연용 예시 파일이에요. 실제 매출이 아니에요.</p>
      </Sheet>
    </>
  );
}

function SalesCycle({ weeks, onPos, onMore, compact = false }: { s: CoachState; weeks: number; onPos?: () => void; onMore?: () => void; compact?: boolean }) {
  const ready = weeks >= 4;
  const high = weeks >= 8;
  return (
    <Panel className="coach-rise">
      <div className="flex items-center justify-between">
        <Eyebrow>우리 가게 매출 주기</Eyebrow>
        {ready ? (
          <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${high ? 'bg-good-soft text-good' : 'bg-caution-soft text-caution'}`}>
            {high ? `${weeks}주 · 신뢰도 높음` : `${weeks}주 1차 요약 · 신뢰도 낮음`}
          </span>
        ) : (
          <span className="rounded-full bg-soft px-2 py-0.5 text-[11px] font-bold text-sub">기록이 쌓이는 중 {weeks}/4주</span>
        )}
      </div>

      {!ready ? (
        <>
          <div className="relative mt-3">
            <div className="opacity-25 blur-[3px]" aria-hidden><Bars data={SALES_WEEKDAY} unit="" height={80} /></div>
            <p className="absolute inset-0 flex items-center justify-center px-6 text-center text-[14px] font-semibold">4주가 쌓이면 요일·시간대 매출 주기를 알려 드려요</p>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-soft"><div className="h-full rounded-full bg-accent" style={{ width: `${(weeks / 4) * 100}%` }} /></div>
          <div className="mt-4 flex gap-2">
            <Link href="/close" className="flex min-h-12 flex-1 items-center justify-center rounded-button border border-line text-[14px] font-semibold">30초 마감 기록</Link>
            {onPos && <button type="button" onClick={onPos} className="min-h-12 flex-1 rounded-button bg-ink text-[14px] font-semibold text-bg">포스 파일 올리기</button>}
          </div>
        </>
      ) : (
        <>
          <p className="mt-2 text-[17px] leading-snug font-bold">화요일 · 오후 2~5시가 가장 한가해요 <Ex /></p>
          <p className="mt-1 text-[13px] text-sub">같은 요일 평균 매출(만 원). {high ? '8주 기록이라 믿을 만해요.' : '4주라 아직 흔들릴 수 있어요. 8주가 되면 다시 알려 드려요.'}</p>
          <div className="mt-3"><Bars data={SALES_WEEKDAY} unit="만 원" low="화" high="토" height={compact ? 70 : 100} /></div>
          {onMore && <button type="button" onClick={onMore} className="mt-1 text-[13px] font-semibold text-accent">시간대·실행 캘린더 자세히 ›</button>}
          {!compact && (
            <>
              <p className="mt-4 text-[13px] font-bold">시간대별 매출 비율 (%)</p>
              <div className="mt-2"><Bars data={SALES_SLOT} unit="%" low="오후" high="저녁" height={70} /></div>
              <p className="mt-3 rounded-[12px] bg-accent-soft p-3 text-[14px] leading-relaxed">
                <b className="text-accent">코치 메모</b> · 비는 시간이 보이면 2단계 <Term t="타임 오퍼" />로 채워 볼 수 있어요.
              </p>
              {!high && onPos && <button type="button" onClick={onPos} className="mt-3 text-[13px] font-semibold text-accent">포스 파일로 8주 채우기 ›</button>}
            </>
          )}
        </>
      )}
    </Panel>
  );
}

function ExecCalendar({ s }: { s: CoachState }) {
  const today = demoToday(s);
  const days = Array.from({ length: 28 }, (_, i) => addDays(DEMO_START, i));
  const qrDay = new Map<string, number>();
  let exI = 0;
  s.qr.forEach((e) => {
    const d = e.example ? addDays(DEMO_START, 1 + ((exI++ * 5) % 13)) : addDays(DEMO_START, DEMO_TODAY_OFFSET);
    qrDay.set(d, (qrDay.get(d) ?? 0) + 1);
  });
  const logDays = new Set(s.closeLogs.map((l) => l.day));
  const marks: Record<string, string> = {};
  if (s.mission.done) marks[addDays(DEMO_START, DEMO_TODAY_OFFSET)] = '🚀';
  marks[XMAS.deadline] = '⏰';
  marks['2026-12-23'] = '🎂';
  marks['2026-12-24'] = '🎂';

  return (
    <Panel className="coach-rise">
      <Eyebrow>실행 캘린더 · 12월</Eyebrow>
      <div className="mt-3 grid grid-cols-7 gap-1 text-center text-[11px] text-sub">
        {['월', '화', '수', '목', '금', '토', '일'].map((w) => <span key={w}>{w}</span>)}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {days.map((d) => {
          const n = qrDay.get(d) ?? 0;
          const isToday = d === today;
          const future = d > today;
          return (
            <div key={d} className={`relative flex aspect-square flex-col items-center justify-center rounded-[10px] text-[12px] ${isToday ? 'bg-ink text-bg' : n ? 'bg-accent-soft' : 'bg-soft'} ${future && !isToday ? 'opacity-60' : ''}`}>
              <span className="font-semibold">{Number(d.slice(8))}</span>
              {marks[d] && <span className="absolute -top-1 -right-0.5 text-[11px]" aria-hidden>{marks[d]}</span>}
              {n > 0 && <span className={`text-[10px] font-bold ${isToday ? 'text-bg' : 'text-accent'}`}>QR {n}</span>}
              {!n && logDays.has(d) && <span className="mt-0.5 size-1 rounded-full bg-good" aria-label="마감 기록" />}
            </div>
          );
        })}
      </div>
      <p className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-sub">
        <span>🚀 실행</span><span>⏰ 예약 마감</span><span>🎂 픽업</span><span><span className="mr-1 inline-block size-1.5 rounded-full bg-good align-middle" />마감 기록</span>
        {s.qr.some((e) => e.example) && <Ex />}
      </p>
    </Panel>
  );
}

// ───────── 한 달·기본기 ─────────

function Month({ s, goCalendar }: { s: CoachState; goCalendar: () => void }) {
  const [rates, setRates] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  if (s.weekOffset < 4) {
    return (
      <Panel className="coach-rise text-center">
        <p className="text-[36px]" aria-hidden>🗓️</p>
        <p className="mt-2 text-[17px] font-bold">한 달 리포트는 4주 뒤에 열려요</p>
        <p className="mt-1 text-[14px] text-sub">확인된 추가 이익, 매출 주기, 기본기 지도를 한 번에 보여 드려요.</p>
        <div className="mx-auto mt-4 h-2 max-w-[200px] overflow-hidden rounded-full bg-soft"><div className="h-full w-1/4 rounded-full bg-accent" /></div>
        <p className="mt-1.5 text-[12px] text-sub">1/4주</p>
        <button type="button" onClick={() => { skipFourWeeks(); window.scrollTo({ top: 0 }); }} className="mt-5 min-h-12 w-full rounded-button border-2 border-dashed border-line text-[14px] font-semibold text-sub">⏩ 시연 도구 · 4주 넘기기</button>
      </Panel>
    );
  }

  const { sales, profit } = confirmedProfit(s);
  const by = qrByChannel(s.qr);
  const solo = soloCount(s);
  const up = canLevelUp(s);

  return (
    <>
      <div className="coach-rise px-1 pt-1">
        <Eyebrow tone="accent">⑦ 한 달 리포트 · {dateLabel(DEMO_START)}~{dateLabel(addDays(DEMO_START, 27))}</Eyebrow>
        <h2 className="mt-1 text-[22px] leading-snug font-bold">4주 동안 사장님이 직접 한 일이<br />이만큼 남았어요</h2>
      </div>

      {/* 1. 매출 주기 1차 요약 */}
      <SalesCycle s={s} weeks={recordWeeks(s)} compact onMore={goCalendar} />

      {/* 2. 확인된 추가 이익 */}
      <Panel tone="deep" className="coach-pop relative overflow-hidden">
        <div className="flex items-center justify-between">
          <Eyebrow tone="onDark"><Term t="확인된 추가 이익" /> · 최소값</Eyebrow>
          <span className="rounded-[6px] bg-bg/15 px-1.5 text-[10px] leading-[16px] font-semibold">예시</span>
        </div>
        <p className="mt-2 text-[40px] leading-none font-black tabular-nums">+<Won v={profit} /></p>
        <p className="mt-2 text-[13px] text-deep-sub">QR로 확인된 손님만 셌어요. 실제 효과는 이보다 클 수 있어요.</p>
        <dl className="mt-4 flex flex-col gap-1.5 rounded-[14px] bg-bg/10 p-4 text-[13px]">
          <div className="flex justify-between"><dt className="text-deep-sub">QR 예약 매출 ({s.qr.length}건)</dt><dd className="font-semibold tabular-nums">{sales.toLocaleString()}원</dd></div>
          <div className="flex justify-between"><dt className="text-deep-sub">× (1 − 원가율 케이크 {s.costRates.cake}%)</dt><dd className="font-semibold tabular-nums">−{(sales - profit - MONTH_EXAMPLE.discount).toLocaleString()}원</dd></div>
          <div className="flex justify-between"><dt className="text-deep-sub">− 할인·증정 비용</dt><dd className="font-semibold tabular-nums">−{MONTH_EXAMPLE.discount.toLocaleString()}원</dd></div>
          <div className="mt-1 flex justify-between border-t border-bg/20 pt-2 text-[14px]"><dt className="font-bold">확인된 추가 이익</dt><dd className="font-black tabular-nums">{profit.toLocaleString()}원</dd></div>
        </dl>
        <div className="mt-3 flex items-center justify-between">
          <p className="text-[12px] text-deep-sub">POP {by.pop} · 네이버 {by.naver} · 인스타 {by.insta}건</p>
          <button type="button" onClick={() => setRates(true)} className="rounded-full bg-bg/15 px-3 py-1.5 text-[12px] font-semibold">원가율 고치기</button>
        </div>
      </Panel>

      <Panel className="coach-rise">
        <div className="flex items-center justify-between">
          <Eyebrow>참고 · 같은 기간 플레이스</Eyebrow>
          <Ex />
        </div>
        <p className="mt-2 text-[15px]"><Term t="길찾기" />·<Term t="저장" /> <b className="text-[20px] text-good">+{MONTH_EXAMPLE.placeLift}%</b></p>
        <p className="mt-1 text-[12px] text-sub">함께 늘었지만, 이 캠페인 때문이라고 단정하지는 않아요.</p>
      </Panel>

      {/* 3. 기본기 지도 */}
      <SectionTitle right={<span className="text-[12px] font-bold text-accent">혼자 함 {solo}/{LEVEL_UP_SOLO}</span>}>기본기 지도</SectionTitle>
      <Panel className="coach-rise">
        <SkillMap skills={s.skills} />
        <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-sub">
          {(['none', 'learning', 'together', 'solo'] as SkillState[]).map((k) => (
            <span key={k} className="flex items-center gap-1"><span className={`inline-block size-2.5 rounded-[3px] ${SKILL_TONE[k].dot}`} />{SKILL_TONE[k].label}</span>
          ))}
        </div>
      </Panel>

      {up ? (
        <Panel tone="accent" className="coach-pop relative overflow-hidden text-center">
          <p className="text-[13px] font-bold opacity-90">혼자 함 {solo}칸 · 1단계 졸업</p>
          <p className="mt-1 text-[22px] font-bold">2단계가 열렸어요!</p>
          <p className="mt-1 text-[14px] opacity-90">이제 코치가 고른 1안 대신, 사장님이 핵심 조건을 직접 골라요.</p>
          <button type="button" onClick={() => { setCelebrate(true); update((st) => ({ ...st, levelUpSeen: true })); }}
            className="mt-4 min-h-13 w-full rounded-button bg-bg text-[16px] font-bold text-accent">2단계 열기 🎉</button>
        </Panel>
      ) : (
        <Panel tone="soft" className="text-center text-[14px] text-sub">혼자 함 {LEVEL_UP_SOLO - solo}칸 더 채우면 2단계가 열려요.</Panel>
      )}

      <Sheet open={rates} onClose={() => setRates(false)} title="품목별 원가율">
        <p className="text-[14px] text-sub">기본값은 [가정값]이에요. 우리 가게에 맞게 고치면 이익이 다시 계산돼요.</p>
        <div className="mt-3 flex flex-col gap-2">
          {([['cake', '홀케이크'], ['bakery', '빵·디저트'], ['drink', '음료']] as const).map(([k, label]) => (
            <div key={k} className="flex items-center justify-between rounded-[14px] border border-line px-4 py-3">
              <span className="font-semibold">{label}</span>
              <div className="flex items-center gap-3">
                <button type="button" aria-label={`${label} 원가율 낮추기`} onClick={() => update((st) => ({ ...st, costRates: { ...st.costRates, [k]: Math.max(5, st.costRates[k] - 5) } }))} className="flex size-9 items-center justify-center rounded-full bg-soft text-lg font-bold">−</button>
                <span className="w-10 text-center font-bold tabular-nums">{s.costRates[k]}%</span>
                <button type="button" aria-label={`${label} 원가율 높이기`} onClick={() => update((st) => ({ ...st, costRates: { ...st.costRates, [k]: Math.min(90, st.costRates[k] + 5) } }))} className="flex size-9 items-center justify-center rounded-full bg-soft text-lg font-bold">+</button>
              </div>
            </div>
          ))}
        </div>
        <button type="button" onClick={() => setRates(false)} className="mt-4 min-h-12 w-full rounded-button bg-ink font-semibold text-bg">다 고쳤어요</button>
      </Sheet>

      {celebrate && <LevelUp onClose={() => setCelebrate(false)} />}
    </>
  );
}

const SKILL_TONE: Record<SkillState, { cell: string; dot: string; label: string }> = {
  none: { cell: 'bg-soft text-sub', dot: 'bg-soft border border-line', label: '아직' },
  learning: { cell: 'border-2 border-dashed border-accent/50 text-ink', dot: 'border border-dashed border-accent', label: '배우는 중' },
  together: { cell: 'bg-accent-soft text-accent', dot: 'bg-accent-soft', label: '같이 함' },
  solo: { cell: 'bg-accent text-bg', dot: 'bg-accent', label: '혼자 함' },
};

function SkillMap({ skills }: { skills: Record<string, SkillState> }) {
  return (
    <ul className="grid grid-cols-3 gap-2">
      {SKILLS.map((k, i) => {
        const v = skills[k.id] ?? 'none';
        return (
          <li key={k.id} className={`coach-rise flex min-h-[64px] flex-col justify-between rounded-[12px] p-2.5 ${SKILL_TONE[v].cell}`} style={{ animationDelay: `${i * 30}ms` }}>
            <span className="text-[12px] leading-tight font-semibold">{k.label}</span>
            <span className="text-[10px] font-bold opacity-80">{v === 'solo' ? '✓ ' : ''}{SKILL_TONE[v].label}</span>
          </li>
        );
      })}
    </ul>
  );
}

function LevelUp({ onClose }: { onClose: () => void }) {
  return (
    <div className="coach-fade fixed inset-0 z-[60] flex items-center justify-center bg-overlay px-6" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label="2단계 열림" onClick={(e) => e.stopPropagation()} className="coach-pop relative w-full max-w-[360px] overflow-hidden rounded-[28px] bg-bg px-6 pt-10 pb-6 text-center">
        <div aria-hidden className="coach-shine pointer-events-none absolute inset-0" />
        <p className="text-[56px] leading-none" aria-hidden>🎉</p>
        <p className="mt-4 text-[13px] font-bold text-achieve-text">레디 · 셋 · 고 1단계 졸업</p>
        <h2 className="mt-1 text-[24px] font-bold">2단계가 열렸어요</h2>
        <p className="mt-2 text-[15px] leading-relaxed text-body">다음 미션 <b>&lsquo;비는 시간을 채우는 타임 오퍼&rsquo;</b>에서는<br />사장님이 핵심 조건을 직접 골라요.</p>
        <Link href="/mission" className="mt-6 flex min-h-13 items-center justify-center rounded-button bg-achieve text-[16px] font-bold text-bg">2단계 미션 보러 가기</Link>
        <button type="button" onClick={onClose} className="mt-2 min-h-11 w-full text-[14px] text-sub">나중에</button>
      </div>
    </div>
  );
}
