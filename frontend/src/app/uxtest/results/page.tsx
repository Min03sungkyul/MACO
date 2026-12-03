'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Button, Card, EmptyState, Spinner } from '@/components/ui';
import { FORM_A, FORM_B } from '@/lib/uxtest/items';
import { RESULT_LABEL, TASKS } from '@/lib/uxtest/protocol';
import {
  avg, conceptChanges, deleteSession, download, importSessions, itemCsv, nps, observationCsv, qualitativeCsv, summaryCsv, susScore,
  pullFromServer, setAdminKey, syncInfo, umuxLite, useUxDb,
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
  const [sync, setSync] = useState(false);
  const [needKey, setNeedKey] = useState<string | null>(null);
  const [keyInput, setKeyInput] = useState('');
  const pull = () => pullFromServer().then((r) => {
    if (r.ok) { setNeedKey(null); setMsg(`모인 기록을 불러왔어요 (새로 바뀐 ${r.changed}명)`); return; }
    if (r.code === 'BAD_KEY' || r.code === 'NO_ADMIN_KEY') setNeedKey(r.message);
    else setMsg(r.message);
  });

  // 기록 모으기가 켜져 있으면(노트북·Vercel): 열 때 모든 기기의 기록을 합친다
  useEffect(() => {
    syncInfo().then((i) => {
      if (!i.enabled) return;
      setSync(true);
      void pull();
    });
  }, []);

  if (!mounted) return <Spinner />;

  const all = db.sessions;
  const ss = all.filter((s) => includePilot || !s.pilot);
  const stamp = new Date().toISOString().slice(0, 10);
  const both = ss.filter((s) => s.pre?.endedAt && s.post?.endedAt);
  const n = nps(ss);
  const countBy = (pick: (s: (typeof ss)[number]) => string | undefined) =>
    TASKS.map((d) => ({ title: d.title, n: ss.filter((s) => pick(s) === d.title).length })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n);
  const bestCount = countBy((s) => s.survey?.best?.task);
  const worstCount = countBy((s) => s.survey?.worst?.task);
  const gainedCount = new Map<string, number>();
  both.forEach((s) => conceptChanges(s).gained.forEach((c) => gainedCount.set(c, (gainedCount.get(c) ?? 0) + 1)));

  return (
    <main className="flex flex-col gap-4 pb-10 pt-3">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">평가 결과</h1>
        <Link href="/uxtest" className="text-sm font-semibold text-accent underline">평가 화면</Link>
      </div>
      {sync && needKey && (
        <Card className="flex flex-col gap-2">
          <h2 className="font-bold">진행자 키</h2>
          <p className="text-sm text-sub">{needKey}</p>
          <input type="password" value={keyInput} onChange={(e) => setKeyInput(e.target.value)} placeholder="Vercel에 넣은 UXTEST_ADMIN_KEY"
            aria-label="진행자 키" className="rounded-option border border-line bg-bg px-3 py-2" autoComplete="off" />
          <Button variant="accent" disabled={!keyInput.trim()} onClick={() => { setAdminKey(keyInput); setKeyInput(''); void pull(); }}>키 저장하고 불러오기</Button>
        </Card>
      )}
      {sync && !needKey && <Button variant="secondary" onClick={() => void pull()}>모인 기록 다시 불러오기</Button>}
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-5" checked={includePilot} onChange={(e) => setIncludePilot(e.target.checked)} />파일럿 포함</label>

      {ss.length === 0 ? <EmptyState title="아직 기록이 없어요" description="평가를 진행하면 여기에 참가자별 결과가 모여요." /> : (
        <>
          <Card className="flex flex-col gap-1 text-sm">
            <h2 className="mb-1 font-bold">요약 (n = {ss.length})</h2>
            <p>사전 → 사후 평균: <b>{avg(both.map((s) => s.pre!.score)) ?? '-'}</b> → <b>{avg(both.map((s) => s.post!.score)) ?? '-'}</b> / 10 (둘 다 마친 {both.length}명)</p>
            <p>사용성: UMUX-Lite <b>{avg(ss.map((s) => umuxLite(s) ?? NaN)) ?? '-'}</b> → SUS 환산 <b>{avg(ss.map((s) => susScore(s) ?? NaN)) ?? '-'}</b> (68 이상이면 평균 이상)</p>
            <p>학습 자각: <b>{avg(ss.map((s) => s.survey?.learn ?? NaN)) ?? '-'}</b> / 5</p>
            <p>AI 이해 {avg(ss.map((s) => s.survey?.ai.understand ?? NaN)) ?? '-'} · 신뢰 {avg(ss.map((s) => s.survey?.ai.trust ?? NaN)) ?? '-'} · 통제 {avg(ss.map((s) => s.survey?.ai.control ?? NaN)) ?? '-'} (/5)</p>
            <p>추천(NPS): <b>{n.score ?? '-'}</b> (추천 {n.promoters} · 중립 {n.passives} · 비추천 {n.detractors})</p>
            <p className="text-xs text-sub">표본이 작아 기술통계로만 보고해요.</p>
          </Card>

          <Card className="overflow-x-auto">
            <h2 className="mb-2 font-bold">과업별</h2>
            <table className="w-full text-left text-xs">
              <thead><tr className="text-sub"><th>과업</th><th>성공</th><th>부분</th><th>실패</th><th>평균 시간</th><th>도움</th><th>SEQ</th></tr></thead>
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
                      <td>{ts.reduce((a, t) => a + (t!.help ?? 0), 0)}</td>
                      <td>{avg(ts.map((t) => t!.seq ?? NaN)) ?? '-'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Card>

          {(bestCount.length > 0 || worstCount.length > 0) && (
            <Card className="flex flex-col gap-1 text-sm">
              <h2 className="mb-1 font-bold">결정적 순간 (설문)</h2>
              <p>가장 도움: {bestCount.map((x) => `${x.title} ${x.n}`).join(' · ') || '-'}</p>
              <p>가장 막힘: {worstCount.map((x) => `${x.title} ${x.n}`).join(' · ') || '-'}</p>
              <p className="text-xs text-sub">이유 원문은 &quot;설문 서술·인터뷰 CSV&quot;에 있어요.</p>
            </Card>
          )}

          <Card className="overflow-x-auto">
            <h2 className="mb-2 font-bold">문항별 정답률 (사전 / 사후)</h2>
            <table className="w-full text-left text-xs">
              <thead><tr className="text-sub"><th>#</th><th>개념</th><th>사전</th><th>사후</th><th>새로 맞힘</th></tr></thead>
              <tbody>
                {FORM_A.map((a, i) => {
                  const b = FORM_B[i];
                  const rate = (phase: 'pre' | 'post') => {
                    const xs = ss.flatMap((s) => s[phase]?.answers ?? []).filter((x) => x.code === a.code || x.code === b.code);
                    return pct(xs.filter((x) => x.correct).length, xs.length);
                  };
                  return <tr key={a.code} className="border-t border-line"><td className="py-1">{i + 1}</td><td>{a.concept}</td><td>{rate('pre')}</td><td>{rate('post')}</td><td>{gainedCount.get(a.concept) ?? 0}명</td></tr>;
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
        <Button variant="secondary" onClick={() => download(`MACO_참가자요약_${stamp}.csv`, summaryCsv(ss))}>참가자 요약 CSV (점수·사용성·AI·추천)</Button>
        <Button variant="secondary" onClick={() => download(`MACO_문항응답_${stamp}.csv`, itemCsv(ss))}>사전·사후 문항 응답 CSV</Button>
        <Button variant="secondary" onClick={() => download(`MACO_서술인터뷰_${stamp}.csv`, qualitativeCsv(ss))}>설문 서술·인터뷰 CSV</Button>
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
