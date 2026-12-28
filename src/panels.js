import { listPosts, periodOf, agoText, refreshPosts, isRemote } from './store.js';

const $ = (id) => document.getElementById(id);
const REG = { 경기: [1, 0], 강원: [3, 0], 인천: [0, 1], 서울: [1, 1], 충북: [2, 1], 경북: [3, 1], 충남: [0, 2], 세종: [1, 2], 대전: [2, 2], 대구: [3, 2], 울산: [4, 2], 전북: [1, 3], 경남: [3, 3], 부산: [4, 3], 전남: [1, 4], 광주: [2, 4], 제주: [1, 5] };
const OPEN = ['서울', '인천', '제주', '강원'];
const PER = [['새벽', '#55528f', '#f2b5c9'], ['아침', '#8fd0f5', '#d8f1ff'], ['한낮', '#7cc4f2', '#cdeeff'], ['노을', '#f59db0', '#ffd2a1'], ['해질녘', '#7a6ab8', '#f0a6c8'], ['밤', '#2f3270', '#6a62a8']];
const MOODS = ['😊', '😌', '🥹', '😴', '🔥'];
const FONT = 'system-ui,"Malgun Gothic",sans-serif';

const st = document.createElement('style');
st.textContent = `#nav{position:fixed;right:14px;top:14px;display:flex;gap:8px;z-index:5}#nav button{flex:none;padding:9px 14px;font-size:13px;border-radius:999px;box-shadow:0 4px 14px rgba(120,90,170,.3)}#pm{position:fixed;inset:0;background:rgba(60,40,100,.45);display:none;align-items:center;justify-content:center;z-index:11}#pm.on{display:flex}#pbox{background:#fff8fd;border-radius:24px;padding:18px;width:min(94vw,400px);max-height:92vh;overflow:auto;color:#4a3f6b;box-shadow:0 12px 40px rgba(80,50,140,.35)}#pbox h3{margin:0 0 4px;font-size:17px}.sub{font-size:12px;opacity:.7;margin-bottom:10px;line-height:1.4}#chips{display:flex;gap:5px;margin-bottom:8px}.pc{flex:1;text-align:center;font-size:12px;padding:6px 0;border-radius:12px;background:#efe6fb;cursor:pointer;border:2px solid transparent}.pc.sel{background:#fff;border-color:#b9a0f2}#mapg{position:relative;width:100%;aspect-ratio:5/6}.tile{position:absolute;width:18.5%;height:15%;border-radius:14px;border:2px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.15);font-size:11px;color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;cursor:pointer;transition:background .8s,opacity .8s;opacity:.55}.tile.live{opacity:1;box-shadow:0 0 0 3px rgba(185,160,242,.95),0 2px 8px rgba(0,0,0,.2)}.tile.sel{outline:3px solid #4a3f6b}#minfo{min-height:34px;font-size:12px;margin:8px 0}#cal{display:grid;grid-template-columns:repeat(7,1fr);gap:5px;margin:10px 0}.dh{font-size:11px;text-align:center;opacity:.6}.dc{aspect-ratio:1;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:13px;background:#f1eafa;color:#8c7fb0;border:2px solid #fff}.dc.on{box-shadow:0 2px 6px rgba(0,0,0,.18);color:#fff}#mhead{display:flex;align-items:center;justify-content:space-between;margin-top:6px}#mhead b{font-size:15px}#mhead span{cursor:pointer;padding:4px 12px;font-size:18px}#mprev{display:none;width:100%;margin-top:10px;border-radius:16px}`;
document.head.appendChild(st);

const nav = document.createElement('div');
nav.id = 'nav';
nav.innerHTML = '<button id="nup">☁ 올리기</button><button id="nmap" class="alt">지도</button><button id="nalb" class="alt">앨범</button>';
document.body.appendChild(nav);
const pm = document.createElement('div');
pm.id = 'pm';
pm.innerHTML = '<div id="pbox"></div>';
document.body.appendChild(pm);
const box = $('pbox');
let timer = null;
function closeP() { pm.classList.remove('on'); clearInterval(timer); timer = null; }
pm.addEventListener('click', (e) => { if (e.target === pm) closeP(); });

const hexOf = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mixHex = (a, b, k) => { const x = hexOf(a), y = hexOf(b); return '#' + x.map((v, i) => Math.round(v * (1 - k) + y[i] * k).toString(16).padStart(2, '0')).join(''); };
const hash = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 1000, 7);

let per = 3, sel = null;
function skyOf(n, p) { const y = REG[n][1]; const k = Math.min(1, (y / 5) * 0.8 + ((hash(n) % 100) / 100) * 0.2); return mixHex(PER[p][1], PER[p][2], k); }
function dataOf(n, p) {
  const now = Date.now(), week = 7 * 86400000;
  const l = listPosts().filter((x) => x.region === n && now - x.ts < week && periodOf(new Date(x.ts).getHours()) === p);
  if (l.length) return { hex: l[l.length - 1].hex, post: l[l.length - 1] };
  return { hex: skyOf(n, p), post: null };
}
function showInfo(n) {
  const d = dataOf(n, per);
  $('minfo').textContent = d.post
    ? n + ' · ' + d.post.name + ' ' + d.hex + (d.post.memo ? ' · "' + d.post.memo + '"' : '') + ' · ' + agoText(d.post.ts) + ' · ' + (isRemote ? '올라온 하늘' : '내가 올린 하늘')
    : n + ' · ' + PER[per][0] + ' 샘플 하늘 · 아직 올라온 하늘이 없어요. 첫 하늘을 올려 보세요!';
}
function paint() {
  document.querySelectorAll('.tile').forEach((t) => {
    const d = dataOf(t.dataset.n, per);
    t.style.background = d.hex;
    t.classList.toggle('live', !!d.post);
    t.classList.toggle('sel', t.dataset.n === sel);
  });
  document.querySelectorAll('.pc').forEach((c, i) => c.classList.toggle('sel', i === per));
  if (sel) showInfo(sel);
}
function openMap(selRegion) {
  sel = selRegion && REG[selRegion] ? selRegion : null;
  per = periodOf(new Date().getHours());
  const today = new Date().toDateString();
  const cnt = listPosts().filter((x) => new Date(x.ts).toDateString() === today).length;
  const subText = isRemote
    ? '전국 사용자가 올린 하늘이 실시간으로 해당 지역 타일을 채워요. 흐린 타일은 아직 올라온 하늘이 없는 곳(샘플 색)이에요. 오늘 올라온 하늘 '
    : '지금까지 이 기기에서 올린 하늘이 해당 지역 타일을 채워요. 흐린 타일은 샘플 색이에요. 오늘 올린 하늘 ';
  box.innerHTML = '<h3>전국 하늘 지도</h3><div class="sub">' + subText + '<span id="mcnt">' + cnt + '</span>개</div><div id="chips"></div><div id="mapg"></div><div id="minfo">지역을 눌러 보세요</div><div class="row"><button id="mup">여기에 하늘 올리기</button><button id="mplay" class="alt">타임랩스 ▶</button></div><div class="row"><button id="mgo" class="alt">월드에서 보기</button><button id="mclose" class="alt">닫기</button></div>';
  const g = $('mapg');
  for (const n in REG) {
    const t = document.createElement('div');
    t.className = 'tile'; t.dataset.n = n; t.textContent = n;
    t.style.left = REG[n][0] * 20 + 0.5 + '%'; t.style.top = REG[n][1] * 16.5 + '%';
    t.onclick = () => { sel = n; paint(); };
    g.appendChild(t);
  }
  PER.forEach((p, i) => { const c = document.createElement('div'); c.className = 'pc'; c.textContent = p[0]; c.onclick = () => { per = i; paint(); }; $('chips').appendChild(c); });
  $('mclose').onclick = closeP;
  $('mup').onclick = () => { const r = sel; closeP(); window.dispatchEvent(new CustomEvent('open-upload', { detail: { region: r } })); };
  $('mgo').onclick = () => {
    if (!sel) { $('minfo').textContent = '먼저 보고 싶은 지역을 눌러 주세요.'; return; }
    if (OPEN.includes(sel)) { window.dispatchEvent(new CustomEvent('goto-region', { detail: sel })); closeP(); }
    else $('minfo').textContent = sel + ' 월드는 아직 준비 중이에요. 서울, 인천, 제주, 강원에서 먼저 만나요.';
  };
  $('mplay').onclick = () => {
    if (timer) { clearInterval(timer); timer = null; $('mplay').textContent = '타임랩스 ▶'; return; }
    $('mplay').textContent = '멈추기 ■';
    timer = setInterval(() => { per = (per + 1) % PER.length; paint(); }, 1400);
  };
  paint();
  pm.classList.add('on');
  refreshPosts().then(() => { if (pm.classList.contains('on') && $('mapg')) refreshMap(); });
}
function refreshMap() {
  const today = new Date().toDateString();
  const c = $('mcnt');
  if (c) c.textContent = listPosts().filter((x) => new Date(x.ts).toDateString() === today).length;
  paint();
}
window.addEventListener('posts-changed', () => { if (pm.classList.contains('on') && $('mapg')) refreshMap(); });

let ym = new Date();
function loadDiary() { try { return JSON.parse(localStorage.getItem('skydiary') || '[]'); } catch (e) { return []; } }
function monthList(y, m) {
  const prefix = y + '.' + String(m + 1).padStart(2, '0') + '.';
  const byDay = {};
  loadDiary().forEach((e) => { if (e.date && e.date.startsWith(prefix)) byDay[parseInt(e.date.slice(8, 10), 10)] = e; });
  return byDay;
}
function monthCard(y, m, list) {
  const c = document.createElement('canvas');
  c.width = 1080; c.height = 1920;
  const g = c.getContext('2d');
  const cols = list.map((e) => e.hex);
  const gr = g.createLinearGradient(0, 0, 0, 1920);
  if (cols.length === 1) { gr.addColorStop(0, mixHex(cols[0], '#ffffff', 0.5)); gr.addColorStop(1, cols[0]); }
  else cols.forEach((h, i) => gr.addColorStop(i / (cols.length - 1), h));
  g.fillStyle = gr; g.fillRect(0, 0, 1080, 1920);
  g.textAlign = 'center'; g.fillStyle = '#ffffff';
  g.font = 'bold 64px ' + FONT;
  g.fillText(y + '.' + String(m + 1).padStart(2, '0') + ' 나의 하늘', 540, 240);
  g.font = '42px ' + FONT;
  g.fillText(list.length + '일의 하늘을 모았어요', 540, 320);
  list.forEach((e, i) => {
    const cx = 170 + (i % 7) * 123, cy = 700 + Math.floor(i / 7) * 130;
    g.fillStyle = e.hex; g.beginPath(); g.arc(cx, cy, 48, 0, 7); g.fill();
    g.strokeStyle = '#ffffff'; g.lineWidth = 6; g.stroke();
    g.font = '44px system-ui,"Segoe UI Emoji",sans-serif';
    g.fillText(MOODS[e.mood] || '', cx, cy + 16);
  });
  g.font = '32px ' + FONT; g.fillStyle = 'rgba(255,255,255,.85)';
  g.fillText('오늘의 하늘', 540, 1810);
  return c;
}
function openAlbum() {
  const y = ym.getFullYear(), m = ym.getMonth();
  const byDay = monthList(y, m);
  const days = new Date(y, m + 1, 0).getDate(), off = new Date(y, m, 1).getDay();
  box.innerHTML = '<h3>내 하늘 앨범</h3><div class="sub">올린 하늘이 날짜마다 채워져요.</div><div id="mhead"><span id="pp">‹</span><b>' + y + '년 ' + (m + 1) + '월</b><span id="pn">›</span></div><div id="cal"></div><img id="mprev" alt=""/><div class="row"><button id="mk">월간 카드 만들기</button><button id="mclose" class="alt">닫기</button></div><div id="minfo"></div>';
  const cal = $('cal');
  '일월화수목금토'.split('').forEach((d) => { const h = document.createElement('div'); h.className = 'dh'; h.textContent = d; cal.appendChild(h); });
  for (let i = 0; i < off; i++) cal.appendChild(document.createElement('div'));
  for (let d = 1; d <= days; d++) {
    const e = byDay[d], c = document.createElement('div');
    c.className = 'dc' + (e ? ' on' : '');
    if (e) { c.style.background = e.hex; c.textContent = MOODS[e.mood] || d; c.title = e.name + (e.memo ? ' · ' + e.memo : ''); } else c.textContent = d;
    cal.appendChild(c);
  }
  $('pp').onclick = () => { ym = new Date(y, m - 1, 1); openAlbum(); };
  $('pn').onclick = () => { ym = new Date(y, m + 1, 1); openAlbum(); };
  $('mclose').onclick = closeP;
  $('mk').onclick = () => {
    const list = Object.keys(byDay).map(Number).sort((a, b) => a - b).map((k) => byDay[k]);
    if (!list.length) { $('minfo').textContent = '이 달에는 아직 올린 하늘이 없어요. 하늘을 올려 보세요.'; return; }
    const c = monthCard(y, m, list);
    $('mprev').src = c.toDataURL('image/png'); $('mprev').style.display = 'block';
    c.toBlob((b) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'sky-month-' + y + '-' + String(m + 1).padStart(2, '0') + '.png'; a.click(); });
  };
  pm.classList.add('on');
}
$('nup').onclick = () => window.dispatchEvent(new CustomEvent('open-upload', { detail: {} }));
$('nmap').onclick = () => openMap();
$('nalb').onclick = () => { ym = new Date(); openAlbum(); };
window.addEventListener('open-map', (e) => openMap(e.detail && e.detail.region));
