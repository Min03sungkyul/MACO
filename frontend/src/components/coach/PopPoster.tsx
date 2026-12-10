'use client';

import { STORE, XMAS } from '@/lib/coach/seed';
import { QrImage } from './ui';

/** 매장 A4 POP (계산대용). 손님 QR(매장 POP 채널)이 가운데. big = 계산대 화면 모드 */
export function PopPoster({ url, big = false, print = false }: { url: string; big?: boolean; print?: boolean }) {
  return (
    <div className={`${print ? 'coach-print' : ''} relative mx-auto flex aspect-[210/297] w-full flex-col items-center overflow-hidden rounded-[14px] bg-bg text-center shadow-[0_6px_24px_rgb(0_0_0/0.12)] ${big ? 'max-w-[420px] p-8' : 'max-w-[300px] p-5'}`}>
      <div aria-hidden className="absolute inset-x-0 top-0 h-2 bg-[repeating-linear-gradient(90deg,var(--color-bad)_0_14px,var(--color-good)_14px_28px)]" />
      <p className={`mt-2 font-black tracking-[0.18em] text-sub ${big ? 'text-[13px]' : 'text-[9px]'}`}>{STORE.sign}</p>
      <p className={`mt-3 ${big ? 'text-[40px]' : 'text-[28px]'}`} aria-hidden>🎄</p>
      <h3 className={`mt-1 leading-tight font-black ${big ? 'text-[34px]' : 'text-[22px]'}`}>크리스마스 케이크<br />사전예약</h3>
      <p className={`mt-2 rounded-full bg-bad px-3 py-1 font-bold text-bg ${big ? 'text-[18px]' : 'text-[12px]'}`}>한정 {XMAS.limit}개 · {XMAS.deadlineLabel}</p>
      <div className={`mt-auto mb-2 rounded-[12px] border-2 border-ink p-2 ${big ? '' : ''}`}>
        <QrImage value={url} size={big ? 200 : 104} label="매장 POP 예약 QR" />
      </div>
      <p className={`font-bold ${big ? 'text-[20px]' : 'text-[13px]'}`}>QR 찍고 바로 예약</p>
      <p className={`mt-0.5 text-sub ${big ? 'text-[15px]' : 'text-[10px]'}`}>픽업 {XMAS.pickups.join(' · ')} · 전화번호 없이 예약돼요</p>
    </div>
  );
}
