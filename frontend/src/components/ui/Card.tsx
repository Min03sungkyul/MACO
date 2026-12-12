import type { ReactNode } from 'react';

/** 한 주제 = 한 카드: 흰 바탕, 테두리 없이 얕은 그림자 (다크는 얇은 테두리) */
export function Card({ children, className = '', as: Tag = 'section' }: { children: ReactNode; className?: string; as?: 'section' | 'div' | 'li' }) {
  return <Tag className={`rounded-card bg-bg p-5 shadow-card ${className}`}>{children}</Tag>;
}
