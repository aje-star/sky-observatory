const NAMES = ['서울', '인천', '제주', '강원'];
const COLORS = ['#f6a6c8', '#b9a0f2', '#9fd8f5', '#ffd27a', '#a8e6cf', '#ffb8a8'];
let saved = '#f6a6c8';
try { saved = localStorage.getItem('skyavatar') || saved; } catch (e) {}

const st = document.createElement('style');
st.textContent = `#tbar{position:fixed;left:50%;transform:translateX(-50%);top:60px;display:flex;flex-direction:column;align-items:center;gap:6px;z-index:5}#rchips{display:flex;gap:6px}.rc{padding:7px 14px;border-radius:999px;background:rgba(255,250,255,.88);color:#4a3f6b;font-size:13px;cursor:pointer;border:2px solid transparent;box-shadow:0 3px 10px rgba(120,90,170,.25)}.rc.sel{border-color:#b9a0f2;background:#fff}#cdots{display:flex;gap:6px;align-items:center;background:rgba(255,250,255,.82);padding:5px 10px;border-radius:999px;font-size:11px;color:#4a3f6b}.cd{width:18px;height:18px;border-radius:50%;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.25);cursor:pointer}.cd.sel{outline:2px solid #b9a0f2}#joy{position:fixed;right:22px;bottom:22px;width:120px;height:120px;border-radius:50%;background:rgba(255,250,255,.45);border:2px solid rgba(255,255,255,.8);touch-action:none;z-index:5}#knob{position:absolute;left:35px;top:35px;width:50px;height:50px;border-radius:50%;background:linear-gradient(135deg,#f6a6c8,#b9a0f2);box-shadow:0 3px 10px rgba(80,50,140,.35);pointer-events:none}@media(max-width:520px){#joy{bottom:270px}}`;
document.head.appendChild(st);

const bar = document.createElement('div');
bar.id = 'tbar';
bar.innerHTML = '<div id="rchips"></div><div id="cdots"><span>내 캐릭터</span></div>';
document.body.appendChild(bar);
NAMES.forEach((n) => {
  const c = document.createElement('div');
  c.className = 'rc'; c.textContent = n; c.dataset.n = n;
  c.onclick = () => window.dispatchEvent(new CustomEvent('goto-region', { detail: n }));
  document.getElementById('rchips').appendChild(c);
});
COLORS.forEach((h) => {
  const d = document.createElement('div');
  d.className = 'cd' + (h === saved ? ' sel' : ''); d.style.background = h;
  d.onclick = () => {
    try { localStorage.setItem('skyavatar', h); } catch (e) {}
    document.querySelectorAll('.cd').forEach((x) => x.classList.toggle('sel', x === d));
    window.dispatchEvent(new CustomEvent('avatar-color', { detail: h }));
  };
  document.getElementById('cdots').appendChild(d);
});
window.addEventListener('region-changed', (e) => {
  document.querySelectorAll('.rc').forEach((c) => c.classList.toggle('sel', c.dataset.n === e.detail));
});

window.__joy = { x: 0, y: 0 };
const joy = document.createElement('div');
joy.id = 'joy';
joy.innerHTML = '<div id="knob"></div>';
document.body.appendChild(joy);
const knob = joy.firstChild;
let act = false;
function mv(e) {
  const b = joy.getBoundingClientRect();
  let dx = e.clientX - (b.left + 60), dy = e.clientY - (b.top + 60);
  const l = Math.hypot(dx, dy), m = 45;
  if (l > m) { dx *= m / l; dy *= m / l; }
  knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
  window.__joy = { x: dx / m, y: -dy / m };
}
joy.addEventListener('pointerdown', (e) => { act = true; joy.setPointerCapture(e.pointerId); mv(e); });
joy.addEventListener('pointermove', (e) => { if (act) mv(e); });
const end = () => { act = false; knob.style.transform = ''; window.__joy = { x: 0, y: 0 }; };
joy.addEventListener('pointerup', end);
joy.addEventListener('pointercancel', end);
