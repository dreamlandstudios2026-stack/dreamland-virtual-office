/* =====================================================================
   TIME CONTROL — Live by default (real Pacific time); fast-forward = preview
   ===================================================================== */
const clockState={mode:'live',speed:1,anchorReal:0,anchorSim:0,pausedAt:0};
function simNow(){const now=Date.now();if(clockState.mode==='live')return now;if(clockState.mode==='paused')return clockState.pausedAt;return clockState.anchorSim+(now-clockState.anchorReal)*clockState.speed;}
function setSpeed(v){
  const cur=simNow();
  if(v==='live'){clockState.mode='live';}
  else if(v==='pause'){clockState.mode='paused';clockState.pausedAt=cur;}
  else{clockState.mode='ff';clockState.speed=+v;clockState.anchorReal=Date.now();clockState.anchorSim=cur;}
  document.querySelectorAll('[data-speed]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.speed===(clockState.mode==='ff'?String(clockState.speed):clockState.mode==='paused'?'pause':'live'))));
  lastFeedBuild=0;
}

/* =====================================================================
   RENDER — floor
   ===================================================================== */
const $=s=>document.querySelector(s);
const floorEl=$('#floor'),sizerEl=$('#sizer'),wrapEl=$('#floorWrap');
let zoom=1, avEls=new Map(), deskEls=new Map(), lastCols=0;
const ui=(()=>{try{return JSON.parse(store.get(UI_KEY)||'{}');}catch(e){return {};}})();
ui.bubbles=ui.bubbles||'smart';
function saveUI(){store.set(UI_KEY,JSON.stringify(ui));}
function colsFor(){const avail=(wrapEl.clientWidth||window.innerWidth)/zoom;return Math.max(1,Math.min(6,Math.floor((avail-G.SPINE-G.RIGHT+G.GAP)/(G.W+G.GAP))));}
function gestureClass(g){g=String(g).toLowerCase();
  const map=[['kiss','g-kiss'],['glasses','g-glasses'],['wipe','g-wipe'],['fist','g-pump'],['pump','g-pump'],['thumb','g-raise'],['point','g-raise'],['snap','g-raise'],['swatch','g-raise'],['light','g-raise'],
   ['chin','g-chin'],['steeple','g-steeple'],['tilt','g-tilt'],['squint','g-lean'],['lean','g-lean'],['bounce','g-bounce'],['hop','g-bounce'],['film','g-hold'],['hold','g-hold'],['headphone','g-hold'],['phone','g-hold'],['unroll','g-hold'],['frame','g-hold'],
   ['spin','g-raise'],['twirl','g-raise'],['bob','g-bounce'],['slap','g-tap'],['katana','g-raise'],['viewfinder','g-hold'],['megaphone','g-raise'],['frames','g-hold'],['pin','g-stand'],['stand','g-stand'],['tap','g-tap'],['stamp','g-tap'],['jot','g-tap'],['scribble','g-tap'],['measure','g-tap'],['flip','g-tap'],['slide','g-tap'],['drag','g-tap'],['move','g-tap'],['burst','g-tap'],['type','g-tap'],['nod','g-nod']];
  for(const [k,c] of map) if(g.includes(k)) return c; return 'g-nod';}
function deskHTML(s,b,extra){
  const L=b?b.look:null, n=L?Math.max(1,Math.min(3,+L.monitors||1)):1, mw=n===1?22:n===2?17:14;
  const mons=Array.from({length:n},()=>`<div class="mon" style="--mw:${mw}px;--glow:${L?L.accent:'#7AA2FF'};--scr:${L?rgba(L.accent,.55):'#22304d'}">${L?screenSVG(L.screen,L.accent):''}</div>`).join('');
  const props=b?b.props.slice(0,3).map(p=>propSVG(p,L.accent)).join(''):'';
  return `<div class="desk ${extra||''}" style="left:${s.deskX-36}px;top:${s.deskTop}px;z-index:${Math.round(s.deskTop+24)}" ${b?`data-desk="${esc(b.id)}"`:''}><div class="top"></div><div class="front"></div><div class="mons">${mons}</div><div class="props">${props}</div><span class="dir-flag" title="Direction pending" aria-hidden="true">💬</span></div>`;
}
function chairHTML(s,gold,bot){bot=bot||s.bot;
  if(bot&&bot.look&&bot.look.chair==='director'){
    return `<div class="chair director" style="left:${s.deskX-15}px;top:${s.deskTop-30}px;z-index:${Math.round(s.deskTop)}" aria-hidden="true"><svg viewBox="0 0 30 36"><path d="M6 34 L9 16 H21 L24 34" stroke="#8A6038" stroke-width="1.8" fill="none"/><path d="M5 34 h20 M8.6 20.5 h12.8" stroke="#8A6038" stroke-width="1.6"/><rect x="8.4" y="6" width="13.2" height="10.2" rx="1" fill="#C45C2A"/><text x="15" y="13.2" font-size="6" text-anchor="middle" font-weight="800" fill="#F4F1EA" font-family="Inter,sans-serif">DIR</text></svg></div>`;
  }
  return `<div class="chair ${gold?'gold':''}" style="left:${s.deskX-13}px;top:${s.deskTop-22}px;z-index:${Math.round(s.deskTop)}"></div>`;}
function tagHTML(s,b,cls){const parts=[];if(b.human)parts.push('Founder & CEO');else if(s.head)parts.push('Head');if(b.employeeNo)parts.push('#'+esc(b.employeeNo));return `<div class="tag ${cls||''}" style="left:${s.deskX-49}px;top:${s.deskTop+33}px;z-index:${Math.round(s.deskTop+30)}">${esc(b.name)}${parts.length?`<small>${parts.join(' · ')}</small>`:''}</div>`;}
function deco(name,x,y,w,h,z){return `<div class="deco" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;z-index:${z==null?Math.round(y+h):z}">${DECO[name]}</div>`;}

function buildFloor(){
  rebuildIndex();
  const cols=colsFor(); lastCols=cols; LAYOUT=computeLayout(cols); layoutVer++; pathCache.clear();
  let h='';
  // hallways
  LAYOUT.rows.forEach(row=>{const t=row[0];h+=`<div class="hall" style="left:${G.SPINE-12}px;top:${t.bottom+8}px;width:${LAYOUT.width-G.SPINE-G.RIGHT+24}px;height:${G.GAP-16}px"></div>`;});
  h+=`<div class="hall v" style="left:6px;top:${G.TOP}px;width:${G.SPINE-12}px;height:${LAYOUT.height-G.TOP-8}px"></div>`;
  LAYOUT.tiles.forEach(t=>{
    const acc=t.kind==='meeting'?'#7AA2FF':t.kind==='lounge'?'#B07CF0':t.dept.color;
    const floor=t.kind==='exec'?`linear-gradient(180deg,${rgba(acc,.16)},${rgba(acc,.07)}),#121a2e`:`linear-gradient(180deg,${rgba(acc,.14)},${rgba(acc,.05)}),#111a2e`;
    const name=t.kind==='meeting'?'Meeting Room':t.kind==='lounge'?'Break Lounge':t.dept.name;
    const ph=t.dept&&t.dept.placeholder;
    const roomAttr=(t.kind==='dept'||t.kind==='exec')?`data-room="${esc(t.id)}" role="button" tabindex="0" aria-label="${esc(name)} room${ph?' (placeholder)':''}. Open department panel"`:`aria-label="${esc(name)}"`;
    h+=`<div class="room${ph?' placeholder':''}" ${roomAttr} style="left:${t.x}px;top:${t.y}px;width:${t.w}px;height:${t.h}px;--floor:${floor};--wall:${shade(acc,-.55)};--acc:${acc}"><div class="door" style="left:${t.w/2-27}px"></div>
      <div class="rhead"><span class="rdot"></span><span class="rname">${esc(name)}</span>${ph?'<span class="rph">Placeholder</span>':''}${(t.kind==='dept'||t.kind==='exec')?`<span class="rchip" data-chip="${esc(t.id)}">–</span>`:''}</div>`;
    if(t.kind==='dept') h+=`<div class="board" title="${esc(t.dept.strategy)}"><span><b>Strategy</b>${esc(t.dept.strategy||'Add a strategy line in Edit department.')}${ph?' <i style="color:var(--gold2)">(Placeholder)</i>':''}</span></div>`;
    if(t.kind==='exec'){const S=cfg.studio;h+=`<div class="board mvv ${t.span>1?'':'one'}" style="height:${t.boardH}px"><div class="on"><b>Mission</b>${esc(S.mission)}</div><div><b>Vision</b>${esc(S.vision)}</div><div><b>Values</b>${esc(S.values)}</div></div>`;}
    if(t.kind==='meeting') h+=`<div class="board" style="border-top-color:#7AA2FF"><span><b>Schedule</b>Leadership huddle 9:00 AM PT · team syncs every 2 h</span></div>`;
    if(t.kind==='lounge') h+=`<div class="board" style="border-top-color:#B07CF0"><span><b>Lounge</b>Coffee, couch and water cooler</span></div>`;
    h+=`</div>`;
    // furniture (floor coordinates so it can be z-sorted with avatars)
    if(t.kind==='dept'){
      const hs=t.headSeat;
      if(t.id==='rnd'){
        h+=deco('whiteboard',t.x+8,t.y+96,92,36,t.y+20)+deco('workbench',t.x+t.w-78,t.y+96,66,56,t.y+20)+deco('plant',t.x+10,t.y+t.h-54,26,36)+deco('lamp',t.x+t.w-28,t.y+t.h-64,14,30);
      } else {
        h+=deco('plant',t.x+10,t.y+t.h-54,26,36)+deco('plant',t.x+t.w-36,t.y+96,26,36)+deco('shelf',t.x+12,t.y+100,46,32);
      }
      if(t.head){h+=chairHTML(hs,true,t.head)+deskHTML(hs,t.head,'gold')+tagHTML(LAYOUT.seats[t.head.id],t.head,'head');}
      else if(t.dept.headBotId&&IX.byId.get(t.dept.headBotId)){const hb=IX.byId.get(t.dept.headBotId),hd=IX.dept.get(hb.department);h+=chairHTML(hs,true)+deskHTML(hs,null,'gold open')+`<div class="placard" style="left:${hs.deskX-84}px;top:${hs.deskTop-16}px;width:168px;z-index:${hs.deskTop+40}" title="Sits in ${esc(hd?hd.name:'another room')}">★ Led by ${esc(hb.name)} · ${esc(hd&&hd.id==='exec'?'Exec HQ':hd?hd.name:'')}</div>`;}
      else{h+=chairHTML(hs,true)+deskHTML(hs,null,'gold open')+`<button type="button" class="hire head" data-hire="${esc(t.id)}" data-head="1" style="left:${hs.deskX-42}px;top:${hs.deskTop+34}px;z-index:${hs.deskTop+40}">＋ Hire head</button>`;}
      t.desks.forEach(s=>{h+=chairHTML(s)+deskHTML(s,s.bot,s.bot?'':'open');
        h+=s.bot?tagHTML(s,s.bot):`<button type="button" class="hire" data-hire="${esc(t.id)}" style="left:${s.deskX-32}px;top:${s.deskTop+34}px;z-index:${s.deskTop+40}" aria-label="Open desk in ${esc(t.dept.name)}. Hire a bot">＋ Hire</button>`;});
    } else if(t.kind==='exec'){
      h+=deco('rug',t.x+20,t.y+t.boardH+60,t.w-40,t.h-t.boardH-80,t.y+6);
      h+=deco('plant',t.x+12,t.y+t.h-56,26,36)+deco('plant',t.x+t.w-38,t.y+t.h-56,26,36)+deco('lamp',t.x+t.w-30,t.y+t.boardH+56,14,30);
      t.desks.forEach(s=>{h+=chairHTML(s,s.gold)+deskHTML(s,s.bot,s.gold?'gold':'')+tagHTML(s,s.bot,s.bot.human?'head':'');});
      h+=`<button type="button" class="mailobj" data-open-mail aria-label="Open the Executive HQ mailbox" style="left:${t.x+t.w-86}px;top:${t.y+t.h-86}px">
        <svg viewBox="0 0 54 44" aria-hidden="true"><rect x="4" y="12" width="46" height="28" rx="4" fill="#2A2213" stroke="#D4A72C" stroke-width="1.6"/><path d="M4 16 L27 30 L50 16" fill="none" stroke="#F1CB5B" stroke-width="1.8"/><rect x="18" y="4" width="18" height="12" rx="2" fill="#D4A72C"/><text x="27" y="13" font-size="7" text-anchor="middle" font-weight="800" fill="#1a1405" font-family="Inter,sans-serif">HQ</text></svg>
        <span class="mbadge" id="floorMailBadge" hidden>0</span></button>`;
    } else if(t.kind==='meeting'){
      h+=deco('whiteboard',t.x+t.w/2-60,t.y+86,120,40,t.y+10)+deco('table',t.cx-100,t.cy-45,200,90,Math.round(t.cy))+deco('plant',t.x+12,t.y+t.h-54,26,36)+deco('plant',t.x+t.w-38,t.y+t.h-54,26,36);
    } else if(t.kind==='lounge'){
      h+=deco('coffee',t.x+16,t.y+98,40,52)+deco('cooler',t.x+t.w-44,t.y+100,22,48)+deco('couch',t.x+t.w/2-75,t.bottom-74,150,52,Math.round(t.bottom-60))+deco('plant',t.x+t.w-40,t.y+t.h-60,26,36)+deco('shelf',t.x+t.w/2-30,t.y+104,46,32)+deco('cafe',t.x+t.w/2+30,t.y+176,80,50);
    }
  });
  h+=`<div class="night-ov" id="nightOv"></div>`;
  floorEl.innerHTML=h;
  floorEl.style.width=LAYOUT.width+'px';floorEl.style.height=LAYOUT.height+'px';
  applyZoom();
  // avatars
  avEls=new Map();deskEls=new Map();
  floorEl.querySelectorAll('[data-desk]').forEach(d=>deskEls.set(d.dataset.desk,d));
  cfg.bots.forEach(b=>{
    if(!LAYOUT.seats[b.id])return;
    const el=document.createElement('button');el.type='button';el.className='av seated';el.dataset.bot=b.id;
    el.style.setProperty('--tempo',PERSONALITIES[b.personality]||1);
    el.setAttribute('aria-label',`${b.name}, ${b.role}. Open profile`);
    el.innerHTML=`<span class="ring"></span>${avatarSVG(b)}<span class="bubble"></span><span class="zz">z</span><span class="think">…</span><span class="livebadge">LIVE</span>`;
    floorEl.appendChild(el);
    avEls.set(b.id,{el,bubble:el.querySelector('.bubble'),last:{}});
  });
  renderStrip(true);
  lastFeedBuild=0;
}
function applyZoom(){if(!LAYOUT)return;floorEl.style.transform=`scale(${zoom})`;sizerEl.style.width=LAYOUT.width*zoom+'px';sizerEl.style.height=LAYOUT.height*zoom+'px';}

/* bubble text: catchphrase while working, otherwise the status */
function bubbleText(b,st){
  if(st.reaction&&st.bubble) return st.bubble;
  const a=st.a,p=a.partnerId&&IX.byId.get(a.partnerId);
  switch(st.type){
    case 'work': return b.privateDesk?'':b.catchphrase;
    case 'think': return '💭 Thinking it through…';
    case 'handoff': return `📦 ${a.rel==='peer'?'Syncing with':'Handing off to'} ${p?p.name:'a colleague'}`;
    case 'checkin': return `📋 Checking in${p?' with '+p.name:''}`;
    case 'meeting': return `🗓 ${a.label||'In a meeting'}`;
    case 'coffee': return '☕ Coffee run';
    case 'break': return '🛋 Quick break';
    case 'idle': return '⏳ Idle, waiting on the next task';
    case 'offline': return '💤 Offline';
    case 'human': return b.catchphrase;
  }
  return a.task||'';
}
const now0=performance.now();
function frame(){
  const t=simNow(), rt=performance.now();
  if(LAYOUT){
    for(const b of cfg.bots){
      const rec=avEls.get(b.id); if(!rec) continue;
      const st=botState(b,t); if(!st) continue;
      rec.st=st;
      const el=rec.el,L=rec.last;
      const tx=Math.round((st.x-24)*10)/10, ty=Math.round((st.y-61)*10)/10;
      if(L.tx!==tx||L.ty!==ty){el.style.transform=`translate3d(${tx}px,${ty}px,0)`;el.style.zIndex=String(Math.round(st.y)+(st.seated?0:30));L.tx=tx;L.ty=ty;}
      let g='';
      if(st.seated&&(st.type==='work'||st.type==='human')&&b.gestures.length){
        const win=Math.floor((rt+hash32(b.id)%9000)/9000); if(rnd(b.id,'g',win)<0.42){const ph=(rt+hash32(b.id)%9000)%9000; if(ph<3400) g=gestureClass(b.gestures[Math.floor(rnd(b.id,'gi',win)*b.gestures.length)]);}
      }
      const cls='av'+(st.seated?' seated':' standing')+(st.moving?' walking':'')+(st.flip?' flip':'')+
        (st.seated&&st.type==='work'&&!g?' typing':'')+(st.type==='think'&&st.seated?' thinking':'')+((st.type==='offline')?' offline':'')+(st.type==='idle'?' idle':'')+(st.live?' live':'')+(g?' '+g:'');
      if(L.cls!==cls){el.className=cls;L.cls=cls;}
      const sc=(STATUS[st.type]||STATUS.work).hex; if(L.sc!==sc){el.style.setProperty('--sc',sc);L.sc=sc;}
      const bt=bubbleText(b,st); if(L.bt!==bt){rec.bubble.textContent=bt;L.bt=bt;el.setAttribute('aria-label',`${b.name}, ${b.role}. ${(STATUS[st.type]||{}).label||''}: ${st.a.task||''}. Open profile`);}
      let show=ui.bubbles==='all'||(ui.bubbles==='smart'&&(()=>{const off=hash32(b.id+'b')%14000;return st.type!=='offline'&&(((rt+off)%14000)<5200||(st.type==='handoff'||st.type==='checkin')&&st.moving);})());
      if(L.show!==show){rec.bubble.classList.toggle('show',show);L.show=show;}
      const d=deskEls.get(b.id); if(d){const on=st.seated&&(st.type==='work'||st.type==='think'||st.type==='human'||st.live&&st.type!=='offline');if(L.on!==on){d.classList.toggle('on',on);L.on=on;} const pend=typeof hasPendingDirection==='function'&&hasPendingDirection(b.id); if(L.pend!==pend){d.classList.toggle('dir-pending',pend);L.pend=pend;}}
    }
  }
  if(rt-(frame.slow||0)>500){frame.slow=rt;slowTick(t);}
  requestAnimationFrame(frame);
}
function slowTick(t){
  $('#clockTime').textContent=fmtClock.format(new Date(t))+' PT';
  $('#clockDate').textContent=fmtDate.format(new Date(t))+' · Pacific';
  const pill=$('#modePill');
  if(clockState.mode==='live'){pill.className='pill live';pill.textContent='Live';}
  else{const diff=t-Date.now();const sign=diff>=0?'+':'−';const m=Math.round(Math.abs(diff)/60000);pill.className='pill preview';pill.textContent=(clockState.mode==='paused'?'Paused':'Preview '+clockState.speed+'×')+(m?` · ${sign}${m>=60?Math.floor(m/60)+'h '+(m%60)+'m':m+'m'}`:'');}
  const la=laParts(t);const night=la.h<6||la.h>=20?0.3:la.h<7||la.h>=18?0.15:0;const ov=$('#nightOv');if(ov)ov.style.opacity=night;
  // exec board cycles mission/vision/values when narrow
  const one=floorEl.querySelector('.board.mvv.one');if(one){const i=Math.floor(Date.now()/6000)%3;one.querySelectorAll('div').forEach((d,j)=>d.classList.toggle('on',i===j));}
  renderStrip();
  const fb=clockState.mode==='live'?15000:2000; if(Date.now()-lastFeedBuild>fb) renderFeed();
  if(drawer.kind) refreshDrawer();
  if(typeof tickCommand==='function') tickCommand(t);
  if(clockState.mode==='live'&&Date.now()-(slowTick.seen||0)>30000){slowTick.seen=Date.now();store.set(SEEN_KEY,String(Date.now()));}
}

/* =====================================================================
   HEALTH STRIP
   ===================================================================== */
function deptCounts(d){
  const c={work:0,meeting:0,handoff:0,break:0,idle:0,total:0};
  cfg.bots.filter(b=>b.department===d.id&&!b.human).forEach(b=>{const r=avEls.get(b.id);const ty=r&&r.st?r.st.type:'idle';c.total++;
    if(ty==='work'||ty==='think'||ty==='checkin')c.work++;else if(ty==='meeting')c.meeting++;else if(ty==='handoff')c.handoff++;else if(ty==='coffee'||ty==='break')c.break++;else c.idle++;});
  c.active=c.work+c.meeting+c.handoff;return c;
}
function healthOf(c){if(!c.total)return {color:'#4A5675',label:'No bots yet'};const u=c.active/c.total;return u>=.6?{color:'var(--ok)',label:'Healthy'}:u>=.3?{color:'var(--warn)',label:'Strained'}:{color:'var(--bad)',label:'Low'};}
function renderStrip(force){
  const strip=$('#strip');
  if(force||strip.childElementCount!==cfg.departments.length+1){
    strip.innerHTML=cfg.departments.map(d=>`<button type="button" class="hcard" data-room="${esc(d.id)}" style="--c:${d.color}" aria-label="${esc(d.name)} utilization"><div class="hn"><span>${esc(d.name)}</span><span data-hl></span></div><div class="hbar" data-hb></div><div class="hs" data-hs></div></button>`).join('')+
      `<div class="legend"><span><i class="hdot" style="background:var(--ok)"></i>Working</span><span><i class="hdot" style="background:var(--meet)"></i>Meeting / <i class="hdot" style="background:var(--hand)"></i>Handoff</span><span><i class="hdot" style="background:var(--warn)"></i>Break · <i class="hdot" style="background:var(--idle)"></i>Idle/Offline</span></div>`;
  }
  cfg.departments.forEach((d,i)=>{
    const card=strip.children[i];if(!card)return;const c=deptCounts(d),hl=healthOf(c);
    const seg=(n,col)=>c.total?`<i style="width:${n/c.total*100}%;background:${col}"></i>`:'';
    card.querySelector('[data-hb]').innerHTML=seg(c.work,'var(--ok)')+seg(c.meeting,'var(--meet)')+seg(c.handoff,'var(--hand)')+seg(c.break,'var(--warn)')+seg(c.idle,'var(--idle)');
    card.querySelector('[data-hl]').innerHTML=`<i class="hdot" style="background:${hl.color}"></i>${c.total?Math.round(c.active/c.total*100)+'%':''}`;
    card.querySelector('[data-hs]').textContent=c.total?`${c.active} of ${c.total} active · ${c.idle} idle`:'Open desks · hire a bot';
    const chip=floorEl.querySelector(`[data-chip="${CSS.escape(d.id)}"]`);if(chip)chip.textContent=c.total?`${c.active}/${c.total} active`:'Hiring';
  });
}

/* =====================================================================
   FEED + WHILE YOU WERE AWAY
   ===================================================================== */
let lastFeedBuild=0, feedFilter='all';
const KIND_COLOR={work:'var(--ok)',handoff:'var(--hand)',meeting:'var(--meet)',break:'var(--warn)',status:'var(--idle)',live:'var(--ok)'};
function evHTML(e,nowK){
  const b=e.bot&&IX.byId.get(e.bot);
  const who=b?`<button type="button" class="who" data-open-bot="${esc(b.id)}">${esc(b.name)}</button> `:'';
  const txt=e.kind==='work'?`<span style="color:var(--muted)">·</span> ${esc(e.text)}`:esc(e.text);
  return `<div class="ev ${e.k===nowK?'now':''}"><time>${fmtTime.format(new Date(e.t))}</time><div><i class="k" style="background:${KIND_COLOR[e.kind]||'var(--idle)'}"></i>${who}${txt}${e.live?'<span class="lv">LIVE</span>':''}${e.sim?'<span class="simtag">SIM</span>':''}</div></div>`;
}
function renderFeed(){
  lastFeedBuild=Date.now();
  const t=simNow(),hrs=+cfg.settings.feedHours||12;
  let evs=eventsBetween(t-hrs*3600000,t);
  if(feedFilter!=='all') evs=evs.filter(e=>feedFilter==='work'?(e.kind==='work'||e.kind==='status'):e.kind===feedFilter);
  const nowK=Math.floor(t/SLOT_MS);
  const el=$('#feed');
  const html=evs.slice(0,160).map(e=>evHTML(e,nowK)).join('')||'<p class="note" style="padding:10px">Nothing in this window yet.</p>';
  if(el._h!==html){el.innerHTML=html;el._h=html;}
  $('#feedSub').textContent=`Last ${hrs} hours, Pacific Time${clockState.mode==='live'?'':' (preview clock)'}. Generated from each bot's seeded schedule, so every device shows the same history.`;
}
function renderAway(){
  const box=$('#away');const now=Date.now();const seen=+store.get(SEEN_KEY)||0;
  const maxH=+cfg.settings.awayMaxHours||24;
  let from,title;
  if(seen&&now-seen>10*60000){from=Math.max(seen,now-maxH*3600000);title='While you were away';}
  else if(!seen){from=now-(+cfg.settings.feedHours||12)*3600000;title='Before you arrived';}
  else{box.innerHTML='';return;}
  const evs=eventsBetween(from,now);
  const c={work:0,handoff:0,meeting:0,break:0};const per={};
  evs.forEach(e=>{if(c[e.kind]!=null)c[e.kind]++;if(e.bot&&e.kind!=='status'&&e.kind!=='break')per[e.bot]=(per[e.bot]||0)+1;});
  const top=Object.entries(per).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([id,n])=>`${esc(IX.byId.get(id).name)} (${n})`).join(', ');
  const dur=now-from,hh=Math.floor(dur/3600000),mm=Math.round(dur%3600000/60000);
  const hand=evs.filter(e=>e.kind==='handoff').slice(0,5);
  box.innerHTML=`<section class="away" aria-label="${title}"><h3>${title} · ${hh?hh+'h ':''}${mm}m</h3>
    <p>Simulated recap from ${fmtTime.format(new Date(from))} to ${fmtTime.format(new Date(now))} PT. The office keeps its schedule while this page is closed.</p>
    <div class="stats"><div><b>${c.work}</b>work blocks</div><div><b>${c.handoff}</b>handoffs</div><div><b>${c.meeting}</b>meetings</div><div><b>${c.break}</b>breaks</div></div>
    ${top?`<p>Busiest: ${top}</p>`:''}
    ${hand.length?`<ul>${hand.map(e=>`<li>${fmtTime.format(new Date(e.t))} · <b>${esc(IX.byId.get(e.bot).name)}</b> ${esc(e.text)}</li>`).join('')}</ul>`:''}
    <div class="row"><button type="button" class="btn" id="awayDismiss">Got it</button></div></section>`;
  $('#awayDismiss').onclick=()=>{store.set(SEEN_KEY,String(Date.now()));box.innerHTML='';};
}
