'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { resetCoach, skipFourWeeks, useCoach } from '@/lib/coach/state';
import { Sheet } from './ui';

/** 시연 도구 (영상 다시 찍기용). 홈 오른쪽 위 ⋯ 에서 연다 */
export function DemoSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const s = useCoach();
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const row = 'flex min-h-13 w-full items-center justify-between rounded-[14px] border border-line px-4 text-left text-[15px] font-semibold';
  return (
    <Sheet open={open} onClose={() => { setConfirm(false); onClose(); }} title="시연 도구">
      <p className="mb-3 text-[13px] text-sub">발표 영상을 찍을 때 쓰는 도구예요. 실제 서비스에는 없어요.</p>
      <div className="flex flex-col gap-2">
        <Link href="/demo" className={row} onClick={onClose}>
          시연 순서·엔딩 카드<span className="text-sub">›</span>
        </Link>
        <Link href={`/c/pop?r=${s.room}`} className={row} onClick={onClose}>
          손님 예약 화면 열기 (이 기기)<span className="text-sub">›</span>
        </Link>
        <button type="button" className={row} disabled={s.weekOffset >= 4} onClick={() => { skipFourWeeks(); onClose(); }}>
          4주 넘기기 {s.weekOffset >= 4 ? <span className="text-sm text-sub">완료</span> : <span className="text-sub">⏩</span>}
        </button>
        {!confirm ? (
          <button type="button" className={`${row} text-bad`} onClick={() => setConfirm(true)}>처음부터 다시 (초기화)<span>↺</span></button>
        ) : (
          <div className="rounded-[14px] bg-bad-soft p-4">
            <p className="text-[14px] font-semibold text-bad">이 기기의 시연 기록을 모두 지울까요?</p>
            <div className="mt-3 flex gap-2">
              <button type="button" className="min-h-11 flex-1 rounded-button border border-line bg-bg font-semibold" onClick={() => setConfirm(false)}>취소</button>
              <button type="button" className="min-h-11 flex-1 rounded-button bg-bad font-semibold text-bg" onClick={() => { resetCoach(); setConfirm(false); onClose(); router.replace('/start'); }}>지우기</button>
            </div>
          </div>
        )}
      </div>
      <p className="mt-4 text-center text-[12px] text-sub">방 번호 {s.room} · 손님 폰은 이 번호로 예약을 보내요</p>
    </Sheet>
  );
}
