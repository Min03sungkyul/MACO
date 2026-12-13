'use client';

/**
 * 이전 버튼: 앱 안에서 바로 전에 있던 화면으로 돌아간다 (사용자 평가 12/13: "이전을 누르면 바로 전에 있던 창으로").
 * 주소로 바로 들어왔거나 새로고침해서 앱 안 기록이 없으면 정해 둔 화면(fallback)으로 간다.
 */
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';

/** 이번 탭에서 지나온 화면 (새로고침하면 비어 있다). 뒤로 가면 하나 빠진다 */
const stack: string[] = [];

/** AppShell에서 한 번 부른다: 경로가 실제로 바뀔 때만 기록한다 (개발 모드의 effect 두 번 실행에도 안전) */
export function useNavTrack() {
  const path = usePathname();
  useEffect(() => {
    if (stack[stack.length - 1] === path) return;
    if (stack[stack.length - 2] === path) stack.pop();
    else stack.push(path);
  }, [path]);
}

/** 이전 버튼 동작. 앱 안에 바로 전 화면이 있으면 그리로(history.back), 없으면 fallback으로 */
export function useGoBack(fallback: string) {
  const router = useRouter();
  return () => {
    if (stack.length > 1) router.back();
    else router.push(fallback);
  };
}
