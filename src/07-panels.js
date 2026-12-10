/* =====================================================================
   DRAWER (bot profile / department panel)
   ===================================================================== */
const drawer={kind:null,id:null,opener:null};
function openDrawer(kind,id,opener,opts){
  drawer.kind=kind;drawer.id=id;drawer.opener=opener||document.activeElement;
  drawer.chat=!!(opts&&opts.chat);
  $('#scrim').classList.add('open');$('#drawer').classList.add('open');
  refreshDrawer(true);
  setTimeout(()=>{
    if(drawer.chat){
      const db=$('#drawer .db'),el=$('#botChat');
      if(db&&el){const top=el.getBoundingClientRect().top-db.getBoundingClientRect().top+db.scrollTop;db.scrollTop=Math.max(0,top-12);}
      const ta=$('#botChatNote');if(ta){ta.focus();return;}
    }
    $('#drawerClose').focus();
  },320);
}
function closeDrawer(){
  if(!drawer.kind)return;drawer.kind=null;$('#drawer').classList.remove('open');if(!$('#modal').classList.contains('open'))$('#scrim').classList.remove('open');
  const o=drawer.opener;if(o&&document.body.contains(o))o.focus();
}
function statusPill(type){const s=STATUS[type]||STATUS.idle;return `<span class="pill" style="background:${rgba(s.hex,.14)};color:${s.hex};border:1px solid ${rgba(s.hex,.4)}"><i class="hdot" style="background:${s.hex}"></i>${s.label}</span>`;}
function refreshDrawer(full){
  const t=simNow();
  if(drawer.kind==='bot'){
    const b=IX.byId.get(drawer.id);if(!b){closeDrawer();return;}
    const rec=avEls.get(b.id),st=rec&&rec.st?rec.st:botState(b,t);
    const key='bot|'+b.id+'|'+(st?st.type+st.a.task:'')+'|'+Math.floor(t/60000);
    const needProfile=full||drawer.key!==key;
    if(!needProfile){if(typeof renderBotChat==='function')renderBotChat(b,t,false);return;}
    if(typeof harvestChatDraft==='function') harvestChatDraft();
    const chatMount=$('#botChat');
    const chatTa=chatMount&&chatMount.querySelector('#botChatNote');
    const chatHadFocus=!!(chatTa&&document.activeElement===chatTa);
    const chatSel=chatHadFocus?[chatTa.selectionStart,chatTa.selectionEnd]:null;
    const keepChat=!!(chatTa&&(chatHadFocus||chatTa.value||(typeof chatUI!=='undefined'&&chatUI.draft)));
    const keptChat=keepChat?chatMount:null;
    if(keptChat) keptChat.remove();
    drawer.key=key;
    const d=IX.dept.get(b.department),up=b.reportsTo&&IX.byId.get(b.reportsTo),reports=cfg.bots.filter(x=>x.reportsTo===b.id);
    const leads=cfg.departments.filter(x=>x.headBotId===b.id);
    const evs=b.human?[]:eventsBetween(t-6*3600000,t).filter(e=>e.bot===b.id||e.partner===b.id).slice(0,8);
    $('#drawerHead').innerHTML=`<div style="display:flex;gap:12px;align-items:center"><div style="width:56px;height:74px;flex:none">${avatarSVG(b,{cls:'pv'})}</div><div><h2 id="drawerTitle">${esc(b.name)}</h2><div class="sub">${esc(b.role)}${b.employeeNo?' · Employee '+esc(b.employeeNo):''}</div></div></div>`;
    const props=b.props.map(p=>`<span>${propSVG(p,b.look.accent)}${esc(p.label||PROP_TYPES[p.type]||p.type)}</span>`).join('');
    $('#drawerBody').innerHTML=`
      <div class="statusbig"><span class="dot" style="background:${(STATUS[st.type]||STATUS.idle).hex}"></span><div><div>${statusPill(st.type)} ${st.live?'<span class="pill live">Live data</span>':'<span class="badge-sim">Simulated</span>'}${st.reaction?' <span class="badge-sim" title="Reacting to an instruction from the HQ mailbox">Following Jamel\'s instruction</span>':''}</div><div style="margin-top:4px">${esc(st.a.task||'')}</div></div></div>
      ${b.privateDesk||!b.catchphrase?'':`<p class="quote">“${esc(b.catchphrase)}”</p>`}
      ${b.bio?`<p class="note">${esc(b.bio)}</p>`:''}
      <dl class="kv"><dt>Department</dt><dd><button type="button" class="linkbtn" data-open-room="${esc(d.id)}">${esc(d.name)}</button>${b.isHead?' · head seat':''}</dd>
        <dt>Reports to</dt><dd>${up?`<button type="button" class="linkbtn" data-open-bot="${esc(up.id)}">${esc(up.name)}</button>`:'—'}</dd>
        <dt>Direct reports</dt><dd>${reports.length?reports.map(r=>`<button type="button" class="linkbtn" data-open-bot="${esc(r.id)}">${esc(r.name)}</button>`).join(', '):'—'}</dd>
        ${leads.length?`<dt>Leads</dt><dd>${leads.map(x=>esc(x.name)).join(', ')}</dd>`:''}
        <dt>Personality</dt><dd>${esc(b.personality)}</dd></dl>
      ${b.human?'<p class="note">Jamel is a real person, so this seat is never simulated.</p>':''}
      <div id="botChat"></div>
      ${b.props.length?`<div class="sec">Desk</div><div class="propgrid">${props}</div>`:''}
      ${b.gestures.length?`<p class="note" style="margin-top:8px">Gestures: ${b.gestures.map(esc).join(' · ')}</p>`:''}
      ${b.human?'':`<div class="sec">Recent activity (simulated)</div><ul class="mini">${evs.map(e=>`<li><time>${fmtTime.format(new Date(e.t))}</time>${e.bot===b.id?'':`<b>${esc(IX.byId.get(e.bot).name)}</b> `}${esc(e.text)}</li>`).join('')||'<li>No activity in the last 6 hours.</li>'}</ul>`}
      ${typeof commandDrawerBot==='function'?commandDrawerBot(b,t):''}
      <div style="display:flex;gap:8px;margin-top:18px;flex-wrap:wrap"><button type="button" class="btn" data-edit-bot="${esc(b.id)}">Edit bot</button><button type="button" class="btn danger" data-remove-bot="${esc(b.id)}">Remove</button></div>`;
    if(keptChat){
      const slot=$('#botChat'); if(slot) slot.replaceWith(keptChat);
      const ta=keptChat.querySelector('#botChatNote');
      if(chatHadFocus&&ta){ta.focus(); if(chatSel) try{ta.setSelectionRange(chatSel[0],chatSel[1]);}catch(err){}}
    }
    if(typeof renderBotChat==='function') renderBotChat(b,t,!keptChat);
  } else if(drawer.kind==='dept'){
    const d=IX.dept.get(drawer.id);if(!d){closeDrawer();return;}
    const mem=cfg.bots.filter(b=>b.department===d.id);const c=deptCounts(d);
    const key='dept|'+d.id+'|'+JSON.stringify(c)+mem.map(b=>{const r=avEls.get(b.id);return r&&r.st?r.st.type:''}).join();
    if(!full&&drawer.key===key)return;drawer.key=key;
    const head=mem.find(b=>b.isHead)||(d.headBotId&&IX.byId.get(d.headBotId));
    $('#drawerHead').innerHTML=`<div><h2 id="drawerTitle"><span class="hdot" style="background:${d.color};width:12px;height:12px;border-radius:3px"></span>${esc(d.name)}${d.placeholder?' <span class="rph">Placeholder</span>':''}</h2><div class="sub">${mem.length} ${mem.length===1?'member':'members'} · ${esc(healthOf(c).label)}</div></div>`;
    const S=cfg.studio;
    $('#drawerBody').innerHTML=`
      ${d.placeholder?'<p class="note" style="background:#2A2410;border:1px solid #5A4A17;border-radius:10px;padding:8px 10px;color:#E9D9A6">This is a placeholder group under Jamel. Independent ventures sit here until they grow into a full department.</p>':''}
      <dl class="kv"><dt>${esc(d.headTitle)}</dt><dd>${head?`<button type="button" class="linkbtn" data-open-bot="${esc(head.id)}">${esc(head.name)}</button>${head.department!==d.id?' (sits in '+esc(IX.dept.get(head.department).name)+')':''}`:`Open seat <button type="button" class="btn" style="margin-left:6px" data-hire="${esc(d.id)}" data-head="1">＋ Hire head</button>`}</dd></dl>
      ${d.kind==='exec'?`<div class="sec">Mission</div><p>${esc(S.mission)}</p><div class="sec">Vision</div><p>${esc(S.vision)}</p><div class="sec">Values</div><p>${esc(S.values)}</p>`:`<div class="sec">Strategy</div><p>${esc(d.strategy||'—')}</p>`}
      <div class="sec">Right now <span class="badge-sim" style="text-transform:none;letter-spacing:0">Simulated</span></div>
      <div class="counts"><div style="--c:var(--ok)"><b>${c.work}</b>Working</div><div style="--c:var(--meet)"><b>${c.meeting}</b>Meeting</div><div style="--c:var(--hand)"><b>${c.handoff}</b>Handoff</div><div style="--c:var(--warn)"><b>${c.break}</b>Break</div><div style="--c:var(--idle)"><b>${c.idle}</b>Idle</div></div>
      <div class="sec">Members</div>
      <div class="members">${mem.map(b=>{const r=avEls.get(b.id);const ty=r&&r.st?r.st.type:'idle';return `<button type="button" class="member" data-open-bot="${esc(b.id)}">${avatarSVG(b,{cls:'pv',noLegs:true})}<span><span class="mn">${esc(b.name)}</span><br><span class="mr">${esc(b.role)}</span></span><span class="st">${statusPill(ty)}</span></button>`}).join('')||'<p class="note">No bots here yet.</p>'}</div>
      ${typeof commandDrawerDept==='function'?commandDrawerDept(d,t):''}
      <div style="display:flex;gap:8px;margin-top:18px;flex-wrap:wrap"><button type="button" class="btn gold" data-hire="${esc(d.id)}">＋ Hire into ${esc(d.name)}</button><button type="button" class="btn" data-edit-dept="${esc(d.id)}">Edit department</button></div>`;
  }
}

/* =====================================================================
   MODAL FORMS (add/edit department, hire/edit bot, import/export)
   ===================================================================== */
let modalOpener=null;
function openModal(title,body,foot,onOpen){
  modalOpener=document.activeElement;
  $('#modalTitle').textContent=title;$('#modalBody').innerHTML=body;$('#modalFoot').innerHTML=foot;
  $('#scrim').classList.add('open');$('#modal').classList.add('open');
  if(onOpen)onOpen();
  setTimeout(()=>{const f=$('#modalBody').querySelector('input,select,textarea,button');(f||$('#modalClose')).focus();},30);
}
function closeModal(){$('#modal').classList.remove('open');if(!drawer.kind)$('#scrim').classList.remove('open');if(modalOpener&&document.body.contains(modalOpener))modalOpener.focus();}
const opt=(v,l,sel)=>`<option value="${esc(v)}" ${String(v)===String(sel)?'selected':''}>${esc(l)}</option>`;

function deptForm(d){
  const isNew=!d; d=d||{name:'',color:'#5EC2FF',headTitle:'',strategy:''};
  const others=cfg.bots.filter(b=>!b.human);
  openModal(isNew?'Add a department':'Edit '+d.name,
   `<form class="form" id="deptF" novalidate>
     <label>Department name<input type="text" name="name" required value="${esc(d.name)}" placeholder="e.g. Music Publishing"></label>
     <label>Room accent color<input type="color" name="color" value="${esc(d.color)}"></label>
     <label>Head seat title<input type="text" name="headTitle" value="${esc(d.headTitle)}" placeholder="Head of …"></label>
     <label>Led from another room by (optional)<select name="headBotId">${opt('','— nobody —',d.headBotId||'')}${others.map(b=>opt(b.id,b.name,d.headBotId||'')).join('')}</select></label>
     <label class="full">Strategy line<textarea name="strategy" placeholder="One sentence: what this department is for">${esc(d.strategy)}</textarea></label>
     <label class="check full"><input type="checkbox" name="placeholder" ${d.placeholder?'checked':''}> Mark as a placeholder group</label>
     <p class="note full">Green, amber and red are reserved for health, so pick another accent if you can. The floor adds a new room and re-flows the grid automatically.</p>
     <div class="err full" id="deptErr" role="alert"></div></form>`,
   `<button type="button" class="btn gold" id="deptSave">${isNew?'Add department':'Save changes'}</button><button type="button" class="btn ghost" data-close-modal>Cancel</button>${!isNew&&d.id!=='exec'?'<span class="spacer"></span><button type="button" class="btn danger" id="deptDel">Remove department</button>':''}`);
  $('#deptSave').onclick=()=>{
    const f=new FormData($('#deptF'));const name=String(f.get('name')||'').trim();if(!name){$('#deptErr').textContent='Give the department a name.';return;}
    const rec={name,color:f.get('color'),headTitle:String(f.get('headTitle')||'').trim()||'Head of '+name,strategy:String(f.get('strategy')||'').trim(),placeholder:f.get('placeholder')==='on'};
    const hb=f.get('headBotId'); if(hb)rec.headBotId=hb;
    if(isNew){rec.id=uniqueId(name,cfg.departments);cfg.departments.push(rec);}
    else{Object.assign(d,rec);if(!hb)delete d.headBotId; if(!rec.placeholder)delete d.placeholder;}
    persist();closeModal();buildFloor();if(drawer.kind)refreshDrawer(true);toast(isNew?`${name} added. It has open desks ready for hires.`:'Department saved');
    if(isNew){const tile=LAYOUT.byId[rec.id];if(tile)wrapEl.scrollTo({top:tile.y*zoom-20,behavior:'smooth'});}
  };
  const del=$('#deptDel'); if(del) del.onclick=()=>{
    const mem=cfg.bots.filter(b=>b.department===d.id);
    if(mem.length){$('#deptErr').textContent=`Move or remove its ${mem.length} bot${mem.length>1?'s':''} first (${mem.map(b=>b.name).join(', ')}).`;return;}
    if(!confirm(`Remove ${d.name}?`))return;
    cfg.departments=cfg.departments.filter(x=>x!==d);persist();closeModal();closeDrawer();buildFloor();toast(`${d.name} removed`);
  };
}

function botForm(b,preset){
  const isNew=!b; preset=preset||{};
  b=b?clone(b):{name:'',role:'',employeeNo:'',department:preset.dept||(cfg.departments.find(d=>d.id!=='exec'&&!d.placeholder)||cfg.departments[1]||cfg.departments[0]).id,reportsTo:'',isHead:!!preset.head,chatUrl:'',
    look:Object.assign({},LOOK_DEFAULT,{skinTone:SKIN_PRESETS[4+Math.floor(Math.random()*4)],hairStyle:HAIR_STYLES[Math.floor(Math.random()*HAIR_STYLES.length)],outfit:'blazer',top:'#2E4A7D',accent:'#5EC2FF'}),
    props:[{type:'mug',label:'Mug'}],personality:'precise',gestures:['nods','leans in to review'],catchphrase:'',tasks:[],deliverables:[]};
  const L=b.look;
  const colorIn=(n,l,v)=>`<label>${l}<input type="color" name="${n}" value="${esc(/^#[0-9a-f]{6}$/i.test(v||'')?v:'#888888')}"></label>`;
  openModal(isNew?'Hire a bot':'Edit '+b.name,
   `<form class="form" id="botF" novalidate>
     <label>Name<input type="text" name="name" required value="${esc(b.name)}" placeholder="e.g. Rights Clerk"></label>
     <label>Role / title<input type="text" name="role" value="${esc(b.role)}" placeholder="e.g. IP & Rights Coordinator"></label>
     <label>Department<select name="department">${cfg.departments.map(d=>opt(d.id,d.name,b.department)).join('')}</select></label>
     <label>Reports to<select name="reportsTo">${opt('','— nobody —',b.reportsTo)}${cfg.bots.filter(x=>x.id!==b.id).map(x=>opt(x.id,x.name+' · '+x.role,b.reportsTo)).join('')}</select></label>
     <label>Employee number<input type="text" name="employeeNo" value="${esc(b.employeeNo)}" placeholder="e.g. 010"></label>
     <label class="check" style="align-self:end"><input type="checkbox" name="isHead" ${b.isHead?'checked':''}> Sits in the head seat</label>
     <label class="check" style="align-self:end"><input type="checkbox" name="lookPlaceholder" ${b.lookPlaceholder?'checked':''}> Placeholder look (bot can change it later)</label>
     <label class="full">Chat link (optional, https:// or grokbot://)<input type="text" name="chatUrl" value="${esc(b.chatUrl)}" placeholder="https:// or grokbot://…" autocomplete="off"></label>
     <div class="full sec" style="margin:4px 0 0">Look</div>
     <div class="full lookgrid"><div class="preview" id="lookPrev"></div>
      <div class="form" style="grid-template-columns:repeat(3,1fr)">
       <label>Hair style<select name="hairStyle">${HAIR_STYLES.map(h=>opt(h,h,L.hairStyle)).join('')}</select></label>
       ${colorIn('hairColor','Hair color',L.hairColor)}
       <label>Skin tone<select name="skinTone">${SKIN_PRESETS.concat(SKIN_PRESETS.includes(L.skinTone)?[]:[L.skinTone]).map((s,i)=>opt(s,'Tone '+(i+1)+' '+s,L.skinTone)).join('')}</select></label>
       <label>Outfit<select name="outfit">${OUTFITS.map(o=>opt(o,o,L.outfit)).join('')}</select></label>
       ${colorIn('top','Outfit color',L.top)}${colorIn('inner','Shirt / inner',L.inner)}
       ${colorIn('pants','Trousers',L.pants)}${colorIn('shoes','Shoes',L.shoes)}${colorIn('accent','Accent / glow',L.accent)}
       <label>Glasses<select name="glasses">${GLASSES.map(g=>opt(g,g||'none',L.glasses)).join('')}</select></label>
       <label>Headset<select name="headset">${HEADSETS.map(g=>opt(g,g||'none',L.headset)).join('')}</select></label>
       <label>Hat<select name="hat">${HATS.map(g=>opt(g,g||'none',L.hat||'')).join('')}</select></label>
       <label>Screen<select name="screen">${SCREENS.map(g=>opt(g,g,L.screen)).join('')}</select></label>
       <label>Monitors<select name="monitors">${[1,2,3].map(n=>opt(n,n,L.monitors)).join('')}</select></label>
       <label>Tie color<select name="tieOn">${opt('','no tie',L.tie?'y':'')}${opt('y','tie (accent)',L.tie?'y':'')}</select></label>
       <label>Personality<select name="personality">${Object.keys(PERSONALITIES).map(p=>opt(p,p,b.personality)).join('')}</select></label>
       <label class="check"><input type="checkbox" name="pencil" ${L.pencil?'checked':''}> Pencil behind ear</label>
       <label class="check"><input type="checkbox" name="rolledSleeves" ${L.rolledSleeves?'checked':''}> Rolled sleeves</label>
       <label class="check"><input type="checkbox" name="streak" ${L.hairExtras.includes('streak')?'checked':''}> Hair streak</label>
      </div></div>
     <div class="full"><div class="note" style="margin-bottom:6px">Desk props (first 3 show on the desk)</div><div class="propchecks">${Object.keys(PROP_TYPES).map(pt=>`<label><input type="checkbox" name="prop" value="${pt}" ${b.props.some(p=>p.type===pt)?'checked':''}>${propSVG({type:pt},L.accent)}${esc(PROP_TYPES[pt])}</label>`).join('')}</div></div>
     <label class="full">Catchphrase (default speech bubble)<input type="text" name="catchphrase" value="${esc(b.catchphrase)}" placeholder="e.g. Rights first, release second."></label>
     <label>Tasks (one per line, {project} allowed)<textarea name="tasks" placeholder="Checking clearances for {project}">${esc(b.tasks.join('\n'))}</textarea></label>
     <label>Hand-off deliverables (one per line)<textarea name="deliverables" placeholder="the clearance report for {project}">${esc(b.deliverables.join('\n'))}</textarea></label>
     <label class="full">Gestures (one per line, plain English: "points at the chart", "fist pump", "nods")<textarea name="gestures">${esc(b.gestures.join('\n'))}</textarea></label>
     <div class="err full" id="botErr" role="alert"></div></form>`,
   `<button type="button" class="btn gold" id="botSave">${isNew?'Hire bot':'Save changes'}</button><button type="button" class="btn ghost" data-close-modal>Cancel</button>`,
   ()=>{const F=$('#botF');const upd=()=>{$('#lookPrev').innerHTML=avatarSVG(readBot(F,b,true),{cls:'pv'});};F.addEventListener('input',upd);F.addEventListener('change',upd);upd();});
  $('#botSave').onclick=()=>{
    const F=$('#botF');const nb=readBot(F,b);if(!nb.name){$('#botErr').textContent='Give the bot a name.';return;}
    if(nb.chatUrl&&!isChatLink(nb.chatUrl)){$('#botErr').textContent='The chat link needs to start with https://, http:// or grokbot://';return;}
    if(nb.isHead){const other=cfg.bots.find(x=>x.department===nb.department&&x.isHead&&x.id!==b.id);if(other){$('#botErr').textContent=`${other.name} already sits in that head seat. Untick “head seat” or edit ${other.name} first.`;return;}}
    if(isNew){nb.id=uniqueId(nb.name,cfg.bots);cfg.bots.push(nb);}
    else{const i=cfg.bots.findIndex(x=>x.id===b.id);if(nb.reportsTo===b.id)nb.reportsTo='';cfg.bots[i]=nb;}
    cfg=normalize(cfg);persist();closeModal();buildFloor();
    if(drawer.kind)refreshDrawer(true);
    toast(isNew?`${nb.name} hired into ${IX.dept.get(nb.department).name}`:'Bot saved');
    if(isNew){const s=LAYOUT.seats[nb.id];if(s)wrapEl.scrollTo({top:Math.max(0,(s.y-200)*zoom),behavior:'smooth'});}
  };
}
function readBot(F,base,preview){
  const f=new FormData(F),g=k=>String(f.get(k)||'').trim(),lines=k=>g(k).split('\n').map(s=>s.trim()).filter(Boolean);
  const nb=clone(base);
  Object.assign(nb,{name:g('name'),role:g('role')||'Bot',department:g('department'),reportsTo:g('reportsTo'),employeeNo:g('employeeNo'),isHead:f.get('isHead')==='on',lookPlaceholder:f.get('lookPlaceholder')==='on',chatUrl:g('chatUrl'),
    personality:g('personality'),catchphrase:g('catchphrase')||'On it.',tasks:lines('tasks'),deliverables:lines('deliverables'),gestures:lines('gestures')});
  const L=nb.look=Object.assign({},LOOK_DEFAULT,base.look);
  ['hairStyle','hairColor','skinTone','outfit','top','inner','pants','shoes','accent','glasses','headset','hat','screen'].forEach(k=>L[k]=f.get(k)==null?L[k]:String(f.get(k)));
  L.monitors=+f.get('monitors')||1;L.tie=f.get('tieOn')?(base.look.tie||L.accent):'';L.pencil=f.get('pencil')==='on';L.rolledSleeves=f.get('rolledSleeves')==='on';
  L.hairExtras=(L.hairExtras||[]).filter(x=>x!=='streak');if(f.get('streak')==='on'){L.hairExtras.push('streak');L.streakColor=L.streakColor||L.accent;}
  const chosen=f.getAll('prop');const keep=(base.props||[]).filter(p=>chosen.includes(p.type));chosen.forEach(pt=>{if(!keep.some(p=>p.type===pt))keep.push({type:pt,label:PROP_TYPES[pt]});});nb.props=keep;
  return nb;
}
function removeBot(id){
  const b=IX.byId.get(id);if(!b)return;if(!confirm(`Remove ${b.name} from the office?`))return;
  cfg.bots.forEach(x=>{if(x.reportsTo===id)x.reportsTo=b.reportsTo||'';});
  cfg.departments.forEach(d=>{if(d.headBotId===id)delete d.headBotId;});
  cfg.bots=cfg.bots.filter(x=>x.id!==id);overrides.delete(id);persist();closeDrawer();buildFloor();toast(`${b.name} removed. Their desk is open again.`);
}
function exportJSON(){
  const json=JSON.stringify(cfg,null,2);
  try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([json],{type:'application/json'}));a.download='dreamland-virtual-office.json';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500);}catch(e){}
  openModal('Export JSON',`<p class="note">A download of <b>dreamland-virtual-office.json</b> started. If your browser blocked it (some embedded previews do), copy the text below and save it.</p><textarea id="expText" style="width:100%;min-height:300px;background:#0B1326;color:var(--text);border:1px solid var(--line2);border-radius:9px;font-family:var(--mono);font-size:13px;padding:10px" readonly aria-label="Office JSON">${esc(json)}</textarea>`,
   `<button type="button" class="btn gold" id="expCopy">Copy to clipboard</button><button type="button" class="btn ghost" data-close-modal>Close</button>`);
  $('#expCopy').onclick=async()=>{const ta=$('#expText');ta.select();try{await navigator.clipboard.writeText(ta.value);toast('Copied');}catch(e){document.execCommand&&document.execCommand('copy');toast('Copied');}};
}
function importJSON(){
  openModal('Import JSON',`<p class="note">Choose a file you exported, or paste its JSON. This replaces the current office on this device.</p><p><input type="file" id="impFile" accept="application/json,.json" aria-label="JSON file"></p><textarea id="impText" style="width:100%;min-height:220px;background:#0B1326;color:var(--text);border:1px solid var(--line2);border-radius:9px;font-family:var(--mono);font-size:13px;padding:10px" placeholder="{ &quot;departments&quot;: [...], &quot;bots&quot;: [...] }" aria-label="Paste JSON"></textarea><div class="err" id="impErr" role="alert"></div>`,
   `<button type="button" class="btn gold" id="impGo">Import</button><button type="button" class="btn ghost" data-close-modal>Cancel</button>`);
  $('#impFile').onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{$('#impText').value=r.result;};r.readAsText(f);};
  $('#impGo').onclick=()=>{try{const p=JSON.parse($('#impText').value);if(!p||!Array.isArray(p.departments)||!Array.isArray(p.bots))throw new Error('The JSON needs "departments" and "bots" lists.');cfg=normalize(p.version?migrate(p):p);persist();closeModal();closeDrawer();buildFloor();renderAway();toast('Office imported');}catch(e){$('#impErr').textContent='Could not import: '+e.message;}};
}
function apiHelp(){
  openModal('Connect real data',`<p>The floor is <b>simulated</b> from a seeded schedule. To show real activity later, call the hook below from your own script (for example one that polls your bots and runs on this page):</p>
  <pre style="background:#0B1326;border:1px solid var(--line2);border-radius:10px;padding:12px;font-family:var(--mono);font-size:13px;white-space:pre-wrap">officeAPI.setStatus('ted', 'working', 'Reviewing the weekly commercial report', { minutes: 30 });
officeAPI.log('ted', 'Published the weekly commercial report');
officeAPI.clearStatus('ted');
officeAPI.snapshot();          // statuses of every bot right now
officeAPI.getConfig();         // the current CONFIG (same as Export)
officeAPI.report({ from:'content', type:'progress', title:'Weekly cut is in', body:'...' });
officeAPI.chainOf('content');  // reporting line up to Jamel
officeAPI.mailbox();           // items that have reached Executive HQ</pre>
  <p class="note">Statuses: working, meeting, handoff, break, idle, offline. Overrides stay in memory on this device only and show a green LIVE badge on the avatar. officeAPI.report routes a live memo up the same chain of command; pass { immediate:true } as a second argument to skip hop delays (useful in tests).</p>`,`<button type="button" class="btn ghost" data-close-modal>Close</button>`);
}
let toastT;function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('show'),3200);}

/* =====================================================================
   PUBLIC HOOK — wire real data in later
   ===================================================================== */
window.officeAPI={
  /** Override a bot's status. status: working|meeting|handoff|break|idle|offline. opts.minutes (default 30) */
  setStatus(botId,status,task,opts){const b=IX.byId.get(botId);if(!b)throw new Error('Unknown bot: '+botId);const type=API_STATUS[String(status).toLowerCase()];if(!type)throw new Error('Unknown status: '+status);
    const m=(opts&&opts.minutes)||30;const now=simNow();overrides.set(botId,{type,task:task||'',from:now,until:m>0?now+m*60000:0});
    liveEvents.push({t:now,kind:'live',bot:botId,text:(task||STATUS[type].label),live:true});lastFeedBuild=0;return true;},
  clearStatus(botId){overrides.delete(botId);},
  log(botId,text){if(!IX.byId.get(botId))throw new Error('Unknown bot: '+botId);liveEvents.push({t:simNow(),kind:'live',bot:botId,text:String(text),live:true});lastFeedBuild=0;},
  snapshot(at){const t=at||simNow();return cfg.bots.map(b=>{const s=botState(b,t);return s?{id:b.id,name:b.name,status:(STATUS[s.type]||{}).label,task:s.a.task,live:!!s.live}:null;}).filter(Boolean);},
  activityAt(botId,at){const b=IX.byId.get(botId);return b?activity(b,Math.floor((at||simNow())/SLOT_MS)):null;},
  getConfig(){return clone(cfg);},
  setConfig(c){c=clone(c);cfg=normalize(c.version?migrate(c):c);persist();buildFloor();},
  addDepartment(d){const rec=Object.assign({color:'#5EC2FF',strategy:''},d);rec.id=rec.id||uniqueId(rec.name,cfg.departments);cfg.departments.push(rec);cfg=normalize(cfg);persist();buildFloor();return rec.id;},
  addBot(b){const rec=clone(b);rec.id=rec.id||uniqueId(rec.name,cfg.bots);cfg.bots.push(rec);cfg=normalize(cfg);persist();buildFloor();return rec.id;},
  removeBot(id){cfg.bots=cfg.bots.filter(x=>x.id!==id);cfg=normalize(cfg);persist();buildFloor();}
};

/* =====================================================================
   WIRING
   ===================================================================== */
document.addEventListener('click',e=>{
  const q=s=>e.target.closest(s);let el;
  if((el=q('[data-speed]')))return setSpeed(el.dataset.speed);
  if((el=q('[data-close-modal]')))return closeModal();
  if((el=q('[data-hire]'))){e.stopPropagation();closeMenu();return botForm(null,{dept:el.dataset.hire,head:!!el.dataset.head});}
  if((el=q('[data-open-bot]'))){if(typeof closeMail==='function'){closeMail();closeOrg();}return openDrawer('bot',el.dataset.openBot,el);}
  if((el=q('[data-open-room]')))return openDrawer('dept',el.dataset.openRoom,el);
  if((el=q('[data-edit-bot]'))){const b=IX.byId.get(el.dataset.editBot);return botForm(b);}
  if((el=q('[data-remove-bot]')))return removeBot(el.dataset.removeBot);
  if((el=q('[data-edit-dept]')))return deptForm(IX.dept.get(el.dataset.editDept));
  if((el=q('.av')))return openDrawer('bot',el.dataset.bot,el);
  if((el=q('[data-room]')))return openDrawer('dept',el.dataset.room,el);
  if((el=q('[data-filter]'))){feedFilter=el.dataset.filter;document.querySelectorAll('[data-filter]').forEach(c=>c.setAttribute('aria-pressed',String(c===el)));return renderFeed();}
  if((el=q('[data-act]'))){closeMenu();const a=el.dataset.act;
    if(a==='export')exportJSON();else if(a==='import')importJSON();else if(a==='api')apiHelp();
    else if(a==='bubbles'){ui.bubbles=ui.bubbles==='smart'?'all':ui.bubbles==='all'?'hover':'smart';saveUI();$('#bubbleMode').textContent={smart:'Smart',all:'Always',hover:'On hover'}[ui.bubbles];}
    else if(a==='reset'){if(confirm('Reset the office to the default roster? Your edits on this device will be cleared.')){store.del(STORE_KEY);cfg=normalize(clone(CONFIG));overrides.clear();closeDrawer();buildFloor();toast('Office reset to default');}}
    return;}
  if(!q('.menu'))closeMenu();
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){if($('#mailview')&&$('#mailview').classList.contains('open'))return;if($('#orgview')&&$('#orgview').classList.contains('open'))return;if($('#modal').classList.contains('open'))return closeModal();if(drawer.kind)return closeDrawer();closeMenu();}
  if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('.room[data-room]')){e.preventDefault();openDrawer('dept',e.target.dataset.room,e.target);}
  if(e.key==='Tab'&&($('#modal').classList.contains('open')||drawer.kind)){
    const box=$('#modal').classList.contains('open')?$('#modal'):$('#drawer');const f=[...box.querySelectorAll('button,input,select,textarea,a[href]')].filter(x=>!x.disabled&&x.offsetParent!==null);
    if(!f.length)return;const first=f[0],last=f[f.length-1];
    if(!box.contains(document.activeElement)){e.preventDefault();first.focus();}
    else if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
  }
});
function closeMenu(){$('#dataMenu').classList.remove('open');$('#btnData').setAttribute('aria-expanded','false');}
$('#btnData').onclick=e=>{e.stopPropagation();const m=$('#dataMenu');const o=!m.classList.contains('open');m.classList.toggle('open',o);$('#btnData').setAttribute('aria-expanded',String(o));if(o)m.querySelector('button').focus();};
$('#btnAddDept').onclick=()=>deptForm(null);
$('#btnHire').onclick=()=>botForm(null);
$('#drawerClose').onclick=closeDrawer;$('#modalClose').onclick=closeModal;
$('#scrim').onclick=()=>{if($('#modal').classList.contains('open'))closeModal();else closeDrawer();};
$('#zoomIn').onclick=()=>{zoom=Math.min(1.6,+(zoom+.15).toFixed(2));applyZoom();};
$('#zoomOut').onclick=()=>{zoom=Math.max(.4,+(zoom-.15).toFixed(2));applyZoom();};
$('#zoomFit').onclick=()=>{zoom=1;const c=colsFor();if(c!==lastCols)buildFloor();const w=wrapEl.clientWidth-8;zoom=Math.min(1,w/LAYOUT.width);applyZoom();};
let rzT;window.addEventListener('resize',()=>{clearTimeout(rzT);rzT=setTimeout(()=>{if(colsFor()!==lastCols)buildFloor();},150);});
document.addEventListener('visibilitychange',()=>{if(document.hidden)store.set(SEEN_KEY,String(Date.now()));else{renderAway();lastFeedBuild=0;}});
window.addEventListener('pagehide',()=>store.set(SEEN_KEY,String(Date.now())));
