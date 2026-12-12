'use client';

/**
 * 처음 만나기: 지도에서 우리 가게 찾기 (네이버 검색 > 지역 + 네이버 지도).
 * 네이버 검색 키가 없으면 가짜 가게를 만들지 않고, 연결 안내와 [안양 카페로 둘러보기]를 보여 준다.
 */
import { useEffect, useState } from 'react';
import { Icon, Pic } from '@/components/coach/glyphs';
import { NaverMap } from '@/components/coach/NaverMap';
import { SourceTag } from '@/components/coach/SourceTag';
import { BTN } from '@/components/coach/ui';
import { STICKY_CTA } from '@/components/ui/Button';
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
        <div className="flex min-h-13 min-w-0 flex-1 items-center gap-2 rounded-input bg-bg pr-1 pl-3.5 shadow-card focus-within:ring-2 focus-within:ring-accent">
          <Icon name="pin" className="size-5 shrink-0 text-sub" />
          <input id="start-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="가게 이름 또는 '동네 + 업종'" maxLength={40} autoFocus enterKeyHint="search"
            className="min-w-0 flex-1 bg-transparent text-[16px] outline-none" />
          {q && (
            <button type="button" aria-label="검색어 지우기" onClick={() => setQ('')} className="flex size-10 shrink-0 items-center justify-center">
              <span className="flex size-5 items-center justify-center rounded-full bg-off text-bg"><Icon name="close" className="size-3" strokeWidth={3} /></span>
            </button>
          )}
        </div>
        <button type="submit" disabled={busy || !q.trim()} aria-busy={busy} className="min-h-13 shrink-0 rounded-input bg-ink px-5 text-[16px] font-bold text-bg transition active:scale-[.98] disabled:bg-off disabled:text-sub">{busy ? '찾는 중' : '찾기'}</button>
      </form>

      {!res && (
        <div className="flex flex-col items-center gap-2 rounded-card bg-bg px-5 py-8 text-center shadow-card">
          <span className="flex size-20 items-center justify-center rounded-full bg-soft"><Pic name="map" className="size-14" /></span>
          <p className="mt-1 text-heading font-bold">네이버 지도에서 찾아요</p>
          <p className="text-caption text-sub">고르면 이름·업종·주소·전화가 자동으로 들어가요</p>
        </div>
      )}

      {res && (
        <div className="coach-fade flex flex-col gap-2.5">
          {res.data.length > 0 && <NaverMap places={res.data} selectedId={sel?.id} onSelect={setSel} keyId={keys.ncpMap || serverMapKey} />}
          {res.data.length > 0 && <div className="flex items-center justify-between px-1">
            <p className="text-caption font-semibold text-sub">찾은 가게 <b className="text-ink">{res.data.length}</b>곳</p>
            {res.source === 'api' && <SourceTag source={res.source} />}
          </div>}
          {res.data.length === 0 && (
            <div className="flex flex-col items-center gap-2 rounded-card bg-bg px-5 py-7 text-center shadow-card">
              <span className="flex size-16 items-center justify-center rounded-full bg-soft"><Pic name="pin" className="size-11" /></span>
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
              <button type="button" onClick={onDemo} className={`${BTN.soft} mt-2 min-h-11 text-[14px]`}>안양 카페로 둘러보기</button>
            </div>
          )}
          {res.data.length > 0 && <ul className="flex flex-col rounded-card bg-bg px-4 shadow-card">
            {res.data.map((it) => {
              const on = sel?.id === it.id;
              return (
                <li key={it.id} className="border-b border-line last:border-0">
                  <button type="button" onClick={() => setSel(it)} aria-pressed={on}
                    className="flex min-h-16 w-full items-center gap-3 py-3 text-left transition active:opacity-70">
                    <span className={`flex size-10 shrink-0 items-center justify-center rounded-full ${on ? 'bg-accent text-bg' : 'bg-soft text-sub'}`}><Icon name="pin" className="size-5" /></span>
                    <span className="min-w-0 flex-1">
                      <span className={`block truncate text-[16px] font-bold ${on ? 'text-accent' : ''}`}>{it.name}</span>
                      <span className="block truncate text-[13px] text-sub">{it.category} · {it.roadAddress || it.address}</span>
                    </span>
                    {on && <Icon name="done" className="size-6 shrink-0 text-accent" />}
                  </button>
                </li>
              );
            })}
          </ul>}
          {res.data.length > 0 && <div className={STICKY_CTA}>
            <button type="button" disabled={!sel} onClick={() => sel && onPick({ ...sel, source: res.source })} className={`${BTN.primary} w-full shadow-float`}>
              {sel ? '이 가게가 맞아요' : '가게를 골라 주세요'}
            </button>
          </div>}
        </div>
      )}
    </div>
  );
}
