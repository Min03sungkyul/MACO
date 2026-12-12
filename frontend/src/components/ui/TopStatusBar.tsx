'use client';

import { useStatus } from '@/lib/api/common';
import { GoalRing } from './GoalRing';

/** 상단 바: 스트릭 🔥, 오늘 XP, 일일 목표 링 (GET /me/status) */
export function TopStatusBar({ title }: { title: string }) {
  const { data } = useStatus();
  return (
    <header className="sticky top-0 z-10 flex h-14 items-center gap-3 bg-bg">
      <h1 className="flex-1 text-xl font-bold">{title}</h1>
      <span className="flex items-baseline gap-0.5" aria-label={`연속 ${data?.streakDays ?? 0}일`}><span aria-hidden>🔥</span><b className="text-[15px] tabular-nums">{data?.streakDays ?? 0}</b><span className="text-micro text-sub">일</span></span>
      <span className="flex items-baseline gap-0.5"><b className="text-[15px] tabular-nums">{data?.todayXp ?? 0}</b><span className="text-micro text-sub">XP</span></span>
      <GoalRing xp={data?.todayXp ?? 0} goal={data?.goalXp ?? 60} size={36} />
    </header>
  );
}
