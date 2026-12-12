/**
 * 시연용 손님 QR 예약 모으기 (서버 전용, 시연 도구 — 서비스 기능이 아니다. 담당: 박민하·강민국).
 * 손님 폰에서 한 예약이 사장님 폰에 세어지게 한다.
 * - Vercel: Blob이 연결돼 있으면(BLOB_STORE_ID 또는 BLOB_READ_WRITE_TOKEN) 비공개 Blob에 macodemo/<방>.json
 * - 그 밖(노트북 dev, npm run uxtest): 서버 메모리 (서버를 끄면 사라진다)
 * 픽업 때 부를 이름(별명, 10자)과, 예약 확인·노쇼 방지 연락용 휴대폰 번호를 받는다 (2026-12-12 강민국 요청, 손님 동의 체크 필수).
 * - 방 번호는 QR 주소에 보이므로, 목록을 줄 때 번호 가운데를 가린다 (010-****-1234).
 * - 사장님 기기는 처음 목록을 받을 때 자기 열쇠(ownerKey)를 보내 방에 해시로 묶는다. 그 열쇠가 맞을 때만 전체 번호를 준다.
 * 기기 id는 중복 막기에만 쓰고 돌려주지 않는다.
 */
import { createHash } from 'node:crypto';
import { get, put } from '@vercel/blob';

export type DemoQrEvent = { id: string; channel: 'pop' | 'naver' | 'insta'; product: string; qty: number; amount: number; pickup: string; at: number; name?: string; phone?: string; seq?: number };
type Room = { events: DemoQrEvent[]; devices: string[]; owner?: string };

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

const hash = (k: string) => createHash('sha256').update(`maco-owner:${k}`).digest('hex');
export const validOwnerKey = (k: unknown): k is string => typeof k === 'string' && /^[a-z0-9]{12,40}$/.test(k);

/** 010-1234-5678 → 010-****-5678 */
export function maskPhone(p: string) {
  return p.replace(/^(\d{3})-(\d{3,4})-(\d{4})$/, '$1-****-$3');
}

/**
 * 예약 목록. ownerKey가 방 주인 열쇠와 맞으면 전체 번호, 아니면 가린 번호.
 * 방에 주인이 아직 없으면 처음 열쇠를 보낸 기기(= 방을 만든 사장님 폰, 바로 목록을 받기 시작한다)를 주인으로 묶는다.
 */
export async function listEvents(room: string, ownerKey?: string) {
  const data = await load(room);
  let owner = false;
  if (ownerKey) {
    if (!data.owner) {
      data.owner = hash(ownerKey);
      await save(room, data);
      owner = true;
    } else owner = data.owner === hash(ownerKey);
  }
  return owner ? data.events : data.events.map((e) => (e.phone ? { ...e, phone: maskPhone(e.phone) } : e));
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
  return saved; // 예약한 손님 본인에게는 자기 번호 그대로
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
  const phone = cleanPhone(o.phone);
  if (!phone) return null; // 노쇼 방지: 번호 없는 예약은 받지 않는다
  return { id: o.id, channel: o.channel, product, qty, amount, pickup, at: Date.now(), phone, ...(name ? { name } : {}) };
}

/** 휴대폰 번호만 받는다 (010·011·016~019, 숫자 10~11자리) → 010-1234-5678 */
export function cleanPhone(v: unknown): string | null {
  const d = String(v ?? '').replace(/\D/g, '');
  if (!/^01[016789]\d{7,8}$/.test(d)) return null;
  return d.length === 11 ? `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7)}` : `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}`;
}
