import type { Metadata, Viewport } from 'next';
import { Black_Han_Sans } from 'next/font/google';
import { AppShell, Providers } from '@/components/ui';
import { THEME_COLOR } from '@/styles/meta';
import './globals.css';

// 코치 앱은 밝은 화면이 기본. 예전 트레이닝 탭 스위치로 'dark'를 저장했을 때만 어둡게
const THEME_SCRIPT = "try{var t=localStorage.getItem('maco-theme-v2');document.documentElement.dataset.theme=t==='dark'?'dark':'light'}catch(e){}";

/** 코치 앱 제목 글꼴 (Figma). 빌드할 때 받아 앱 안에 함께 넣는다 */
const display = Black_Han_Sans({ weight: '400', subsets: ['latin'], variable: '--font-bhs', display: 'swap', preload: false });

export const metadata: Metadata = {
  title: 'MACO · 혼자 하던 마케팅, 이제 같이 키워요',
  description: '마케팅이 처음인 개인 카페 사장님 곁에서 같이 뛰는 성장형 마케팅 코치. 같이하는 가치성장, 팀 레디셋',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  themeColor: THEME_COLOR,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" data-theme="light" className={display.variable} suppressHydrationWarning>
      <head>
        {/* 화면 테마: 저장된 값(없으면 밝은 화면)을 그리기 전에 적용해 깜빡임을 막는다 */}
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
