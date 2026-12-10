import { MissionRun } from '@/components/coach/MissionRun';
import { MISSIONS } from '@/lib/coach/seed';

/** ④ 따라 하기 (최종 기획서 6장 ④). 정적 내보내기를 위해 미션 id를 미리 만든다 */
export function generateStaticParams() {
  return MISSIONS.map((m) => ({ id: m.id }));
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <MissionRun id={id} />;
}
