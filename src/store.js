export const REGIONS = ['서울', '경기', '인천', '강원', '충북', '충남', '세종', '대전', '경북', '대구', '울산', '부산', '경남', '전북', '전남', '광주', '제주'];

const CENTERS = {
  서울: [37.57, 126.98], 경기: [37.41, 127.52], 인천: [37.46, 126.71], 강원: [37.82, 128.15], 충북: [36.8, 127.7],
  충남: [36.5, 126.8], 세종: [36.48, 127.29], 대전: [36.35, 127.38], 경북: [36.4, 128.7], 대구: [35.87, 128.6],
  울산: [35.54, 129.31], 부산: [35.18, 129.08], 경남: [35.45, 128.2], 전북: [35.7, 127.1], 전남: [34.9, 126.9],
  광주: [35.16, 126.85], 제주: [33.5, 126.53],
};

const COLOR_NAMES = [
  ['#f2b5c9', '새벽 분홍빛'], ['#c9b6f0', '라벤더 하늘'], ['#ffd2a1', '살구빛 노을'], ['#f59db0', '핑크빛 노을'],
  ['#ff9a6b', '주황빛 노을'], ['#7a6ab8', '보랏빛 해질녘'], ['#2f3270', '밤 남색'], ['#2b2f66', '깊은 밤'],
  ['#8fd0f5', '맑은 하늘색'], ['#cdeeff', '연한 하늘색'], ['#7cc4f2', '쨍한 하늘색'], ['#b8c4d0', '구름 낀 하늘'],
  ['#9aa3ad', '흐린 잿빛 하늘'], ['#e8eef2', '하얀 구름빛'], ['#bfe8d8', '민트빛 하늘'], ['#ffe9a8', '노란 햇살빛'],
];

const URL_ = import.meta.env.VITE_SUPABASE_URL;
const KEY_ = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const isRemote = !!(URL_ && KEY_);

const LKEY = 'skyposts';
function loadLocal() {
  try { return JSON.parse(localStorage.getItem(LKEY) || '[]'); } catch (e) { return []; }
}
let localRows = loadLocal();
let remoteRows = [];
let client = null;

const notify = () => window.dispatchEvent(new Event('posts-changed'));

export function newId() {
  if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 3) | 8).toString(16);
  });
}

async function getClient() {
  if (!isRemote) return null;
  if (!client) {
    const { createClient } = await import('@supabase/supabase-js');
    client = createClient(URL_, KEY_, { realtime: { params: { eventsPerSecond: 5 } } });
  }
  return client;
}

const rowToPost = (r) => ({ id: r.id, ts: new Date(r.created_at).getTime(), region: r.region, hex: r.hex, name: r.name, memo: r.memo || '' });

export function listPosts() {
  const m = new Map();
  localRows.forEach((p) => m.set(p.id, p));
  remoteRows.forEach((p) => m.set(p.id, p));
  return [...m.values()].sort((a, b) => a.ts - b.ts);
}

export async function refreshPosts() {
  try {
    const c = await getClient();
    if (!c) return;
    const since = new Date(Date.now() - 7 * 86400000).toISOString();
    const { data, error } = await c.from('sky_posts').select('id,created_at,region,hex,name,memo').gte('created_at', since).order('created_at', { ascending: false }).limit(1000);
    if (error) { console.warn('하늘을 불러오지 못했어요:', error.message); return; }
    remoteRows = data.map(rowToPost).reverse();
    notify();
  } catch (e) { console.warn(e); }
}

function startLive() {
  getClient().then((c) => {
    if (!c) return;
    c.channel('sky_posts_live')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'sky_posts' }, (payload) => {
        remoteRows.push(rowToPost(payload.new));
        notify();
      })
      .subscribe();
  }).catch((e) => console.warn(e));
}

export async function addPost(p) {
  localRows.push(p);
  try { localStorage.setItem(LKEY, JSON.stringify(localRows.slice(-300))); } catch (e) {}
  notify();
  if (!isRemote) return { ok: true, remote: false };
  try {
    const c = await getClient();
    const { error } = await c.from('sky_posts').insert({ id: p.id, region: p.region, hex: p.hex, name: p.name, memo: p.memo || null });
    if (error) { console.warn('올리기 실패:', error.message); return { ok: false, remote: true }; }
    return { ok: true, remote: true };
  } catch (e) {
    console.warn(e);
    return { ok: false, remote: true };
  }
}

if (isRemote) { refreshPosts(); startLive(); }

export function periodOf(h) {
  if (h >= 4 && h < 6) return 0;
  if (h >= 6 && h < 11) return 1;
  if (h >= 11 && h < 16) return 2;
  if (h >= 16 && h < 19) return 3;
  if (h >= 19 && h < 21) return 4;
  return 5;
}

export function agoText(ts) {
  const m = Math.floor((Date.now() - ts) / 60000);
  if (m < 1) return '방금 전';
  if (m < 60) return m + '분 전';
  const h = Math.floor(m / 60);
  if (h < 24) return h + '시간 전';
  return Math.floor(h / 24) + '일 전';
}

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

export function nameOfColor(hex) {
  const c = rgb(hex);
  let best = COLOR_NAMES[0], bd = 1e9;
  for (const e of COLOR_NAMES) {
    const p = rgb(e[0]);
    const d = (c[0] - p[0]) ** 2 + (c[1] - p[1]) ** 2 + (c[2] - p[2]) ** 2;
    if (d < bd) { bd = d; best = e; }
  }
  return best[1];
}

export function nearestRegion(lat, lon) {
  let best = '서울', bd = 1e9;
  for (const k in CENTERS) {
    const d = (CENTERS[k][0] - lat) ** 2 + ((CENTERS[k][1] - lon) * 0.8) ** 2;
    if (d < bd) { bd = d; best = k; }
  }
  return best;
}
