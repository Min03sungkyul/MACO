'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CheckIcon, HomeIcon, MissionIcon, ResultIcon, SettingsIcon } from '@/components/coach/Icons';

/**
 * 하단 5탭 (2026-12-12 개편): 점검 · 미션 · 홈(가운데) · 결과 · 설정.
 * 코치는 미션 탭 아래 "코치 도구"로 합쳤다. 예전 트레이닝·시험·랭킹 탭은 메뉴에서 뺐다 (코드는 남겨 둠).
 */
export const COACH_TABS = [
  { href: '/check', label: '점검', Icon: CheckIcon },
  { href: '/mission', label: '미션', Icon: MissionIcon },
  { href: '/', label: '홈', Icon: HomeIcon },
  { href: '/result', label: '결과', Icon: ResultIcon },
  { href: '/settings', label: '설정', Icon: SettingsIcon },
] as const;

export function TabBar({ badge }: { badge?: Partial<Record<string, boolean>> }) {
  const path = usePathname();
  return (
    <nav aria-label="탭" className="fixed inset-x-0 bottom-0 z-30 mx-auto flex h-tabbar max-w-app border-t border-line bg-bg/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
      {COACH_TABS.map(({ href, label, Icon }) => {
        const on = href === '/' ? path === '/' : path.startsWith(href);
        if (href === '/') {
          // 홈은 가운데 둥근 버튼으로 크게
          return (
            <Link key={href} href={href} aria-current={on ? 'page' : undefined} className="relative flex flex-1 flex-col items-center justify-end pb-2 text-[11px]">
              <span className={`absolute -top-6 flex size-12 items-center justify-center rounded-full shadow-[0_6px_16px_rgb(0_0_0/0.18)] ring-4 ring-bg transition ${on ? 'bg-accent text-bg' : 'bg-ink text-bg'}`}>
                <Icon on />
              </span>
              <span className={on ? 'font-bold text-accent' : 'text-sub'}>{label}</span>
            </Link>
          );
        }
        return (
          <Link key={href} href={href} aria-current={on ? 'page' : undefined}
            className={`relative flex flex-1 flex-col items-center justify-center gap-0.5 text-[11px] transition ${on ? 'font-bold text-accent' : 'text-sub'}`}>
            <Icon on={on} />
            {label}
            {badge?.[href] && <span className="absolute top-2 left-[calc(50%+8px)] size-2 rounded-full bg-achieve" aria-label="새 소식" />}
          </Link>
        );
      })}
    </nav>
  );
}
