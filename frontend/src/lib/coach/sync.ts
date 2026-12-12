'use client';

/**
 * 손님 QR 예약을 기기 사이에서 맞춘다 (시연 도구).
 * - 손님 폰: postReservation → /demo-sync/qr (서버가 없으면 같은 브라우저 저장소에만 남긴다)
 * - 사장님 폰: useQrPolling → 3초마다 가져와 상태에 합친다. 화면이 숨겨지면 멈추고, 15분 뒤 스스로 멈춘다.
 */
import { useEffect, useState } from 'react';
import { addQrEvents, getCoach, randomId, update, type QrEvent } from './state';

const URL_QR = '/demo-sync/qr';

export type ReserveResult = { status: 'ok' | 'dup' | 'local'; event?: QrEvent };

export async function postReservation(room: string, device: string, event: QrEvent): Promise<ReserveResult> {
  // 같은 브라우저(사장님 화면을 띄운 기기)라면 바로 합친다
  let sameDevice = false;
  try {
    sameDevice = getCoach().room === room;
  } catch {
    /* 무시 */
  }
  try {
    const res = await fetch(URL_QR, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ room, device, event }) });
    if (res.status === 409) return { status: 'dup' };
    if (res.ok) {
      const saved = ((await res.json()) as { data: QrEvent }).data;
      if (sameDevice) addQrEvents([saved]);
      return { status: 'ok', event: saved };
    }
  } catch {
    /* 서버가 없으면 이 기기에만 남긴다 */
  }
  if (sameDevice) {
    const local = { ...event, seq: getCoach().qr.length + 1 };
    addQrEvents([local]);
    return { status: 'local', event: local };
  }
  return { status: 'local', event };
}

/** 사장님 기기 열쇠 (전체 전화번호를 받을 때 쓴다). 없으면 만들어 이 기기에만 저장한다 */
function ownerKey() {
  const cur = getCoach().ownerKey;
  if (cur) return cur;
  const k = randomId(20);
  update((s) => ({ ...s, ownerKey: s.ownerKey ?? k }));
  return getCoach().ownerKey ?? k;
}

/** 사장님 폰: 손님 예약을 가져온다. live = 실시간으로 받고 있는지 (표시용) */
export function useQrPolling(enabled: boolean) {
  const [live, setLive] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    const startedAt = Date.now();
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const tick = async () => {
      if (stopped) return;
      if (Date.now() - startedAt > 15 * 60_000) {
        setLive(false);
        return;
      }
      if (document.visibilityState === 'visible') {
        try {
          const room = getCoach().room;
          const res = await fetch(`${URL_QR}?r=${room}&k=${ownerKey()}`, { cache: 'no-store' });
          if (res.ok) {
            const body = (await res.json()) as { data: QrEvent[] };
            addQrEvents(body.data ?? []);
            setLive(true);
          } else setLive(false);
        } catch {
          setLive(false);
        }
      }
      timer = setTimeout(tick, 3000);
    };
    tick();
    return () => {
      stopped = true;
      if (timer) clearTimeout(timer);
    };
  }, [enabled]);
  return live;
}
