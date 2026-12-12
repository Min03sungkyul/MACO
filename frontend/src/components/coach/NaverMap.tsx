'use client';

/**
 * 네이버 지도 (NCP Maps JavaScript API v3). 검색 결과를 핀으로 띄우고, 핀을 누르면 그 가게를 고른다.
 * 지도 키가 없거나 인증에 실패하면 간단한 위치 그림으로 대신한다 (화면은 그대로 동작).
 */
import { useEffect, useRef, useState } from 'react';
import type { Place } from '@/lib/connect/types';

type LatLng = object;
type NMap = { fitBounds(b: object, margin?: object): void; setCenter(p: LatLng): void; setZoom(z: number): void; destroy?: () => void };
type NMarker = { setMap(m: NMap | null): void };
type NaverMaps = {
  Map: new (el: HTMLElement, opt: object) => NMap;
  LatLng: new (lat: number, lng: number) => LatLng;
  LatLngBounds: new (sw: LatLng, ne: LatLng) => object & { extend(p: LatLng): void };
  Marker: new (opt: object) => NMarker;
  Point: new (x: number, y: number) => object;
  Event: { addListener(target: object, ev: string, fn: () => void): void };
};
declare global {
  interface Window {
    naver?: { maps?: NaverMaps };
    navermap_authFailure?: () => void;
  }
}

let loading: Promise<{ ok: boolean; reason: string }> | null = null;
let loadingId = '';
/** 인증 실패는 스크립트가 읽힌 뒤 늦게 올 수 있다. 그때 이미 그린 지도를 대체 그림으로 바꾸려고 알린다. */
const AUTH_FAIL = {
  ok: false,
  get reason() {
    const here = typeof window === 'undefined' ? '이 앱 주소' : window.location.origin;
    return `지도 키 인증 실패 · NCP 콘솔 Maps Application의 Web 서비스 URL에 ${here} 를 넣어 주세요 (Dynamic Map 선택 필요)`;
  },
};
let authFailed = false;
const failSubs = new Set<() => void>();

export function loadNaverMaps(keyId: string): Promise<{ ok: boolean; reason: string }> {
  if (!keyId) return Promise.resolve({ ok: false, reason: '지도 키가 없어요' });
  if (authFailed && loadingId === keyId) return Promise.resolve(AUTH_FAIL);
  if (loading && loadingId === keyId) return loading;
  authFailed = false;
  loadingId = keyId;
  loading = new Promise((resolve) => {
    let failed = false;
    window.navermap_authFailure = () => {
      failed = true;
      authFailed = true;
      resolve(AUTH_FAIL);
      failSubs.forEach((fn) => fn());
    };
    const sc = document.createElement('script');
    sc.src = `https://oapi.map.naver.com/openapi/v3/maps.js?ncpKeyId=${encodeURIComponent(keyId)}`;
    sc.async = true;
    sc.onload = () => setTimeout(() => {
      if (!failed) resolve(window.naver?.maps ? { ok: true, reason: '' } : { ok: false, reason: '지도 스크립트를 읽지 못했어요' });
    }, 1200);
    sc.onerror = () => resolve({ ok: false, reason: '지도 서버에 연결하지 못했어요' });
    document.head.appendChild(sc);
  });
  return loading;
}

export function NaverMap({ places, selectedId, onSelect, keyId }: { places: Place[]; selectedId?: string; onSelect: (p: Place) => void; keyId: string }) {
  const el = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<{ ok: boolean; reason: string } | null>(null);
  const withCoords = places.filter((p) => p.lat != null && p.lng != null);

  useEffect(() => {
    let alive = true;
    loadNaverMaps(keyId).then((r) => alive && setState(r));
    const onFail = () => alive && setState(AUTH_FAIL);
    failSubs.add(onFail);
    return () => { alive = false; failSubs.delete(onFail); };
  }, [keyId]);

  useEffect(() => {
    const maps = window.naver?.maps;
    if (!state?.ok || !maps || !el.current || !withCoords.length) return;
    const first = withCoords[0];
    let map: NMap;
    try {
      map = new maps.Map(el.current, { center: new maps.LatLng(first.lat!, first.lng!), zoom: 16, scaleControl: false, mapDataControl: false });
    } catch {
      // 지도 라이브러리 오류로 화면 전체가 멈추지 않게 대체 그림으로 넘어간다
      queueMicrotask(() => setState({ ok: false, reason: '지도를 그리지 못했어요' }));
      return;
    }
    const markers: NMarker[] = [];
    let bounds: (object & { extend(p: LatLng): void }) | null = null;
    withCoords.forEach((p, i) => {
      const pos = new maps.LatLng(p.lat!, p.lng!);
      const on = p.id === selectedId;
      const m = new maps.Marker({
        position: pos,
        map,
        icon: {
          content: `<div style="transform:translate(-50%,-100%)" class="whitespace-nowrap rounded-full px-2.5 py-1 text-[12px] font-bold shadow ${on ? 'bg-accent text-bg' : 'bg-bg text-ink border border-line'}">${i + 1}. ${escapeHtml(p.name).slice(0, 14)}</div>`,
          anchor: new maps.Point(0, 0),
        },
      });
      maps.Event.addListener(m, 'click', () => onSelect(p));
      markers.push(m);
      if (!bounds) bounds = new maps.LatLngBounds(pos, pos);
      else bounds.extend(pos);
    });
    if (withCoords.length > 1 && bounds) map.fitBounds(bounds, { top: 40, right: 30, bottom: 20, left: 30 });
    return () => {
      try {
        markers.forEach((m) => m.setMap(null));
        map.destroy?.();
      } catch { /* 이미 정리된 지도 */ }
    };
    // withCoords 는 places 에서 나온다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, places, selectedId, onSelect]);

  if (state?.ok && withCoords.length) {
    return <div ref={el} className="h-[220px] w-full overflow-hidden rounded-input bg-soft" role="application" aria-label="네이버 지도: 핀을 눌러 가게를 고르세요" />;
  }
  return <MiniMap places={withCoords} selectedId={selectedId} onSelect={onSelect} note={state ? (keyId ? state.reason : '지도 키를 넣으면 네이버 지도로 보여요 (설정 탭)') : '지도를 불러오는 중…'} />;
}

function escapeHtml(t: string) {
  return t.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);
}

/** 지도 키가 없을 때: 검색 결과의 위치를 점으로 그린다 (위가 북쪽) */
function MiniMap({ places, selectedId, onSelect, note }: { places: Place[]; selectedId?: string; onSelect: (p: Place) => void; note: string }) {
  const W = 320;
  const H = 170;
  if (!places.length) return <p className="rounded-input bg-soft px-4 py-6 text-center text-[13px] text-sub">{note}</p>;
  const lats = places.map((p) => p.lat!);
  const lngs = places.map((p) => p.lng!);
  const [minLat, maxLat, minLng, maxLng] = [Math.min(...lats), Math.max(...lats), Math.min(...lngs), Math.max(...lngs)];
  const spanLat = Math.max(maxLat - minLat, 0.002);
  const spanLng = Math.max(maxLng - minLng, 0.002);
  const x = (lng: number) => 30 + ((lng - minLng) / spanLng) * (W - 60);
  const y = (lat: number) => H - 26 - ((lat - minLat) / spanLat) * (H - 52);
  return (
    <div className="rounded-input bg-soft p-2">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="검색 결과 위치 그림">
        <path d={`M0 ${H * 0.62} L${W} ${H * 0.38}`} className="stroke-off" strokeWidth="10" strokeLinecap="round" />
        <path d={`M${W * 0.35} 0 L${W * 0.42} ${H}`} className="stroke-off" strokeWidth="7" strokeLinecap="round" />
        {places.map((p, i) => {
          const on = p.id === selectedId;
          return (
            <g key={p.id} onClick={() => onSelect(p)} className="cursor-pointer">
              <circle cx={x(p.lng!)} cy={y(p.lat!)} r={on ? 13 : 10} className={on ? 'fill-accent' : 'fill-bg stroke-ink'} strokeWidth="1.5" />
              <text x={x(p.lng!)} y={y(p.lat!) + 4} textAnchor="middle" fontSize="11" fontWeight="700" className={on ? 'fill-bg' : 'fill-ink'}>{i + 1}</text>
            </g>
          );
        })}
      </svg>
      <p className="px-1 pb-1 text-micro text-sub">{note}</p>
    </div>
  );
}
