'use client';

/**
 * 결과 탭 (2026-12-12 개편, 리포트).
 * - 이번 주: 이번 주 캘린더(점검·미션·실행·콘텐츠·QR·마감) → 할 일 달성률 → 올린 콘텐츠(인스타 링크·반응) → QR 성적·배운 것 → 혼자 해 보기
 * - 한 달: 실행률(%) → 성장 추이(매출·플레이스 방문자·인스타 팔로워·QR, 지난주 대비 %, [숫자 넣기]) → 늘어난 이익·기본기 지도 → 매출 주기
 * 값마다 출처(실제 · 입력 · 예시)를 붙인다. QR로 확인된 것만 "효과"라고 말한다.
 */
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { SourceTag } from '@/components/coach/SourceTag';
import { BTN, CH_BG, Display, Ex, Panel, Segmented, Sheet, Stamp, Term, Won, useHash } from '@/components/coach/ui';
import { instaMe, instaMedia } from '@/lib/connect/client';
import { useKeys } from '@/lib/connect/keys';
import type { InstaMedia } from '@/lib/connect/types';
import { GROWTH, growthSeries, lastChange, localDay, rate, recentWeeks, weekTasks } from '@/lib/coach/report';
import {
  CHANNELS, JUDGE, LEVEL_UP_SOLO, MONTH_EXAMPLE, POS_GUIDES, SALES_SLOT, SALES_WEEKDAY, SKILLS, XMAS,
  type Channel, type SkillState,
} from '@/lib/coach/seed';
import {
  addDays, canLevelUp, confirmedProfit, dateLabel, demoToday, qrByChannel, startDayOf, recordWeeks, resetCoach, setMetric, skipFourWeeks, soloCount, update, useCoach, useMounted, weekStart,
  type CoachState, type ContentItem, type MetricKey,
} from '@/lib/coach/state';

type Tab = 'week' | 'month';
const TABS: { id: Tab; label: string }[] = [
  { id: 'week', label: '이번 주' },
  { id: 'month', label: '한 달' },
];
const CH_ORDER: Channel[] = ['pop', 'naver', 'insta'];

export default function ResultPage() {
  const s = useCoach();
  const mounted = useMounted();
  const hash = useHash();
  const [picked, setPicked] = useState<Tab | null>(null);
  const fromHash = hash === 'month' ? 'month' : hash === 'week' || hash === 'calendar' || hash === 'solo' ? 'week' : null;
  const tab: Tab = picked ?? fromHash ?? 'week';

  // 이번 주 리포트를 봤다고 기록한다 (홈 4칸의 "리포트")
  useEffect(() => {
    if (!mounted) return;
    const monday = weekStart(demoToday(s));
    if (s.reportSeen !== monday) update((st) => ({ ...st, reportSeen: monday }));
  }, [mounted, s]);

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
          <p className="text-[13px] text-sub">무엇을 했고, 어떻게 바뀌었는지</p>
        </div>
        <span className="text-[12px] text-sub">{mounted ? `${dateLabel(demoToday(s))} 기준` : ''}</span>
      </header>
      <Segmented items={TABS} value={tab} onChange={choose} />
      {!mounted ? <div className="h-60 animate-pulse rounded-card bg-bg" /> : tab === 'week' ? <Week s={s} /> : <Month s={s} />}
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

const KIND_LABEL: Record<ContentItem['kind'], string> = { reels: '릴스', post: '게시물', news: '소식', event: '행사' };
const KIND_CLS: Record<ContentItem['kind'], string> = { reels: 'bg-insta text-bg', post: 'bg-insta/15 text-insta', news: 'bg-good-soft text-good', event: 'bg-highlight text-ink' };
const HOW_LABEL: Record<ContentItem['how'], string> = { instagram: '인스타에 게시', saved: '휴대폰에 저장', shared: '올림', copied: '글 복사', planned: '기획' };
const WD = ['월', '화', '수', '목', '금', '토', '일'];

function Week({ s }: { s: CoachState }) {
  const [full, setFull] = useState(false);
  const today = demoToday(s);
  const monday = weekStart(today);
  const tasks = weekTasks(s, monday);
  const r = rate(tasks);
  return (
    <>
      <WeekStrip s={s} monday={monday} today={today} />
      <button type="button" onClick={() => setFull(!full)} aria-expanded={full} className="-mt-1 min-h-10 text-[13px] font-bold text-accent">{full ? '한 달 달력 접기' : '한 달 달력 펼치기'}</button>
      {full && <ExecCalendar s={s} />}

      <Panel className="coach-rise">
        <div className="flex items-end justify-between">
          <p className="text-[17px] font-bold">이번 주 할 일</p>
          <p className="text-[14px] font-bold tabular-nums"><span className="font-display text-[30px] text-accent">{r.pct}%</span> <span className="text-sub">{r.done}/{r.total}</span></p>
        </div>
        <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-soft"><div className="coach-bar h-full rounded-full bg-accent" style={{ width: `${r.pct}%`, transformOrigin: 'left' }} /></div>
        <ul className="mt-3 flex flex-col gap-1.5">
          {tasks.map((t) => (
            <li key={t.id}>
              <Link href={t.href} className="flex items-center gap-3 rounded-[12px] bg-soft px-3 py-2.5">
                <span className={`flex size-6 shrink-0 items-center justify-center rounded-full text-[12px] font-bold ${t.done ? 'bg-accent text-bg' : 'border-2 border-off bg-bg'}`}>{t.done ? '✓' : ''}</span>
                <span className={`min-w-0 flex-1 text-[14px] font-semibold ${t.done ? 'text-sub' : ''}`}>{t.label}</span>
                {t.progress && <span className="text-[12px] font-bold text-sub tabular-nums">{t.progress}</span>}
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-[11px] text-sub">목표 숫자(콘텐츠 2건, 마감 기록 3일)는 가정값이에요.</p>
      </Panel>

      <ContentList s={s} monday={monday} />

      <QrPanel s={s} />

      {s.mission.accepted && <SoloTask s={s} />}

      {s.weekOffset < 4 && (
        <button type="button" onClick={() => { skipFourWeeks(); window.scrollTo({ top: 0 }); }} className="min-h-12 rounded-button border-2 border-dashed border-off text-[14px] font-semibold text-sub">
          시연 도구 · 4주 넘기기
        </button>
      )}
    </>
  );
}

/** 이번 주 7일 캘린더: 그날 한 일을 작은 표시로 */
function WeekStrip({ s, monday, today }: { s: CoachState; monday: string; today: string }) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const qrBy: Record<string, number> = {};
  s.qr.forEach((e) => { const k = localDay(e.at); qrBy[k] = (qrBy[k] ?? 0) + 1; });
  const items = (d: string) => {
    const out: { t: string; cls: string }[] = [];
    if (s.checkDay === d) out.push({ t: '점검', cls: 'bg-off text-ink' });
    if (s.missionDay === d) out.push({ t: '미션', cls: 'bg-accent-soft text-accent' });
    if (s.doneDay === d) out.push({ t: '실행', cls: 'bg-accent text-bg' });
    (s.contents ?? []).filter((c) => c.day === d).forEach((c) => out.push({ t: KIND_LABEL[c.kind], cls: KIND_CLS[c.kind] }));
    if (d === XMAS.deadline) out.push({ t: '마감', cls: 'bg-ink text-bg' });
    return out;
  };
  return (
    <Panel className="coach-rise px-3">
      <div className="flex items-center justify-between px-1">
        <p className="text-[17px] font-bold">이번 주 캘린더</p>
        <p className="text-[12px] text-sub">{dateLabel(monday)} ~ {dateLabel(days[6])}</p>
      </div>
      <ol className="mt-3 grid grid-cols-7 gap-1">
        {days.map((d, i) => {
          const list = items(d);
          const n = qrBy[d] ?? 0;
          const closed = s.closeLogs.some((l) => l.day === d);
          return (
            <li key={d} aria-label={`${dateLabel(d)} ${list.map((x) => x.t).join(' ')}${n ? ` QR ${n}건` : ''}${closed ? ' 마감 기록' : ''}`}
              className={`flex min-h-[112px] flex-col items-center gap-0.5 rounded-[12px] px-0.5 pt-1.5 pb-1 ${d === today ? 'bg-accent-soft ring-2 ring-accent' : 'bg-soft'}`}>
              <span className="text-[10px] text-sub">{WD[i]}</span>
              <span className={`text-[14px] tabular-nums ${d === today ? 'font-bold text-accent' : 'font-semibold'}`}>{Number(d.slice(8))}</span>
              {list.slice(0, 3).map((x, j) => <span key={j} className={`w-full truncate rounded-[5px] px-0.5 text-center text-[9px] leading-[15px] font-bold ${x.cls}`}>{x.t}</span>)}
              {list.length > 3 && <span className="text-[9px] text-sub">+{list.length - 3}</span>}
              <span className="mt-auto flex flex-col items-center">
                {n > 0 && <span className="text-[10px] font-bold text-good tabular-nums">QR {n}</span>}
                {closed && <span className="text-[10px]" aria-hidden>🌙</span>}
              </span>
            </li>
          );
        })}
      </ol>
      <p className="mt-2 px-1 text-[11px] text-sub">점검 · 미션 · 실행 · 릴스·게시물·소식·행사 · QR 예약 수 · 🌙 마감 기록</p>
    </Panel>
  );
}

/** 이번 주 올린 콘텐츠 (인스타에 올린 것은 링크와 반응까지) */
function ContentList({ s, monday }: { s: CoachState; monday: string }) {
  const keys = useKeys();
  const [media, setMedia] = useState<InstaMedia[] | null>(null);
  const end = addDays(monday, 6);
  const list = (s.contents ?? []).filter((c) => c.day >= monday && c.day <= end).sort((a, b) => b.at - a.at);
  const posted = list.filter((c) => c.how !== 'planned').length;
  const hasIg = list.some((c) => c.mediaId);

  useEffect(() => {
    if (!keys.igToken || !hasIg) return;
    let alive = true;
    instaMedia().then((r) => alive && r.source === 'api' && setMedia(r.data));
    return () => { alive = false; };
  }, [keys.igToken, hasIg]);

  return (
    <Panel className="coach-rise">
      <div className="flex items-end justify-between">
        <p className="text-[17px] font-bold">이번 주 올린 콘텐츠</p>
        <p className="text-[14px] font-bold"><span className="font-display text-[26px] tabular-nums">{posted}</span>건</p>
      </div>
      {list.length === 0 ? (
        <div className="mt-3 rounded-[12px] bg-soft p-4 text-center">
          <p className="text-[14px] text-sub">아직 올린 게 없어요.</p>
          <Link href="/mission" className={`${BTN.dark} mt-3 min-h-12 w-full`}>미션 탭에서 만들기</Link>
        </div>
      ) : (
        <ul className="mt-3 divide-y divide-line">
          {list.map((c) => {
            const m = media?.find((x) => x.id === c.mediaId);
            return (
              <li key={c.id} className="flex items-center gap-2.5 py-2.5">
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${KIND_CLS[c.kind]}`}>{KIND_LABEL[c.kind]}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-semibold">{c.title}</span>
                  <span className="block text-[12px] text-sub">{dateLabel(c.day)} · {HOW_LABEL[c.how]}{c.example ? ' · 예시' : ''}{m ? ` · ♥ ${m.likes} · 댓글 ${m.comments}` : ''}</span>
                </span>
                {c.link && <a href={c.link} target="_blank" rel="noreferrer" className="shrink-0 rounded-full bg-soft px-2.5 py-1 text-[12px] font-bold text-accent">보기 ↗</a>}
              </li>
            );
          })}
        </ul>
      )}
      {!keys.igToken && list.some((c) => c.kind === 'reels' || c.kind === 'post') && <p className="mt-2 text-[12px] text-sub">인스타를 연결하면 좋아요·댓글 수도 여기에 나와요 (설정).</p>}
    </Panel>
  );
}

/** QR 성적과 이번 주에 배운 것 한 줄 (크리스마스 사전예약) */
function QrPanel({ s }: { s: CoachState }) {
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
      <Panel className="coach-rise">
        <p className="text-[17px] font-bold">손님 QR 성적</p>
        <p className="mt-1 text-[14px] text-sub">행사에 QR을 붙이면 어느 채널에서 손님이 왔는지 여기에 세어져요.</p>
        <Link href="/mission" className={`${BTN.outline} mt-3 min-h-12 w-full`}>미션 보러 가기</Link>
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
          <p className="text-[17px] font-bold">크리스마스 사전예약 QR</p>
          {ex && <Ex />}
        </div>
        <div className="mt-1 flex items-end justify-between">
          <Display as="p" className="text-[46px] leading-none tabular-nums">{total}건</Display>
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
        <p className="mt-3 text-[12px] text-sub">QR로 확인된 예약만 셌어요. 전화·현장 예약은 빠져 있어서 실제보다 적게 보일 수 있어요. 잘됐어요 = 목표의 3분의 1 이상 (가정값).</p>
      </Panel>

      <section className="coach-rise rounded-card bg-ink p-5 text-bg">
        <p className="text-[14px] font-bold text-highlight">이번 주에 배운 것 한 줄</p>
        <p className="mt-2 text-[16px] leading-relaxed">{lesson}</p>
        {total > 0 && by[weakest] < top && (
          <p className="mt-3 text-[13px] leading-relaxed text-deep-sub">다음 주 제안: {CHANNELS[weakest].label}는 {by[weakest]}건이에요. {weakest === 'insta' ? <><Term t="스토리" />에 남은 수량을 올려 보세요.</> : weakest === 'naver' ? <><Term t="소식" />을 한 번 더 올려 마감 날짜를 알려 보세요.</> : <>POP를 손님 눈높이로 옮겨 보세요.</>}</p>
        )}
      </section>
    </>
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

// ───────── 달력 (펼쳐 보기) ─────────

/**
 * 마케팅 실행 캘린더: 한 달 달력에 점검일·실행일·캠페인 기간·마감일·그날 콘텐츠·QR 예약 수를 표시한다.
 * (날씨·새 가게 표시는 실제 데이터를 받을 수 없어 뺐다. 사용자 평가 피드백 12/12)
 */
function ExecCalendar({ s }: { s: CoachState }) {
  const today = demoToday(s);
  const start = s.checkDay ?? startDayOf(s);
  const done = s.mission.done ? s.doneDay : undefined;
  const [shift, setShift] = useState(0);
  const first = new Date(`${today.slice(0, 7)}-01T00:00:00Z`);
  first.setUTCMonth(first.getUTCMonth() + shift);
  const y = first.getUTCFullYear();
  const mo = first.getUTCMonth();
  const days = new Date(Date.UTC(y, mo + 1, 0)).getUTCDate();
  const lead = (first.getUTCDay() + 6) % 7; // 월요일부터
  const iso = (d: number) => `${y}-${String(mo + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const qrBy: Record<string, number> = {};
  s.qr.forEach((e) => { const k = localDay(e.at); qrBy[k] = (qrBy[k] ?? 0) + 1; });
  const cBy: Record<string, number> = {};
  (s.contents ?? []).filter((c) => c.how !== 'planned').forEach((c) => { cBy[c.day] = (cBy[c.day] ?? 0) + 1; });
  const inCampaign = (d: string) => !!done && d >= done && d <= XMAS.deadline;
  const tag = (d: string) => (d === XMAS.deadline ? '마감' : d === done ? '실행' : d === s.missionDay ? '미션' : d === start ? '점검' : '');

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
        {WD.map((w) => <span key={w}>{w}</span>)}
      </div>
      <ol className="mt-1 grid grid-cols-7 gap-1" aria-label={`${mo + 1}월 달력`}>
        {Array.from({ length: lead }, (_, i) => <li key={`e${i}`} aria-hidden />)}
        {Array.from({ length: days }, (_, i) => {
          const d = iso(i + 1);
          const t = tag(d);
          const n = qrBy[d] ?? 0;
          const c = cBy[d] ?? 0;
          return (
            <li key={d} aria-label={`${mo + 1}월 ${i + 1}일${t ? ` ${t}` : ''}${c ? ` 콘텐츠 ${c}건` : ''}${n ? ` QR 예약 ${n}건` : ''}`}
              className={`flex min-h-[56px] flex-col items-center rounded-[10px] pt-1 pb-0.5 ${inCampaign(d) ? 'bg-highlight-soft' : ''} ${d === today ? 'ring-2 ring-ink' : ''}`}>
              <span className={`text-[13px] tabular-nums ${d === today ? 'font-bold' : 'text-body'}`}>{i + 1}</span>
              {t && <span className={`mt-0.5 rounded-full px-1 text-[9px] leading-[14px] font-bold ${t === '실행' ? 'bg-accent text-bg' : t === '마감' ? 'bg-ink text-bg' : t === '미션' ? 'bg-accent-soft text-accent' : 'bg-off text-ink'}`}>{t}</span>}
              {c > 0 && <span className="text-[10px] font-bold text-insta tabular-nums">글 {c}</span>}
              {n > 0 && <span className="mt-auto text-[10px] font-bold text-good tabular-nums">QR {n}</span>}
            </li>
          );
        })}
      </ol>
      <p className="mt-3 flex flex-wrap gap-x-3 gap-y-1.5 text-[12px] text-body">
        <span className="flex items-center gap-1"><span className="size-2.5 rounded-[3px] bg-highlight" />캠페인 기간</span>
        <span className="flex items-center gap-1"><span className="size-2.5 rounded-[3px] ring-2 ring-ink" />오늘</span>
        <span className="flex items-center gap-1"><b className="text-[11px] text-insta">글 n</b>올린 콘텐츠</span>
        <span className="flex items-center gap-1"><b className="text-[11px] text-good">QR n</b>그날 예약</span>
      </p>
    </Panel>
  );
}

// ───────── 한 달 ─────────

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

      <ExecRate s={s} />
      <Growth s={s} />

      {locked ? (
        <Panel className="coach-rise text-center">
          <Display as="p" className="text-[20px]">늘어난 이익·기본기 지도는 4주 뒤에 열려요</Display>
          <div className="mx-auto mt-4 grid max-w-[200px] grid-cols-4 gap-1" aria-hidden>
            {[0, 1, 2, 3].map((i) => <span key={i} className={`h-2 rounded-full ${i <= s.weekOffset ? 'bg-accent' : 'bg-off'}`} />)}
          </div>
          <p className="mt-1.5 text-[12px] text-sub">{s.weekOffset + 1}/4주</p>
        </Panel>
      ) : (
        <MonthReport s={s} onLevelUp={() => { setCelebrate(true); update((st) => ({ ...st, levelUpSeen: true })); }} />
      )}

      <SalesCycle s={s} />

      <Sheet open={resetAsk} onClose={() => setResetAsk(false)} title="처음부터 다시 할까요?">
        <p className="text-[15px] text-body">이 폰의 시연 기록(처음 만나기, 점검, 미션, 콘텐츠, QR 예약, 기본기)을 모두 지워요. 연결 키는 남겨 둬요.</p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button type="button" onClick={() => setResetAsk(false)} className={BTN.outline}>그대로 두기</button>
          <button type="button" onClick={() => { resetCoach(); router.replace('/start'); }} className={BTN.dark}>지우고 시작</button>
        </div>
      </Sheet>

      {celebrate && <LevelUp onClose={() => setCelebrate(false)} />}
    </>
  );
}

/** 한 달 실행률: 최근 4주 할 일 달성률 */
function ExecRate({ s }: { s: CoachState }) {
  const weeks = recentWeeks(s, 4);
  const rows = weeks.map((w) => ({ w, r: rate(weekTasks(s, w)) }));
  const done = rows.reduce((n, x) => n + x.r.done, 0);
  const total = rows.reduce((n, x) => n + x.r.total, 0);
  const pct = Math.round((done / total) * 100);
  const first = weeks[0];
  const last = addDays(weeks[3], 6);
  const days = new Set<string>();
  [s.checkDay, s.missionDay, s.doneDay].forEach((d) => d && d >= first && d <= last && days.add(d));
  (s.contents ?? []).forEach((c) => c.day >= first && c.day <= last && days.add(c.day));
  s.closeLogs.forEach((l) => l.day >= first && l.day <= last && days.add(l.day));

  return (
    <Panel className="coach-rise">
      <div className="flex items-end justify-between">
        <p className="text-[17px] font-bold">한 달 실행률</p>
        <span className="font-display text-[34px] leading-none text-accent tabular-nums">{pct}%</span>
      </div>
      <p className="mt-1 text-[13px] text-sub">4주 할 일 {done}/{total}개 · 실행한 날 {days.size}일</p>
      <div className="mt-4 flex h-[110px] items-end gap-3" role="img" aria-label={rows.map((x) => `${dateLabel(x.w)} 주 ${x.r.pct}%`).join(', ')}>
        {rows.map((x, i) => (
          <div key={x.w} className="flex flex-1 flex-col items-center gap-1">
            <span className="text-[12px] font-bold tabular-nums">{x.r.pct}%</span>
            <div className="flex h-[70px] w-full items-end rounded-[8px] bg-soft">
              <div className={`coach-bar w-full rounded-[8px] ${i === rows.length - 1 ? 'bg-accent' : 'bg-accent-2'}`} style={{ height: `${Math.max(4, x.r.pct)}%`, animationDelay: `${i * 50}ms` }} />
            </div>
            <span className="text-[11px] text-sub">{i === rows.length - 1 ? '이번 주' : `${dateLabel(x.w)}~`}</span>
          </div>
        ))}
      </div>
    </Panel>
  );
}

const SRC_TAG = { api: 'api', input: 'input', example: 'example', mixed: 'input' } as const;

/** 성장 추이 4칸 + [숫자 넣기] */
function Growth({ s }: { s: CoachState }) {
  const weeks = recentWeeks(s, 6);
  const keys = useKeys();
  const [open, setOpen] = useState(false);
  const [igMsg, setIgMsg] = useState('');

  const pullInsta = async () => {
    setIgMsg('불러오는 중…');
    const r = await instaMe();
    if (r.source === 'api') {
      setMetric(weeks[weeks.length - 1], 'followers', r.data.followers, 'api');
      setIgMsg(`@${r.data.username} 팔로워 ${r.data.followers.toLocaleString()}명을 이번 주에 기록했어요.`);
    } else setIgMsg(r.note ?? '인스타 연결을 확인해 주세요 (설정).');
  };

  return (
    <Panel className="coach-rise">
      <div className="flex items-center justify-between">
        <p className="text-[17px] font-bold">성장 추이</p>
        <button type="button" onClick={() => setOpen(true)} className="min-h-10 rounded-full bg-ink px-3.5 text-[13px] font-bold text-bg">숫자 넣기</button>
      </div>
      <p className="mt-1 text-[13px] text-sub">최근 6주 · 지난주와 비교</p>
      <ul className="mt-3 grid grid-cols-2 gap-2">
        {GROWTH.map((g) => {
          const ser = growthSeries(s, g.key, weeks);
          const { last, pct } = lastChange(ser.values);
          return (
            <li key={g.key} className="flex flex-col rounded-[14px] bg-soft p-3">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[12px] font-bold text-body">{g.label}</span>
                <SourceTag source={SRC_TAG[ser.src]} />
              </div>
              <p className="mt-1 text-[20px] font-bold tabular-nums">{last == null ? '–' : last.toLocaleString()}<span className="ml-0.5 text-[12px] font-semibold text-sub">{g.unit}</span></p>
              <p className={`text-[12px] font-bold tabular-nums ${pct == null ? 'text-sub' : pct >= 0 ? 'text-good' : 'text-bad'}`}>{pct == null ? '지난주 값 없음' : `지난주보다 ${pct >= 0 ? '+' : ''}${pct}%`}</p>
              <Spark values={ser.values} dashed={ser.example} label={`${g.label} 최근 6주`} />
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-[12px] leading-relaxed text-sub">실제 = 연결된 API, 입력 = 사장님이 넣은 값, 예시 = 아직 기록이 없어 보여 드리는 흐름이에요. 숫자가 늘었다고 미션 덕분이라고 단정하진 않아요.</p>

      <Sheet open={open} onClose={() => setOpen(false)} title="이번 주 숫자 넣기">
        <MetricForm s={s} weeks={weeks} onDone={() => setOpen(false)} />
        <div className="mt-4 border-t border-line pt-3">
          {keys.igToken ? (
            <button type="button" onClick={pullInsta} className={`${BTN.outline} w-full`}>인스타 팔로워 자동으로 가져오기</button>
          ) : (
            <Link href="/settings" className="text-[13px] font-semibold text-accent">인스타를 연결하면 팔로워가 자동으로 기록돼요 (설정) ›</Link>
          )}
          {igMsg && <p className="mt-2 text-[13px] text-body">{igMsg}</p>}
        </div>
      </Sheet>
    </Panel>
  );
}

const FORM_KEYS: { key: MetricKey; label: string; unit: string; hint: string }[] = [
  { key: 'sales', label: '주간 매출', unit: '만 원', hint: '포스·마감 기록 합계' },
  { key: 'visitors', label: '플레이스 방문자', unit: '명', hint: '스마트플레이스 > 통계' },
  { key: 'followers', label: '인스타 팔로워', unit: '명', hint: '프로필 화면 숫자' },
];

function MetricForm({ s, weeks, onDone }: { s: CoachState; weeks: string[]; onDone: () => void }) {
  const cur = weeks[weeks.length - 1];
  const prev = weeks[weeks.length - 2];
  const [week, setWeek] = useState(cur);
  const row = (s.metrics ?? []).find((r) => r.week === week);
  const [vals, setVals] = useState<Record<MetricKey, string>>(() => ({
    sales: row?.sales != null ? String(row.sales) : '',
    visitors: row?.visitors != null ? String(row.visitors) : '',
    followers: row?.followers != null ? String(row.followers) : '',
  }));
  const pickWeek = (w: string) => {
    setWeek(w);
    const r = (s.metrics ?? []).find((x) => x.week === w);
    setVals({ sales: r?.sales != null ? String(r.sales) : '', visitors: r?.visitors != null ? String(r.visitors) : '', followers: r?.followers != null ? String(r.followers) : '' });
  };
  const save = () => {
    FORM_KEYS.forEach(({ key }) => {
      const t = vals[key].replace(/[^\d]/g, '');
      const was = row?.[key];
      if (t === '') {
        if (was != null) setMetric(week, key, undefined, 'input');
      } else if (Number(t) !== was) setMetric(week, key, Number(t), 'input');
    });
    onDone();
  };
  return (
    <div className="flex flex-col gap-3">
      <Segmented items={[{ id: cur, label: `이번 주 (${dateLabel(cur)}~)` }, { id: prev, label: `지난주 (${dateLabel(prev)}~)` }]} value={week} onChange={pickWeek} />
      {FORM_KEYS.map((f) => (
        <label key={f.key} className="flex flex-col gap-1">
          <span className="text-[14px] font-bold">{f.label} <span className="font-normal text-sub">· {f.hint}</span></span>
          <span className="flex items-center gap-2">
            <input inputMode="numeric" value={vals[f.key]} onChange={(e) => setVals({ ...vals, [f.key]: e.target.value })} placeholder="비우면 기록 안 함"
              className="min-h-12 w-full rounded-[12px] border-[1.5px] border-off bg-bg px-3 text-[16px] tabular-nums outline-none focus:border-accent" />
            <span className="w-12 shrink-0 text-[14px] text-sub">{f.unit}</span>
          </span>
        </label>
      ))}
      <button type="button" onClick={save} className={`${BTN.primary} w-full`}>저장하고 그래프 보기</button>
    </div>
  );
}

/** 작은 선 그래프 (값이 없는 주는 건너뜀) */
function Spark({ values, dashed, label }: { values: (number | null)[]; dashed: boolean; label: string }) {
  const W = 140;
  const H = 36;
  const nums = values.filter((v): v is number => v != null);
  if (nums.length < 2) return <p className="mt-2 flex h-9 items-center justify-center rounded-[8px] border border-dashed border-off text-[11px] text-sub">2주 넣으면 선이 생겨요</p>;
  const min = Math.min(...nums);
  const max = Math.max(...nums);
  const span = max - min || 1;
  const step = W / (values.length - 1);
  const pts = values.map((v, i) => (v == null ? null : [i * step, H - 4 - ((v - min) / span) * (H - 8)] as const)).filter((p): p is readonly [number, number] => p != null);
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
  const lastPt = pts[pts.length - 1];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mt-2 h-9 w-full overflow-visible text-accent" role="img" aria-label={`${label}: ${nums.join(', ')}`}>
      <path d={d} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={dashed ? '4 4' : undefined} />
      <circle cx={lastPt[0]} cy={lastPt[1]} r={3} fill="currentColor" />
    </svg>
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
