#!/usr/bin/env node
/**
 * 사용자 평가용 노트북 서버 (담당: 강민국). `npm run uxtest`로 실행한다.
 * - 빌드한 앱(목업 모드)을 같은 와이파이의 휴대폰에 보여 준다 (0.0.0.0:3000).
 * - UXTEST_FS=1 로 켜서, 휴대폰이 보낸 평가 기록을 저장소 루트 uxtest-data/ 에 참가자별 JSON으로 모은다.
 *   (기록 API는 src/app/uxtest-sync/ route handler. Vercel에서는 같은 API가 Vercel Blob에 저장한다)
 */
import { createServer } from 'node:http';
import { networkInterfaces } from 'node:os';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import next from 'next';
import QRCode from 'qrcode';

process.env.UXTEST_FS = '1';
const port = Number(process.env.PORT || 3000);
process.env.PORT = String(port);
const frontendDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(frontendDir);

function lanUrls() {
  const ips = Object.values(networkInterfaces()).flat()
    .filter((a) => a && a.family === 'IPv4' && !a.internal).map((a) => a.address);
  const rank = (ip) => (ip.startsWith('192.168.') ? 0 : ip.startsWith('10.') ? 1 : 2);
  return ips.sort((a, b) => rank(a) - rank(b)).map((ip) => `http://${ip}:${port}/uxtest`);
}

const app = next({ dev: false, dir: frontendDir, hostname: '0.0.0.0', port });
const handle = app.getRequestHandler();

await app.prepare();
createServer((req, res) => handle(req, res)).listen(port, '0.0.0.0', async () => {
  const urls = lanUrls();
  console.log('\n MACO 사용자 평가 서버가 켜졌어요');
  console.log(` 노트북:  http://localhost:${port}/uxtest`);
  urls.forEach((u) => console.log(` 휴대폰:  ${u}`));
  console.log(` 기록 폴더: ${resolve(frontendDir, '..', 'uxtest-data')}\n`);
  if (urls[0]) console.log(await QRCode.toString(urls[0], { type: 'terminal', small: true }));
  console.log(' 휴대폰이 접속되지 않으면: 같은 와이파이인지, Windows 방화벽에서 Node.js를 허용했는지 확인하세요.\n');
});
