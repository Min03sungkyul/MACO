'use client';

/**
 * ⑤ 손님 예약 화면 (손님 폰, Figma ⑤). 채널별 QR → 수량·픽업 시간·이름(선택) → [예약하기] → 사장님 폰 QR 레이스에 실시간으로 더해진다.
 * 전화번호·결제 없이 "이 기기 한 번" 기준으로 받는다. 시연용 화면이라 실제 주문·결제는 되지 않는다.
 */
import Link from 'next/link';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { CHANNELS, STORE, XMAS, type Channel } from '@/lib/coach/seed';
import { deviceId, getCoach, newDeviceId, qrByChannel, randomId, ticket, type QrEvent } from '@/lib/coach/state';
import { postReservation } from '@/lib/coach/sync';
import { BTN, CH_BG, Display, DisplayNum, Ex } from './ui';

const CHANNEL_IDS: Channel[] = ['pop', 'naver', 'insta'];
const noop = () => () => {};
const readRoom = () => new URLSearchParams(window.location.search).get('r') ?? '';

type Phase = 'form' | 'sending' | 'done' | 'dup';

/** 맨 위 회색 띠 (시연 영상에서 "손님 폰" 화면임을 알린다) */
function Strip({ text }: { text: string }) {
  return <p className="-mx-4 bg-soft py-3 text-center text-[13px] text-sub">{text}</p>;
}

/** 사장님 방의 예약 목록 (서버 → 없으면 같은 기기 저장소) */
async function fetchRoom(room: string): Promise<QrEvent[] | null> {
  try {
    const r = await fetch(`/demo-sync/qr?r=${room}`, { cache: 'no-store' });
    if (r.ok) return ((await r.json()) as { data?: QrEvent[] }).data ?? [];
  } catch {
    /* 아래로 */
  }
  try {
    const s = getCoach();
    if (s.room === room) return s.qr;
  } catch {
    /* 무시 */
  }
  return null;
}

export function CustomerReserve({ code }: { code: string }) {
  const room = useSyncExternalStore(noop, readRoom, () => null);
  const channel = CHANNEL_IDS.includes(code as Channel) ? (code as Channel) : null;
  const [pickup, setPickup] = useState<string>(XMAS.pickups[1]);
  const [qty, setQty] = useState(1);
  const [name, setName] = useState('');
  const [phase, setPhase] = useState<Phase>('form');
  const [saved, setSaved] = useState<QrEvent | null>(null);
  const [events, setEvents] = useState<QrEvent[] | null>(null);

  // 남은 수량과 "그 순간 사장님 앱" 막대 (사장님 방의 예약으로 계산. 못 가져오면 표시하지 않는다)
  useEffect(() => {
    if (!room) return;
    let alive = true;
    fetchRoom(room).then((list) => alive && setEvents(list));
    return () => { alive = false; };
  }, [room, phase]);

  if (room === null) return <main className="min-h-dvh" />; // 서버 렌더링 자리
  if (!channel || !/^[a-z0-9]{4,16}$/.test(room)) {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-3 px-6 text-center">
        <Display className="text-[24px]">QR을 다시 찍어 주세요</Display>
        <p className="text-[14px] text-sub">예약 주소가 올바르지 않아요. 매장 계산대의 QR이나 가게 소식의 링크로 다시 들어와 주세요.</p>
      </main>
    );
  }

  const used = events ? events.reduce((n, e) => n + e.qty, 0) : null;
  const left = used === null ? null : Math.max(0, XMAS.limit - used);
  const soldOut = left === 0;
  const maxQty = Math.min(XMAS.maxQty, left ?? XMAS.maxQty);
  const sameDevice = (() => {
    try {
      return getCoach().room === room;
    } catch {
      return false;
    }
  })();

  const reserve = async () => {
    setPhase('sending');
    const ev: QrEvent = { id: `c-${randomId(10)}`, channel, product: 'cake', qty, amount: XMAS.price * qty, pickup, at: Date.now(), name: name.trim().slice(0, 10) || undefined };
    const r = await postReservation(room, deviceId(), ev);
    if (r.status === 'dup') {
      setPhase('dup');
      return;
    }
    setSaved(r.event ?? ev);
    setPhase('done');
  };

  if (phase === 'done' && saved) {
    const by = events ? qrByChannel(events.some((e) => e.id === saved.id) ? events : [...events, saved]) : null;
    const max = by ? Math.max(1, ...Object.values(by)) : 1;
    return (
      <main className="coach-fade flex min-h-dvh flex-col pb-10">
        <Strip text="손님 휴대폰 · 예약 완료" />
        <div className="mt-7 flex flex-col items-center text-center">
          <span className="coach-pop flex size-14 items-center justify-center rounded-full border-[2.5px] border-good text-good">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden><path d="m5 12.5 4.5 4.5L19 7.5" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </span>
          <Display className="mt-3 text-[28px]">예약됐어요</Display>
          <p className="mt-1 text-[15px] text-body">{XMAS.pickupLabel} {saved.pickup}, 케이크 {saved.qty}개</p>
        </div>

        <div className="mt-5 rounded-[18px] border-2 border-dashed border-ink px-4 py-5 text-center">
          <p className="text-[14px] text-sub">픽업할 때 보여 주세요</p>
          <p className="glyph-mid mt-1 font-display text-[52px] leading-none tracking-[0.02em] tabular-nums"><DisplayNum text={ticket(saved.seq)} /></p>
          <p className="mt-2 text-[12px] text-sub">{saved.name ? `${saved.name} 님 · ` : ''}이 화면을 캡처해 두면 편해요</p>
        </div>

        {by && (
          <div className="mt-4 rounded-[20px] bg-soft p-4">
            <p className="text-[13px] text-sub">그 순간 사장님 앱에서는</p>
            <div className="mt-2 rounded-[16px] bg-bg p-4">
              <div className="flex items-center justify-between">
                <p className="text-[15px] font-bold">채널별 예약</p>
                <span className="text-[12px] text-sub">방금 1건 추가</span>
              </div>
              <ul className="mt-3 flex flex-col gap-2.5">
                {CHANNEL_IDS.map((ch) => {
                  const n = by[ch];
                  const mine = ch === saved.channel;
                  return (
                    <li key={ch} className="grid grid-cols-[64px_1fr_44px] items-center gap-2 text-[14px]">
                      <span>{CHANNELS[ch].label}</span>
                      <span className="h-2.5 overflow-hidden rounded-full bg-off">
                        <span className={`coach-bar block h-full rounded-full ${mine ? CH_BG[ch] : 'bg-accent-2/70'}`} style={{ width: `${(n / max) * 100}%`, transformOrigin: 'left' }} />
                      </span>
                      <span className={`text-right font-bold tabular-nums ${mine ? 'text-accent' : ''}`}>{mine ? `${Math.max(0, n - 1)}→${n}` : n}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        )}

        {sameDevice ? (
          <Link href="/mission/xmas#race" className={`${BTN.dark} mt-4 w-full`}>사장님 결과 화면 보기</Link>
        ) : (
          <button type="button" onClick={() => { newDeviceId(); setSaved(null); setName(''); setQty(1); setPhase('form'); }} className="mt-4 self-center rounded-full px-4 py-2 text-[12px] text-sub">
            시연용 · 다른 손님으로 한 번 더 예약하기
          </button>
        )}
        <p className="mt-auto pt-10 text-center text-[11px] text-sub">MACO 시연용 예약 화면 · 실제 주문·결제는 되지 않아요</p>
      </main>
    );
  }

  if (phase === 'dup') {
    return (
      <main className="coach-fade flex min-h-dvh flex-col">
        <Strip text="손님 휴대폰" />
        <div className="flex flex-1 flex-col items-center justify-center gap-3 px-4 text-center">
          <Display className="text-[24px]">이 휴대폰에서는<br />이미 예약했어요</Display>
          <p className="text-[14px] text-sub">같은 기기에서는 한 번만 세어요. 수량을 바꾸려면 픽업 때 계산대에 말씀해 주세요.</p>
          <button type="button" onClick={() => { newDeviceId(); setPhase('form'); }} className="mt-6 rounded-full bg-soft px-4 py-2 text-[12px] text-sub">
            시연용 · 다른 손님으로 예약하기
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-dvh flex-col pb-[calc(env(safe-area-inset-bottom)+104px)]">
      <Strip text={`손님 휴대폰 · ${CHANNELS[channel].label} QR로 들어옴`} />

      <div className="mt-4 flex aspect-[16/9] flex-col items-center justify-center rounded-[20px] bg-soft text-center">
        <svg width="72" height="56" viewBox="0 0 72 56" fill="none" aria-hidden className="text-off">
          <rect x="10" y="26" width="52" height="24" rx="4" fill="currentColor" />
          <rect x="16" y="14" width="40" height="14" rx="4" fill="currentColor" opacity=".7" />
          <path d="M36 4v8" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        </svg>
        <p className="mt-2 text-[14px] text-sub">사장님이 올린 케이크 사진</p>
      </div>

      <p className="mt-4 text-[14px] text-body">{STORE.name} · {STORE.near}</p>
      <Display className="mt-1 text-[26px]">크리스마스 케이크 사전예약</Display>
      <p className="mt-1.5 text-[15px] leading-relaxed text-body">12월 21일까지 예약하면 24일에 준비해 둘게요. 결제는 매장에서 받아요.</p>

      <div className="mt-4 flex items-center justify-between rounded-[16px] bg-highlight-soft px-4 py-3.5">
        <span className="text-[16px] font-bold">{left === null ? `한정 ${XMAS.limit}개 · ${XMAS.deadlineLabel}` : soldOut ? '모두 예약됐어요' : `${XMAS.limit}개 중 ${left}개 남았어요`}</span>
      </div>

      <section className="mt-5">
        <h2 className="text-[16px] font-bold">수량</h2>
        <div className="mt-2 flex items-center gap-3">
          <button type="button" aria-label="하나 빼기" disabled={qty <= 1} onClick={() => setQty(qty - 1)} className="flex size-12 items-center justify-center rounded-[12px] border-[1.5px] border-off bg-bg text-[22px] font-bold disabled:opacity-40">−</button>
          <span className="glyph-num w-8 text-center font-display text-[24px] tabular-nums" aria-live="polite">{qty}</span>
          <button type="button" aria-label="하나 더하기" disabled={qty >= maxQty} onClick={() => setQty(qty + 1)} className="flex size-12 items-center justify-center rounded-[12px] border-[1.5px] border-off bg-bg text-[22px] font-bold disabled:opacity-40">+</button>
          <span className="text-[13px] text-sub">한 번에 {XMAS.maxQty}개까지</span>
        </div>
        <p className="mt-2 text-[13px] text-sub">{(XMAS.price * qty).toLocaleString()}원<Ex label="예시 가격" /> · 픽업 때 매장에서 결제</p>
      </section>

      <section className="mt-5">
        <h2 className="text-[16px] font-bold">픽업 시간 · {XMAS.pickupLabel} <span className="font-normal text-sub">(예시)</span></h2>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {XMAS.pickups.map((d) => (
            <button key={d} type="button" onClick={() => setPickup(d)} aria-pressed={pickup === d}
              className={`min-h-12 rounded-[12px] border-[1.5px] text-[15px] font-bold transition ${pickup === d ? 'border-accent bg-accent text-bg' : 'border-off bg-bg'}`}>
              {d}
            </button>
          ))}
        </div>
      </section>

      <section className="mt-5">
        <label htmlFor="reserve-name" className="text-[16px] font-bold">예약자 이름 또는 별명</label>
        <input id="reserve-name" value={name} maxLength={10} onChange={(e) => setName(e.target.value)} placeholder="픽업할 때 말씀해 주실 이름" autoComplete="off"
          className="mt-2 min-h-13 w-full min-w-0 rounded-[12px] border-[1.5px] border-off bg-bg px-4 text-[16px] outline-none focus:border-accent" />
        <p className="mt-2 text-[13px] leading-relaxed text-sub">전화번호는 받지 않아요. 예약 번호만 보여 주시면 돼요. 같은 기기에서는 한 번만 세어요.</p>
      </section>

      <div className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-app bg-bg/95 px-4 pt-3 pb-[calc(env(safe-area-inset-bottom)+16px)] backdrop-blur">
        <button type="button" disabled={phase === 'sending' || soldOut} onClick={reserve} className={`${BTN.primary} w-full`}>
          {soldOut ? '모두 예약됐어요' : phase === 'sending' ? '예약하는 중…' : `케이크 ${qty}개 예약하기`}
        </button>
      </div>
    </main>
  );
}
