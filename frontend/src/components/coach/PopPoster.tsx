'use client';

import { STORE, XMAS } from '@/lib/coach/seed';
import { QrImage } from './ui';

/** 매장 A4 POP (계산대용, Figma ③ 매장 POP). 손님 QR(매장 POP 채널)이 가운데. big = 계산대 화면 모드 */
export function PopPoster({ url, big = false, print = false }: { url: string; big?: boolean; print?: boolean }) {
  return (
    <div className={`${print ? 'coach-print' : ''} relative mx-auto flex aspect-[210/297] w-full flex-col items-center overflow-hidden rounded-[6px] border-[1.5px] border-line bg-bg text-center text-ink shadow-[0_6px_20px_rgb(0_0_0/0.10)] ${big ? 'max-w-[420px] p-8' : 'max-w-[240px] px-4 py-5'}`}>
      <p className={`font-bold tracking-[0.16em] text-sub ${big ? 'text-[13px]' : 'text-[8px]'}`}>{STORE.sign}</p>
      <span className={`mt-2 rounded-full bg-accent font-bold text-bg ${big ? 'px-5 py-1.5 text-[20px]' : 'px-3 py-1 text-[12px]'}`}>한정 {XMAS.limit}개</span>
      <h3 className={`mt-2 font-display leading-[1.2] ${big ? 'text-[40px]' : 'text-[23px]'}`}>크리스마스 케이크<br />미리 받아요</h3>
      <p className={`mt-2 leading-snug text-body ${big ? 'text-[18px]' : 'text-[11px]'}`}>12월 21일까지 예약하면<br />24일에 준비해 둘게요</p>
      <div className="mt-auto">
        <QrImage value={url} size={big ? 210 : 92} label="매장 POP 예약 QR" />
      </div>
      <p className={`mt-1.5 font-semibold ${big ? 'text-[18px]' : 'text-[11px]'}`}>QR을 찍으면 바로 예약돼요</p>
      <p className={`text-sub ${big ? 'text-[14px]' : 'text-[9px]'}`}>전화번호 없이 · 픽업 {XMAS.pickupLabel}</p>
    </div>
  );
}
