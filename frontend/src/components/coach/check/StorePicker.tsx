'use client';

/** 점검 ①: 지도에서 우리 가게 고르기 (네이버 검색 > 지역 + 네이버 지도). 고르면 기본 정보 6칸이 바로 채워진다 */
import { useCallback, useEffect, useState } from 'react';
import { NaverMap } from '@/components/coach/NaverMap';
import { SourceTag } from '@/components/coach/SourceTag';
import { Panel } from '@/components/coach/ui';
import { searchPlaces, serverStatus } from '@/lib/connect/client';
import { useKeys } from '@/lib/connect/keys';
import type { Place, Wrapped } from '@/lib/connect/types';
import { STORE } from '@/lib/coach/seed';
import { demoToday, update, useCoach } from '@/lib/coach/state';

export function StorePicker() {
  const s = useCoach();
  const keys = useKeys();
  const [serverMapKey, setServerMapKey] = useState('');
  const [openRaw, setOpen] = useState<boolean | null>(null);
  const open = openRaw ?? !s.place;
  const [q, setQ] = useState('');
  const [res, setRes] = useState<Wrapped<Place[]> | null>(null);
  const [busy, setBusy] = useState(false);
  const [tentative, setTentative] = useState<Place | null>(null);

  useEffect(() => {
    let alive = true;
    serverStatus().then((st) => alive && setServerMapKey(st?.mapKeyId ?? ''));
    return () => { alive = false; };
  }, []);

  const search = useCallback(async (text: string) => {
    const query = text.trim() || STORE.name;
    setBusy(true);
    const r = await searchPlaces(query);
    setRes(r);
    setTentative(r.data[0] ?? null);
    setBusy(false);
  }, []);

  // 처음 열면 가게 이름으로 한 번 찾아 둔다
  useEffect(() => {
    if (!open || res || busy) return;
    const t = setTimeout(() => void search(s.place?.name ?? STORE.name), 0);
    return () => clearTimeout(t);
  }, [open, res, busy, search, s.place?.name]);

  const pick = (p: Place) => {
    const source = res?.source ?? 'example';
    update((st) => ({ ...st, place: { ...p, source }, checkDay: st.checkDay ?? demoToday(st), radar: undefined, check: { ...st.check, seen: true } }));
    setOpen(false);
  };

  const p = s.place;
  if (!open && p) {
    return (
      <Panel className="coach-rise">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[12px] font-bold text-sub">우리 가게</p>
            <p className="mt-0.5 truncate text-[18px] font-bold">{p.name}</p>
            <p className="mt-0.5 text-[13px] text-body">{p.category || '업종 없음'}</p>
            <p className="text-[13px] text-body">{p.roadAddress || p.address}</p>
            <p className="text-[13px] text-body">{p.phone || '전화번호 없음'}{p.link ? ` · ${p.link.replace(/^https?:\/\//, '').slice(0, 26)}` : ''}</p>
          </div>
          <SourceTag source={p.source} />
        </div>
        <button type="button" onClick={() => { setOpen(true); setQ(p.name); }} className="mt-3 text-[14px] font-bold text-accent">다른 가게로 바꾸기 ›</button>
      </Panel>
    );
  }

  const keyId = keys.ncpMap || serverMapKey;
  return (
    <Panel className="coach-rise">
      <p className="text-[17px] font-bold">지도에서 우리 가게 고르기</p>
      <p className="mt-1 text-[13px] text-sub">가게 이름이나 &lsquo;동네 + 업종&rsquo;으로 찾아요. 고르면 이름·업종·주소·전화·링크가 자동으로 들어가요.</p>
      <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); void search(q); }}>
        <label htmlFor="place-q" className="sr-only">가게 이름</label>
        <input id="place-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder={`예: ${STORE.name}, 부평역 빵집`} maxLength={40}
          className="min-h-12 min-w-0 flex-1 rounded-[12px] border-[1.5px] border-line bg-bg px-3 text-[15px] outline-none focus:border-accent" />
        <button type="submit" disabled={busy} className="min-h-12 shrink-0 rounded-[12px] bg-ink px-4 text-[15px] font-bold text-bg disabled:bg-off">{busy ? '찾는 중' : '찾기'}</button>
      </form>
      {res && (
        <div className="coach-fade mt-3 flex flex-col gap-2">
          <NaverMap places={res.data} selectedId={tentative?.id} onSelect={setTentative} keyId={keyId} />
          <div className="flex items-center justify-between">
            <p className="text-[12px] text-sub">검색 결과 {res.data.length}곳</p>
            <SourceTag source={res.source} />
          </div>
          {res.note && <p className="rounded-[10px] bg-soft px-3 py-2 text-[12px] text-sub">{res.note}</p>}
          {res.data.length === 0 && <p className="py-4 text-center text-[14px] text-sub">찾은 가게가 없어요. 이름을 바꿔 다시 찾아 주세요.</p>}
          <ul className="flex flex-col gap-1.5">
            {res.data.map((it, i) => {
              const on = tentative?.id === it.id;
              return (
                <li key={it.id}>
                  <button type="button" onClick={() => setTentative(it)} aria-pressed={on}
                    className={`flex w-full items-start gap-3 rounded-[14px] border-[1.5px] p-3 text-left ${on ? 'border-accent bg-accent-soft' : 'border-line bg-bg'}`}>
                    <span className={`flex size-6 shrink-0 items-center justify-center rounded-full text-[12px] font-bold ${on ? 'bg-accent text-bg' : 'bg-soft text-sub'}`}>{i + 1}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] font-bold">{it.name}</span>
                      <span className="block text-[12px] text-sub">{it.category} · {it.roadAddress || it.address}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <button type="button" disabled={!tentative} onClick={() => tentative && pick(tentative)} className="mt-1 min-h-14 w-full rounded-button bg-accent text-[17px] font-bold text-bg disabled:bg-off">
            {tentative ? `${tentative.name}, 우리 가게예요` : '가게를 골라 주세요'}
          </button>
          {p && <button type="button" onClick={() => setOpen(false)} className="min-h-11 text-[14px] font-semibold text-sub">그대로 두기</button>}
        </div>
      )}
    </Panel>
  );
}
