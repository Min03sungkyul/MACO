'use client';

/**
 * 처음 만나기: 지도에서 우리 가게 찾기 (네이버 검색 > 지역 + 네이버 지도).
 * 네이버 검색 키가 없으면 가짜 가게를 만들지 않고, 연결 안내와 [안양 카페로 둘러보기]를 보여 준다.
 */
import { useEffect, useState } from 'react';
import { Icon, Pic } from '@/components/coach/glyphs';
import { NaverMap } from '@/components/coach/NaverMap';
import { SourceTag } from '@/components/coach/SourceTag';
import { searchPlaces, serverStatus } from '@/lib/connect/client';
import { useKeys } from '@/lib/connect/keys';
import type { Place, Source, Wrapped } from '@/lib/connect/types';

export function StoreFind({ onPick, onDemo }: { onPick: (p: Place & { source: Source }) => void; onDemo: () => void }) {
  const keys = useKeys();
  const [serverMapKey, setServerMapKey] = useState('');
  const [q, setQ] = useState('');
  const [res, setRes] = useState<Wrapped<Place[]> | null>(null);
  const [busy, setBusy] = useState(false);
  const [sel, setSel] = useState<Place | null>(null);

  useEffect(() => {
    let alive = true;
    serverStatus().then((st) => alive && setServerMapKey(st?.mapKeyId ?? ''));
    return () => { alive = false; };
  }, []);

  const search = async () => {
    const text = q.trim();
    if (!text || busy) return;
    setBusy(true);
    const r = await searchPlaces(text);
    setRes(r);
    setSel(r.data[0] ?? null);
    setBusy(false);
  };

  return (
    <div className="flex flex-col gap-3">
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void search(); }}>
        <label htmlFor="start-q" className="sr-only">가게 이름</label>
        <div className="flex min-h-14 min-w-0 flex-1 items-center gap-2 rounded-[16px] border-[1.5px] border-line bg-bg px-3.5 focus-within:border-accent">
          <Icon name="check" className="size-5 shrink-0 text-sub" />
          <input id="start-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="가게 이름 또는 '동네 + 업종'" maxLength={40} autoFocus
            className="min-w-0 flex-1 bg-transparent text-[16px] outline-none" />
        </div>
        <button type="submit" disabled={busy || !q.trim()} className="min-h-14 shrink-0 rounded-[16px] bg-ink px-5 text-[16px] font-bold text-bg disabled:bg-off">{busy ? '찾는 중' : '찾기'}</button>
      </form>

      {!res && (
        <div className="flex flex-col items-center gap-2 rounded-card bg-bg px-5 py-8 text-center">
          <Pic name="map" className="size-16" />
          <p className="text-[15px] font-bold">네이버 지도에서 찾아요</p>
          <p className="text-[13px] text-sub">고르면 이름·업종·주소·전화가 자동으로 들어가요</p>
        </div>
      )}

      {res && (
        <div className="coach-fade flex flex-col gap-2.5">
          {res.data.length > 0 && <NaverMap places={res.data} selectedId={sel?.id} onSelect={setSel} keyId={keys.ncpMap || serverMapKey} />}
          {res.data.length > 0 && <div className="flex items-center justify-between px-1">
            <p className="text-[13px] font-semibold text-sub">찾은 가게 {res.data.length}곳</p>
            {res.source === 'api' && <SourceTag source={res.source} />}
          </div>}
          {res.data.length === 0 && (
            <div className="flex flex-col items-center gap-2 rounded-card bg-bg px-5 py-7 text-center">
              <Pic name="pin" className="size-12" />
              {res.source === 'example' ? (
                <>
                  <p className="text-[15px] font-bold">가게 검색이 아직 연결되지 않았어요</p>
                  <p className="text-[13px] leading-relaxed text-sub">설정 → 개발자·시연 설정에서 네이버 검색을 연결하면<br />우리 가게를 바로 찾을 수 있어요.</p>
                </>
              ) : (
                <>
                  <p className="text-[15px] font-bold">찾은 가게가 없어요</p>
                  <p className="text-[13px] text-sub">상호를 정확히 쓰거나 &lsquo;동네 + 업종&rsquo;으로 찾아 주세요.</p>
                </>
              )}
              <button type="button" onClick={onDemo} className="mt-2 rounded-full bg-soft px-4 py-2 text-[14px] font-bold">안양 카페로 둘러보기</button>
            </div>
          )}
          <ul className="flex flex-col gap-2">
            {res.data.map((it) => {
              const on = sel?.id === it.id;
              return (
                <li key={it.id}>
                  <button type="button" onClick={() => setSel(it)} aria-pressed={on}
                    className={`flex w-full items-center gap-3 rounded-[16px] border-[1.5px] bg-bg p-3.5 text-left transition ${on ? 'border-accent' : 'border-transparent'}`}>
                    <span className={`flex size-10 shrink-0 items-center justify-center rounded-full ${on ? 'bg-accent text-bg' : 'bg-soft text-sub'}`}><Icon name="pin" className="size-5" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[16px] font-bold">{it.name}</span>
                      <span className="block truncate text-[13px] text-sub">{it.category} · {it.roadAddress || it.address}</span>
                    </span>
                    {on && <Icon name="done" className="size-6 shrink-0 text-accent" />}
                  </button>
                </li>
              );
            })}
          </ul>
          {res.data.length > 0 && <button type="button" disabled={!sel} onClick={() => sel && onPick({ ...sel, source: res.source })}
            className="sticky bottom-4 mt-1 min-h-14 w-full rounded-button bg-accent text-[17px] font-bold text-bg shadow-[0_8px_20px_rgb(0_0_0/0.12)] disabled:bg-off">
            {sel ? '이 가게가 맞아요' : '가게를 골라 주세요'}
          </button>}
        </div>
      )}
    </div>
  );
}
