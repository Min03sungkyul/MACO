'use client';

/**
 * ⑤ 손님 예약 화면 (손님 폰). 채널별 QR → 상품·픽업·수량 → [예약하기] → 사장님 폰 홈에 실시간으로 세어진다.
 * 전화번호·결제 없이 "이 기기 한 번" 기준으로 받는다. 시연용 화면이라 실제 주문·결제는 되지 않는다.
 */
import { useEffect, useState, useSyncExternalStore } from 'react';
import { STORE, XMAS, type Channel } from '@/lib/coach/seed';
import { deviceId, getCoach, newDeviceId, randomId, type QrEvent } from '@/lib/coach/state';
import { postReservation } from '@/lib/coach/sync';
import { Ex } from './ui';

const CHANNEL_IDS: Channel[] = ['pop', 'naver', 'insta'];
const noop = () => () => {};
const readRoom = () => new URLSearchParams(window.location.search).get('r') ?? '';

type Phase = 'form' | 'sending' | 'done' | 'dup';

export function CustomerReserve({ code }: { code: string }) {
  const room = useSyncExternalStore(noop, readRoom, () => null);
  const channel = CHANNEL_IDS.includes(code as Channel) ? (code as Channel) : null;
  const [product, setProduct] = useState<string>(XMAS.products[0].id);
  const [pickup, setPickup] = useState<string>(XMAS.pickups[1]);
  const [qty, setQty] = useState(1);
  const [phase, setPhase] = useState<Phase>('form');
  const [ticket, setTicket] = useState('');
  const [left, setLeft] = useState<number | null>(null);

  // 남은 수량 (사장님 방의 예약 수로 계산. 못 가져오면 표시하지 않는다)
  useEffect(() => {
    if (!room) return;
    let alive = true;
    const local = () => {
      try {
        const s = getCoach();
        if (s.room === room) return s.qr.reduce((n, e) => n + e.qty, 0);
      } catch {
        /* 무시 */
      }
      return null;
    };
    fetch(`/demo-sync/qr?r=${room}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((b: { data?: QrEvent[] } | null) => {
        if (!alive) return;
        const used = b?.data ? b.data.reduce((n, e) => n + e.qty, 0) : local();
        if (used !== null) setLeft(Math.max(0, XMAS.limit - used));
      })
      .catch(() => {
        const used = local();
        if (alive && used !== null) setLeft(Math.max(0, XMAS.limit - used));
      });
    return () => { alive = false; };
  }, [room, phase]);

  if (room === null) return <main className="min-h-dvh" />; // 서버 렌더링 자리
  if (!channel || !/^[a-z0-9]{4,16}$/.test(room)) {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-3 px-6 text-center">
        <p className="text-[40px]" aria-hidden>📷</p>
        <p className="text-[18px] font-bold">QR을 다시 찍어 주세요</p>
        <p className="text-[14px] text-sub">예약 주소가 올바르지 않아요. 매장 계산대의 QR이나 가게 소식의 링크로 다시 들어와 주세요.</p>
      </main>
    );
  }

  const item = XMAS.products.find((p) => p.id === product) ?? XMAS.products[0];
  const total = item.price * qty;
  const soldOut = left === 0;

  const reserve = async () => {
    setPhase('sending');
    const id = `c-${randomId(10)}`;
    const ev: QrEvent = { id, channel, product: item.id, qty, amount: total, pickup, at: Date.now() };
    const r = await postReservation(room, deviceId(), ev);
    if (r === 'dup') {
      setPhase('dup');
      return;
    }
    setTicket(id.slice(-4).toUpperCase());
    setPhase('done');
  };

  if (phase === 'done') {
    return (
      <main className="coach-fade flex min-h-dvh flex-col items-center px-2 pt-14 pb-10 text-center">
        <div className="coach-pop flex size-20 items-center justify-center rounded-full bg-good text-[36px] text-bg shadow-[0_10px_30px_rgb(31_157_85/0.35)]">✓</div>
        <h1 className="mt-5 text-[26px] font-bold">예약됐어요!</h1>
        <p className="mt-1.5 text-[15px] text-body">{pickup}에 {STORE.name} 계산대에서 이 화면을 보여 주세요.</p>
        <div className="mt-6 w-full rounded-card bg-bg p-5 text-left shadow-[0_1px_3px_rgb(0_0_0/0.06)]">
          <div className="flex items-center justify-between border-b border-dashed border-line pb-3">
            <span className="text-[13px] text-sub">예약 번호</span>
            <span className="font-mono text-[24px] font-black tracking-[0.2em]">{ticket}</span>
          </div>
          <dl className="mt-3 grid grid-cols-[72px_1fr] gap-y-1.5 text-[14px]">
            <dt className="text-sub">상품</dt><dd className="font-semibold">{item.name} × {qty}</dd>
            <dt className="text-sub">픽업</dt><dd className="font-semibold">{pickup}</dd>
            <dt className="text-sub">금액</dt><dd className="font-semibold">{total.toLocaleString()}원 <span className="text-[12px] font-normal text-sub">(픽업 때 결제)</span></dd>
          </dl>
        </div>
        <p className="mt-4 text-[13px] text-sub">전화번호 없이 예약됐어요 · 이 화면을 캡처해 두세요</p>
        <p className="mt-auto pt-10 text-[11px] text-sub">MACO 시연용 예약 화면 · 실제 주문·결제는 되지 않아요</p>
      </main>
    );
  }

  if (phase === 'dup') {
    return (
      <main className="coach-fade flex min-h-dvh flex-col items-center justify-center gap-3 px-6 text-center">
        <p className="text-[40px]" aria-hidden>🙂</p>
        <h1 className="text-[20px] font-bold">이 휴대폰에서는 이미 예약했어요</h1>
        <p className="text-[14px] text-sub">한 기기에서 한 번만 예약돼요. 수량을 바꾸려면 픽업 때 계산대에 말씀해 주세요.</p>
        <button type="button" onClick={() => { newDeviceId(); setPhase('form'); }} className="mt-6 rounded-full bg-bg px-4 py-2 text-[12px] text-sub">
          시연용 · 다른 손님으로 예약하기
        </button>
      </main>
    );
  }

  return (
    <main className="flex min-h-dvh flex-col pb-[calc(env(safe-area-inset-bottom)+112px)]">
      <header className="-mx-4 overflow-hidden bg-deep px-6 pt-8 pb-7 text-center text-bg">
        <div aria-hidden className="mx-auto mb-4 h-1.5 w-24 rounded-full bg-[repeating-linear-gradient(90deg,var(--color-bad)_0_10px,var(--color-good)_10px_20px)]" />
        <p className="text-[11px] font-black tracking-[0.2em] text-deep-sub">{STORE.sign}</p>
        <h1 className="mt-3 text-[26px] leading-tight font-black">크리스마스 케이크<br />사전예약</h1>
        <div className="mt-3 flex items-center justify-center gap-2 text-[13px] font-bold">
          <span className="rounded-full bg-bad px-3 py-1">한정 {XMAS.limit}개</span>
          <span className="rounded-full bg-bg/15 px-3 py-1">{XMAS.deadlineLabel}</span>
        </div>
        {left !== null && <p className="coach-fade mt-3 text-[14px] text-deep-sub">지금 <b className="text-bg">{left}개</b> 남았어요</p>}
      </header>

      <section className="mt-5">
        <h2 className="px-1 text-[15px] font-bold">무엇을 예약할까요?</h2>
        <div className="mt-2 flex flex-col gap-2">
          {XMAS.products.map((p) => (
            <button key={p.id} type="button" onClick={() => setProduct(p.id)} aria-pressed={product === p.id}
              className={`flex items-center gap-3 rounded-card border-2 bg-bg p-4 text-left transition ${product === p.id ? 'border-accent' : 'border-transparent'}`}>
              <span className="flex size-12 shrink-0 items-center justify-center rounded-[12px] bg-warm text-[26px]" aria-hidden>{p.id === 'cake' ? '🎂' : '🍞'}</span>
              <span className="flex-1">
                <span className="block font-bold">{p.name}</span>
                <span className="text-[14px] text-body">{p.price.toLocaleString()}원<Ex label="예시 가격" /></span>
              </span>
              <span className={`flex size-6 items-center justify-center rounded-full border-2 text-[12px] ${product === p.id ? 'border-accent bg-accent text-bg' : 'border-line'}`}>{product === p.id ? '✓' : ''}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="mt-5">
        <h2 className="px-1 text-[15px] font-bold">언제 찾으러 오세요?</h2>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {XMAS.pickups.map((d) => (
            <button key={d} type="button" onClick={() => setPickup(d)} aria-pressed={pickup === d}
              className={`min-h-13 rounded-[14px] border-2 bg-bg font-bold transition ${pickup === d ? 'border-accent text-accent' : 'border-transparent'}`}>
              {d}
            </button>
          ))}
        </div>
      </section>

      <section className="mt-5 flex items-center justify-between rounded-card bg-bg p-4">
        <h2 className="text-[15px] font-bold">수량</h2>
        <div className="flex items-center gap-3">
          <button type="button" aria-label="하나 빼기" disabled={qty <= 1} onClick={() => setQty(qty - 1)} className="flex size-10 items-center justify-center rounded-full bg-soft text-xl font-bold disabled:opacity-40">−</button>
          <span className="w-6 text-center text-[18px] font-bold" aria-live="polite">{qty}</span>
          <button type="button" aria-label="하나 더하기" disabled={qty >= 3 || (left !== null && qty >= left)} onClick={() => setQty(qty + 1)} className="flex size-10 items-center justify-center rounded-full bg-soft text-xl font-bold disabled:opacity-40">+</button>
        </div>
      </section>

      <p className="mt-4 px-1 text-[13px] leading-relaxed text-sub">📍 {STORE.address} ({STORE.near})<br />결제는 픽업 때 매장에서 해요. 전화번호는 받지 않아요.</p>

      <div className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-app bg-warm/95 px-4 pt-3 pb-[calc(env(safe-area-inset-bottom)+16px)] backdrop-blur">
        <button type="button" disabled={phase === 'sending' || soldOut} onClick={reserve}
          className="flex min-h-14 w-full items-center justify-center gap-2 rounded-button bg-accent text-[17px] font-bold text-bg transition active:scale-[.98] disabled:bg-off">
          {soldOut ? '모두 예약됐어요' : phase === 'sending' ? '예약하는 중…' : `${total.toLocaleString()}원 · 예약하기`}
        </button>
      </div>
    </main>
  );
}
