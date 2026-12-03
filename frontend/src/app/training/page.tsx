'use client';

import { useQueryClient } from '@tanstack/react-query';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useMe } from '@/lib/api/common';
import '@/styles/training-demo.css';

/** 시안 화면 전체(로드맵·전체 과정·연속학습·XP·목표·레슨·완료). 브라우저 저장소를 쓰므로 서버에서 미리 그리지 않는다 */
const Main = dynamic(() => import('@/components/training/demo/Main').then((m) => m.Main), { ssr: false });

const TAB_PATH: Record<string, string> = { exam: '/exam', store: '/store', ranking: '/ranking', me: '/me' };

/**
 * S6~S10 트레이닝 탭 (담당: 주승준). 디자인 시안 docs/design/training-prototype 을 그대로 옮긴 데모.
 * - 섹션 7개 × 유닛 5개 × 문제 3개(105문제), 개념 카드·문제·오답 힌트·고쳐 쓰기·완료 보상·전체 과정·연속학습·XP·목표 화면 포함
 * - 다크(기본)/라이트 스위치는 앱 전체 테마(<html data-theme>)를 바꾼다
 * - 학습 기록·XP는 시안처럼 이 브라우저(localStorage)에 저장하는 데모 데이터다. 서버 XpService·SkillService와 연결되지 않는다.
 *   TODO(주승준): 문제를 content CSV·서버 레슨으로 옮기면 /training/path·/lessons 응답으로 바꾸기 (이동성·강민국 협의)
 * 화면 전체를 덮고(하단 탭 포함) 시안의 하단 탭에서 다른 탭으로 이동한다.
 */
export default function TrainingPage() {
  const router = useRouter();
  const qc = useQueryClient();
  const me = useMe();
  // 트레이닝에서 얻은 XP를 다른 탭(상단 XP·랭킹·내 정보)이 바로 다시 읽게 한다
  useEffect(() => () => {
    qc.invalidateQueries({ queryKey: ['me'] });
    qc.invalidateQueries({ queryKey: ['ranking'] });
  }, [qc]);
  return (
    <div className="maco-t fixed inset-y-0 left-1/2 z-30 w-full max-w-app -translate-x-1/2">
      <Main mode={me.data?.mode === 'LEARNING' ? '학습 모드' : '내 가게 모드'} onTab={(tab: string) => router.push(TAB_PATH[tab] ?? '/training')} />
    </div>
  );
}
