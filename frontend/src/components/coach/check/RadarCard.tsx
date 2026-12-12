'use client';

/** 점검 ⑤ (맨 아래): 우리 동네 상권 레이더 (공공데이터 소상공인 상가(상권)정보, 반경 300·500m) */
import { useEffect, useState } from 'react';
import { SourceNote, SourceTag } from '@/components/coach/SourceTag';
import { Panel, Segmented } from '@/components/coach/ui';
import { fetchRadar } from '@/lib/connect/client';
import { examplePlaces } from '@/lib/connect/examples';
import { radarReading } from '@/lib/coach/checkRules';
import { demoToday, update, useCoach } from '@/lib/coach/state';

const RADII = [{ id: '300', label: '반경 300m' }, { id: '500', label: '반경 500m' }] as const;

export function RadarCard() {
  const s = useCoach();
  const [radius, setRadius] = useState<'300' | '500'>(String(s.radar?.data.radius ?? 300) === '500' ? '500' : '300');
  const [busy, setBusy] = useState(false);
  const base = s.place?.lat != null && s.place.lng != null ? s.place : examplePlaces('')[0];
  const cached = s.radar && s.radar.data.radius === Number(radius) ? s.radar : null;
  const placeKey = `${base.id}:${radius}`;

  useEffect(() => {
    if (cached) return;
    let alive = true;
    const t = setTimeout(() => {
      setBusy(true);
      fetchRadar({ lat: base.lat!, lng: base.lng!, radius: Number(radius), category: base.category, name: base.name }).then((r) => {
        if (!alive) return;
        update((st) => ({ ...st, radar: { data: r.data, source: r.source, note: r.note, day: demoToday(st) } }));
        setBusy(false);
      });
    }, 0);
    return () => { alive = false; clearTimeout(t); };
    // 같은 가게·반경이면 다시 부르지 않는다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placeKey, !!cached]);

  const r = cached;
  const reading = r ? radarReading(r.data.same, r.data.total, r.data.sameLabel) : null;
  const maxMix = r ? Math.max(1, ...r.data.mix.map((m) => m.count)) : 1;

  return (
    <Panel className="coach-rise" as="section">
      <div id="radar" className="scroll-mt-4" />
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[17px] font-bold">우리 동네 상권 레이더</p>
          <p className="mt-0.5 text-[12px] text-sub">{base.name} 둘레 가게 수와 업종 · 공공데이터</p>
        </div>
        {r && <SourceTag source={r.source} />}
      </div>
      <div className="mt-3"><Segmented items={[...RADII]} value={radius} onChange={(v) => setRadius(v)} /></div>
      {!r || busy ? <div className="mt-3 h-48 animate-pulse rounded-[12px] bg-soft" /> : (
        <div className="coach-fade">
          <div className="mt-4 grid grid-cols-2 gap-2">
            <div className="rounded-[14px] bg-soft p-3">
              <p className="text-[12px] text-sub">반경 안 전체 가게</p>
              <p className="mt-1 font-display text-[30px] leading-none tabular-nums">{r.data.total.toLocaleString()}<span className="ml-0.5 font-sans text-[14px] font-bold">곳</span></p>
            </div>
            <div className="rounded-[14px] bg-accent-soft p-3">
              <p className="text-[12px] text-accent">같은 업종 ({r.data.sameLabel})</p>
              <p className="mt-1 font-display text-[30px] leading-none text-accent tabular-nums">{r.data.same}<span className="ml-0.5 font-sans text-[14px] font-bold">곳</span></p>
            </div>
          </div>
          {reading && <p className={`mt-3 rounded-[12px] px-3 py-2.5 text-[13px] leading-relaxed font-semibold ${reading.tone === 'bad' ? 'bg-bad-soft text-bad' : reading.tone === 'good' ? 'bg-good-soft text-good' : 'bg-highlight-soft text-ink'}`}>{reading.text}</p>}
          <p className="mt-4 text-[14px] font-bold">업종 구성</p>
          <ul className="mt-2 flex flex-col gap-2">
            {r.data.mix.map((m) => (
              <li key={m.label} className="grid grid-cols-[80px_1fr_36px] items-center gap-2 text-[13px]">
                <span className="truncate">{m.label}</span>
                <span className="h-2.5 overflow-hidden rounded-full bg-soft"><span className="block h-full rounded-full bg-accent-2" style={{ width: `${(m.count / maxMix) * 100}%` }} /></span>
                <b className="text-right tabular-nums">{m.count}</b>
              </li>
            ))}
          </ul>
          {r.data.nearest.length > 0 && (
            <>
              <p className="mt-4 text-[14px] font-bold">가까운 같은 업종</p>
              <ul className="mt-2 divide-y divide-line rounded-[12px] border border-line">
                {r.data.nearest.map((n) => (
                  <li key={`${n.name}-${n.distance}`} className="flex items-center justify-between gap-2 px-3 py-2 text-[13px]">
                    <span className="min-w-0 truncate font-semibold">{n.name}</span>
                    <span className="shrink-0 text-sub tabular-nums">{n.distance}m</span>
                  </li>
                ))}
              </ul>
            </>
          )}
          <p className="mt-3 text-[11px] leading-relaxed text-sub">소상공인시장진흥공단 상가(상권)정보 · 기준 {r.data.updated} · 분기마다 갱신돼요. 실시간 개업·폐업은 아니에요.</p>
          <SourceNote source={r.source} note={r.note} className="mt-1 text-[11px] text-sub" />
        </div>
      )}
    </Panel>
  );
}
