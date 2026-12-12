import Link from 'next/link';
import type { ButtonHTMLAttributes, ReactNode } from 'react';

type Variant = 'primary' | 'accent' | 'secondary' | 'ghost' | 'danger' | 'soft';

const STYLE: Record<Variant, string> = {
  primary: 'bg-ink text-bg disabled:bg-off disabled:text-sub',
  accent: 'bg-accent text-bg disabled:bg-off disabled:text-sub',
  secondary: 'border border-line bg-bg text-ink disabled:text-off',
  ghost: 'bg-transparent text-sub',
  danger: 'bg-bad text-bg',
  soft: 'bg-accent-soft text-accent disabled:bg-soft disabled:text-sub',
};

/** 리뉴얼 2026-12-13: 높이 52, 16px semibold, 눌림 .98 */
export function buttonClass(variant: Variant = 'primary', full = true) {
  return `${full ? 'w-full' : ''} inline-flex min-h-13 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-button px-5 text-base font-semibold transition active:scale-[.98] ${STYLE[variant]}`;
}

/** 하단 고정 CTA 틀: safe-area 패딩 + 위쪽 바탕색 그라데이션 */
export const STICKY_CTA = 'sticky bottom-0 z-20 -mx-4 bg-gradient-to-t from-page from-70% to-transparent px-4 pt-4 pb-[calc(env(safe-area-inset-bottom)+16px)]';

/**
 * 기본 버튼. 한 화면에 accent는 한 곳만 (디자인 원칙)
 * - sticky: 화면 아래에 고정 (흐름 화면의 다음·완료 버튼)
 * - loading: 요청 중 스피너 + 다시 누르지 못하게
 */
export function Button({ variant = 'primary', full = true, sticky = false, loading = false, className = '', disabled, children, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; full?: boolean; sticky?: boolean; loading?: boolean }) {
  const btn = (
    <button type="button" className={`${buttonClass(variant, full)} ${className}`} disabled={disabled || loading} aria-busy={loading || undefined} {...props}>
      {loading && <span aria-hidden className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />}
      {children}
    </button>
  );
  return sticky ? <div className={STICKY_CTA}>{btn}</div> : btn;
}

export function LinkButton({ href, variant = 'primary', full = true, children }: { href: string; variant?: Variant; full?: boolean; children: ReactNode }) {
  return <Link href={href} className={buttonClass(variant, full)}>{children}</Link>;
}
