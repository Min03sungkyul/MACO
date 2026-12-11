'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CheckIcon, CoachIcon, HomeIcon, MissionIcon, ResultIcon } from '@/components/coach/Icons';

/**
 * 하단 5탭 (최종 기획서 5장): 홈 · 점검 · 미션 · 결과 · 코치.
 * 앞 탭의 결과가 다음 탭의 출발점이 된다. 예전 트레이닝·시험·랭킹 탭은 메뉴에서 뺐다 (코드는 남겨 둠).
 */
export const COACH_TABS = [
  { href: '/', label: '홈', Icon: HomeIcon },
  { href: '/check', label: '점검', Icon: CheckIcon },
  { href: '/mission', label: '미션', Icon: MissionIcon },
  { href: '/result', label: '결과', Icon: ResultIcon },
  { href: '/coach', label: '코치', Icon: CoachIcon },
] as const;

export function TabBar({ badge }: { badge?: Partial<Record<string, boolean>> }) {
  const path = usePathname();
  return (
    <nav aria-label="탭" className="fixed inset-x-0 bottom-0 z-30 mx-auto flex h-tabbar max-w-app border-t border-line bg-bg/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
      {COACH_TABS.map(({ href, label, Icon }) => {
        const on = href === '/' ? path === '/' : path.startsWith(href);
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
