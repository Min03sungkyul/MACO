#!/usr/bin/env node
/**
 * 사용자 평가용 노트북 서버 (담당: 강민국). `npm run uxtest`로 실행한다.
 * - 빌드한 앱(목업 모드)을 같은 와이파이의 휴대폰에 보여 준다 (0.0.0.0:3000).
 * - 휴대폰에서 보낸 평가 기록을 저장소 루트 uxtest-data/ 에 참가자별 JSON으로 모은다.
 *   (개인정보가 있으니 .gitignore 로 커밋하지 않는다)
 * 기록 API: GET /uxtest-sync/info · GET/POST /uxtest-sync/sessions · DELETE /uxtest-sync/sessions/:id
 */
import { mkdir, readdir, readFile, rename, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { networkInterfaces } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import next from 'next';
import QRCode from 'qrcode';

const port = Number(process.env.PORT || 3000);
const frontendDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dataDir = resolve(frontendDir, '..', 'uxtest-data');
const deletedDir = join(dataDir, 'deleted');
const MAX_BODY = 2 * 1024 * 1024;

/** 파일 이름으로 쓸 수 있게 영문·숫자·-·_ 만 남긴다 (경로 조작 방지) */
const safeId = (id) => (typeof id === 'string' ? id.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 80) : '');

/** 휴대폰에서 들어올 주소 (사설 IP 우선) */
function lanUrls() {
  const ips = Object.values(networkInterfaces()).flat()
    .filter((a) => a && a.family === 'IPv4' && !a.internal).map((a) => a.address);
  const rank = (ip) => (ip.startsWith('192.168.') ? 0 : ip.startsWith('10.') ? 1 : 2);
  return ips.sort((a, b) => rank(a) - rank(b)).map((ip) => `http://${ip}:${port}/uxtest`);
}

const send = (res, status, body) => {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
};

function readBody(req) {
  return new Promise((ok, fail) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > MAX_BODY) {
        fail(new Error('too large'));
        req.destroy();
      } else chunks.push(c);
    });
    req.on('end', () => ok(Buffer.concat(chunks).toString('utf8')));
    req.on('error', fail);
  });
}

async function listSessions() {
  await mkdir(dataDir, { recursive: true });
  const files = (await readdir(dataDir)).filter((f) => f.endsWith('.json'));
  const out = [];
  for (const f of files) {
    try {
      out.push(JSON.parse(await readFile(join(dataDir, f), 'utf8')));
    } catch {
      /* 깨진 파일은 건너뛴다 */
    }
  }
  return out;
}

async function saveSessions(sessions) {
  await mkdir(dataDir, { recursive: true });
  let saved = 0;
  for (const s of sessions) {
    const id = safeId(s?.id);
    if (!id || id !== s.id) continue;
    const file = join(dataDir, `${id}.json`);
    try {
      const cur = JSON.parse(await readFile(file, 'utf8'));
      if ((cur.updatedAt ?? 0) > (s.updatedAt ?? 0)) continue; // 노트북에 더 최근 기록이 있으면 그대로
    } catch {
      /* 처음 받는 기록 */
    }
    await writeFile(file, JSON.stringify(s, null, 1), 'utf8');
    saved++;
  }
  return saved;
}

async function handleSync(req, res, url) {
  try {
    if (url.pathname === '/uxtest-sync/info' && req.method === 'GET') return send(res, 200, { data: { urls: lanUrls() } });
    if (url.pathname === '/uxtest-sync/sessions' && req.method === 'GET') return send(res, 200, { data: await listSessions() });
    if (url.pathname === '/uxtest-sync/sessions' && req.method === 'POST') {
      const body = JSON.parse(await readBody(req));
      const sessions = Array.isArray(body?.sessions) ? body.sessions : [];
      const saved = await saveSessions(sessions);
      if (saved) console.log(`[기록] ${new Date().toLocaleTimeString('ko-KR')} ${sessions.map((s) => `${s.participant}(${s.step})`).join(', ')} 저장`);
      return send(res, 200, { data: { saved } });
    }
    const m = url.pathname.match(/^\/uxtest-sync\/sessions\/([^/]+)$/);
    if (m && req.method === 'DELETE') {
      const id = safeId(decodeURIComponent(m[1]));
      if (!id) return send(res, 400, { error: { code: 'BAD_ID', message: '잘못된 기록 id' } });
      await mkdir(deletedDir, { recursive: true });
      await rename(join(dataDir, `${id}.json`), join(deletedDir, `${id}-${Date.now()}.json`)).catch(() => {});
      return send(res, 200, { data: { deleted: id } });
    }
    return send(res, 404, { error: { code: 'NOT_FOUND', message: '없는 주소' } });
  } catch (e) {
    return send(res, 400, { error: { code: 'BAD_REQUEST', message: String(e?.message ?? e) } });
  }
}

const app = next({ dev: false, dir: frontendDir, hostname: '0.0.0.0', port });
const handle = app.getRequestHandler();

await app.prepare();
createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  if (url.pathname.startsWith('/uxtest-sync/')) return handleSync(req, res, url);
  return handle(req, res);
}).listen(port, '0.0.0.0', async () => {
  const urls = lanUrls();
  console.log('\n MACO 사용자 평가 서버가 켜졌어요');
  console.log(` 노트북:  http://localhost:${port}/uxtest`);
  urls.forEach((u) => console.log(` 휴대폰:  ${u}`));
  console.log(` 기록 폴더: ${dataDir}\n`);
  if (urls[0]) console.log(await QRCode.toString(urls[0], { type: 'terminal', small: true }));
  console.log(' 휴대폰이 접속되지 않으면: 같은 와이파이인지, Windows 방화벽에서 Node.js를 허용했는지 확인하세요.\n');
});
