'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

/** 코치 탭은 미션 탭 아래 "코치 도구"로 합쳤다 (2026-12-12). 예전 주소로 들어오면 그곳으로 보낸다 */
export default function CoachPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/mission#coach');
  }, [router]);
  return <p className="pt-10 text-center text-[14px] text-sub">코치 도구로 이동해요…</p>;
}
