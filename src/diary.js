const $=(id)=>document.getElementById(id);
const MOODS=[['😊','기뻐요'],['😌','편안해요'],['🥹','뭉클해요'],['😴','피곤해요'],['🔥','의욕 가득']];
let mood=0,last=null;
const st=document.createElement('style');
st.textContent='#dbtn{width:100%;margin-top:8px}#dm{position:fixed;inset:0;background:rgba(60,40,100,.45);display:none;align-items:center;justify-content:center;z-index:10}#dm.on{display:flex}#dbox{background:#fff8fd;border-radius:24px;padding:18px;width:min(92vw,360px);max-height:92vh;overflow:auto;color:#4a3f6b;box-shadow:0 12px 40px rgba(80,50,140,.35)}#dbox h3{margin:0 0 8px;font-size:17px}#moods{display:flex;gap:6px;justify-content:space-between}.mb{flex:1;font-size:24px;padding:8px 0;border-radius:14px;background:#efe6fb;border:2px solid transparent;cursor:pointer;text-align:center}.mb.sel{border-color:#b9a0f2;background:#fff}#memo{width:100%;box-sizing:border-box;margin-top:10px;border-radius:14px;border:2px solid #e3d6f7;padding:10px;font-size:14px;font-family:inherit;resize:none;height:64px}#prev{display:none;width:100%;margin-top:10px;border-radius:16px}#hist{font-size:12px;margin-top:10px;opacity:.85}';
document.head.appendChild(st);
const btn=document.createElement('button');
btn.id='dbtn';btn.textContent='오늘의 기분 남기고 카드 만들기';
$('panel').insertBefore(btn,$('msg'));
const m=document.createElement('div');
m.id='dm';
m.innerHTML='<div id="dbox"><h3>오늘의 하늘 일기</h3><div id="info" style="font-size:13px;margin-bottom:8px"></div><div id="moods"></div><textarea id="memo" maxlength="40" placeholder="오늘 하루, 한 줄로 남겨요 (40자)"></textarea><img id="prev" alt=""/><div class="row"><button id="dsave">저장하고 카드 만들기</button><button id="dclose" class="alt">닫기</button></div><div id="hist"></div></div>';
document.body.appendChild(m);
const mw=$('moods');
MOODS.forEach((x,i)=>{const b=document.createElement('div');b.className='mb'+(i===0?' sel':'');b.textContent=x[0];b.title=x[1];b.onclick=()=>{mood=i;[...mw.children].forEach((c,j)=>c.classList.toggle('sel',j===i));};mw.appendChild(b);});
const rgb=(h)=>[1,3,5].map((i)=>parseInt(h.slice(i,i+2),16));
const mix=(a,b,k)=>{const x=rgb(a),y=rgb(b);return 'rgb('+x.map((v,i)=>Math.round(v*(1-k)+y[i]*k)).join(',')+')';};
function load(){try{return JSON.parse(localStorage.getItem('skydiary')||'[]');}catch(e){return [];}}
function hist(){const d=load().slice(-5).reverse();$('hist').innerHTML=d.length?'최근 기록<br>'+d.map((e)=>MOODS[e.mood][0]+' '+e.name+' · '+(e.memo||'(메모 없음)')).join('<br>'):'';}
function card(e){
  const c=document.createElement('canvas');c.width=1080;c.height=1920;
  const g=c.getContext('2d');
  const gr=g.createLinearGradient(0,0,0,1920);
  gr.addColorStop(0,mix(e.hex,'#4a3f6b',0.3));gr.addColorStop(0.6,e.hex);gr.addColorStop(1,mix(e.hex,'#ffffff',0.65));
  g.fillStyle=gr;g.fillRect(0,0,1080,1920);
  g.fillStyle='rgba(255,255,255,.55)';
  for(const [x,y,r] of [[250,520,90],[360,500,120],[470,530,85],[760,1250,80],[860,1230,110],[960,1260,75]]){g.beginPath();g.arc(x,y,r,0,7);g.fill();}
  g.fillStyle='rgba(255,255,255,.9)';g.beginPath();g.arc(540,880,150,0,7);g.fill();
  g.textAlign='center';g.fillStyle='#ffffff';
  g.font='bold 56px system-ui,"Malgun Gothic",sans-serif';g.fillText('오늘의 하늘',540,220);
  g.font='40px system-ui,"Malgun Gothic",sans-serif';g.fillText(e.date+' '+e.time,540,290);
  g.font='150px system-ui,"Segoe UI Emoji",sans-serif';g.fillText(MOODS[e.mood][0],540,930);
  g.font='bold 80px system-ui,"Malgun Gothic",sans-serif';g.fillText(e.name,540,1130);
  g.font='38px system-ui,sans-serif';g.fillText(e.hex,540,1190);
  g.font='46px system-ui,"Malgun Gothic",sans-serif';
  const t=e.memo||MOODS[e.mood][1];
  for(let i=0,y=1480;i<t.length;i+=14,y+=70)g.fillText(t.slice(i,i+14),540,y);
  g.font='32px system-ui,sans-serif';g.fillStyle='rgba(255,255,255,.85)';g.fillText('Sky Observatory',540,1810);
  return c;
}
btn.onclick=()=>{
  last={name:$('skyname').textContent,hex:$('skyhex').textContent,time:$('clock').textContent};
  $('info').textContent=last.name+' '+last.hex+' · '+last.time;
  $('prev').style.display='none';hist();m.classList.add('on');
};
$('dclose').onclick=()=>m.classList.remove('on');
$('dsave').onclick=()=>{
  const n=new Date();
  const e={...last,date:n.getFullYear()+'.'+String(n.getMonth()+1).padStart(2,'0')+'.'+String(n.getDate()).padStart(2,'0'),mood,memo:$('memo').value.trim()};
  const d=load();d.push(e);
  try{localStorage.setItem('skydiary',JSON.stringify(d));}catch(x){}
  const c=card(e);
  $('prev').src=c.toDataURL('image/png');$('prev').style.display='block';
  c.toBlob((b)=>{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='sky-'+e.date+'-'+e.time.replace(':','')+'.png';a.click();});
  hist();
};
