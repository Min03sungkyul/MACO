'use client';

/** 점검 ④: 검색 키워드 추세 (네이버 데이터랩 검색어 트렌드, 지난 8주 상대 지수) */
import { useEffect, useMemo, useState } from 'react';
import { SourceNote, SourceTag } from '@/components/coach/SourceTag';
import { Panel } from '@/components/coach/ui';
import { fetchTrend } from '@/lib/connect/client';
import type { Trend, Wrapped } from '@/lib/connect/types';
import { areaOf, categoryWord } from '@/lib/coach/checkRules';
import { STORE } from '@/lib/coach/seed';
import { demoToday, storeBrief, useCoach } from '@/lib/coach/state';

const LINE = ['var(--color-accent)', 'var(--color-good)', 'var(--color-insta)'];
const DOT = ['bg-accent', 'bg-good', 'bg-insta'];

export function trendKeywords(address: string, category: string, signature: string, month: number) {
  const area = areaOf(address);
  const word = categoryWord(category);
  const list = [`${area} ${word}`, signature || `${area} 카페`, month === 12 ? '크리스마스 케이크' : `${area} 맛집`];
  return Array.from(new Set(list.map((k) => k.trim()).filter(Boolean))).slice(0, 3);
}

export function TrendCard() {
  const s = useCoach();
  const b = storeBrief(s);
  const month = Number(demoToday(s).slice(5, 7));
  const auto = useMemo(() => trendKeywords(s.place ? b.address : '경기 안양시', s.place ? b.category : STORE.category, b.signature, month), [s.place, b.address, b.category, b.signature, month]);
  const [custom, setCustom] = useState<string[] | null>(null);
  const keywords = custom ?? auto;
  const [res, setRes] = useState<{ key: string; r: Wrapped<Trend> } | null>(null);
  const [edit, setEdit] = useState(false);
  const [text, setText] = useState('');
  const key = keywords.join('|');

  useEffect(() => {
    let alive = true;
    fetchTrend(keywords).then((r) => alive && setRes({ key, r }));
    return () => { alive = false; };
    // keywords 는 key 로 비교
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const r = res?.key === key ? res.r : null;
  return (
    <Panel className="coach-rise">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[17px] font-bold">검색 키워드 추세</p>
          <p className="mt-0.5 text-[12px] text-sub">네이버 데이터랩 · 지난 8주 · 가장 많은 주 = 100</p>
        </div>
        {r && <SourceTag source={r.source} />}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px]">
        {keywords.map((k, i) => <span key={k} className="flex items-center gap-1.5 font-semibold"><span className={`size-2.5 rounded-full ${DOT[i]}`} />{k}</span>)}
        <button type="button" onClick={() => { setText(keywords.join(', ')); setEdit(!edit); }} className="text-[12px] font-bold text-accent">키워드 바꾸기</button>
      </div>
      {edit && (
        <form className="coach-fade mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); const k = text.split(',').map((t) => t.trim()).filter(Boolean).slice(0, 3); if (k.length) setCustom(k); setEdit(false); }}>
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="쉼표로 3개까지" className="min-h-11 min-w-0 flex-1 rounded-[10px] border-[1.5px] border-line bg-bg px-2.5 text-[14px]" />
          <button type="submit" className="min-h-11 rounded-[10px] bg-ink px-3 text-[14px] font-bold text-bg">보기</button>
        </form>
      )}
      {!r ? <div className="mt-3 h-[120px] animate-pulse rounded-[12px] bg-soft" /> : <Chart t={r.data} />}
      {r && <Reading t={r.data} />}
      <SourceNote source={r?.source} note={r?.note} className="mt-2 text-[12px] text-sub" />
    </Panel>
  );
}

function Chart({ t }: { t: Trend }) {
  const W = 300;
  const H = 120;
  const n = t.weeks.length;
  if (!n) return <p className="mt-3 py-6 text-center text-[13px] text-sub">검색량이 너무 적어 추세가 없어요</p>;
  const x = (i: number) => 10 + (i / Math.max(1, n - 1)) * (W - 20);
  const y = (v: number) => H - 18 - (v / 100) * (H - 30);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mt-3 h-auto w-full" role="img" aria-label={t.keywords.map((k, i) => `${k} 마지막 주 ${Math.round(t.series[i]?.[n - 1] ?? 0)}`).join(', ')}>
      {[0, 50, 100].map((v) => <line key={v} x1="10" x2={W - 10} y1={y(v)} y2={y(v)} className="stroke-line" strokeDasharray="3 3" />)}
      {t.series.map((row, i) => (
        <polyline key={i} points={row.map((v, j) => `${x(j)},${y(v)}`).join(' ')} fill="none" stroke={LINE[i]} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      ))}
      <text x="10" y={H - 3} fontSize="10" className="fill-sub">{t.weeks[0]?.slice(5).replace('-', '/')}</text>
      <text x={W - 10} y={H - 3} fontSize="10" textAnchor="end" className="fill-sub">{t.weeks[n - 1]?.slice(5).replace('-', '/')}</text>
    </svg>
  );
}

/** 읽는 법 한 줄: 처음 2주 평균 대비 마지막 2주 평균 */
function Reading({ t }: { t: Trend }) {
  const lines = t.keywords.map((k, i) => {
    const row = t.series[i] ?? [];
    if (row.length < 4) return null;
    const a = (row[0] + row[1]) / 2;
    const b = (row[row.length - 1] + row[row.length - 2]) / 2;
    const pct = a > 0 ? Math.round(((b - a) / a) * 100) : 0;
    return { k, pct };
  }).filter((v): v is { k: string; pct: number } => !!v);
  if (!lines.length) return null;
  const up = [...lines].sort((p, q) => q.pct - p.pct)[0];
  return (
    <p className="mt-2 rounded-[12px] bg-soft px-3 py-2.5 text-[13px] leading-relaxed text-body">
      &lsquo;{up.k}&rsquo; 검색이 8주 전보다 <b className={up.pct >= 0 ? 'text-good' : 'text-bad'}>{up.pct >= 0 ? `${up.pct}% 늘었어요` : `${-up.pct}% 줄었어요`}</b>. {up.pct >= 10 ? '이 말을 소식·릴스 첫 문장과 대표 키워드에 넣어요.' : '다른 키워드도 바꿔 보며 손님이 찾는 말을 골라요.'}
    </p>
  );
}
