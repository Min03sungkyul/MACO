/**
 * 시연용 손님 QR 예약 모으기 (서버 전용, 시연 도구 — 서비스 기능이 아니다. 담당: 박민하·강민국).
 * 손님 폰에서 한 예약이 사장님 폰에 세어지게 한다.
 * - Vercel: Blob이 연결돼 있으면(BLOB_STORE_ID 또는 BLOB_READ_WRITE_TOKEN) 비공개 Blob에 macodemo/<방>.json
 * - 그 밖(노트북 dev, npm run uxtest): 서버 메모리 (서버를 끄면 사라진다)
 * 전화번호 등 개인정보는 받지 않는다. 픽업 때 부를 이름(별명, 10자)만 받는다. 기기 id는 중복 막기에만 쓰고 돌려주지 않는다.
 */
import { get, put } from '@vercel/blob';

export type DemoQrEvent = { id: string; channel: 'pop' | 'naver' | 'insta'; product: string; qty: number; amount: number; pickup: string; at: number; name?: string; seq?: number };
type Room = { events: DemoQrEvent[]; devices: string[] };

const MAX_EVENTS = 200;
export const validRoom = (r: unknown): r is string => typeof r === 'string' && /^[a-z0-9]{4,16}$/.test(r);
const blobOn = () => !!(process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN);

const mem = ((globalThis as { __macoDemoQr?: Map<string, Room> }).__macoDemoQr ??= new Map<string, Room>());

async function load(room: string): Promise<Room> {
  if (!blobOn()) return mem.get(room) ?? { events: [], devices: [] };
  try {
    const r = await get(`macodemo/${room}.json`, { access: 'private', useCache: false });
    if (!r || r.statusCode !== 200) return { events: [], devices: [] };
    return JSON.parse(await new Response(r.stream).text()) as Room;
  } catch {
    return { events: [], devices: [] };
  }
}

async function save(room: string, data: Room) {
  if (!blobOn()) {
    mem.set(room, data);
    return;
  }
  await put(`macodemo/${room}.json`, JSON.stringify(data), { access: 'private', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json' });
}

export async function listEvents(room: string) {
  return (await load(room)).events;
}

/** 예약 하나를 더한다. 같은 기기는 한 번만 (시연용 "다른 손님으로" 버튼은 기기 id를 새로 만든다) */
export async function addEvent(room: string, device: string, e: DemoQrEvent): Promise<'dup' | 'full' | DemoQrEvent> {
  const data = await load(room);
  if (data.devices.includes(device)) return 'dup';
  if (data.events.length >= MAX_EVENTS) return 'full';
  const saved = { ...e, seq: data.events.length + 1 }; // 예약 번호 AC-0001 …
  data.devices.push(device);
  data.events.push(saved);
  await save(room, data);
  return saved;
}

/** 받은 값을 안전한 모양으로 다듬는다 */
export function cleanEvent(x: unknown): DemoQrEvent | null {
  const o = x as Partial<DemoQrEvent>;
  if (!o || typeof o.id !== 'string' || !/^[A-Za-z0-9_-]{4,40}$/.test(o.id)) return null;
  if (o.channel !== 'pop' && o.channel !== 'naver' && o.channel !== 'insta') return null;
  const qty = Math.min(5, Math.max(1, Math.floor(Number(o.qty) || 1)));
  const amount = Math.min(500_000, Math.max(0, Math.floor(Number(o.amount) || 0)));
  const product = o.product === 'stollen' ? 'stollen' : 'cake';
  const pickup = String(o.pickup ?? '').slice(0, 20);
  const name = typeof o.name === 'string' ? o.name.replace(/[<>\n\r\t]/g, '').trim().slice(0, 10) : '';
  return { id: o.id, channel: o.channel, product, qty, amount, pickup, at: Date.now(), ...(name ? { name } : {}) };
}
