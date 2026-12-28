import { addPost, newId, REGIONS, nameOfColor, nearestRegion } from './store.js';

const $ = (id) => document.getElementById(id);
const PALETTE = ['#8fd0f5', '#cdeeff', '#7cc4f2', '#e8eef2', '#b8c4d0', '#9aa3ad', '#ffd2a1', '#f59db0', '#ff9a6b', '#7a6ab8', '#2f3270', '#bfe8d8'];
const FONT = 'system-ui,"Malgun Gothic",sans-serif';

const st = document.createElement('style');
st.textContent = '#um{position:fixed;inset:0;background:rgba(60,40,100,.45);display:none;align-items:center;justify-content:center;z-index:12}#um.on{display:flex}#ubox{background:#fff8fd;border-radius:24px;padding:18px;width:min(94vw,380px);max-height:92vh;overflow:auto;color:#4a3f6b;box-shadow:0 12px 40px rgba(80,50,140,.35)}#ubox h3{margin:0 0 4px;font-size:17px}#upv{height:84px;border-radius:18px;margin:10px 0 4px;border:3px solid #fff;box-shadow:0 2px 10px rgba(0,0,0,.15);transition:background .3s;background:#efe6fb}#upname{font-size:13px;text-align:center;margin-bottom:8px;min-height:18px}#upal{display:none;flex-wrap:wrap;gap:8px;margin:8px 0;justify-content:center;align-items:center}.us{width:30px;height:30px;border-radius:50%;border:3px solid #fff;box-shadow:0 1px 5px rgba(0,0,0,.25);cursor:pointer}.us.sel{outline:3px solid #b9a0f2}#ucustom{width:36px;height:36px;border:0;padding:0;background:none;cursor:pointer}#ureg,#umemo{box-sizing:border-box;border-radius:12px;border:2px solid #e3d6f7;padding:9px;font-size:14px;font-family:inherit;color:#4a3f6b;background:#fff}#umemo{width:100%;margin-top:8px}#ucard{display:none;width:100%;margin-top:10px;border-radius:16px}#uinfo{min-height:18px;font-size:13px;margin-top:8px}';
document.head.appendChild(st);

const btn = document.createElement('button');
btn.id = 'upbtn';
btn.textContent = '☁ 내 하늘 올리기';
btn.style.cssText = 'width:100%;margin-bottom:8px;font-size:15px;padding:12px 0';
$('panel').insertBefore(btn, $('panel').firstChild);

const m = document.createElement('div');
m.id = 'um';
m.innerHTML = '<div id="ubox"><h3>내 하늘 올리기</h3><div class="sub" style="font-size:12px;opacity:.7">사진을 찍거나 색을 골라 3초 안에 올려요. 올린 하늘은 지도의 내 지역을 채워요. 사진은 올라가지 않고 하늘색만 올라가요.</div><div class="row"><button id="uphoto">📷 사진으로</button><button id="upalb" class="alt">🎨 색 고르기</button></div><input id="ufile" type="file" accept="image/*" capture="environment" hidden /><div id="upv"></div><div id="upname">하늘색을 골라 주세요</div><div id="upal"></div><div class="row"><select id="ureg" style="flex:3"></select><button id="uloc" class="alt" style="flex:2">📍 내 위치</button></div><input id="umemo" maxlength="40" placeholder="한 줄 문구 (선택, 40자)" /><div class="row"><button id="upost">하늘 올리기</button><button id="uclose" class="alt">닫기</button></div><div id="uinfo"></div><img id="ucard" alt="" /><div class="row" id="uafter" style="display:none"><button id="usave">카드 저장</button><button id="ushare" class="alt">공유</button><button id="umap" class="alt">지도 보기</button></div></div>';
document.body.appendChild(m);

REGIONS.forEach((r) => { const o = document.createElement('option'); o.value = r; o.textContent = r; $('ureg').appendChild(o); });

let color = null, photo = null, lastCanvas = null, lastRegion = '서울';
const info = (t) => { $('uinfo').textContent = t; };

PALETTE.forEach((h) => {
  const d = document.createElement('div');
  d.className = 'us'; d.style.background = h; d.dataset.h = h;
  d.onclick = () => { photo = null; setColor(h); };
  $('upal').appendChild(d);
});
const custom = document.createElement('input');
custom.type = 'color'; custom.id = 'ucustom'; custom.value = '#8fd0f5';
custom.oninput = () => { photo = null; setColor(custom.value); };
$('upal').appendChild(custom);

function setColor(hex) {
  color = hex;
  $('upv').style.background = hex;
  $('upname').textContent = nameOfColor(hex) + ' ' + hex;
  document.querySelectorAll('.us').forEach((x) => x.classList.toggle('sel', x.dataset.h === hex));
}

function skyColorOf(img) {
  const c = document.createElement('canvas');
  c.width = 48; c.height = 48;
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0, img.naturalWidth, img.naturalHeight * 0.45, 0, 0, 48, 48);
  const d = g.getImageData(0, 0, 48, 48).data;
  const avg = (minLum) => {
    let R = 0, G = 0, B = 0, n = 0;
    for (let i = 0; i < d.length; i += 4) {
      const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      if (lum < minLum) continue;
      R += d[i]; G += d[i + 1]; B += d[i + 2]; n++;
    }
    return n ? [R / n, G / n, B / n] : null;
  };
  const v = avg(40) || avg(0) || [143, 208, 245];
  return '#' + v.map((x) => Math.round(x).toString(16).padStart(2, '0')).join('');
}

$('uphoto').onclick = () => $('ufile').click();
$('ufile').onchange = (e) => {
  const f = e.target.files[0];
  if (!f) return;
  const img = new Image();
  img.onload = () => { photo = img; setColor(skyColorOf(img)); info('사진의 윗부분에서 하늘색을 뽑았어요. 마음에 안 들면 색 고르기로 바꿀 수 있어요.'); };
  img.src = URL.createObjectURL(f);
  e.target.value = '';
};
$('upalb').onclick = () => { const p = $('upal'); p.style.display = p.style.display === 'flex' ? 'none' : 'flex'; };
$('uloc').onclick = () => {
  if (!navigator.geolocation) { info('이 기기에서는 위치를 쓸 수 없어요. 지역을 직접 골라 주세요.'); return; }
  info('위치를 확인하는 중이에요...');
  navigator.geolocation.getCurrentPosition(
    (pos) => { $('ureg').value = nearestRegion(pos.coords.latitude, pos.coords.longitude); info('가장 가까운 지역으로 맞췄어요.'); },
    () => info('위치 권한이 없어요. 지역을 직접 골라 주세요.'),
    { timeout: 8000 }
  );
};

const hexOf = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mixHex = (a, b, k) => { const x = hexOf(a), y = hexOf(b); return '#' + x.map((v, i) => Math.round(v * (1 - k) + y[i] * k).toString(16).padStart(2, '0')).join(''); };

function makeCard(p, img, date, time) {
  const c = document.createElement('canvas');
  c.width = 1080; c.height = 1920;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 1920);
  gr.addColorStop(0, mixHex(p.hex, '#4a3f6b', 0.3));
  gr.addColorStop(0.6, p.hex);
  gr.addColorStop(1, mixHex(p.hex, '#ffffff', 0.65));
  g.fillStyle = gr; g.fillRect(0, 0, 1080, 1920);
  g.textAlign = 'center'; g.fillStyle = '#ffffff';
  g.font = 'bold 56px ' + FONT; g.fillText('오늘의 하늘', 540, 200);
  g.font = '38px ' + FONT; g.fillText(date + ' ' + time + ' · ' + p.region, 540, 270);
  if (img) {
    const S = 740, x0 = 170, y0 = 380;
    g.save();
    g.beginPath(); g.roundRect(x0, y0, S, S, 48); g.clip();
    const s = Math.max(S / img.naturalWidth, S / img.naturalHeight);
    const sw = S / s, sh = S / s;
    g.drawImage(img, (img.naturalWidth - sw) / 2, 0, sw, sh, x0, y0, S, S);
    g.restore();
    g.strokeStyle = '#ffffff'; g.lineWidth = 12;
    g.beginPath(); g.roundRect(x0, y0, S, S, 48); g.stroke();
  } else {
    g.fillStyle = 'rgba(255,255,255,.55)';
    for (const [x, y, r] of [[220, 560, 90], [330, 540, 120], [440, 570, 85], [800, 1000, 80], [900, 980, 110]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(540, 750, 270, 0, 7); g.fill();
    g.fillStyle = p.hex; g.beginPath(); g.arc(540, 750, 240, 0, 7); g.fill();
  }
  g.fillStyle = '#ffffff';
  g.font = 'bold 84px ' + FONT; g.fillText(p.name, 540, 1280);
  g.font = '38px system-ui,sans-serif'; g.fillText(p.hex, 540, 1345);
  g.font = '46px ' + FONT;
  const t = p.memo || '오늘의 하늘을 올렸어요';
  for (let i = 0, y = 1500; i < t.length; i += 14, y += 70) g.fillText(t.slice(i, i + 14), 540, y);
  g.font = '32px system-ui,sans-serif'; g.fillStyle = 'rgba(255,255,255,.85)'; g.fillText('오늘의 하늘', 540, 1830);
  return c;
}

function openUpload(region) {
  color = null; photo = null; lastCanvas = null;
  let r = region || '';
  if (!REGIONS.includes(r)) { try { r = localStorage.getItem('skyupregion') || ''; } catch (e) { r = ''; } }
  if (!REGIONS.includes(r)) { try { r = localStorage.getItem('skyregion') || ''; } catch (e) { r = ''; } }
  if (!REGIONS.includes(r)) r = '서울';
  $('ureg').value = r;
  $('upv').style.background = '#efe6fb';
  $('upname').textContent = '하늘색을 골라 주세요';
  $('umemo').value = '';
  $('ucard').style.display = 'none';
  $('uafter').style.display = 'none';
  document.querySelectorAll('.us').forEach((x) => x.classList.remove('sel'));
  info('');
  m.classList.add('on');
}

$('upost').onclick = async () => {
  if (!color) { info('먼저 하늘색을 골라 주세요. 사진을 찍거나 색 고르기를 눌러요.'); return; }
  const upb = $('upost');
  upb.disabled = true;
  const now = new Date();
  const region = $('ureg').value, memo = $('umemo').value.trim();
  const p = { id: newId(), ts: now.getTime(), region, hex: color, name: nameOfColor(color), memo };
  const res = await addPost(p);
  upb.disabled = false;
  const date = now.getFullYear() + '.' + String(now.getMonth() + 1).padStart(2, '0') + '.' + String(now.getDate()).padStart(2, '0');
  const time = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
  try {
    const d = JSON.parse(localStorage.getItem('skydiary') || '[]');
    d.push({ name: p.name, hex: p.hex, time, date, mood: 0, memo, region });
    localStorage.setItem('skydiary', JSON.stringify(d));
    localStorage.setItem('skyupregion', region);
  } catch (e) {}
  lastRegion = region;
  lastCanvas = makeCard(p, photo, date, time);
  $('ucard').src = lastCanvas.toDataURL('image/png');
  $('ucard').style.display = 'block';
  $('uafter').style.display = 'flex';
  info(res.remote
    ? (res.ok ? '올렸어요! ' + region + ' 지도에 반영됐고, 다른 사람들에게도 보여요.' : '서버에 연결하지 못해 이 기기에만 저장했어요. 인터넷 연결을 확인해 주세요.')
    : '올렸어요! ' + region + ' 지도에 내 하늘이 반영됐어요. (지금은 이 기기에만 저장돼요)');
};

function download(canvas) {
  canvas.toBlob((b) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(b);
    a.download = 'sky-card-' + Date.now() + '.png';
    a.click();
  });
}
$('usave').onclick = () => { if (lastCanvas) download(lastCanvas); };
$('ushare').onclick = () => {
  if (!lastCanvas) return;
  lastCanvas.toBlob(async (b) => {
    const f = new File([b], 'sky-card.png', { type: 'image/png' });
    try {
      if (navigator.canShare && navigator.canShare({ files: [f] })) await navigator.share({ files: [f], title: '오늘의 하늘', text: lastRegion + '의 오늘 하늘' });
      else { download(lastCanvas); info('이 브라우저에서는 바로 공유할 수 없어서 이미지를 저장했어요.'); }
    } catch (e) {}
  });
};
$('umap').onclick = () => { m.classList.remove('on'); window.dispatchEvent(new CustomEvent('open-map', { detail: { region: lastRegion } })); };
$('uclose').onclick = () => m.classList.remove('on');
m.addEventListener('click', (e) => { if (e.target === m) m.classList.remove('on'); });
btn.onclick = () => openUpload();
window.addEventListener('open-upload', (e) => openUpload(e.detail && e.detail.region));
