'use client';

import { useSyncExternalStore } from 'react';

/**
 * 다크 모드 스위치 (2026-12-12 주승준). 기본은 밝은 화면, 켜면 어두운 화면.
 * <html data-theme>를 바꾸고 이 기기에 저장한다. 첫 화면을 그리기 전에 app/layout.tsx의 스크립트가 같은 키를 읽는다.
 * 예전 트레이닝 탭은 'maco-theme-v2'에 다크를 기본으로 저장했기 때문에, 코치 앱은 다른 키를 쓴다.
 */
export const THEME_KEY = 'maco-theme-v3';

type Theme = 'light' | 'dark';

const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};
const read = (): Theme => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');

export function setTheme(t: Theme) {
  document.documentElement.dataset.theme = t;
  try {
    localStorage.setItem(THEME_KEY, t);
  } catch {
    // 저장이 막힌 브라우저(사생활 보호 모드 등)에서도 이번 화면에는 적용된다
  }
  listeners.forEach((l) => l());
}

export function ThemeSwitch({ className = '' }: { className?: string }) {
  const dark = useSyncExternalStore(subscribe, () => read() === 'dark', () => false);
  return (
    <button type="button" role="switch" aria-checked={dark} onClick={() => setTheme(dark ? 'light' : 'dark')}
      className={`inline-flex min-h-11 items-center gap-2 text-[13px] font-semibold text-body ${className}`}>
      다크 모드
      <span className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${dark ? 'bg-accent' : 'bg-off'}`}>
        <span className={`absolute left-0.5 size-6 rounded-full bg-bg shadow-[0_1px_2px_rgb(0_0_0/0.2)] transition-transform ${dark ? 'translate-x-5' : ''}`} />
      </span>
    </button>
  );
}
