import type { Metadata, Viewport } from 'next';
import { AppShell, Providers } from '@/components/ui';
import { THEME_COLOR } from '@/styles/meta';
import './globals.css';

const THEME_SCRIPT = "try{var t=localStorage.getItem('maco-theme-v2');document.documentElement.dataset.theme=t==='light'?'light':'dark'}catch(e){}";

export const metadata: Metadata = {
  title: 'MACO · 매일 10분 마케팅 트레이닝',
  description: '대신 해 주지 않고, 혼자서도 하는 사장님을 만드는 마케팅 트레이닝',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  themeColor: THEME_COLOR,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" data-theme="dark" suppressHydrationWarning>
      <head>
        {/* 화면 테마: 저장된 값(없으면 다크)을 그리기 전에 적용해 깜빡임을 막는다. 트레이닝 탭 스위치가 바꾼다 */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <Providers>
          <AppShell>{children}</AppShell>
        </Providers>
      </body>
    </html>
  );
}
