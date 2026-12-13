'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useSyncExternalStore, type ReactNode } from 'react';
import { IS_MOCK } from '@/lib/api/client';
import { getToken } from '@/lib/auth';
import { CoachLive } from '@/components/coach/CoachLive';
import { useNavTrack } from '@/lib/coach/nav';
import { TaskBar } from '@/components/uxtest/TaskBar';
import { useUxDb } from '@/lib/uxtest/store';
import { TabBar } from './TabBar';

/** 코치 앱 탭 첫 화면 (하단 탭을 보여 준다) */
const TAB_ROOTS = ['/check', '/mission', '/', '/result', '/settings'];
/** 코치 앱 화면 (프론트 전용 시연, 로그인 없이 동작) */
const COACH_PREFIX = ['/start', '/check', '/mission', '/course', '/result', '/coach', '/settings', '/close', '/c/', '/demo'];
const PUBLIC = ['/login'];

const subscribe = () => () => {};

export const isCoachPath = (path: string) => path === '/' || COACH_PREFIX.some((p) => path.startsWith(p));

/**
 * 앱 틀 (모바일 375~430px, 큰 화면은 가운데 480px). 탭 첫 화면에만 하단 탭을 보여 준다.
 * - 코치 앱(2026-12 재기획): 로그인 없이 시연 데이터로 동작, 회색 바탕 + 흰 카드
 * - 예전 화면(트레이닝·시험·랭킹 등): 주소로만 들어갈 수 있고, 로그인하지 않았으면 /login (목업 모드는 통과)
 */
export function AppShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const hasToken = useSyncExternalStore(subscribe, () => IS_MOCK || !!getToken(), () => true);
  const coach = isCoachPath(path);
  const isPublic = coach || PUBLIC.includes(path) || path.startsWith('/uxtest');
  const showTabs = TAB_ROOTS.includes(path) || path.startsWith('/mission/') || path.startsWith('/course/');
  const customer = path.startsWith('/c/');
  // 사용자 평가 중에는 목업 안내를 숨긴다 (참가자가 헷갈리지 않게)
  const inUxTest = !!useUxDb().activeId;
  // 이전 버튼이 바로 전 화면으로 돌아갈 수 있게 앱 안 이동을 센다 (lib/coach/nav.ts)
  useNavTrack();

  useEffect(() => {
    if (!isPublic && !hasToken) router.replace('/login');
  }, [isPublic, hasToken, router]);

  if (coach) {
    return (
      <div className={`coach-app relative mx-auto min-h-dvh max-w-app ${customer ? 'bg-bg' : 'bg-page'} px-4 ${showTabs ? 'pb-[calc(var(--spacing-tabbar)+28px)]' : 'pb-10'}`}>
        {children}
        {showTabs && <TabBar />}
        {!customer && <CoachLive />}
      </div>
    );
  }

  return (
    <div className={`relative mx-auto min-h-dvh max-w-app bg-bg px-page pb-8`}>
      {IS_MOCK && !inUxTest && !path.startsWith('/uxtest') && <p className="bg-accent-soft py-1 text-center text-[11px] text-accent">목업 모드 · 서버 없이 시연 데이터로 동작해요</p>}
      {children}
      {/* 사용자 평가 중 과업 진행 막대 (docs/08) */}
      <TaskBar />
    </div>
  );
}
