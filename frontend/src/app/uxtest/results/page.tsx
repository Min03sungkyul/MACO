'use client';

import Link from 'next/link';
import { useRef, useState, useSyncExternalStore } from 'react';
import { Button, Card, EmptyState, Spinner } from '@/components/ui';
import { FORM_A, FORM_B } from '@/lib/uxtest/items';
import { RESULT_LABEL, TASKS } from '@/lib/uxtest/protocol';
import {
  avg, deleteSession, download, importSessions, interviewCsv, itemCsv, observationCsv, summaryCsv, susScore, useUxDb,
} from '@/lib/uxtest/store';

const noop = () => () => {};
const pct = (n: number, d: number) => (d ? `${Math.round((100 * n) / d)}%` : '-');

/** 사용자 평가 결과: 기록표·요약·내보내기 (담당: 강민국) */
export default function UxResultsPage() {
  const db = useUxDb();
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const [includePilot, setIncludePilot] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  if (!mounted) return <Spinner />;

  const all = db.sessions;
  const ss = all.filter((s) => includePilot || !s.pilot);
  const stamp = new Date().toISOString().slice(0, 10);
  const both = ss.filter((s) => s.pre?.endedAt && s.post?.endedAt);

  return (
    <main className="flex flex-col gap-4 pb-10 pt-3">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">평가 결과</h1>
        <Link href="/uxtest" className="text-sm font-semibold text-accent underline">평가 화면</Link>
      </div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-5" checked={includePilot} onChange={(e) => setIncludePilot(e.target.checked)} />파일럿 포함</label>

      {ss.length === 0 ? <EmptyState title="아직 기록이 없어요" description="평가를 진행하면 여기에 참가자별 결과가 모여요." /> : (
        <>
          <Card className="flex flex-col gap-1 text-sm">
            <h2 className="mb-1 font-bold">요약 (n = {ss.length})</h2>
            <p>사전 → 사후 평균: <b>{avg(both.map((s) => s.pre!.score)) ?? '-'}</b> → <b>{avg(both.map((s) => s.post!.score)) ?? '-'}</b> / 10 (둘 다 마친 {both.length}명)</p>
            <p>SUS 평균: <b>{avg(ss.map((s) => susScore(s.sus) ?? NaN)) ?? '-'}</b> (68 이상이면 평균 이상)</p>
            <p>AI 신뢰 평균: {avg(ss.map((s) => s.ai?.trust ?? NaN)) ?? '-'} · 이해 {avg(ss.map((s) => s.ai?.understand ?? NaN)) ?? '-'} · 통제 {avg(ss.map((s) => s.ai?.control ?? NaN)) ?? '-'} (/5)</p>
            <p>재사용 의향: {avg(ss.map((s) => s.value?.reuse ?? NaN)) ?? '-'} / 5</p>
            <p className="text-xs text-sub">표본이 작아 기술통계로만 보고해요.</p>
          </Card>

          <Card className="overflow-x-auto">
            <h2 className="mb-2 font-bold">과업별</h2>
            <table className="w-full text-left text-xs">
              <thead><tr className="text-sub"><th>과업</th><th>성공</th><th>부분</th><th>실패</th><th>평균 시간</th><th>SEQ</th></tr></thead>
              <tbody>
                {TASKS.map((d) => {
                  const ts = ss.map((s) => s.tasks.find((t) => t.taskId === d.id)).filter((t) => t?.result);
                  return (
                    <tr key={d.id} className="border-t border-line">
                      <td className="py-1">{d.id} {d.title}</td>
                      <td>{pct(ts.filter((t) => t!.result === 'SUCCESS').length, ts.length)}</td>
                      <td>{ts.filter((t) => t!.result === 'PARTIAL').length}</td>
                      <td>{ts.filter((t) => t!.result === 'FAIL').length}</td>
                      <td>{avg(ts.map((t) => t!.timeSec ?? NaN)) ?? '-'}초</td>
                      <td>{avg(ts.map((t) => t!.seq ?? NaN)) ?? '-'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Card>

          <Card className="overflow-x-auto">
            <h2 className="mb-2 font-bold">문항별 정답률 (사전 / 사후)</h2>
            <table className="w-full text-left text-xs">
              <thead><tr className="text-sub"><th>#</th><th>개념</th><th>사전</th><th>사후</th></tr></thead>
              <tbody>
                {FORM_A.map((a, i) => {
                  const b = FORM_B[i];
                  const rate = (phase: 'pre' | 'post') => {
                    const xs = ss.flatMap((s) => s[phase]?.answers ?? []).filter((x) => x.code === a.code || x.code === b.code);
                    return pct(xs.filter((x) => x.correct).length, xs.length);
                  };
                  return <tr key={a.code} className="border-t border-line"><td className="py-1">{i + 1}</td><td>{a.concept}</td><td>{rate('pre')}</td><td>{rate('post')}</td></tr>;
                })}
              </tbody>
            </table>
          </Card>

          <Card className="overflow-x-auto">
            <h2 className="mb-2 font-bold">관찰 및 측정 기록표</h2>
            <table className="w-full text-left text-xs">
              <thead><tr className="text-sub"><th>참가자/과업</th><th>결과</th><th>시간</th><th>SEQ</th><th>행동·발화</th></tr></thead>
              <tbody>
                {ss.flatMap((s) => TASKS.map((d) => {
                  const t = s.tasks.find((x) => x.taskId === d.id);
                  return (
                    <tr key={`${s.id}-${d.id}`} className="border-t border-line align-top">
                      <td className="py-1">{s.participant} / {d.id}</td>
                      <td>{t?.result ? RESULT_LABEL[t.result] : '-'}</td>
                      <td>{t?.timeSec ?? '-'}초</td>
                      <td>{t?.seq ?? '-'}</td>
                      <td className="max-w-40 break-words">{t?.notes}</td>
                    </tr>
                  );
                }))}
              </tbody>
            </table>
          </Card>
        </>
      )}

      <Card className="flex flex-col gap-2">
        <h2 className="font-bold">내보내기 (엑셀에서 열림)</h2>
        <Button variant="secondary" onClick={() => download(`MACO_기록표_${stamp}.csv`, observationCsv(ss))}>관찰·측정 기록표 CSV</Button>
        <Button variant="secondary" onClick={() => download(`MACO_참가자요약_${stamp}.csv`, summaryCsv(ss))}>참가자 요약 CSV (점수·SUS·AI)</Button>
        <Button variant="secondary" onClick={() => download(`MACO_문항응답_${stamp}.csv`, itemCsv(ss))}>사전·사후 문항 응답 CSV</Button>
        <Button variant="secondary" onClick={() => download(`MACO_인터뷰설문_${stamp}.csv`, interviewCsv(ss))}>인터뷰·설문 원자료 CSV</Button>
        <Button variant="ghost" onClick={() => download(`MACO_평가백업_${stamp}.json`, JSON.stringify({ sessions: all }, null, 1), 'application/json')}>전체 백업 (JSON)</Button>
        <input ref={fileRef} type="file" accept="application/json" className="sr-only" onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          try {
            setMsg(`${importSessions(await f.text())}명을 가져왔어요`);
          } catch {
            setMsg('가져오지 못했어요. 백업 JSON 파일인지 확인해 주세요');
          }
        }} />
        <Button variant="ghost" onClick={() => fileRef.current?.click()}>다른 기기 백업 가져오기 (JSON)</Button>
        {msg && <p className="text-sm text-accent">{msg}</p>}
      </Card>

      {all.length > 0 && (
        <Card>
          <h2 className="mb-2 font-bold">참가자 기록 삭제</h2>
          <ul className="flex flex-col gap-1 text-sm">
            {all.map((s) => (
              <li key={s.id} className="flex items-center justify-between">
                <span>{s.participant} · {s.step}</span>
                <button type="button" className="text-bad underline" onClick={() => { if (window.confirm(`${s.participant} 기록을 지울까요? 되돌릴 수 없어요.`)) deleteSession(s.id); }}>삭제</button>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </main>
  );
}
