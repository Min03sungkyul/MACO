'use client';

/**
 * 홈 맨 아래 한 달 달력 (2026-12-13): 공휴일·마케팅 대목(빼빼로데이·크리스마스 등)과
 * 우리 가게 실행 기록(점검·미션·실행·마감, 올린 콘텐츠, QR 예약)을 한 달에 같이 보여 준다.
 * 날짜는 앱의 시연 날짜(demoToday)를 기준으로 한다.
 */
import { useState } from 'react';
import { Panel } from '@/components/coach/ui';
import { localDay } from '@/lib/coach/report';
import { XMAS } from '@/lib/coach/seed';
import { demoToday, startDayOf, type CoachState } from '@/lib/coach/state';

const WD = ['월', '화', '수', '목', '금', '토', '일'];

type Special = { name: string; off?: boolean; tip?: string };

/** 달력 칸이 좁아 긴 이름은 줄여 쓴다 */
const SHORT: Record<string, string> = { 크리스마스이브: '이브', 크리스마스: '성탄절', 빼빼로데이: '빼빼로', 화이트데이: '화이트', 블랙데이: '블랙', 블랙프라이데이: '블프', 부처님오신날: '석가탄신', 대체공휴일: '대체휴일', '추석 연휴': '연휴', '설 연휴': '연휴' };

/** 매년 같은 날 (월-일). off = 공휴일 */
const YEARLY: Record<string, Special> = {
  '01-01': { name: '신정', off: true },
  '02-14': { name: '발렌타인', tip: '초콜릿·커플 메뉴' },
  '03-01': { name: '삼일절', off: true },
  '03-14': { name: '화이트데이', tip: '사탕·디저트 세트' },
  '04-14': { name: '블랙데이', tip: '짜장·혼밥 메뉴' },
  '05-05': { name: '어린이날', off: true, tip: '가족 손님' },
  '05-08': { name: '어버이날', tip: '꽃·케이크 예약' },
  '05-15': { name: '스승의날', tip: '감사 선물' },
  '06-06': { name: '현충일', off: true },
  '08-15': { name: '광복절', off: true },
  '10-03': { name: '개천절', off: true },
  '10-09': { name: '한글날', off: true },
  '10-31': { name: '핼러윈', tip: '시즌 메뉴·소품' },
  '11-11': { name: '빼빼로데이', tip: '막대 과자·선물 포장' },
  '12-24': { name: '크리스마스이브', tip: '케이크 픽업' },
  '12-25': { name: '크리스마스', off: true, tip: '연중 최대 대목' },
  '12-31': { name: '연말', tip: '송년 모임' },
};

/** 해마다 바뀌는 날 (음력 명절·대체공휴일 등, 공휴일 달력 기준) */
const DATED: Record<string, Special> = {
  '2026-09-24': { name: '추석 연휴', off: true },
  '2026-09-25': { name: '추석', off: true, tip: '선물 세트' },
  '2026-09-26': { name: '추석 연휴', off: true },
  '2026-11-27': { name: '블랙프라이데이', tip: '할인 행사' },
  '2027-02-06': { name: '설 연휴', off: true },
  '2027-02-07': { name: '설날', off: true, tip: '선물 세트' },
  '2027-02-08': { name: '설 연휴', off: true },
  '2027-02-09': { name: '대체공휴일', off: true },
  '2027-05-13': { name: '부처님오신날', off: true },
};

export function specialDay(iso: string): Special | undefined {
  return DATED[iso] ?? YEARLY[iso.slice(5)];
}

export function MarketingCalendar({ s }: { s: CoachState }) {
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

  // 이 달의 대목: 오늘 이후 가장 가까운 마케팅 날 2개를 아래에 한 줄로
  const upcoming = Array.from({ length: days }, (_, i) => iso(i + 1))
    .filter((d) => d >= today && specialDay(d)?.tip)
    .slice(0, 2);

  return (
    <Panel className="coach-rise">
      <div className="flex items-center justify-between">
        <p className="text-[17px] font-bold">한 달 마케팅 달력</p>
        <div className="flex items-center gap-1">
          <button type="button" aria-label="이전 달" onClick={() => setShift(shift - 1)} className="flex size-9 items-center justify-center rounded-full text-heading text-sub">‹</button>
          <span className="min-w-[64px] text-center text-[14px] font-bold tabular-nums">{y}.{mo + 1}</span>
          <button type="button" aria-label="다음 달" onClick={() => setShift(shift + 1)} className="flex size-9 items-center justify-center rounded-full text-heading text-sub">›</button>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-7 gap-1 text-center text-micro text-sub">
        {WD.map((w, i) => <span key={w} className={i === 6 ? 'text-bad' : ''}>{w}</span>)}
      </div>
      <ol className="mt-1 grid grid-cols-7 gap-1" aria-label={`${mo + 1}월 달력`}>
        {Array.from({ length: lead }, (_, i) => <li key={`e${i}`} aria-hidden />)}
        {Array.from({ length: days }, (_, i) => {
          const d = iso(i + 1);
          const t = tag(d);
          const sp = specialDay(d);
          const n = qrBy[d] ?? 0;
          const c = cBy[d] ?? 0;
          const sunday = (lead + i) % 7 === 6;
          return (
            <li key={d} aria-label={`${mo + 1}월 ${i + 1}일${sp ? ` ${sp.name}` : ''}${t ? ` ${t}` : ''}${c ? ` 콘텐츠 ${c}건` : ''}${n ? ` QR 예약 ${n}건` : ''}`}
              className={`flex min-h-[60px] min-w-0 flex-col items-center rounded-[10px] px-0.5 pt-1 pb-0.5 ${inCampaign(d) ? 'bg-highlight-soft' : sp?.tip ? 'bg-accent-soft' : ''} ${d === today ? 'ring-2 ring-ink' : ''}`}>
              <span className={`text-[13px] tabular-nums ${d === today ? 'font-bold' : ''} ${sp?.off || sunday ? 'text-bad' : 'text-body'}`}>{i + 1}</span>
              {sp && <span className={`w-full truncate text-center text-[9px] leading-[13px] font-bold ${sp.tip ? 'text-accent' : 'text-bad'}`}>{SHORT[sp.name] ?? sp.name}</span>}
              {t && <span className={`mt-0.5 rounded-full px-1 text-[9px] leading-[14px] font-bold ${t === '실행' ? 'bg-accent text-bg' : t === '마감' ? 'bg-ink text-bg' : t === '미션' ? 'bg-accent-soft text-accent' : 'bg-off text-ink'}`}>{t}</span>}
              {c > 0 && <span className="text-[10px] font-bold text-insta tabular-nums">글 {c}</span>}
              {n > 0 && <span className="mt-auto text-[10px] font-bold text-good tabular-nums">QR {n}</span>}
            </li>
          );
        })}
      </ol>
      {upcoming.length > 0 && (
        <ul className="mt-3 flex flex-col gap-1.5">
          {upcoming.map((d) => {
            const sp = specialDay(d)!;
            return (
              <li key={d} className="flex items-center gap-2 rounded-input bg-soft px-3 py-2 text-[13px]">
                <span className="shrink-0 font-bold text-accent tabular-nums">{Number(d.slice(5, 7))}/{Number(d.slice(8))}</span>
                <span className="font-bold">{sp.name}</span>
                <span className="min-w-0 truncate text-sub">{sp.tip}</span>
              </li>
            );
          })}
        </ul>
      )}
      <p className="mt-3 flex flex-wrap gap-x-3 gap-y-1.5 text-[12px] text-body">
        <span className="flex items-center gap-1"><span className="size-2.5 rounded-[3px] bg-accent-soft" />마케팅 대목</span>
        <span className="flex items-center gap-1"><b className="text-micro text-bad">빨간 글씨</b>공휴일</span>
        <span className="flex items-center gap-1"><span className="size-2.5 rounded-[3px] bg-highlight" />캠페인 기간</span>
        <span className="flex items-center gap-1"><b className="text-micro text-insta">글 n</b>올린 콘텐츠</span>
        <span className="flex items-center gap-1"><b className="text-micro text-good">QR n</b>그날 예약</span>
      </p>
    </Panel>
  );
}
