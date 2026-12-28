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

const KEY = 'skyposts';

export function listPosts() {
  try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; }
}

export function addPost(p) {
  const l = listPosts();
  l.push(p);
  try { localStorage.setItem(KEY, JSON.stringify(l.slice(-300))); } catch (e) {}
  return p;
}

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
