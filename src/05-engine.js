/* =====================================================================
   STATE & PERSISTENCE
   ===================================================================== */
const STORE_KEY='dreamland-virtual-office:v2', SEEN_KEY='dreamland-virtual-office:lastSeen', UI_KEY='dreamland-virtual-office:ui';
const MAIL_KEY='dreamland-virtual-office:mail', LIVE_MAIL_KEY='dreamland-virtual-office:liveMail'; // legacy (v6) keys, migrated into cfg.mailbox
const SLOT_MS=5*60*1000;               // one schedule block = 5 minutes of real time
const SPEED=62;                        // walking speed, floor px per simulated second
let storageOK=(()=>{try{const k='__dvo_test';localStorage.setItem(k,'1');localStorage.removeItem(k);return true;}catch(e){return false;}})();
const store={
  get(k){if(!storageOK)return null;try{return localStorage.getItem(k);}catch(e){return null;}},
  set(k,v){if(!storageOK)return false;try{localStorage.setItem(k,v);return true;}catch(e){return false;}},
  del(k){if(!storageOK)return;try{localStorage.removeItem(k);}catch(e){}}
};
const clone=o=>JSON.parse(JSON.stringify(o));
const LOOK_DEFAULT={skinTone:'#A0643F',hairStyle:'fade',hairColor:'#1A1410',hairExtras:[],streakColor:'',outfit:'tee',top:'#3B4A6B',inner:'#F4F1EA',tie:'',pants:'#2E3240',shoes:'#16161B',accent:'#7AA2FF',glasses:'',headset:'',pencil:false,rolledSleeves:false,monitors:1,screen:'code'};
function isChatLink(v){return /^(https?:\/\/|grokbot:\/\/)/i.test(String(v||'').trim());}
function slug(s){return String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40)||'item';}
function uniqueId(base,list){let id=slug(base),i=2;const ids=new Set(list.map(x=>x.id));while(ids.has(id)){id=slug(base)+'-'+i++;}return id;}
function normMailbox(m){
  m=(m&&typeof m==='object')?m:{};const o={v:7};
  ['read','archived','flagged','resolved'].forEach(k=>{o[k]=(m[k]&&typeof m[k]==='object'&&!Array.isArray(m[k]))?m[k]:{};});
  o.thread=(m.thread&&typeof m.thread==='object'&&!Array.isArray(m.thread))?m.thread:{};
  Object.keys(o.thread).forEach(k=>{if(!Array.isArray(o.thread[k]))delete o.thread[k];});
  o.live=Array.isArray(m.live)?m.live:[];
  return o;
}
function normalize(c){
  c.settings=Object.assign({},CONFIG.settings,c.settings||{});
  c.studio=Object.assign({},CONFIG.studio,c.studio||{});
  if(!Array.isArray(c.projects)||!c.projects.length) c.projects=clone(CONFIG.projects);
  c.departments=(c.departments||[]).filter(d=>d&&d.id);
  if(!c.departments.some(d=>d.id==='exec')) c.departments.unshift(clone(CONFIG.departments[0]));
  c.departments.forEach(d=>{d.name=d.name||d.id;d.color=d.color||'#7AA2FF';d.headTitle=d.headTitle||('Head of '+d.name);d.strategy=d.strategy||'';if(d.placeholder)d.placeholder=true;});
  const deptIds=new Set(c.departments.map(d=>d.id));
  const fallback=(c.departments.find(d=>d.id!=='exec')||c.departments[0]).id;
  c.bots=(c.bots||[]).filter(b=>b&&b.id);
  c.bots.forEach(b=>{
    b.name=b.name||b.id; b.role=b.role||'Bot'; if(!deptIds.has(b.department)) b.department=fallback;
    b.look=Object.assign({},LOOK_DEFAULT,b.look||{}); if(!Array.isArray(b.look.hairExtras)) b.look.hairExtras=[];
    b.props=Array.isArray(b.props)?b.props.filter(p=>p&&p.type):[];
    b.gestures=Array.isArray(b.gestures)?b.gestures:[]; b.tasks=Array.isArray(b.tasks)?b.tasks.filter(Boolean):[];
    b.deliverables=Array.isArray(b.deliverables)?b.deliverables.filter(Boolean):[];
    if(b.privateDesk) b.privateDesk=true;
    if(!b.privateDesk){
      if(!b.tasks.length&&!b.human) b.tasks=['Working on {project}','Reviewing notes for {project}'];
      if(!b.deliverables.length&&!b.human) b.deliverables=['an update on {project}'];
      b.catchphrase=b.catchphrase||'On it.';
    } else {
      b.tasks=[]; b.deliverables=[]; b.catchphrase='';
    }
    b.personality=b.personality||'precise';
    b.employeeNo=b.employeeNo||''; b.chatUrl=b.chatUrl||''; b.reportsTo=b.reportsTo||'';
    if(b.checkIns) b.checkIns=true; if(b.deskOrder!=null) b.deskOrder=+b.deskOrder; if(b.lookPlaceholder) b.lookPlaceholder=true; if(b.bio) b.bio=String(b.bio); if(b.teammateId) b.teammateId=String(b.teammateId);
  });
  const botIds=new Set(c.bots.map(b=>b.id));
  c.mailbox=normMailbox(c.mailbox);
  c.bots.forEach(b=>{if(b.reportsTo&&!botIds.has(b.reportsTo)) b.reportsTo='';});
  c.departments.forEach(d=>{if(d.headBotId&&!botIds.has(d.headBotId)) delete d.headBotId;});
  return c;
}
function migrate(c){
  const ver=c.version||0;
  if(ver<3){
    const ids=new Set((c.bots||[]).map(b=>b.id));
    CONFIG.bots.forEach(b=>{if(!ids.has(b.id)) c.bots.push(clone(b));});
    c.version=3;
  }
  if((c.version||0)<4){
    if(!c.departments.some(d=>d.id==='ventures')){
      const rec=clone(CONFIG.departments.find(d=>d.id==='ventures'));
      const i=c.departments.findIndex(d=>d.id==='exec');
      if(i>=0) c.departments.splice(i+1,0,rec); else c.departments.push(rec);
    }
    const ids=new Set((c.bots||[]).map(b=>b.id));
    CONFIG.bots.forEach(b=>{if(!ids.has(b.id)) c.bots.push(clone(b));});
    const patches={
      genjitsu:{from:{employeeNo:'',role:'GENJITSU IP & Brand Manager',reportsTo:'architect'},to:{employeeNo:'010',role:'Genjitsu Manager',reportsTo:'architect'}},
      djscribbles:{from:{employeeNo:'',role:'Screenwriter',reportsTo:'architect'},to:{employeeNo:'011',role:'Ghostwriter and Screenwriter',reportsTo:'architect'}},
      ben:{from:{employeeNo:'',role:'Asset Manager',reportsTo:'jamel'},to:{employeeNo:'012',role:'Asset and Catalogue Manager',reportsTo:'jamel'}},
      joe:{from:{department:'sales',reportsTo:'sales',role:'Car Dealer (side business)'},to:{department:'ventures',reportsTo:'jamel',role:'Car Dealer'}},
      trader:{from:{department:'finance',reportsTo:'jamel'},to:{department:'ventures',reportsTo:'jamel'}}
    };
    (c.bots||[]).forEach(b=>{
      const p=patches[b.id]; if(!p) return;
      Object.keys(p.to).forEach(k=>{
        const cur=b[k]==null?'':b[k], prev=p.from[k]==null?'':p.from[k];
        if(cur===prev || (k==='employeeNo' && !String(cur))) b[k]=p.to[k];
      });
    });
    c.version=4;
  }
  if((c.version||0)<5){
    function addDept(id){if(!c.departments.some(d=>d.id===id)){const rec=clone(CONFIG.departments.find(d=>d.id===id));if(!rec)return;const after=id==='studio'?'product':'exec';const i=c.departments.findIndex(d=>d.id===after);if(i>=0)c.departments.splice(i+1,0,rec);else c.departments.push(rec);}}
    addDept('studio');
    c.departments.forEach(d=>{if(d.id==='legal'&&(d.name==='Legal & Compliance'||!d.name)){d.name='Legal & Rights';d.headTitle='Legal & Rights Director';}if(d.id==='finance'&&(d.name==='Finance'||d.name==='Finance ')){d.name='Finance & Budget';d.headTitle='Finance & Budget Director';}});
    const ids=new Set((c.bots||[]).map(b=>b.id));
    CONFIG.bots.forEach(b=>{if(!ids.has(b.id)) c.bots.push(clone(b));});
    const patches={
      creator:{from:{department:'product',reportsTo:'jamel',employeeNo:''},to:{department:'studio',reportsTo:'proddir',employeeNo:'017'}},
      pageorg:{from:{role:'Web Pages & Design',reportsTo:'ted',employeeNo:''},to:{role:'Web & Digital Platforms Lead',reportsTo:'pubdir',employeeNo:'018'}},
      analyst:{from:{department:'operations'},to:{department:'marketing'}},
      joe:{from:{role:'Car Dealer',department:'ventures',reportsTo:'jamel'},to:{role:'Car Dealer (Auto Investment Researcher)',department:'ventures',reportsTo:'jamel'}},
      trader:{from:{role:'Day Trader (paper account)',department:'ventures'},to:{role:'Paper Trading Operator',department:'ventures'}}
    };
    (c.bots||[]).forEach(b=>{const p=patches[b.id]; if(!p) return;
      Object.keys(p.to).forEach(k=>{const cur=b[k]==null?'':b[k], prev=p.from[k]==null?'':p.from[k];
        if(cur===prev || (k==='employeeNo' && !String(cur))) b[k]=p.to[k];});});
    c.version=5;
  }
  if((c.version||0)<6){
    const ids=new Set((c.bots||[]).map(b=>b.id));
    CONFIG.bots.forEach(b=>{if(!ids.has(b.id)) c.bots.push(clone(b));});
    c.version=6;
  }
  if((c.version||0)<7){
    // real teammate ids (only fill blanks), then move the v6 local mailbox keys into cfg.mailbox
    const byId=new Map((c.bots||[]).map(b=>[b.id,b]));
    CONFIG.bots.forEach(d=>{const b=byId.get(d.id);if(b&&!b.teammateId&&d.teammateId)b.teammateId=d.teammateId;});
    c.settings=Object.assign({},CONFIG.settings,c.settings||{});
    const mb=normMailbox(c.mailbox);
    let legacy={},live=[];
    try{legacy=JSON.parse(store.get(MAIL_KEY)||'{}')||{};}catch(e){legacy={};}
    try{live=JSON.parse(store.get(LIVE_MAIL_KEY)||'[]')||[];}catch(e){live=[];}
    ['read','archived','flagged'].forEach(k=>{if(legacy[k]&&typeof legacy[k]==='object')Object.assign(mb[k],legacy[k]);});
    if(legacy.notes&&typeof legacy.notes==='object'){
      Object.keys(legacy.notes).forEach(id=>{const txt=String(legacy.notes[id]||'').trim();if(!txt)return;
        const l=mb.thread[id]||(mb.thread[id]=[]);l.push({id:'e|'+id+'|legacy',action:'note',text:txt,at:Date.now(),to:'',re:'',reId:id,delivery:'local'});});
    }
    if(Array.isArray(live)&&!mb.live.length)mb.live=live;
    c.mailbox=mb;
    c.version=7;
  }
  if((c.version||0)<8){
    c.settings=Object.assign({},CONFIG.settings,c.settings||{});
    if(+c.settings.realMailEveryMs===120000) c.settings.realMailEveryMs=300000;
    if(!c.settings.githubEveryMs) c.settings.githubEveryMs=300000;
    if(!c.settings.reportLabel) c.settings.reportLabel='office-report';
    c.version=8;
  }
  if((c.version||0)<9){
    c.version=9;
  }
  if((c.version||0)<9.3){
    const ids=new Set((c.bots||[]).map(b=>b.id));
    CONFIG.bots.forEach(b=>{if(!ids.has(b.id)) c.bots.push(clone(b));});
    c.version=9.3;
  }
  if((c.version||0)<9.4){
    // Drop saved state for seeded/synthetic mailbox items (ids m|…) so existing
    // offices no longer show generated Problem/Blocker (or other seeded) memos.
    const mb=normMailbox(c.mailbox);
    const seeded=id=>typeof id==='string' && id.startsWith('m|');
    ['read','archived','flagged','resolved'].forEach(k=>{
      Object.keys(mb[k]||{}).forEach(id=>{if(seeded(id)) delete mb[k][id];});
    });
    Object.keys(mb.thread||{}).forEach(id=>{if(seeded(id)) delete mb.thread[id];});
    mb.live=(mb.live||[]).filter(m=>m && !seeded(m.id) && !m.simulated);
    c.mailbox=mb;
    c.version=9.4;
  }
  if((c.version||0)<9.5){
    if(!c.departments.some(d=>d.id==='rnd')){
      const rec=clone(CONFIG.departments.find(d=>d.id==='rnd'));
      if(rec){
        const i=c.departments.findIndex(d=>d.id==='legal');
        if(i>=0) c.departments.splice(i+1,0,rec); else c.departments.push(rec);
      }
    }
    const ids=new Set((c.bots||[]).map(b=>b.id));
    CONFIG.bots.forEach(b=>{if(!ids.has(b.id)) c.bots.push(clone(b));});
    c.version=9.5;
  }
  if((c.version||0)<9.6){
    const ids=new Set((c.bots||[]).map(b=>b.id));
    CONFIG.bots.forEach(b=>{
      if(ids.has(b.id)) return;
      if(b.id==='tradingintel'){
        let idx=-1;
        for(const id of ['strategylab','traderscout','trader']){
          idx=c.bots.findIndex(x=>x.id===id);
          if(idx>=0) break;
        }
        if(idx>=0) c.bots.splice(idx+1,0,clone(b));
        else c.bots.push(clone(b));
      } else {
        c.bots.push(clone(b));
      }
      ids.add(b.id);
    });
    c.version=9.6;
  }
  if((c.version||0)<9.7){
    const ids=new Set((c.bots||[]).map(b=>b.id));
    const anchors={
      chartcoach:['tradingintel','strategylab','traderscout','trader'],
      clippergrok:['chartcoach','tradingintel','strategylab'],
      sidehustlegrok:['clippergrok','chartcoach','tradingintel'],
      socialmedia:['content','audience']
    };
    CONFIG.bots.forEach(b=>{
      if(ids.has(b.id)) return;
      const prefs=anchors[b.id];
      if(prefs){
        let idx=-1;
        for(const id of prefs){
          idx=c.bots.findIndex(x=>x.id===id);
          if(idx>=0) break;
        }
        if(idx>=0) c.bots.splice(idx+1,0,clone(b));
        else c.bots.push(clone(b));
      } else {
        c.bots.push(clone(b));
      }
      ids.add(b.id);
    });
    c.version=9.7;
  }
  return c;
}
function loadConfig(){
  const s=store.get(STORE_KEY);
  if(s){
    try{
      const p=JSON.parse(s);
      if(p&&Array.isArray(p.departments)&&Array.isArray(p.bots)){
        const prev=p.version||0;
        const c=normalize(migrate(p));
        if((c.version||0)>prev) c._migrated=true;
        return c;
      }
    }catch(e){}
  }
  return normalize(clone(CONFIG));
}
let cfg=loadConfig();
function persist(){if(!store.set(STORE_KEY,JSON.stringify(cfg))&&!persist.warned){persist.warned=true;toast('This page can\u2019t save to browser storage here. Use Data ▸ Export JSON to keep your edits.');}}
if(cfg._migrated){delete cfg._migrated;persist();}

/* =====================================================================
   DETERMINISTIC SCHEDULE — pure functions of (config, time)
   ===================================================================== */
function hash32(str){let h=2166136261>>>0;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619);}h^=h>>>16;h=Math.imul(h,2246822507);h^=h>>>13;h=Math.imul(h,3266489909);h^=h>>>16;return h>>>0;}
function rnd(){return hash32(cfg.settings.seed+'|'+Array.prototype.join.call(arguments,'|'))/4294967296;}
const TZ='America/Los_Angeles';
const laFmt=new Intl.DateTimeFormat('en-US',{timeZone:TZ,weekday:'short',hour:'numeric',minute:'numeric',hourCycle:'h23'});
const laCache=new Map();
function laParts(t){const key=Math.floor(t/60000);let v=laCache.get(key);if(v)return v;const p={};for(const x of laFmt.formatToParts(new Date(key*60000)))p[x.type]=x.value;v={h:(+p.hour)%24,m:+p.minute,dow:p.weekday};v.weekend=(v.dow==='Sat'||v.dow==='Sun');if(laCache.size>8000)laCache.clear();laCache.set(key,v);return v;}
const fmtTime=new Intl.DateTimeFormat('en-US',{timeZone:TZ,hour:'numeric',minute:'2-digit'});
const fmtClock=new Intl.DateTimeFormat('en-US',{timeZone:TZ,hour:'numeric',minute:'2-digit',second:'2-digit'});
const fmtDate=new Intl.DateTimeFormat('en-US',{timeZone:TZ,weekday:'short',month:'short',day:'numeric'});

const IX={};const actCache=new Map();
function rebuildIndex(){
  IX.byId=new Map(cfg.bots.map(b=>[b.id,b]));
  IX.dept=new Map(cfg.departments.map(d=>[d.id,d]));
  IX.sim=cfg.bots.filter(b=>!b.human&&b.active!==false);
  IX.sync={};
  cfg.departments.forEach((d,i)=>{IX.sync[d.id]={off:(i*10)%24,members:IX.sim.filter(b=>b.department===d.id||d.headBotId===b.id).map(b=>b.id)};});
  const leaders=IX.sim.filter(b=>b.isHead||b.department==='exec'||cfg.departments.some(d=>d.headBotId===b.id));
  IX.leaders=leaders.map(b=>b.id); IX.leaderSet=new Set(IX.leaders);
  IX.partners={};
  cfg.bots.forEach(b=>{
    const arr=[],seen=new Set([b.id]);
    const up=b.reportsTo&&IX.byId.get(b.reportsTo); if(up){arr.push({id:up.id,w:3,rel:'up'});seen.add(up.id);}
    cfg.bots.forEach(x=>{if(x.reportsTo===b.id&&!x.human&&!seen.has(x.id)){arr.push({id:x.id,w:2,rel:'down'});seen.add(x.id);}});
    cfg.bots.forEach(x=>{if(x.department===b.department&&!x.human&&!seen.has(x.id)){arr.push({id:x.id,w:1,rel:'peer'});seen.add(x.id);}});
    IX.partners[b.id]=arr;
  });
  IX.checkIns={};
  cfg.bots.forEach(b=>{
    if(!b.checkIns) return;
    const list=[];
    cfg.bots.forEach(x=>{
      if(x.id===b.id) return;
      const w=x.id==='jamel'?4:x.department===b.department?1:3;
      list.push({id:x.id,w});
    });
    IX.checkIns[b.id]=list;
  });
  actCache.clear(); pathCache.clear();
}
function pickW(list,r){const tot=list.reduce((s,x)=>s+x[1],0);let v=r*tot;for(const x of list){if((v-=x[1])<0)return x[0];}return list[list.length-1][0];}
function fill(tpl,b,k,salt){
  const P=cfg.projects, D=cfg.departments.filter(d=>d.id!=='exec'), C=cfg.bots.filter(x=>x.id!==b.id);
  return String(tpl)
    .replace(/\{project\}/g,()=>P[Math.floor(rnd(b.id,k,'proj',salt||'')*P.length)]||'the next release')
    .replace(/\{department\}/g,()=>(D[Math.floor(rnd(b.id,k,'dept',salt||'')*D.length)]||{}).name||'the team')
    .replace(/\{colleague\}/g,()=>(C[Math.floor(rnd(b.id,k,'col',salt||'')*C.length)]||{}).name||'a colleague');
}

/* activity(bot, slotIndex) → what the bot does during that 5-minute block */
function activity(b,k){const key=b.id+'|'+k;let a=actCache.get(key);if(!a){a=computeActivity(b,k);if(actCache.size>40000)actCache.clear();actCache.set(key,a);}return a;}
function computeActivity(b,k){
  const la=laParts(k*SLOT_MS);
  if(b.human) return {type:'human',task:b.role};
  if(b.active===false) return {type:'offline',task:'Paused (inactive)'};
  if(!la.weekend&&la.h===9&&la.m<15&&IX.leaderSet.has(b.id)){
    return {type:'meeting',meetingId:'huddle',label:'Leadership huddle',seat:IX.leaders.indexOf(b.id),size:IX.leaders.length,task:'Leadership huddle with the department heads'};
  }
  if(!la.weekend&&la.h>=8&&la.h<18){
    for(const d of cfg.departments){const s=IX.sync[d.id];if(!s||s.members.length<2||!s.members.includes(b.id))continue;const m=((k%24)+24)%24;
      if(m===s.off||m===s.off+1) return {type:'meeting',meetingId:'sync-'+d.id,label:d.name+' sync',seat:s.members.indexOf(b.id)+((cfg.departments.indexOf(d)*3)%5),size:s.members.length,task:d.name+' team sync in the Meeting Room'};}
  }
  const night=la.h<6||la.h>=23, r=rnd(b.id,k,'off');
  if(night&&r<0.72) return {type:'offline',task:'Offline: overnight recharge'};
  if(la.weekend&&r<0.3) return {type:'offline',task:'Offline: weekend'};
  const parts=IX.partners[b.id]||[];
  const cin=IX.checkIns[b.id]||[];
  const type=pickW(b.checkIns
    ?[['work',30],['think',8],['checkin',cin.length?28:0],['handoff',parts.length?10:0],['coffee',8],['break',6],['idle',4]]
    :[['work',52],['think',12],['handoff',parts.length?14:0],['coffee',8],['break',5],['idle',4]],rnd(b.id,k,'act'));
  const tasks=b.tasks.length?b.tasks:(b.privateDesk?['At the desk']:['Working on {project}']);
  const task=fill(tasks[Math.floor(rnd(b.id,k,'task')*tasks.length)],b,k);
  if(type==='checkin'&&cin.length){
    const tgt=pickW(cin.map(x=>[x,x.w]),rnd(b.id,k,'cin')); const pb=IX.byId.get(tgt.id); const d=IX.dept.get(pb.department);
    const rundown=tasks.filter(t=>/Jamel|rundown/i.test(t));
    const visits=tasks.filter(t=>!/Jamel|rundown/i.test(t));
    const pool=pb.id==='jamel'&&rundown.length?rundown:(visits.length?visits:tasks);
    let tpl=pool[Math.floor(rnd(b.id,k,'cint')*pool.length)];
    const text=String(tpl).replace(/\{department\}/g,d?d.name:'the team').replace(/\{colleague\}/g,pb.name).replace(/\{project\}/g,()=> (cfg.projects[Math.floor(rnd(b.id,k,'proj','cin')*cfg.projects.length)]||'the next release'));
    return {type:'checkin',partnerId:pb.id,rel:'checkin',task:text,feed:text.charAt(0).toLowerCase()+text.slice(1)};
  }
  if(type==='handoff'){
    const p=pickW(parts.map(x=>[x,x.w]),rnd(b.id,k,'partner')); const pb=IX.byId.get(p.id);
    const dl=b.deliverables.length?b.deliverables:(b.privateDesk?['a note']:['an update']);
    const deliv=fill(dl[Math.floor(rnd(b.id,k,'deliv')*dl.length)],b,k);
    const verb=p.rel==='up'?'brought':p.rel==='down'?'handed':'synced on';
    const text=p.rel==='peer'?`synced with ${pb.name} on ${deliv}`:`${verb} ${deliv} to ${pb.name}`;
    return {type:'handoff',partnerId:p.id,rel:p.rel,deliverable:deliv,task:(p.rel==='up'?'Bringing ':p.rel==='down'?'Handing ':'Syncing on ')+deliv+(p.rel==='peer'?' with ':' to ')+pb.name,feed:text};
  }
  if(type==='coffee') return {type:'coffee',spot:Math.floor(rnd(b.id,k,'spot')*3),task:'Grabbing a coffee in the Lounge'};
  if(type==='break') return {type:'break',spot:Math.floor(rnd(b.id,k,'spot')*3),task:'Short break on the Lounge couch'};
  if(type==='idle') return {type:'idle',task:'Idle: waiting for the next task'};
  if(type==='think') return {type:'think',task:'Thinking through: '+task.charAt(0).toLowerCase()+task.slice(1)};
  return {type:'work',task};
}

/* Real-data hook: overrides set through window.officeAPI.setStatus win over the schedule */
const overrides=new Map(); const liveEvents=[];
const STATUS={
  work:{label:'Working',color:'var(--ok)',hex:'#3DD68C',active:true},
  think:{label:'Working',color:'var(--ok)',hex:'#3DD68C',active:true},
  meeting:{label:'In meeting',color:'var(--meet)',hex:'#7AA2FF',active:true},
  handoff:{label:'Handing off',color:'var(--hand)',hex:'#C79BFF',active:true},
  checkin:{label:'Checking in',color:'var(--gold)',hex:'#D4A72C',active:true},
  coffee:{label:'Break',color:'var(--warn)',hex:'#F5B83D'},
  break:{label:'Break',color:'var(--warn)',hex:'#F5B83D'},
  idle:{label:'Idle/Offline',color:'var(--idle)',hex:'#7F8BA6'},
  offline:{label:'Idle/Offline',color:'var(--idle)',hex:'#7F8BA6'},
  human:{label:'Founder',color:'var(--gold)',hex:'#D4A72C'}
};
const API_STATUS={working:'work',work:'work',meeting:'meeting','in meeting':'meeting',handoff:'handoff','handing off':'handoff','checking in':'checkin',checkin:'checkin',break:'break',idle:'idle',offline:'offline'};

/* =====================================================================
   LAYOUT — rooms in a grid that grows with departments; desks grow with bots
   ===================================================================== */
const G={W:300,GAP:48,SPINE:40,RIGHT:18,TOP:52,PITCH:132,DESK:100};
let LAYOUT=null, layoutVer=0; const pathCache=new Map();
function deptMembers(d){return cfg.bots.filter(b=>b.department===d.id);}
function computeLayout(cols){
  const tiles=[{id:'exec',kind:'exec',span:Math.min(2,cols),dept:IX.dept.get('exec')},{id:'meeting',kind:'meeting',span:1},{id:'lounge',kind:'lounge',span:1}];
  const rest=cfg.departments.filter(d=>d.id!=='exec');
  rest.filter(d=>d.id==='ventures').concat(rest.filter(d=>d.id!=='ventures')).forEach(d=>tiles.push({id:d.id,kind:'dept',span:1,dept:d}));
  const rows=[];let cur=[],used=0;
  tiles.forEach(t=>{if(used+t.span>cols){rows.push(cur);cur=[];used=0;}cur.push(t);used+=t.span;});
  if(cur.length)rows.push(cur);
  const seats={}, open=[]; let y=G.TOP;
  const byId={};
  rows.forEach((row,ri)=>{
    let x=G.SPINE;
    row.forEach(t=>{t.w=t.span*G.W+(t.span-1)*G.GAP;t.x=x;x+=t.w+G.GAP;t.y=y;t.row=ri;byId[t.id]=t;
      if(t.kind==='dept'){const d=t.dept,mem=deptMembers(d),head=mem.find(b=>b.isHead);const others=mem.filter(b=>b!==head);t.head=head;t.others=others;t.perRow=Math.max(1,Math.floor((t.w-8)/G.DESK));t.nDesks=Math.max(t.perRow,Math.ceil((others.length+1)/t.perRow)*t.perRow);t.deskRows=t.nDesks/t.perRow;t.minH=146+G.PITCH*t.deskRows+92;}
      else if(t.kind==='exec'){const rank=b=>b.human?0:(b.deskOrder!=null?b.deskOrder:10);const mem=deptMembers(t.dept).slice().sort((a,b)=>rank(a)-rank(b)||String(a.name).localeCompare(b.name));t.members=mem;t.perRow=Math.max(1,Math.floor((t.w-10)/G.DESK));t.deskRows=Math.max(1,Math.ceil(mem.length/t.perRow));t.boardH=t.span>1?94:92;t.minH=t.boardH+40+80+G.PITCH*(t.deskRows-1)+92;}
      else t.minH=300;});
    const rh=Math.max(...row.map(t=>t.minH));
    row.forEach(t=>{t.h=rh;t.bottom=y+rh;t.doorX=t.x+t.w/2;t.aisle=t.bottom-20;t.hallY=y+rh+G.GAP/2;});
    y+=rh+G.GAP;
  });
  // seats
  tiles.forEach(t=>{
    if(t.kind==='dept'){
      const hx=t.x+t.w/2, hTop=t.y+146;
      t.headSeat={deskX:hx,deskTop:hTop};
      if(t.head) seats[t.head.id]={x:hx,y:hTop+22,deskX:hx,deskTop:hTop,tile:t,side:1,head:true};
      const sx=t.x+(t.w-t.perRow*G.DESK)/2+G.DESK/2;
      t.desks=[];
      for(let i=0;i<t.nDesks;i++){const c=i%t.perRow,r=Math.floor(i/t.perRow);const dx=sx+c*G.DESK,dt=hTop+G.PITCH*(r+1);const b=t.others[i];
        const s={deskX:dx,deskTop:dt,x:dx,y:dt+22,tile:t,side:c<t.perRow-1?1:-1,bot:b};t.desks.push(s);if(b)seats[b.id]=s;}
    } else if(t.kind==='exec'){
      const top0=t.y+t.boardH+40+80; const sx=(n)=>t.x+(t.w-n*G.DESK)/2+G.DESK/2;
      t.desks=[];
      t.members.forEach((b,i)=>{const r=Math.floor(i/t.perRow),c=i%t.perRow;const n=Math.min(t.perRow,t.members.length-r*t.perRow);const dx=sx(n)+c*G.DESK,dt=top0+G.PITCH*r;
        const s={deskX:dx,deskTop:dt,x:dx,y:dt+22,tile:t,side:c<n-1?1:-1,bot:b,gold:!!b.human};t.desks.push(s);seats[b.id]=s;});
    } else if(t.kind==='meeting'){
      t.cx=t.x+t.w/2;t.cy=t.y+t.h/2+26;
    } else if(t.kind==='lounge'){
      t.coffee=[0,1,2].map(i=>({x:t.x+82+i*38,y:t.y+186}));
      t.couch=[0,1,2].map(i=>({x:t.x+t.w/2-46+i*46,y:t.bottom-56}));
    }
  });
  const width=G.SPINE+cols*G.W+(cols-1)*G.GAP+G.RIGHT;
  return {cols,tiles,rows,byId,seats,width,height:y,spineX:G.SPINE/2};
}
function meetingSeat(i){const t=LAYOUT.byId.meeting;const n=10;const ring=Math.floor(i/n);const a=(i%n)/n*Math.PI*2+Math.PI/10;return {x:t.cx+Math.cos(a)*(108+ring*20),y:t.cy+Math.sin(a)*(62+ring*16),tile:t};}
function destOf(a){
  if(!a)return null;
  if(a.type==='handoff'||a.type==='checkin'){const s=LAYOUT.seats[a.partnerId];if(!s)return null;return {x:s.deskX+s.side*50,y:s.y,tile:s.tile,desk:true,key:(a.type==='checkin'?'in':'h')+':'+a.partnerId,faceLeft:s.side>0};}
  if(a.type==='meeting'){const p=meetingSeat(a.seat);p.key='m:'+a.meetingId+':'+a.seat;p.faceLeft=p.x>LAYOUT.byId.meeting.cx;return p;}
  if(a.type==='coffee'){const t=LAYOUT.byId.lounge;const p=t.coffee[a.spot%3];return {x:p.x,y:p.y,tile:t,key:'c:'+a.spot,faceLeft:true};}
  if(a.type==='break'){const t=LAYOUT.byId.lounge;const p=t.couch[a.spot%3];return {x:p.x,y:p.y,tile:t,key:'b:'+a.spot};}
  return null;
}
function buildPath(home,dest){
  const A=home.tile,B=dest.tile,pts=[{x:home.x,y:home.y}];
  const sideX=home.deskX+home.side*50; pts.push({x:sideX,y:home.y});
  const qx=dest.x;
  if(A===B){pts.push({x:sideX,y:A.aisle});pts.push({x:qx,y:A.aisle});}
  else{
    pts.push({x:sideX,y:A.aisle},{x:A.doorX,y:A.aisle},{x:A.doorX,y:A.hallY});
    if(A.hallY===B.hallY) pts.push({x:B.doorX,y:B.hallY});
    else pts.push({x:LAYOUT.spineX,y:A.hallY},{x:LAYOUT.spineX,y:B.hallY},{x:B.doorX,y:B.hallY});
    pts.push({x:B.doorX,y:B.aisle},{x:qx,y:B.aisle});
  }
  pts.push({x:qx,y:dest.y});
  const segs=[];let len=0;
  for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i];const l=Math.hypot(b.x-a.x,b.y-a.y);if(l<.01)continue;segs.push({a,b,l,s:len});len+=l;}
  return {segs,len};
}
function pointAt(path,d){
  if(!path.segs.length) return {x:0,y:0,dx:0};
  for(const s of path.segs){if(d<=s.s+s.l){const f=(d-s.s)/s.l;return {x:s.a.x+(s.b.x-s.a.x)*f,y:s.a.y+(s.b.y-s.a.y)*f,dx:s.b.x-s.a.x};}}
  const s=path.segs[path.segs.length-1];return {x:s.b.x,y:s.b.y,dx:s.b.x-s.a.x};
}
/* botState(bot, t) — the single source of truth for what is on screen */
function botState(b,t){
  const home=LAYOUT&&LAYOUT.seats[b.id]; if(!home) return null;
  const k=Math.floor(t/SLOT_MS), ks=k*SLOT_MS;
  const ov=overrides.get(b.id);
  if(ov&&(!ov.until||t<ov.until)&&(!ov.from||t>=ov.from)){
    return {a:{type:ov.type,task:ov.task||STATUS[ov.type].label},x:home.x,y:home.y,seated:true,moving:false,flip:false,live:true,type:ov.type};
  }
  const rs=(typeof reactionState==='function')?reactionState(b,t):null;
  if(rs){
    return {a:{type:rs.type,task:rs.task},x:home.x,y:home.y,seated:true,moving:false,flip:false,reaction:rs.action,bubble:rs.bubble,type:rs.type};
  }
  const a=activity(b,k);
  let x=home.x,y=home.y,moving=false,flip=false,seated=true;
  const dest=destOf(a);
  if(dest){
    const pd=destOf(activity(b,k-1)), nd=destOf(activity(b,k+1));
    const sameP=pd&&pd.key===dest.key, sameN=nd&&nd.key===dest.key;
    const ck=layoutVer+'|'+b.id+'|'+dest.key; let path=pathCache.get(ck); if(!path){path=buildPath(home,dest);pathCache.set(ck,path);}
    const w=Math.max(1000,Math.min(path.len/SPEED*1000,SLOT_MS*0.3));
    const tO0=ks+rnd(b.id,k,'j')*20000, tO1=tO0+w, tB1=ks+SLOT_MS-6000, tB0=tB1-w;
    let d=0,dir=1;
    const out=()=>t<tO0?0:t<tO1?path.len*(t-tO0)/w:path.len;
    const back=()=>t<tB0?path.len:t<tB1?(dir=-1,path.len*(1-(t-tB0)/w)):0;
    if(sameP&&sameN) d=path.len; else if(sameP) d=back(); else if(sameN) d=out(); else d=t<tB0?out():back();
    if(d>0){const p=pointAt(path,d);x=p.x;y=p.y;seated=false;moving=d<path.len;flip=moving?(p.dx*dir<0):!!dest.faceLeft;}
  }
  return {a,x,y,seated,moving,flip,type:a.type};
}

/* =====================================================================
   EVENTS — the feed is regenerated from the same schedule
   ===================================================================== */
function eventsBetween(t0,t1){
  const out=[];const k0=Math.floor(t0/SLOT_MS),k1=Math.floor(t1/SLOT_MS);const seenMeet=new Set();
  for(let k=k0;k<=k1;k++){
    const ks=k*SLOT_MS;
    for(const b of IX.sim){
      const a=activity(b,k),p=activity(b,k-1);const t=ks+Math.floor(rnd(b.id,k,'j')*20000);
      if(t<t0||t>t1)continue;
      let ev=null;
      switch(a.type){
        case 'work': ev={kind:'work',text:a.task};break;
        case 'think': if(p.type!=='think') ev={kind:'work',text:a.task};break;
        case 'handoff': if(!(p.type==='handoff'&&p.partnerId===a.partnerId)) ev={kind:'handoff',text:a.feed,partner:a.partnerId};break;
        case 'checkin': if(!(p.type==='checkin'&&p.partnerId===a.partnerId)) ev={kind:'work',text:a.feed||a.task,partner:a.partnerId};break;
        case 'coffee': ev={kind:'break',text:'grabbed a coffee in the Lounge'};break;
        case 'break': ev={kind:'break',text:'took a short break on the Lounge couch'};break;
        case 'offline': if(p.type!=='offline') ev={kind:'status',text:a.task.replace(/^Offline: /,'went offline (')+(a.task.startsWith('Offline: ')?')':'')};break;
        case 'meeting':{
          if(p.type==='meeting'&&p.meetingId===a.meetingId) break;
          const mk=a.meetingId+'|'+k; if(seenMeet.has(mk)) break; seenMeet.add(mk);
          out.push({t:ks+5000,kind:'meeting',bot:null,text:`${a.label} started in the Meeting Room (${a.size} bots)`,k});break;}
      }
      if(!ev&&p.type==='offline'&&a.type!=='offline') ev={kind:'status',text:'came back online'};
      if(ev){ev.t=t;ev.bot=b.id;ev.k=k;out.push(ev);}
    }
  }
  liveEvents.forEach(e=>{if(e.t>=t0&&e.t<=t1)out.push(e);});
  if(typeof reactionEvents==='function') reactionEvents(t0,t1).forEach(e=>out.push(e));
  out.sort((a,b)=>b.t-a.t);
  return out;
}
