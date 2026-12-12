'use client';

/**
 * ⑥·⑦ 결과 탭 (Figma ⑥ ⑥-2 ⑥-3 ⑦, 기획서 8장 정직한 결과).
 * - 이번 주: 채널별 QR 성적 → 잘됐어요/조금 왔어요/다시 해 봐요 → 이번 주에 배운 것 한 줄(예측 vs 실제) → 혼자 해 보기 과제
 * - 캘린더·매출 주기: 실행 캘린더(한 달 달력), 포스 파일·마감 기록으로 요일·시간대 매출 주기 (4주 = 신뢰도 낮음, 8주 = 높음)
 * - 한 달·기본기: 늘어난 이익(최소값, 원가율 직접 고침), 보조 지표, 기본기 지도 12칸, 2단계 열림
 * QR로 확인된 것만 "효과"라고 말하고, 재지 않은 숫자에는 [예시]를 붙인다.
 */
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { BTN, CH_BG, Display, Ex, Panel, Segmented, Sheet, Stamp, Term, Won, useHash } from '@/components/coach/ui';
import {
  CHANNELS, JUDGE, LEVEL_UP_SOLO, MONTH_EXAMPLE, POS_GUIDES, SALES_SLOT, SALES_WEEKDAY, SKILLS, XMAS,
  type Channel, type SkillState,
} from '@/lib/coach/seed';
import {
  addDays, canLevelUp, confirmedProfit, dateLabel, demoToday, qrByChannel, startDayOf, recordWeeks, resetCoach, skipFourWeeks, soloCount, update, useCoach, useMounted,
  type CoachState,
} from '@/lib/coach/state';

type Tab = 'week' | 'calendar' | 'month';
const TABS: { id: Tab; label: string }[] = [
  { id: 'week', label: '이번 주' },
  { id: 'calendar', label: '캘린더·매출 주기' },
  { id: 'month', label: '한 달·기본기' },
];
const CH_ORDER: Channel[] = ['pop', 'naver', 'insta'];

export default function ResultPage() {
  const s = useCoach();
  const mounted = useMounted();
  const hash = useHash();
  const [picked, setPicked] = useState<Tab | null>(null);
  const fromHash = TABS.some((t) => t.id === hash) ? (hash as Tab) : hash === 'solo' ? 'week' : null;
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
    <main className="flex flex-col gap-3 pt-5">
      <header className="flex items-end justify-between">
        <div>
          <h1 className="text-[22px] font-extrabold">결과</h1>
          <p className="text-[13px] text-sub">돈이 됐는지 확인해요</p>
        </div>
        <span className="text-[12px] text-sub">{mounted ? `${dateLabel(demoToday(s))} 기준` : ''}</span>
      </header>
      <Segmented items={TABS} value={tab} onChange={choose} />
      {!mounted ? <div className="h-60 animate-pulse rounded-card bg-bg" /> : tab === 'week' ? <Week s={s} /> : tab === 'calendar' ? <Calendar s={s} /> : <Month s={s} />}
    </main>
  );
}

// ───────── 이번 주 ─────────

const LESSON: Record<Channel, string> = {
  pop: '이미 온 손님에게 다음 방문 이유를 주는 게 우리 가게에선 잘 통해요.',
  naver: '검색하던 손님에게 소식이 잘 닿아요. 마감 전에 소식을 한 번 더 올려 보세요.',
  insta: '사진을 보고 오는 손님이 많아요. 스토리에 남은 수량을 올려 보세요.',
};

function judgeOf(total: number, started: boolean) {
  if (total >= JUDGE.good) return { label: '잘됐어요', cls: 'bg-good text-bg' };
  if (total >= JUDGE.some) return { label: '조금 왔어요', cls: 'bg-highlight text-ink' };
  if (!started) return { label: '막 출발했어요', cls: 'bg-soft text-sub' };
  return { label: '다시 해 봐요', cls: 'bg-bad text-bg' };
}

function Week({ s }: { s: CoachState }) {
  const by = qrByChannel(s.qr);
  const total = s.qr.length;
  const max = Math.max(1, ...Object.values(by));
  const top = Math.max(...Object.values(by));
  const best = CH_ORDER.find((c) => by[c] === top) ?? 'pop';
  const weakest = [...CH_ORDER].sort((a, b) => by[a] - by[b])[0];
  const ex = s.qr.some((e) => e.example);
  const judge = judgeOf(total, s.weekOffset > 0);
  const predict = s.mission.predict;

  if (!s.mission.accepted) {
    return (
      <Panel className="coach-rise text-center">
        <Display as="p" className="text-[22px]">아직 시작한 미션이 없어요</Display>
        <p className="mt-2 text-[14px] text-sub">이번 주 할 일을 받으면 손님 반응이 여기에 쌓여요.</p>
        <Link href="/mission" className={`${BTN.primary} mt-4 w-full`}>이번 주 할 일 받기</Link>
      </Panel>
    );
  }

  let lesson: string;
  if (total === 0) lesson = '아직 손님 반응이 없어요. POP를 계산대 눈높이에 세우고, 직원에게 "계산대 QR로 예약하시면 돼요"라고 안내해 달라고 해 보세요.';
  else if (predict && by[predict] === top) lesson = `예측이 맞았어요! ${CHANNELS[best].label}가 가장 많이 데려왔어요. ${LESSON[best]}`;
  else if (predict) lesson = `사장님은 ${CHANNELS[predict].label}를 찍었는데, 실제로는 ${CHANNELS[best].label}가 가장 많이 데려왔어요. ${LESSON[best]}`;
  else lesson = `${CHANNELS[best].label}가 가장 많이 데려왔어요. ${LESSON[best]}`;

  return (
    <>
      <Panel className="coach-rise">
        <div className="flex items-center justify-between">
          <p className="text-[17px] font-bold">크리스마스 사전예약</p>
          {ex && <Ex />}
        </div>
        <div className="mt-1 flex items-end justify-between">
          <Display as="p" className="text-[52px] leading-none tabular-nums">{total}건</Display>
          <span className={`mb-1 rounded-full px-3 py-1.5 text-[14px] font-bold ${judge.cls}`}>{judge.label}</span>
        </div>
        <ul className="mt-5 flex flex-col gap-3.5">
          {CH_ORDER.map((ch) => (
            <li key={ch} className="grid grid-cols-[68px_1fr_28px] items-center gap-2 text-[15px]">
              <span>{CHANNELS[ch].label}</span>
              <span className="h-3 overflow-hidden rounded-full bg-soft">
                <span className={`coach-bar block h-full rounded-full ${CH_BG[ch]}`} style={{ width: `${(by[ch] / max) * 100}%`, transformOrigin: 'left' }} />
              </span>
              <b className="text-right tabular-nums">{by[ch]}</b>
            </li>
          ))}
        </ul>
        <p className="mt-4 flex flex-wrap gap-x-3 gap-y-1 text-[12px] text-sub">
          <span className="flex items-center gap-1"><span className="size-2.5 rounded-full bg-good" />잘됐어요: 목표의 3분의 1 이상</span>
          <span className="flex items-center gap-1"><span className="size-2.5 rounded-full bg-highlight" />조금 왔어요: {JUDGE.some}건 이상</span>
          <span className="flex items-center gap-1"><span className="size-2.5 rounded-full bg-bad" />다시 해 봐요: 0건</span>
        </p>
        <p className="mt-2 text-[12px] text-sub">QR로 확인된 예약만 셌어요. 전화·현장 예약은 빠져 있어서 실제보다 적게 보일 수 있어요.</p>
      </Panel>

      <section className="coach-rise rounded-card bg-ink p-5 text-bg">
        <p className="text-[14px] font-bold text-highlight">이번 주에 배운 것 한 줄</p>
        <p className="mt-2 text-[16px] leading-relaxed">{lesson}</p>
        {total > 0 && by[weakest] < top && (
          <p className="mt-3 text-[13px] leading-relaxed text-deep-sub">다음 주 제안: {CHANNELS[weakest].label}는 {by[weakest]}건이에요. {weakest === 'insta' ? <><Term t="스토리" />에 남은 수량을 올려 보세요.</> : weakest === 'naver' ? <><Term t="소식" />을 한 번 더 올려 마감 날짜를 알려 보세요.</> : <>POP를 손님 눈높이로 옮겨 보세요.</>}</p>
        )}
      </section>

      <SoloTask s={s} />

      <NextSteps s={s} />

      {s.weekOffset < 4 && (
        <button type="button" onClick={() => { skipFourWeeks(); window.scrollTo({ top: 0 }); }} className="min-h-12 rounded-button border-2 border-dashed border-off text-[14px] font-semibold text-sub">
          시연 도구 · 4주 넘기기
        </button>
      )}
    </>
  );
}

/** 결과를 본 뒤 할 일 (결과 탭 다음이 어디인지 모르겠다는 피드백, 12/12) */
function NextSteps({ s }: { s: CoachState }) {
  const open = s.weekOffset < 4;
  const items: { done: boolean; title: string; sub: string; href: string; cta: string }[] = [
    { done: !open, title: '마감까지 손님 예약 지켜보기', sub: `${XMAS.deadlineLabel}까지 QR 예약이 레이스와 이 화면에 쌓여요.`, href: '/mission/xmas#race', cta: 'QR 레이스' },
    { done: s.course.soloDone, title: '다음 주 과제: 소식 1개 혼자 올리기', sub: '초안 없이 올리면 기본기 지도에 \'혼자\' 도장이 찍혀요.', href: '#solo', cta: '과제 보기' },
    { done: s.closeLogs.some((l) => !l.example), title: '마감할 때 30초 기록 (선택)', sub: '4주가 쌓이면 비는 요일·시간을 알려 드려요.', href: '/close', cta: '기록하기' },
    { done: !open, title: '4주 뒤 한 달 리포트 받기', sub: '늘어난 이익과 기본기 지도를 보고, 4칸이 차면 2단계가 열려요.', href: '/result#month', cta: '미리 보기' },
  ];
  return (
    <Panel className="coach-rise">
      <p className="text-[17px] font-bold">결과를 봤다면, 다음은</p>
      <p className="mt-1 text-[13px] text-sub">매주 점검 → 미션 → 실행 → 결과를 한 바퀴 돌아요. 다음 주에는 새 할 일 하나가 홈에 와요.</p>
      <ol className="mt-3 flex flex-col gap-2">
        {items.map((it, i) => (
          <li key={it.title} className="flex items-center gap-3 rounded-[14px] bg-soft p-3">
            <span className={`flex size-7 shrink-0 items-center justify-center rounded-full text-[13px] font-bold ${it.done ? 'bg-accent text-bg' : 'border-2 border-off bg-bg text-sub'}`}>{it.done ? '✓' : i + 1}</span>
            <div className="min-w-0 flex-1">
              <p className={`text-[14px] font-semibold ${it.done ? 'text-sub' : 'text-ink'}`}>{it.title}</p>
              <p className="text-[12px] leading-snug text-sub">{it.sub}</p>
            </div>
            {!it.done && <Link href={it.href} className="shrink-0 rounded-full bg-bg px-3 py-1.5 text-[12px] font-bold text-accent">{it.cta}</Link>}
          </li>
        ))}
      </ol>
    </Panel>
  );
}

function SoloTask({ s }: { s: CoachState }) {
  const [later, setLater] = useState(false);
  const done = s.course.soloDone;
  const solo = () => update((st) => ({ ...st, mission: { ...st.mission, posted: true }, course: { ...st.course, soloAssigned: true, soloDone: true }, skills: { ...st.skills, xmas: 'solo' } }));
  // 홈의 "혼자 해 보기" 카드에서 #solo로 들어오면 이 카드로 내려 준다
  useEffect(() => {
    if (window.location.hash === '#solo') document.getElementById('solo')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);
  return (
    <Panel className="coach-rise" as="section">
      <div id="solo" className="scroll-mt-4" />
      <p className="text-[17px] font-bold">혼자 해 보기 과제</p>
      <p className="mt-1 text-[15px] text-body">다음 주에 소식 1개를 초안 없이 혼자 올리기</p>
      {done ? (
        <div className="coach-pop mt-4 flex items-center gap-3 rounded-[14px] bg-accent-soft p-3.5">
          <Stamp label="혼자" size={52} />
          <p className="text-[14px] leading-relaxed"><b>혼자 함 도장을 찍었어요.</b> 기본기 지도의 &lsquo;시즌 사전예약&rsquo; 칸이 바뀌었어요.</p>
        </div>
      ) : (
        <>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button type="button" onClick={solo} className={BTN.primary}>혼자 올렸어요</button>
            <button type="button" onClick={() => setLater(true)} className={BTN.outline}>아직 못 했어요</button>
          </div>
          <p className="mt-2 text-[13px] leading-relaxed text-body">
            {later ? <>괜찮아요. 다음 주에 다시 알려 드릴게요. 막히면 <Link href="/course/p5" className="font-semibold text-accent underline">레디셋 코스</Link>에서 힌트를 열어 보세요.</> : <>좋아요. 캡처 1장을 보내 주시면 기본기 지도에 &lsquo;혼자 함&rsquo; 도장을 찍어 드려요.</>}
          </p>
        </>
      )}
    </Panel>
  );
}

// ───────── 캘린더·매출 주기 ─────────

function Calendar({ s }: { s: CoachState }) {
  return (
    <>
      <ExecCalendar s={s} />
      <SalesCycle s={s} />
    </>
  );
}

/** 기기 시간대 기준 날짜 (QR 예약 시각 → 그날) */
function localDay(ms: number) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * 마케팅 실행 캘린더: 한 달 달력에 점검일·실행일·캠페인 기간·마감일·그날 QR 예약 수만 표시한다.
 * (날씨·새 가게 표시는 실제 데이터를 받을 수 없어 뺐다. 사용자 평가 피드백 12/12)
 */
function ExecCalendar({ s }: { s: CoachState }) {
  const today = demoToday(s);
  const start = startDayOf(s);
  const done = s.mission.done ? s.doneDay : undefined;
  const base = done ?? start;
  const [shift, setShift] = useState(0);
  const first = new Date(`${base.slice(0, 7)}-01T00:00:00Z`);
  first.setUTCMonth(first.getUTCMonth() + shift);
  const y = first.getUTCFullYear();
  const mo = first.getUTCMonth();
  const days = new Date(Date.UTC(y, mo + 1, 0)).getUTCDate();
  const lead = (first.getUTCDay() + 6) % 7; // 월요일부터
  const iso = (d: number) => `${y}-${String(mo + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const qrBy: Record<string, number> = {};
  s.qr.forEach((e) => { const k = localDay(e.at); qrBy[k] = (qrBy[k] ?? 0) + 1; });
  const inCampaign = (d: string) => !!done && d >= done && d <= XMAS.deadline;
  const tag = (d: string) => (d === XMAS.deadline ? '마감' : d === done ? '실행' : d === start ? '점검' : '');

  return (
    <Panel className="coach-rise">
      <div className="flex items-center justify-between">
        <p className="text-[17px] font-bold">마케팅 실행 캘린더</p>
        <div className="flex items-center gap-1">
          <button type="button" aria-label="이전 달" onClick={() => setShift(shift - 1)} className="flex size-9 items-center justify-center rounded-full text-[18px] text-sub">‹</button>
          <span className="min-w-[64px] text-center text-[14px] font-bold tabular-nums">{y}.{mo + 1}</span>
          <button type="button" aria-label="다음 달" onClick={() => setShift(shift + 1)} className="flex size-9 items-center justify-center rounded-full text-[18px] text-sub">›</button>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-7 gap-1 text-center text-[11px] text-sub">
        {['월', '화', '수', '목', '금', '토', '일'].map((w) => <span key={w}>{w}</span>)}
      </div>
      <ol className="mt-1 grid grid-cols-7 gap-1" aria-label={`${mo + 1}월 달력`}>
        {Array.from({ length: lead }, (_, i) => <li key={`e${i}`} aria-hidden />)}
        {Array.from({ length: days }, (_, i) => {
          const d = iso(i + 1);
          const t = tag(d);
          const n = qrBy[d] ?? 0;
          return (
            <li key={d} aria-label={`${mo + 1}월 ${i + 1}일${t ? ` ${t}` : ''}${n ? ` QR 예약 ${n}건` : ''}`}
              className={`flex min-h-[52px] flex-col items-center rounded-[10px] pt-1 pb-0.5 ${inCampaign(d) ? 'bg-highlight-soft' : ''} ${d === today ? 'ring-2 ring-ink' : ''}`}>
              <span className={`text-[13px] tabular-nums ${d === today ? 'font-bold' : 'text-body'}`}>{i + 1}</span>
              {t && <span className={`mt-0.5 rounded-full px-1 text-[9px] leading-[14px] font-bold ${t === '실행' ? 'bg-accent text-bg' : t === '마감' ? 'bg-ink text-bg' : 'bg-off text-ink'}`}>{t}</span>}
              {n > 0 && <span className="mt-auto text-[10px] font-bold text-good tabular-nums">QR {n}</span>}
            </li>
          );
        })}
      </ol>
      <p className="mt-3 flex flex-wrap gap-x-3 gap-y-1.5 text-[12px] text-body">
        <span className="flex items-center gap-1"><span className="size-2.5 rounded-[3px] bg-highlight" />캠페인 기간 (실행~마감)</span>
        <span className="flex items-center gap-1"><span className="size-2.5 rounded-[3px] ring-2 ring-ink" />오늘</span>
        <span className="flex items-center gap-1"><b className="text-[11px] text-good">QR n</b>그날 들어온 예약</span>
      </p>
      {!done && <p className="mt-2 text-[13px] text-sub">미션에서 [고! 실행 완료]를 누르면 그날부터 마감까지 캠페인 기간이 칠해져요.</p>}
    </Panel>
  );
}

function SalesCycle({ s }: { s: CoachState }) {
  const weeks = recordWeeks(s);
  const [pos, setPos] = useState<string>(POS_GUIDES[0].id);
  const [fill8, setFill8] = useState(false);
  const ready = weeks >= 4;
  const high = weeks >= 8;
  const guide = POS_GUIDES.find((g) => g.id === pos) ?? POS_GUIDES[0];
  const maxW = Math.max(...SALES_WEEKDAY.map((d) => d.v));
  const upload = () => update((st) => ({ ...st, posUploaded: true }));

  const posPicker = (
    <>
      <p className="mt-4 text-[14px] font-bold">쓰는 포스를 고르면 받는 법을 알려 드려요</p>
      <div className="mt-2 grid grid-cols-3 gap-2">
        {POS_GUIDES.map((g) => (
          <button key={g.id} type="button" onClick={() => setPos(g.id)} aria-pressed={pos === g.id}
            className={`min-h-12 rounded-[12px] border-[1.5px] px-1 text-[13px] font-bold ${pos === g.id ? 'border-accent bg-accent text-bg' : 'border-off bg-bg'}`}>{g.label}</button>
        ))}
      </div>
      <ol className="mt-3 flex flex-col gap-1 text-[14px] text-body">
        {guide.steps.map((t, i) => <li key={t}>{i + 1}. {t}</li>)}
      </ol>
      <button type="button" onClick={upload} className={`${BTN.dark} mt-4 w-full`}>예시 포스 파일 올리기</button>
      <p className="mt-1.5 text-center text-[12px] text-sub">시연용 예시 파일이에요. 메뉴 이름은 포스마다 다를 수 있어요 [확인 필요].</p>
    </>
  );

  if (!ready) {
    return (
      <Panel className="coach-rise">
        <p className="text-[17px] font-bold">매출 주기</p>
        <p className="mt-2 text-[15px]">아직 기록이 쌓이는 중이에요 ({weeks}/8주)</p>
        <div className="mt-2 grid grid-cols-8 gap-1" aria-hidden>
          {Array.from({ length: 8 }, (_, i) => <span key={i} className={`h-2 rounded-full ${i < weeks ? 'bg-accent' : 'bg-off'}`} />)}
        </div>
        <p className="mt-3 text-[14px] leading-relaxed text-body">포스 엑셀을 올리면 지난 기록으로 바로 채워요. 집계만 남기고 원본 파일은 버려요.</p>
        {posPicker}
        <Link href="/close" className={`${BTN.outline} mt-2 w-full`}>30초 마감 기록으로 쌓기</Link>
      </Panel>
    );
  }

  return (
    <Panel className="coach-rise">
      <div className="flex items-center justify-between">
        <p className="text-[17px] font-bold">매출 주기</p>
        <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${high ? 'bg-good-soft text-good' : 'bg-highlight-soft text-ink'}`}>{high ? '신뢰도 높음' : '신뢰도 낮음'}</span>
      </div>
      <p className="mt-1 text-[13px] text-sub">{weeks}주 집계 · 원본 파일은 버렸어요 · 예시</p>

      <p className="mt-4 text-[14px] font-bold">요일별 평균 매출</p>
      <div className="mt-2 flex h-[120px] items-end gap-2" role="img" aria-label={SALES_WEEKDAY.map((d) => `${d.d} ${d.v}만 원`).join(', ')}>
        {SALES_WEEKDAY.map((d, i) => (
          <div key={d.d} className="flex flex-1 flex-col items-center gap-1.5">
            <div className={`coach-bar w-full rounded-[6px] ${d.v === maxW ? 'bg-accent' : 'bg-accent-2'}`} style={{ height: `${(d.v / maxW) * 92}px`, animationDelay: `${i * 40}ms` }} />
            <span className="text-[12px] text-body">{d.d}</span>
          </div>
        ))}
      </div>

      <p className="mt-4 text-[14px] font-bold">시간대별 평균 매출</p>
      <ul className="mt-2 flex flex-col gap-2.5">
        {SALES_SLOT.map((d) => (
          <li key={d.d} className="grid grid-cols-[84px_1fr] items-center gap-2 text-[14px]">
            <span>{d.d} {d.sub}</span>
            <span className="h-2.5 overflow-hidden rounded-full bg-soft">
              <span className={`coach-bar block h-full rounded-full ${d.d === '오후' ? 'bg-highlight' : 'bg-accent'}`} style={{ width: `${d.v}%`, transformOrigin: 'left' }} />
            </span>
          </li>
        ))}
      </ul>

      <p className="mt-4 rounded-[14px] bg-highlight-soft px-4 py-3 text-[14px] leading-relaxed font-bold">비는 시간: 평일 오후 2~5시. <Term t="타임 오퍼" /> 미션 후보로 올려 둘게요.</p>
      <p className="mt-3 text-[14px] leading-relaxed text-body">캠페인 기간 화요일 매출은 직전 4주 화요일 평균보다 12% 높았어요(예시). 날씨·행사 같은 다른 이유가 섞였을 수 있어서 캠페인 덕분이라고 단정하진 않을게요.</p>
      <p className="mt-2 text-[12px] text-sub">믿을 수 있는 정도: 4주 낮음 · 8주 높음</p>

      {!high && (fill8 ? posPicker : (
        <button type="button" onClick={() => setFill8(true)} className="mt-3 text-[14px] font-semibold text-accent">포스 파일로 8주 채우기 ›</button>
      ))}
    </Panel>
  );
}

// ───────── 한 달·기본기 ─────────

function Month({ s }: { s: CoachState }) {
  const router = useRouter();
  const [celebrate, setCelebrate] = useState(false);
  const [resetAsk, setResetAsk] = useState(false);
  const locked = s.weekOffset < 4;

  return (
    <>
      <Panel className="flex items-center gap-2 py-3">
        <span className="min-w-0 flex-1 text-[14px] text-sub">시연용: 지금 {s.weekOffset + 1}주차</span>
        <button type="button" disabled={!locked} onClick={() => { skipFourWeeks(); window.scrollTo({ top: 0 }); }} className="min-h-11 rounded-[12px] bg-ink px-3.5 text-[14px] font-bold text-bg disabled:bg-off">4주 넘기기</button>
        <button type="button" onClick={() => setResetAsk(true)} className="min-h-11 rounded-[12px] border-[1.5px] border-off bg-bg px-3.5 text-[14px] font-bold">초기화</button>
      </Panel>

      {locked ? (
        <Panel className="coach-rise text-center">
          <Display as="p" className="text-[22px]">한 달 리포트는 4주 뒤에 열려요</Display>
          <p className="mt-2 text-[14px] text-sub">늘어난 이익, 매출 주기, 기본기 지도를 한 번에 보여 드려요.</p>
          <div className="mx-auto mt-4 grid max-w-[200px] grid-cols-4 gap-1" aria-hidden>
            {[0, 1, 2, 3].map((i) => <span key={i} className={`h-2 rounded-full ${i <= s.weekOffset ? 'bg-accent' : 'bg-off'}`} />)}
          </div>
          <p className="mt-1.5 text-[12px] text-sub">{s.weekOffset + 1}/4주</p>
        </Panel>
      ) : (
        <MonthReport s={s} onLevelUp={() => { setCelebrate(true); update((st) => ({ ...st, levelUpSeen: true })); }} />
      )}

      <Sheet open={resetAsk} onClose={() => setResetAsk(false)} title="처음부터 다시 할까요?">
        <p className="text-[15px] text-body">이 폰의 시연 기록(처음 만나기, 미션, QR 예약, 기본기)을 모두 지워요. 영상을 다시 찍을 때 써요.</p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button type="button" onClick={() => setResetAsk(false)} className={BTN.outline}>그대로 두기</button>
          <button type="button" onClick={() => { resetCoach(); router.replace('/start'); }} className={BTN.dark}>지우고 시작</button>
        </div>
      </Sheet>

      {celebrate && <LevelUp onClose={() => setCelebrate(false)} />}
    </>
  );
}

const RATE_ROWS = [['drink', '음료'], ['bakery', '빵·디저트'], ['cake', '홀케이크']] as const;

function MonthReport({ s, onLevelUp }: { s: CoachState; onLevelUp: () => void }) {
  const { sales, cost, event, profit } = confirmedProfit(s);
  const qtySum = s.qr.reduce((n, e) => n + e.qty, 0);
  const solo = soloCount(s);
  const up = canLevelUp(s);
  const setRate = (k: (typeof RATE_ROWS)[number][0], d: number) =>
    update((st) => ({ ...st, costRates: { ...st.costRates, [k]: Math.min(90, Math.max(5, st.costRates[k] + d)) } }));

  return (
    <>
      <Panel className="coach-pop">
        <div className="flex items-center justify-between">
          <p className="text-[17px] font-bold">이번 캠페인으로 늘어난 이익</p>
          <Ex />
        </div>
        <Display as="p" className="mt-2 text-[48px] leading-none text-accent tabular-nums">{profit >= 0 ? '+' : '−'}<Won v={Math.abs(profit)} /></Display>
        <div className="mt-4 rounded-[14px] bg-soft p-4 text-[14px] leading-relaxed text-body tabular-nums">
          <p>예약 매출 {qtySum}개 × {XMAS.price.toLocaleString()}원 = {sales.toLocaleString()}원</p>
          <p>− 원가 (홀케이크 {s.costRates.cake}%) {cost.toLocaleString()}원</p>
          <p>− 행사 비용 (POP 출력 등) {event.toLocaleString()}원</p>
        </div>
        <p className="mt-2 text-[12px] text-sub">QR로 확인된 손님만 셌어요. 그래서 이 숫자는 최소값이에요. <Term t="확인된 추가 이익">용어 풀이</Term></p>

        <p className="mt-5 text-[14px] font-bold">원가율 · 참고값으로 채웠어요. 우리 가게에 맞게 고칠 수 있어요.</p>
        <ul className="mt-2 flex flex-col gap-2">
          {RATE_ROWS.map(([k, label]) => (
            <li key={k} className="flex items-center justify-between">
              <span className="text-[15px]">{label}</span>
              <span className="flex items-center gap-2">
                <button type="button" aria-label={`${label} 원가율 낮추기`} onClick={() => setRate(k, -5)} className="flex size-11 items-center justify-center rounded-[10px] border-[1.5px] border-off bg-bg text-[18px] font-bold">−</button>
                <span className="w-12 text-center text-[15px] font-bold tabular-nums">{s.costRates[k]}%</span>
                <button type="button" aria-label={`${label} 원가율 높이기`} onClick={() => setRate(k, 5)} className="flex size-11 items-center justify-center rounded-[10px] border-[1.5px] border-off bg-bg text-[18px] font-bold">+</button>
              </span>
            </li>
          ))}
        </ul>

        <div className="mt-5 flex items-center justify-between border-t border-line pt-4">
          <span className="text-[15px]">보조 지표: 플레이스 <Term t="저장" /> 수</span>
          <b className="text-[17px] text-good">+{MONTH_EXAMPLE.placeLift}%</b>
        </div>
        <p className="mt-1 text-[12px] text-sub">함께 늘었지만 이 캠페인 덕분이라고 단정하지는 않아요 (예시).</p>
      </Panel>

      <Panel className="coach-rise">
        <div className="flex items-center justify-between">
          <p className="text-[17px] font-bold">기본기 지도</p>
          <span className="text-[13px] text-sub">혼자 함 {solo}/{SKILLS.length}</span>
        </div>
        <SkillMap skills={s.skills} />
        <p className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-sub">
          <span className="flex items-center gap-1"><span className="size-2.5 rounded-full bg-accent" />혼자 함</span>
          <span className="flex items-center gap-1"><span className="size-2.5 rounded-full bg-accent-soft" />같이 함</span>
          <span className="flex items-center gap-1"><span className="size-2.5 rounded-full border border-dashed border-accent" />배우는 중</span>
          <span className="flex items-center gap-1"><span className="size-2.5 rounded-full border border-dashed border-off" />아직</span>
        </p>
      </Panel>

      {up ? (
        <section className="coach-pop rounded-card bg-accent p-5 text-center text-bg">
          <p className="text-[13px] font-bold opacity-90">혼자 함 {solo}칸 · 1단계 졸업</p>
          <Display as="p" className="mt-1 text-[26px] text-bg">2단계가 열렸어요!</Display>
          <p className="mt-1 text-[14px] opacity-90">이제 코치가 고른 1안 대신, 사장님이 핵심 조건을 직접 골라요.</p>
          <button type="button" onClick={onLevelUp} className="coach-shine mt-4 min-h-13 w-full rounded-button bg-bg text-[16px] font-bold text-accent">2단계 열기</button>
        </section>
      ) : (
        <Panel tone="soft" className="text-center text-[14px] text-sub">혼자 함 {LEVEL_UP_SOLO - solo}칸 더 채우면 2단계가 열려요.</Panel>
      )}
      <p className="px-1 text-center text-[12px] text-sub">{dateLabel(startDayOf(s))}~{dateLabel(addDays(startDayOf(s), 27))} · 4주 기록</p>
    </>
  );
}

const STAMP: Record<SkillState, { label: string; tone: 'accent' | 'soft' | 'line' }> = {
  solo: { label: '혼자', tone: 'accent' },
  together: { label: '같이', tone: 'soft' },
  learning: { label: '배움', tone: 'line' },
  none: { label: '', tone: 'line' },
};

function SkillMap({ skills }: { skills: Record<string, SkillState> }) {
  return (
    <ul className="mt-4 grid grid-cols-4 gap-x-2 gap-y-4">
      {SKILLS.map((k, i) => {
        const v = skills[k.id] ?? 'none';
        return (
          <li key={k.id} className="coach-rise flex flex-col items-center gap-1.5 text-center" style={{ animationDelay: `${i * 30}ms` }}>
            <span className={v === 'none' ? 'opacity-50' : ''}><Stamp label={STAMP[v].label} size={52} tone={STAMP[v].tone} /></span>
            <span className={`text-[11px] leading-tight ${v === 'solo' ? 'font-bold text-ink' : 'text-sub'}`}>{k.label}</span>
          </li>
        );
      })}
    </ul>
  );
}

function LevelUp({ onClose }: { onClose: () => void }) {
  return (
    <div className="coach-fade fixed inset-0 z-[60] flex items-center justify-center bg-overlay px-6" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label="2단계 열림" onClick={(e) => e.stopPropagation()} className="coach-pop relative w-full max-w-[360px] overflow-hidden rounded-[28px] bg-bg px-6 pt-9 pb-6 text-center">
        <div className="mx-auto flex justify-center gap-1.5">
          {['레디', '셋', '고'].map((t) => <span key={t} className="rounded-[10px] bg-accent px-3 py-1.5 font-display text-[18px] text-bg"><span className="glyph-mid">{t}</span></span>)}
        </div>
        <p className="mt-4 text-[13px] font-bold text-accent">1단계 졸업</p>
        <Display as="h2" className="mt-1 text-[28px]">2단계가 열렸어요</Display>
        <p className="mt-2 text-[15px] leading-relaxed text-body">다음 미션 <b>&lsquo;비는 시간을 채우는 타임 오퍼&rsquo;</b>에서는<br />사장님이 핵심 조건을 직접 골라요.</p>
        <Link href="/mission" className={`${BTN.primary} mt-6 w-full`}>2단계 미션 보러 가기</Link>
        <button type="button" onClick={onClose} className="mt-2 min-h-11 w-full text-[14px] text-sub">나중에</button>
      </div>
    </div>
  );
}
