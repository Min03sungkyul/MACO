import { CourseRun } from '@/components/coach/CourseRun';
import { COURSES } from '@/lib/coach/content';

/** 레디셋 코스 (최종 기획서 7장). P-5 소식 올리기만 끝까지 동작, 나머지는 안내 카드 */
export function generateStaticParams() {
  return COURSES.map((c) => ({ id: c.id }));
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CourseRun id={id} />;
}
