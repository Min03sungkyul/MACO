'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { CHANNELS } from '@/lib/coach/seed';
import { useCoach, useMounted } from '@/lib/coach/state';
import { useQrPolling } from '@/lib/coach/sync';
import { CoachAssistant } from './CoachAssistant';

/** 손님 QR 예약을 받는 화면 (실시간 확인) */
const LIVE_PATHS = ['/', '/result', '/mission/xmas'];

/**
 * 사장님 폰에서 손님 QR 예약을 실시간으로 받고, 새 예약이 오면 위에서 알림을 내린다 (기획서 ⑤).
 * 캠페인을 시작했거나(미션 수락 · 코치 대화에서 할 일에 추가 · 크리스마스 미션 화면을 연 때), 4주 넘기기 전, 위 화면에 있을 때만 가져온다.
 */
export function CoachLive() {
  const s = useCoach();
  const mounted = useMounted();
  const path = usePathname();
  const started = s.mission.accepted || !!s.coachTodos?.some((t) => t.id === 'xmas') || path === '/mission/xmas';
  const enabled = mounted && started && s.weekOffset === 0 && LIVE_PATHS.includes(path);
  useQrPolling(enabled);

  const live = s.qr.filter((e) => !e.example);
  const count = live.length;
  const last = live[live.length - 1];
  const prev = useRef<number | null>(null);
  const [toast, setToast] = useState<{ key: number; text: string } | null>(null);

  useEffect(() => {
    if (!mounted) return;
    if (prev.current !== null && count > prev.current && last) {
      const text = `${CHANNELS[last.channel].label} QR로 예약이 왔어요 · 케이크 ${last.qty}개`;
      const t = setTimeout(() => setToast({ key: Date.now(), text }), 0);
      prev.current = count;
      return () => clearTimeout(t);
    }
    prev.current = count;
  }, [count, last, mounted]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4200);
    return () => clearTimeout(t);
  }, [toast]);

  return (
    <>
      <CoachAssistant />
      {toast && <LiveToast toast={toast} />}
    </>
  );
}

function LiveToast({ toast }: { toast: { key: number; text: string } }) {
  return (
    <div key={toast.key} role="status" className="coach-toast fixed inset-x-0 top-0 z-[60] mx-auto max-w-app px-3 pt-[calc(env(safe-area-inset-top)+10px)]">
      <div className="flex items-center gap-3 rounded-[18px] bg-deep px-4 py-3 text-bg shadow-[0_8px_24px_rgb(0_0_0/0.25)]">
        <span className="relative flex size-9 shrink-0 items-center justify-center">
          <span aria-hidden className="coach-ping absolute inset-0 rounded-full bg-achieve/60" />
          <span className="relative flex size-9 items-center justify-center rounded-full bg-achieve text-lg">🔔</span>
        </span>
        <div className="min-w-0">
          <p className="text-[12px] text-deep-sub">방금 · 손님 QR</p>
          <p className="truncate text-[15px] font-bold">{toast.text}</p>
        </div>
      </div>
    </div>
  );
}
