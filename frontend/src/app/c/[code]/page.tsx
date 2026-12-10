import { CustomerReserve } from '@/components/coach/CustomerReserve';
import type { Channel } from '@/lib/coach/seed';

/** 손님 예약 화면 (채널별 QR이 여는 주소: /c/pop, /c/naver, /c/insta). 로그인 없음 */
export function generateStaticParams() {
  return (['pop', 'naver', 'insta'] as Channel[]).map((code) => ({ code }));
}

export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <CustomerReserve code={code} />;
}
