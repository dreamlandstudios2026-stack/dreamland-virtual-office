/* =====================================================================
   CHAIN OF COMMAND, MAILBOX, ORG CHART
   v9.4: the mailbox no longer generates seeded/simulated Problem, Blocker,
   Approval, Report or Progress items. It shows only real sources (GitHub
   office-report / office-instruction issues, optional data/real-mail.json)
   and items created by a user action or officeAPI.report. Seeded memo
   helpers remain so findMsg/migrations stay well-defined (they return none).
   Read/archive/flag state, replies, decisions and assignments persist in
   cfg.mailbox (localStorage + Export/Import).
   ===================================================================== */
const MEMO_EVERY=6; // one chance every 6 schedule slots (30 minutes)
const MTYPE={
  report:{label:'Report',cls:'report',fast:false},
  progress:{label:'Progress',cls:'progress',fast:false},
  problem:{label:'Problem',cls:'problem',fast:true},
  approval:{label:'Approval needed',cls:'approval',fast:true}
};
const MEMO_TPL={
  report:[
    {title:'Report: {project}', body:'A written report on {project} is ready for the chain of command. The key finding is summarized below for the next person up the line.\n\n{detail}\n\nThis item is simulated from the seeded schedule unless a live officeAPI.report created it.'},
    {title:'Weekly note from {role}', body:'{name} filed a status report covering {project}.\n\n{detail}\n\nPlease review and forward or approve as needed.'}
  ],
  progress:[
    {title:'Progress on {project}', body:'{name} recorded a progress update on {project}.\n\n{detail}\n\nWork continues in {department}. This is a simulated progress memo.'},
    {title:'Update: {project} is moving', body:'A milestone on {project} was ticked off.\n\n{detail}\n\nForwarded up the reporting line for visibility.'}
  ],
  problem:[
    {title:'Blocker on {project}', body:'A problem has been flagged on {project} and is being escalated faster than a routine report.\n\n{detail}\n\nThis needs a decision or unblock from further up the chain.'},
    {title:'Problem: work stalled on {project}', body:'{name} reported a stall in {department} on {project}.\n\n{detail}\n\nFlagged for the department head and Executive HQ.'}
  ],
  approval:[
    {title:'Approval needed: {project}', body:'{name} is asking for approval before the next step on {project}.\n\n{detail}\n\nNothing ships, spends, or publishes until this is signed off.'},
    {title:'Sign-off requested on {project}', body:'A decision is required on {project}.\n\n{detail}\n\nRouted to Executive HQ for review.'}
  ]
};
const MEMO_DETAIL=[
  'The current draft is ready for a review pass, with open questions listed at the bottom.',
  'Capacity is tight this week; a later slot may be safer than rushing the handoff.',
  'Sources are attached in the working file. Estimates are labeled where the number is not yet actual.',
  'Legal clearance is still outstanding on one asset used in this item.',
  'The next deliverable can ship once this note is acknowledged up the line.',
  'A conflicting instruction was spotted between two briefs; a single source of truth is needed.',
  'Customer-facing copy is drafted and waiting on brand and rights review.'
];

function chainOf(botId){
  const hops=[], seen=new Set();
  let id=botId;
  while(id && !seen.has(id)){seen.add(id);const b=IX.byId.get(id);if(!b)break;hops.push(b);id=b.reportsTo;}
  return hops;
}
function whoLabel(b){if(!b)return '—';return b.employeeNo?`${b.name} ${b.employeeNo}`:b.name;}
function trailText(hops){return hops.map(h=>whoLabel(IX.byId.get(h.id)||{name:h.name||h.id})).join(' → ');}

function hopDelayMs(type,fromId,i,k){
  const fast=!!(MTYPE[type]||{}).fast;
  const base=fast?3:14, span=fast?6:16;
  return (base+Math.floor(rnd(fromId,k,'hop',i)*span))*60000;
}
function fillMemo(tpl,b,k){
  const d=IX.dept.get(b.department);
  return String(tpl)
    .replace(/\{name\}/g,b.name)
    .replace(/\{role\}/g,b.role)
    .replace(/\{department\}/g,d?d.name:'the studio')
    .replace(/\{project\}/g,()=> (cfg.projects[Math.floor(rnd(b.id,k,'mproj')*cfg.projects.length)]||'the next release'))
    .replace(/\{detail\}/g,()=> MEMO_DETAIL[Math.floor(rnd(b.id,k,'mdet')*MEMO_DETAIL.length)]);
}
function buildHops(fromId, created, type, k){
  const people=chainOf(fromId); if(!people.length) return [];
  let t=created;
  return people.map((p,i)=>{
    if(i>0) t+=hopDelayMs(type,fromId,i,k);
    const action=i===0?'sent':(i===people.length-1?'received':'forwarded');
    let note='';
    if(action==='sent') note='Filed and sent up the line.';
    else if(action==='forwarded') note=`Summarized and forwarded to ${whoLabel(people[i+1])}.`;
    else note='Arrived at Executive HQ for review.';
    return {id:p.id, at:t, action, note};
  });
}
function assembleMemo(b,k,type,title,body,created){
  const hops=buildHops(b.id,created,type,k);
  return {
    id:'m|'+b.id+'|'+k+'|'+type,
    type, from:b.id, title, body, created,
    hops, flagged:!!(MTYPE[type]||{}).fast,
    simulated:true,
    endsAtJamel:hops.length && hops[hops.length-1].id==='jamel'
  };
}

const memoCache=new Map();
function memoAtSlot(b,k){
  // v9.4: seeded generation is disabled. Always none.
  return null;
}
function iterMemos(t0,t1){
  const out=[];
  (MB().live||[]).forEach(m=>{if(m.created>=t0&&m.created<=t1) out.push(m);});
  out.sort((a,b)=>b.created-a.created);
  return out;
}
function hopsAt(m,t){return (m.hops||[]).filter(h=>h.at<=t);}

/* ---------- mailbox state lives in cfg.mailbox (persisted, exported) ---------- */
function MB(){return cfg.mailbox;}
let mbRev=0;
const MAX_ISSUE_URL=5800;
const REPLY_LABEL="Reply (opens GitHub to send; Page Organizer relays it to the bot. Note: the repo is public, so don't include private info)";
const ACTION_WORD={reply:'Reply',approve:'Approved',deny:'Denied',changes:'Changes requested',assign:'Assigned',direct:'Direction'};
const ACTION_NOUN={reply:'Reply',approve:'Approval',deny:'Denial',changes:'Change request',assign:'Assignment',resolve:'Resolved',reopen:'Reopened',note:'Note',direct:'Direction'};
const FOLDERS=['inbox','problem','approval','progress','report','archived'];

function persistMail(){mbRev++;persist();lastFeedBuild=0;if(typeof paintOpenChat==='function')paintOpenChat();}

/* ---------- real mail: GitHub public API (primary) + optional ./data/real-mail.json ---------- */
const GH_CACHE_KEY='dreamland-virtual-office:gh';
const GH_MIN_MS=60000;
const BOT_REPLY_RE=/^\*\*(.+?)\s+replied:\*\*\s*/;
let realRaw=[], realUpdated='', realCache=null, realLoaded=false;
let ghMemoCache=null;
let gh={etag:{},body:{},lists:{report:[],instruction:[]},comments:{},seenUpdated:{},lastSync:0,backoffUntil:0,paused:false};
(function loadGhCache(){
  try{
    const p=JSON.parse(store.get(GH_CACHE_KEY)||'null');
    if(!p||typeof p!=='object') return;
    if(p.etag&&typeof p.etag==='object') gh.etag=p.etag;
    if(p.body&&typeof p.body==='object') gh.body=p.body;
    gh.lists={report:Array.isArray(p.lists&&p.lists.report)?p.lists.report:[],instruction:Array.isArray(p.lists&&p.lists.instruction)?p.lists.instruction:[]};
    if(p.comments&&typeof p.comments==='object') gh.comments=p.comments;
    if(p.seenUpdated&&typeof p.seenUpdated==='object') gh.seenUpdated=p.seenUpdated;
    gh.lastSync=+p.lastSync||0; gh.backoffUntil=+p.backoffUntil||0; gh.paused=!!p.paused;
  }catch(e){}
})();
function saveGh(){try{store.set(GH_CACHE_KEY,JSON.stringify({etag:gh.etag,body:gh.body,lists:gh.lists,comments:gh.comments,seenUpdated:gh.seenUpdated,lastSync:gh.lastSync,backoffUntil:gh.backoffUntil,paused:gh.paused}));}catch(e){}}
function canNet(){return /^https?:$/.test(location.protocol);}
function parseFence(body,lang){
  const m=String(body||'').match(new RegExp('```'+lang+'\\s*\\n([\\s\\S]*?)\\n```','i'));
  if(!m) return null;
  try{const j=JSON.parse(m[1]);return (j&&typeof j==='object'&&!Array.isArray(j))?j:null;}catch(e){return null;}
}
function stripFences(body){return String(body||'').replace(/```[\w-]*\s*\n[\s\S]*?\n```/g,'').trim();}
function matchBot(fromId,teammateId,name){
  if(fromId&&IX.byId.get(String(fromId))) return IX.byId.get(String(fromId));
  if(teammateId){const t=String(teammateId);const b=cfg.bots.find(x=>x.teammateId&&x.teammateId===t);if(b)return b;}
  const raw=String(name||'').trim(); if(!raw) return null;
  const noEmp=raw.replace(/\s+\d{3}$/,'').trim();
  const lower=noEmp.toLowerCase();
  const exact=cfg.bots.find(x=>x.name.toLowerCase()===lower); if(exact) return exact;
  const emp=(raw.match(/\s+(\d{3})$/)||[])[1];
  if(emp){const b=cfg.bots.find(x=>String(x.employeeNo)===emp);if(b)return b;}
  return null;
}
function isPageOrganizer(user){const s=((user&&user.login)||'')+' '+((user&&user.name)||'');return /page[\s._-]*organizer/i.test(s);}
function commentRelayed(c){return !!(c&&/Relayed to/.test(String(c.body||'')));}
function ghRepo(){return (cfg.settings&&cfg.settings.issueRepo)||CONFIG.settings.issueRepo;}
function ghListUrl(label){return 'https://api.github.com/repos/'+ghRepo()+'/issues?state=all&labels='+encodeURIComponent(label)+'&per_page=50&sort=updated';}
async function ghGet(url){
  const headers={'Accept':'application/vnd.github+json'};
  if(gh.etag[url]) headers['If-None-Match']=gh.etag[url];
  const r=await fetch(url,{headers,cache:'no-store'});
  if(r.status===304) return {ok:true,notModified:true,data:gh.body[url],status:304};
  if(r.status===403||r.status===429){
    let wait=15*60*1000;
    const ra=r.headers.get('Retry-After');
    if(ra&&/^\d+$/.test(String(ra).trim())) wait=Math.max(60000,+String(ra).trim()*1000);
    const reset=r.headers.get('X-RateLimit-Reset');
    if(reset&&/^\d+$/.test(String(reset).trim())){const ms=+String(reset).trim()*1000-Date.now();if(ms>0)wait=Math.max(wait,ms);}
    return {ok:false,rate:true,wait,status:r.status};
  }
  if(!r.ok) return {ok:false,status:r.status};
  const et=r.headers.get('ETag'); if(et) gh.etag[url]=et;
  const data=await r.json();
  gh.body[url]=data;
  return {ok:true,data,status:r.status};
}
function enterBackoff(wait){
  gh.paused=true; gh.backoffUntil=Date.now()+Math.max(60000,wait||15*60*1000);
  saveGh(); paintSync();
}
function paintSync(){
  const el=$('#mailSync'); if(!el) return;
  const t=gh.lastSync?fmtTime.format(new Date(gh.lastSync))+' PT':'';
  if(gh.paused&&Date.now()<gh.backoffUntil){
    el.classList.add('paused');
    el.textContent='GitHub sync paused (rate limit)'+(t?' · Last synced '+t:'');
  }else{
    el.classList.remove('paused');
    el.textContent=t?('Last synced '+t):'';
  }
}
function matchInstructionIssues(list){
  let changed=false;
  const issues=(list||[]).filter(i=>i&&!i.pull_request);
  const th=MB().thread;
  Object.keys(th).forEach(mid=>(th[mid]||[]).forEach(e=>{
    if(e.delivery!=='sent') return;
    const want=issueUrlFor(e,{quiet:true,rebuild:true});
    const hit=issues.find(iss=>{
      if(e.issue&&String(e.issue)===String(iss.number)) return true;
      const p=parseFence(iss.body,'office-instruction');
      const titleOk=!!(want&&iss.title===want.title);
      if(p&&p.re_message_id) return String(p.re_message_id)===String(e.reId)&&titleOk;
      return titleOk;
    });
    if(!hit) return;
    const num=String(hit.number);
    if(e.issue!==num){e.issue=num;changed=true;}
    if(hit.html_url&&e.htmlUrl!==hit.html_url){e.htmlUrl=hit.html_url;changed=true;}
  }));
  return changed;
}
async function syncGitHub(){
  if(!canNet()) return false;
  if(Date.now()<gh.backoffUntil){paintSync();return false;}
  try{
    const S=cfg.settings||{};
    const uR=ghListUrl(S.reportLabel||CONFIG.settings.reportLabel||'office-report');
    const uI=ghListUrl(S.issueLabel||CONFIG.settings.issueLabel||'office-instruction');
    const r1=await ghGet(uR); if(r1.rate){enterBackoff(r1.wait);return false;} if(!r1.ok) return false;
    const r2=await ghGet(uI); if(r2.rate){enterBackoff(r2.wait);return false;} if(!r2.ok) return false;
    if(!r1.notModified) gh.lists.report=Array.isArray(r1.data)?r1.data:[];
    if(!r2.notModified) gh.lists.instruction=Array.isArray(r2.data)?r2.data:[];
    const listChanged=!(r1.notModified&&r2.notModified);
    const issues=[].concat(gh.lists.report||[],gh.lists.instruction||[]).filter(i=>i&&!i.pull_request);
    if(listChanged){
      for(const issue of issues){
        const n=String(issue.number);
        if((issue.comments||0)>0 && issue.updated_at!==gh.seenUpdated[n]){
          if(!issue.comments_url) continue;
          const c=await ghGet(issue.comments_url);
          if(c.rate){enterBackoff(c.wait);break;}
          if(c.ok){gh.comments[n]=Array.isArray(c.data)?c.data:(gh.comments[n]||[]);gh.seenUpdated[n]=issue.updated_at;}
        }
      }
    }
    const changed=matchInstructionIssues(gh.lists.instruction);
    gh.lastSync=Date.now(); gh.paused=false; gh.backoffUntil=0;
    saveGh(); ghMemoCache=null; mbRev++;
    if(changed) persist();
    tickCommand(simNow());
    if($('#mailview')&&$('#mailview').classList.contains('open')) paintMail();
    else paintSync();
    paintOpenChat();
    return true;
  }catch(e){return false;}
}
function toRealMemo(it){
  if(!it||typeof it!=='object'||!it.id||!it.title) return null;
  if(it.to&&String(it.to).toLowerCase()!=='jamel') return null;
  const sent=Date.parse(it.sent_at); const at=Number.isFinite(sent)?sent:0;
  const type=MTYPE[String(it.type||'').toLowerCase()]?String(it.type).toLowerCase():'report';
  const b=IX.byId.get(it.from_id);
  const name=String(it.from_name||(b&&b.name)||it.from_id||'Unknown sender');
  return {id:'real|'+it.id, type, from:String(it.from_id||''), fromName:name, title:String(it.title), body:String(it.body||''), created:at,
    real:true, simulated:false, flagged:type==='problem',
    issue:(it.in_reply_to_issue!=null&&it.in_reply_to_issue!=='')?String(it.in_reply_to_issue):'', reId:String(it.re_message_id||''),
    hops:[{id:String(it.from_id||'?'),name,at,action:'sent',note:'Real message, relayed through GitHub.'},{id:'jamel',at,action:'received',note:'Delivered to Executive HQ (real).'}],
    endsAtJamel:true};
}
function realMemos(){if(!realCache)realCache=realRaw.map(toRealMemo).filter(Boolean);return realCache;}
function toGhMemo(iss){
  if(!iss||iss.pull_request||iss.number==null) return null;
  const payload=parseFence(iss.body,'office-report');
  let fromId='', teammateId='', type='', title='', body='', reIssue='', fromName='';
  if(payload){
    fromId=payload.from_id?String(payload.from_id):'';
    teammateId=payload.teammate_id?String(payload.teammate_id):'';
    type=String(payload.type||'').toLowerCase();
    title=payload.title!=null?String(payload.title):'';
    body=payload.body!=null?String(payload.body):'';
    reIssue=(payload.re_issue!=null&&payload.re_issue!=='')?String(payload.re_issue):'';
  }
  const tm=String(iss.title||'').match(/^\[From:\s*([^\]]+?)\]\s*(Report|Progress|Problem|Approval(?:\s+needed)?):\s*(.*)$/i);
  if(tm){
    if(!fromName) fromName=tm[1].trim();
    if(!type) type=tm[2].toLowerCase().startsWith('approval')?'approval':tm[2].toLowerCase();
    if(!title) title=tm[3].trim();
  }
  if(!MTYPE[type]) type='report';
  if(!title) title=String(iss.title||('Issue #'+iss.number));
  if(body==='') body=stripFences(iss.body)||String(iss.body||'');
  const bot=matchBot(fromId,teammateId,fromName||fromId);
  const name=bot?bot.name:(fromName||fromId||'Unknown sender');
  const from=bot?bot.id:fromId;
  const createdAt=Date.parse(iss.created_at); const created=Number.isFinite(createdAt)?createdAt:0;
  return {id:'gh|'+iss.number, type, from, fromName:name, title, body, created,
    real:true, simulated:false, flagged:type==='problem',
    issue:reIssue, issueNum:String(iss.number), htmlUrl:iss.html_url||'',
    hops:[{id:from||'?',name,at:created,action:'sent',note:'Real message, from GitHub issue #'+iss.number+'.'},
      {id:'jamel',at:created,action:'received',note:'Delivered to Executive HQ (real).'}],
    endsAtJamel:true};
}
function ghReports(){if(!ghMemoCache)ghMemoCache=(gh.lists.report||[]).filter(i=>i&&!i.pull_request).map(toGhMemo).filter(Boolean);return ghMemoCache;}
function allRealMemos(){return realMemos().concat(ghReports());}
async function fetchRealMail(){
  if(!canNet()) return false;
  try{
    const url=(cfg.settings&&cfg.settings.realMailUrl)||CONFIG.settings.realMailUrl;
    const r=await fetch(url,{cache:'no-store'});
    if(!r||!r.ok) return false;
    const j=await r.json();
    if(!j||!Array.isArray(j.items)) return false;
    realRaw=j.items; realUpdated=String(j.updated_at||''); realCache=null; realLoaded=true; mbRev++;
    tickCommand(simNow()); if($('#mailview')&&$('#mailview').classList.contains('open'))paintMail();
    return true;
  }catch(e){return false;}
}

/* ---------- message lookup, threading ---------- */
function findMsg(id){
  if(!id) return null;
  if(id.startsWith('chat|')){const bid=id.slice(5);const b=IX.byId.get(bid);if(!b)return null;return {id,type:'report',from:bid,title:'Direct chat',body:'',created:0,hops:[],endsAtJamel:false,chat:true,simulated:false};}
  if(id.startsWith('real|')||id.startsWith('gh|')) return allRealMemos().find(m=>m.id===id)||null;
  if(id.startsWith('live|')) return (MB().live||[]).find(m=>m.id===id)||null;
  const p=id.split('|');
  if(p[0]==='m'&&p.length>=4){const b=IX.byId.get(p[1]);const k=+p[2];if(b&&Number.isFinite(k)){const m=memoAtSlot(b,k);if(m&&m.id===id)return m;}}
  return null;
}
function arrivedHQ(m,t){return !!(m.real||(m.endsAtJamel && m.hops.length && m.hops[m.hops.length-1].at<=t));}
function arrivedAt(m){return m.real?m.created:(m.endsAtJamel && m.hops.length ? m.hops[m.hops.length-1].at : 0);}
function parentIdOf(rm){
  if(rm.reId&&rm.reId!==rm.id&&findMsg(rm.reId)) return rm.reId;
  if(rm.issue){const th=MB().thread;for(const k of Object.keys(th)){if(th[k].some(e=>e.issue&&String(e.issue)===String(rm.issue)))return k;}}
  return '';
}
function mailModel(t){
  const sims=iterMemos(t-36*3600000,t).filter(m=>arrivedHQ(m,t));
  const list=sims.slice(), kids={};
  allRealMemos().forEach(r=>{const pid=parentIdOf(r);if(pid)(kids[pid]||(kids[pid]=[])).push(r);else list.push(r);});
  const ids=new Set(list.map(m=>m.id));
  Object.keys(kids).forEach(pid=>{if(!ids.has(pid)){kids[pid].forEach(r=>list.push(r));delete kids[pid];}});
  list.sort((a,b)=>arrivedAt(b)-arrivedAt(a));
  Object.values(kids).forEach(a=>a.sort((x,y)=>x.created-y.created));
  return {list,kids};
}
function hqMail(t){return mailModel(t).list;}
function senderOf(m){const b=IX.byId.get(m.from);const d=b&&IX.dept.get(b.department);return {bot:b,name:b?b.name:(m.fromName||m.from||'Unknown'),dept:d?d.name:'',deptId:b?b.department:''};}
function isRead(id){return !!MB().read[id];}
function rowUnread(m,kids){return !isRead(m.id)||(kids[m.id]||[]).some(c=>!isRead(c.id))||commentsFor(m).some(c=>!isRead(c.id));}
function isOpenProblem(m){return m.type==='problem'&&!MB().resolved[m.id];}
function instructionStatus(e){
  if(!e||e.delivery!=='sent') return e&&e.delivery==='local'?'local':'';
  const n=e.issue&&String(e.issue);
  const iss=n&&(gh.lists.instruction||[]).find(i=>String(i.number)===n);
  if(!iss) return 'sent';
  if(iss.state==='closed') return 'closed';
  if((gh.comments[n]||[]).some(commentRelayed)) return 'delivered';
  return 'sent';
}
function statusLabel(st){return {sent:'Sent, awaiting relay',delivered:'Delivered',closed:'Closed'}[st]||'';}
function parseBotReply(body){
  const s=String(body||''); const m=s.match(BOT_REPLY_RE);
  if(!m) return {name:'',text:s};
  return {name:m[1].trim(),text:s.slice(m[0].length)};
}
function commentItem(c,issueNum){
  const parsed=parseBotReply(c.body);
  const bot=parsed.name?matchBot('','',parsed.name):null;
  const user=c.user||{};
  const fromName=bot?bot.name:(user.login||user.name||'GitHub user');
  const at=Date.parse(c.created_at);
  return {id:'ghc|'+issueNum+'|'+c.id, real:true, comment:true, from:bot?bot.id:'', fromName, title:'', body:parsed.text, created:Number.isFinite(at)?at:0, htmlUrl:c.html_url||'', issueNum:String(issueNum)};
}
function commentsFor(m){
  if(!m) return [];
  const nums=new Set();
  if(m.issueNum) nums.add(String(m.issueNum));
  (MB().thread[m.id]||[]).forEach(e=>{if(e.issue)nums.add(String(e.issue));});
  const out=[];
  nums.forEach(n=>(gh.comments[n]||[]).forEach(c=>out.push(commentItem(c,n))));
  out.sort((a,b)=>a.created-b.created);
  return out;
}
function bestSentStatus(entries){
  const sts=(entries||[]).filter(e=>e.delivery==='sent').map(instructionStatus);
  if(sts.includes('closed')) return 'closed';
  if(sts.includes('delivered')) return 'delivered';
  if(sts.length) return 'sent';
  return '';
}

/* ---------- entries (your replies, decisions, assignments) ---------- */
function ackDelay(e){return 15000+hash32('ack|'+e.id)%30000;}
function addEntry(msg,action,text,extra){
  extra=extra||{};
  const mb=MB(), at=simNow();
  const list=mb.thread[msg.id]||(mb.thread[msg.id]=[]);
  const target=extra.assignTo||msg.from;
  const e={id:'e|'+msg.id+'|'+at+'|'+list.length, action, text:String(text||'').slice(0,2000), at, to:target, re:msg.title, reId:msg.id, delivery:'local'};
  if(extra.assignTo) e.assignTo=extra.assignTo;
  list.push(e);
  if(action==='resolve') mb.resolved[msg.id]=at;
  if(action==='reopen') delete mb.resolved[msg.id];
  mb.read[msg.id]=true;
  if(!extra.quiet){persistMail();if($('#mailview').classList.contains('open'))paintMail();}
  return e;
}
function findEntry(eid){const th=MB().thread;for(const k of Object.keys(th)){const e=th[k].find(x=>x.id===eid);if(e)return e;}return null;}

/* ---------- GitHub issue (real delivery) ---------- */
function isRealSendable(msg){
  if(!msg) return false;
  if(msg.real) return true;
  if(msg.chat || /^chat\|/.test(msg.id||'')) return true;
  return false;
}
function realSendError(msg){
  const b=msg&&IX.byId.get(msg.from);
  const name=(b&&b.name)||'the bot';
  return "Can't send this to a real bot: it's an example message the office generated. Use Chat with "+name+" to message the real bot.";
}
function directionSnippet(text){const t=String(text||'').replace(/\s+/g,' ').trim();if(!t)return '(no message)';return t.length<=60?t:t.slice(0,60).trim();}
function issueUrlFor(e,opts){
  opts=opts||{};
  const parent=e&&e.reId?findMsg(e.reId):null;
  const allowed=isRealSendable(parent) || (opts.rebuild && e&&e.delivery==='sent');
  if(!allowed){
    if(opts.quiet) return null;
    throw new Error(realSendError(parent));
  }
  const bot=IX.byId.get(e.to); if(!bot||!bot.teammateId) return null;
  const S=cfg.settings||{}, repo=S.issueRepo||CONFIG.settings.issueRepo, label=S.issueLabel||CONFIG.settings.issueLabel;
  const who=bot.employeeNo?bot.name+' '+bot.employeeNo:bot.name;
  const word=ACTION_WORD[e.action]||'Reply';
  const subject=e.action==='direct'?'Direct chat':String(e.re||'(no subject)').slice(0,160);
  const titleBit=e.action==='direct'?directionSnippet(e.text):subject;
  const title='[To: '+who+'] '+word+': '+titleBit;
  let msg=String(e.text||''), original=msg, cut=false, cutChars=0;
  const build=()=>{
    const payload={to_id:bot.id,teammate_id:bot.teammateId,action:e.action,message:msg,re_subject:subject,re_message_id:e.reId,sent_at:new Date(e.at).toISOString()};
    if(e.priority) payload.priority=e.priority;
    const lines=['Instruction from Jamel (Executive HQ mailbox, Dreamland Virtual Office).','',
      'To: '+bot.name+(bot.employeeNo?' ('+bot.employeeNo+')':''),'Action: '+word,'About: '+subject];
    if(e.priority) lines.push('Priority: '+(e.priority==='urgent'?'Urgent':'Normal'));
    lines.push('Message: '+(msg||'(no note)'),'','Page Organizer relays this to the bot. This repository is public, so nothing private belongs here.','','```office-instruction',JSON.stringify(payload,null,2),'```');
    const body=lines.join('\n');
    const url='https://github.com/'+repo+'/issues/new?title='+encodeURIComponent(title)+'&body='+encodeURIComponent(body)+'&labels='+encodeURIComponent(label);
    return {url,body,payload,title};
  };
  let r=build();
  while(r.url.length>MAX_ISSUE_URL&&msg.length>0){cut=true;msg=msg.slice(0,Math.max(0,msg.length-Math.max(60,Math.ceil((r.url.length-MAX_ISSUE_URL)/2))));r=build();}
  if(cut){msg=msg.replace(/\s+$/,'');cutChars=original.length-msg.length;msg=msg+' … [truncated]';r=build();}
  r.truncated=cut; r.cutChars=cutChars;
  return r;
}
function warnTruncated(r){
  if(r&&r.truncated) toast('Message too long for one issue, the last '+(r.cutChars||0)+' characters were cut');
  return r;
}
function openUrl(url){
  const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.style.display='none';
  document.body.appendChild(a);a.click();setTimeout(()=>a.remove(),0);
}
function sendEntry(e){
  const msg=e&&e.reId?findMsg(e.reId):null;
  if(!isRealSendable(msg)) throw new Error(realSendError(msg));
  const r=issueUrlFor(e); if(!r) return null;
  openUrl(r.url);
  e.delivery='sent'; e.sentAt=simNow();
  persistMail();
  return r;
}

/* ---------- simulated reaction (labeled Simulated everywhere) ---------- */
const REACT={
  approve:{type:'work',min:45,icon:'✅',task:e=>`Proceeding on “${e.re}” (approved by Jamel)`,bubble:'✅ Approved. Proceeding.',ack:e=>`Thanks, Jamel. Approved, so I'm proceeding with “${e.re}”.`,feed:e=>`acknowledged Jamel's approval and is proceeding on “${e.re}”`,kind:'work'},
  deny:{type:'idle',min:30,icon:'⛔',task:e=>`Stopped “${e.re}” and logging a revision`,bubble:'⛔ Stopped. Logging a revision.',ack:e=>`Understood. I've stopped work on “${e.re}” and logged a revision.`,feed:e=>`stopped work on “${e.re}” after Jamel denied it, and logged a revision`,kind:'status'},
  changes:{type:'work',min:45,icon:'✏️',task:e=>`Reworking “${e.re}” per Jamel's requested changes`,bubble:'✏️ Reworking per your notes',ack:e=>`Got it. Reworking “${e.re}”${e.text?' with your notes':''}.`,feed:e=>`is reworking “${e.re}” after Jamel requested changes`,kind:'work'},
  reply:{type:'work',min:20,icon:'💬',task:e=>`Acting on Jamel's reply about “${e.re}”`,bubble:'💬 Got your reply',ack:e=>`Received your reply about “${e.re}”. I'll act on it and report back.`,feed:e=>`read Jamel's reply about “${e.re}”`,kind:'work'},
  assign:{type:'work',min:45,icon:'📌',task:e=>`Picked up “${e.re}” from Jamel`,bubble:'📌 Picked this up',ack:e=>`Picked this up from Jamel: “${e.re}”. On it.`,feed:e=>`picked up “${e.re}”, assigned by Jamel`,kind:'work'},
  resolve:{type:'work',min:15,icon:'✔️',task:e=>`Back to work. “${e.re}” was marked resolved`,bubble:'✔️ Resolved. Back to work',ack:e=>`Thanks, “${e.re}” is closed out. Back to work.`,feed:e=>`closed out “${e.re}” after Jamel marked it resolved`,kind:'work'},
  direct:{type:'work',min:20,icon:'💬',task:e=>`Acting on Jamel's direction${e.priority==='urgent'?' (urgent)':''}`,bubble:'💬 Got your direction',ack:e=>`Got your direction${e.priority==='urgent'?' — treating it as urgent':''}: “${directionSnippet(e.text)}”. On it.`,feed:e=>`acknowledged Jamel's direction`,kind:'work'}
};
let ridx=null, ridxFor=null, ridxRev=-1;
function reactIndex(){
  const mb=MB();
  if(ridx&&ridxFor===mb&&ridxRev===mbRev) return ridx;
  const idx={};
  Object.values(mb.thread).forEach(list=>list.forEach(e=>{
    const r=REACT[e.action]; if(!r||!IX.byId.get(e.to)) return;
    const ackAt=e.at+ackDelay(e);
    (idx[e.to]||(idx[e.to]=[])).push({from:ackAt,until:ackAt+r.min*60000,type:r.type,task:r.task(e),bubble:r.bubble,action:e.action,e});
  }));
  Object.values(idx).forEach(a=>a.sort((x,y)=>x.from-y.from));
  ridx=idx;ridxFor=mb;ridxRev=mbRev;return idx;
}
function reactionState(b,t){
  if(!cfg.mailbox) return null;
  const a=reactIndex()[b.id]; if(!a) return null;
  for(let i=a.length-1;i>=0;i--){const r=a[i];if(t>=r.from&&t<r.until)return r;}
  return null;
}
function reactionEvents(t0,t1){
  if(!cfg.mailbox) return [];
  const out=[], idx=reactIndex();
  Object.keys(idx).forEach(bid=>idx[bid].forEach(r=>{
    if(r.from<t0||r.from>t1) return;
    const R=REACT[r.action];
    out.push({t:r.from,kind:R.kind,bot:bid,text:R.feed(r.e),sim:true,k:Math.floor(r.from/SLOT_MS)});
    if(r.action==='deny') out.push({t:r.from+1000,kind:'status',bot:bid,text:`logged a revision for “${r.e.re}”`,sim:true,k:Math.floor(r.from/SLOT_MS)});
  }));
  return out;
}
function botResponses(msgId,t){
  const out=[];
  (MB().thread[msgId]||[]).forEach(e=>{
    const R=REACT[e.action]; if(!R) return;
    const at=e.at+ackDelay(e); if(at>t) return;
    out.push({kind:'bot',id:'b|'+e.id,at,from:e.to,text:R.ack(e),action:e.action,sentEntry:e.delivery==='sent'});
  });
  return out;
}
function threadItems(m,kids,t){
  const items=[];
  (MB().thread[m.id]||[]).forEach(e=>items.push({kind:'you',at:e.at,e}));
  botResponses(m.id,t).forEach(b=>items.push(b));
  (kids[m.id]||[]).forEach(r=>items.push({kind:'real',at:r.created,r}));
  commentsFor(m).forEach(r=>items.push({kind:'real',at:r.created,r}));
  items.sort((a,b)=>a.at-b.at);
  return items;
}

/* ---------- mailbox UI ---------- */
const mailUI={folder:'inbox',id:null,q:'',dept:'',selecting:false,sel:new Set(),mode:'reply',draft:'',assignTo:'',confirmAt:0,lastPaint:0};
function setHTML(el,html){if(el&&el._h!==html){el.innerHTML=html;el._h=html;}}
function selectMessage(id){
  if(mailUI.id!==id){mailUI.mode='reply';mailUI.draft='';mailUI.assignTo='';}
  mailUI.id=id;
  const m=findMsg(id);
  if(m){const mb=MB();const kids=mailModel(simNow()).kids;let ch=false;
    if(!mb.read[id]){mb.read[id]=true;ch=true;}
    (kids[id]||[]).forEach(c=>{if(!mb.read[c.id]){mb.read[c.id]=true;ch=true;}});
    commentsFor(m).forEach(c=>{if(!mb.read[c.id]){mb.read[c.id]=true;ch=true;}});
    if(ch)persistMail();}
}
function openMail(id){
  closeOrg(); closeDrawer(); closeModal && closeModal();
  const el=$('#mailview'); el.classList.add('open');
  if(id){
    const m=findMsg(id);
    mailUI.folder=(m&&MB().archived[id])?'archived':'inbox'; mailUI.q=''; mailUI.dept=''; $('#mailSearch').value=''; $('#mailDept')._sig='';
    selectMessage(id); el.classList.add('reading');
  }
  paintMail();
  setTimeout(()=>$('#mailClose').focus(),30);
}
function closeMail(){$('#mailview').classList.remove('open');$('#mailview').classList.remove('reading');}
function openOrg(){
  closeMail(); closeDrawer(); closeModal && closeModal();
  $('#orgview').classList.add('open');
  paintOrg();
  setTimeout(()=>$('#orgClose').focus(),30);
}
function closeOrg(){$('#orgview').classList.remove('open');}

function foldersFor(model){
  const mb=MB(), arch=m=>!!mb.archived[m.id], act=model.list.filter(m=>!arch(m));
  return {
    inbox:{label:'Inbox',items:act},
    problem:{label:'Problems',items:act.filter(m=>m.type==='problem')},
    approval:{label:'Approvals',items:act.filter(m=>m.type==='approval')},
    progress:{label:'Progress',items:act.filter(m=>m.type==='progress')},
    report:{label:'Reports',items:act.filter(m=>m.type==='report')},
    archived:{label:'Archived',items:model.list.filter(arch)}
  };
}
function visibleItems(t){
  const model=mailModel(t), folders=foldersFor(model);
  let items=(folders[mailUI.folder]||folders.inbox).items;
  if(mailUI.dept) items=items.filter(m=>senderOf(m).deptId===mailUI.dept);
  const q=mailUI.q.trim().toLowerCase();
  if(q) items=items.filter(m=>{
    const s=senderOf(m);
    const th=(MB().thread[m.id]||[]).map(e=>e.text).join(' ')+' '+(model.kids[m.id]||[]).map(r=>r.title+' '+r.body).join(' ');
    return (m.title+' '+m.body+' '+s.name+' '+s.dept+' '+trailText(m.hops)+' '+th).toLowerCase().includes(q);
  });
  return {model,folders,items};
}
function typeTag(type){const mt=MTYPE[type]||MTYPE.report;return `<span class="mtag ${mt.cls}">${esc(mt.label)}</span>`;}
function srcBadge(m){
  if(m.real) return '<span class="badge-real" title="A real message relayed from a real bot">✓ Real</span>';
  const sim='<span class="badge-sim">Simulated</span>';
  if((m.type==='approval'||m.type==='problem')&&!m.chat)
    return '<span class="badge-example" title="An example message the office generated">Example</span>'+sim;
  return sim;
}
function stateTags(m,kids){
  const mb=MB(), th=mb.thread[m.id]||[], tags=[];
  if(m.type==='problem') tags.push(mb.resolved[m.id]?'<span class="mtag done">Resolved · escalation stopped</span>':'<span class="flagged">⚠ Escalating</span>');
  else if(mb.resolved[m.id]) tags.push('<span class="mtag done">Resolved</span>');
  if(mb.flagged[m.id]) tags.push('<span class="flagged">★ Starred</span>');
  const dec=th.filter(e=>e.action!=='note'&&e.action!=='resolve'&&e.action!=='reopen');
  const st=bestSentStatus(dec);
  if(st) tags.push('<span class="mtag '+st+'">'+esc(statusLabel(st))+'</span>');
  else if(isRealSendable(m)&&dec.some(e=>e.delivery==='local'&&(IX.byId.get(e.to)||{}).teammateId)) tags.push('<span class="mtag local">Not sent to real bot</span>');
  if((kids[m.id]||[]).length||commentsFor(m).length) tags.push('<span class="badge-real">✓ Real reply</span>');
  return tags.join('');
}
function setMailBadges(n){
  ['#mailBadge','#floorMailBadge'].forEach(sel=>{
    const el=$(sel); if(!el)return;
    if(n>0){el.hidden=false;el.textContent=n>99?'99+':String(n);} else el.hidden=true;
  });
}
function paintMail(){
  const t=simNow();
  const {model,folders,items}=visibleItems(t);
  const kids=model.kids, mb=MB();
  const unreadN=model.list.filter(m=>!mb.archived[m.id]&&rowUnread(m,kids)).length;
  setMailBadges(unreadN);
  paintSync();
  setHTML($('#mailFolders'),Object.entries(folders).map(([k,v])=>{
    const u=v.items.filter(m=>rowUnread(m,kids)).length;
    const open=k==='problem'?v.items.filter(isOpenProblem).length:0;
    return `<button type="button" data-mail-folder="${k}" aria-pressed="${k===mailUI.folder}"><span>${esc(v.label)}</span><span class="fc">${k==='problem'&&open?open+' open · ':''}${u?u+' new · ':''}${v.items.length}</span></button>`;
  }).join(''));
  const sel=$('#mailDept');
  const sig=cfg.departments.map(d=>d.id+d.name).join('|')+'|'+mailUI.dept;
  if(sel._sig!==sig){sel._sig=sig;sel.innerHTML=[{id:'',name:'All departments'}].concat(cfg.departments.map(d=>({id:d.id,name:d.name}))).map(d=>`<option value="${esc(d.id)}" ${d.id===mailUI.dept?'selected':''}>${esc(d.name)}</option>`).join('');}
  const seen=+store.get(SEEN_KEY)||0;
  const awayItems=seen?model.list.filter(m=>m.real&&arrivedAt(m)>seen&&arrivedAt(m)<=t):[];
  setHTML($('#mailAway'),awayItems.length?`<div class="away-mail"><b>While you were away:</b> ${awayItems.length} real item${awayItems.length>1?'s':''} reached Executive HQ.</div>`:'');
  // selection + bulk bar
  const grid=$('#mailview'); grid.classList.toggle('selecting',mailUI.selecting);
  $('#mailSelectToggle').setAttribute('aria-pressed',String(mailUI.selecting));
  $('#mailSelectToggle').textContent=mailUI.selecting?'Done':'Select';
  const bulk=$('#mailBulk'); bulk.hidden=!mailUI.selecting;
  if(mailUI.selecting){
    const visIds=new Set(items.map(m=>m.id)); [...mailUI.sel].forEach(id=>{if(!visIds.has(id))mailUI.sel.delete(id);});
    const n=mailUI.sel.size;
    const approvable=items.filter(m=>mailUI.sel.has(m.id)&&(m.type==='approval'||m.type==='problem')).length;
    const confirming=Date.now()-mailUI.confirmAt<4500;
    setHTML(bulk,`<span class="bulk-n">${n} selected</span>
      <button type="button" class="abtn sm" data-mail-bulk="all">Select all</button>
      <button type="button" class="abtn sm" data-mail-bulk="none">Clear</button>
      <button type="button" class="abtn sm" data-mail-bulk="read">Mark all read${n?'':' (folder)'}</button>
      <button type="button" class="abtn sm" data-mail-bulk="archive" ${n?'':'disabled'}>${mailUI.folder==='archived'?'Unarchive':'Archive'}</button>
      <button type="button" class="abtn sm ${confirming?'gold':''}" data-mail-bulk="approve" ${approvable?'':'disabled'}>${confirming?`Tap again: approve ${approvable}`:`Approve all (${approvable})`}</button>`);
  }
  const html=items.map(m=>{
    const s=senderOf(m), unread=rowUnread(m,kids), checked=mailUI.sel.has(m.id);
    return `<div class="mitem ${checked?'checked':''}"><label class="msel"><input type="checkbox" data-mail-sel="${esc(m.id)}" aria-label="Select message" ${checked?'checked':''}></label>
    <button type="button" class="mrow ${unread?'unread':''}" data-mail-id="${esc(m.id)}" aria-current="${m.id===mailUI.id?'true':'false'}">
      <span class="udot" aria-hidden="true"></span>
      <span><span class="msub">${esc(m.title)}</span><div class="mmeta">${typeTag(m.type)}${srcBadge(m)}${stateTags(m,kids)}<span>${esc(s.name)}</span><span>${esc(s.dept)}</span></div></span>
      <time class="mtime">${fmtTime.format(new Date(arrivedAt(m)))}</time>
    </button></div>`;
  }).join('')||'<p class="note" style="padding:16px">No messages in this folder.</p>';
  setHTML($('#mailItems'),html);
  paintReading(t,model);
}
function paintReading(t,model){
  harvestMailDraft();
  const pane=$('#mailRead');
  model=model||mailModel(t);
  const m=[...model.list,...Object.values(model.kids).flat()].find(x=>x.id===mailUI.id)||findMsg(mailUI.id);
  if(!m){pane.innerHTML='<p class="empty">Select a message.</p>';pane._for='';return;}
  if(pane._for!==m.id){
    pane.innerHTML='<div id="rdTop"></div><div id="rdThread"></div><div id="rdActions"></div><div id="rdComposer"></div>';
    pane._for=m.id;pane.scrollTop=0;
    ['#rdTop','#rdThread','#rdActions','#rdComposer'].forEach(s=>{$(s)._h=null;});
    $('#rdComposer')._sig='';
  }
  const mb=MB(), s=senderOf(m);
  const trail=m.hops.map(h=>{
    const hb=IX.byId.get(h.id), ready=h.real||h.at<=t||m.real;
    return `<li style="opacity:${ready?1:.45}"><time>${fmtTime.format(new Date(h.at))}</time><b>${esc(whoLabel(hb||{name:h.name||h.id}))}</b> ${esc(h.action)}${h.note?' — '+esc(h.note):''}${ready?'':' <i>(pending)</i>'}</li>`;
  }).join('');
  setHTML($('#rdTop'),`
    <div class="mmeta">${typeTag(m.type)}${srcBadge(m)}${stateTags(m,model.kids)}</div>
    <h3>${esc(m.title)}</h3>
    <p class="mmeta">From <button type="button" class="linkbtn" ${s.bot?`data-open-bot="${esc(m.from)}"`:'disabled'}>${esc(s.name)}</button> · ${esc(s.dept)} · arrived ${fmtTime.format(new Date(arrivedAt(m)))} PT</p>
    <div class="trail"><b>Routing trail</b><div style="margin-top:4px">${esc(trailText(m.hops))}</div><ol>${trail}</ol></div>
    ${m.htmlUrl?`<p class="mmeta"><a class="linkbtn" href="${esc(m.htmlUrl)}" target="_blank" rel="noopener noreferrer">GitHub issue #${esc(m.issueNum||m.issue)} ↗</a></p>`:''}
    <div class="mail-body">${esc(m.body).replace(/\n/g,'<br>')}</div>`);
  // thread
  const items=threadItems(m,model.kids,t);
  const botOf=id=>IX.byId.get(id);
  const th=items.map(it=>{
    if(it.kind==='you'){
      const e=it.e, tb=botOf(e.to), can=!!(tb&&tb.teammateId);
      const noun=ACTION_NOUN[e.action]||'Reply';
      const toTxt=e.action==='assign'?` → ${esc(tb?whoLabel(tb):e.to)}`:'';
      let chip='';
      const canReal=can&&isRealSendable(m);
      if(e.action==='note'||e.action==='resolve'||e.action==='reopen') chip='';
      else if(e.delivery==='sent'){
        const st=instructionStatus(e), r=issueUrlFor(e,{quiet:true,rebuild:true});
        const url=e.htmlUrl||(r&&r.url)||'';
        chip=`<span class="mtag ${esc(st)}">${esc(statusLabel(st)||'Sent, awaiting relay')}</span> ${url?`<a class="linkbtn" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${e.htmlUrl?'Open issue ↗':'Open GitHub issue again ↗'}</a>`:''}
          <label class="issue-in">GitHub issue # (optional, so real replies thread here) <input type="text" inputmode="numeric" data-issue-for="${esc(e.id)}" value="${esc(e.issue||'')}" placeholder="e.g. 12"></label>`;
      } else if(canReal) chip=`<span class="mtag local">Saved here only · the real bot has not been told</span> <button type="button" class="abtn sm" data-mail-resend="${esc(e.id)}">Send to real bot ↗</button>`;
      else if(!isRealSendable(m)) chip='<span class="mtag local">Saved here only · this is an example message</span>';
      else chip='<span class="mtag local">Local only · no real teammate is linked to this bot</span>';
      return `<div class="tmsg you"><div class="th"><b>You (Jamel)</b> · ${esc(noun)}${toTxt}<time>${fmtTime.format(new Date(e.at))}</time></div>${e.text?`<div class="tb">${esc(e.text).replace(/\n/g,'<br>')}</div>`:''}<div class="tc">${chip}</div></div>`;
    }
    if(it.kind==='bot'){
      const bb=botOf(it.from);
      return `<div class="tmsg bot"><div class="th"><b>${esc(bb?whoLabel(bb):it.from)}</b> <span class="badge-sim">Simulated</span><time>${fmtTime.format(new Date(it.at))}</time></div><div class="tb">${esc(it.text)}</div>${it.sentEntry?'<div class="tc"><span class="note">This is a simulated acknowledgement. The real bot has not replied yet.</span></div>':''}</div>`;
    }
    const r=it.r;
    return `<div class="tmsg real"><div class="th"><b>${esc(r.fromName)}</b> <span class="badge-real">✓ Real</span> ${r.type?typeTag(r.type):''}<time>${fmtTime.format(new Date(r.created))}</time></div><div class="tb">${r.title?`<b>${esc(r.title)}</b><br>`:''}${esc(r.body).replace(/\n/g,'<br>')}</div>${r.htmlUrl?`<div class="tc"><a class="linkbtn" href="${esc(r.htmlUrl)}" target="_blank" rel="noopener noreferrer">View on GitHub ↗</a></div>`:''}</div>`;
  }).join('');
  setHTML($('#rdThread'),`<div class="thread"><div class="sec">Thread</div>${th||'<p class="note">No replies or decisions yet. Your actions and each bot\u2019s response will appear here.</p>'}</div>`);
  // actions
  const dec=(m.type==='approval'||m.type==='problem')&&!m.real;
  const decBtn=(mode,ic,lab)=>`<button type="button" class="abtn ${mailUI.mode===mode?'gold':''}" data-mail-act="mode-${mode}" aria-pressed="${mailUI.mode===mode}">${ic} ${lab}</button>`;
  const resolveLabel=mb.resolved[m.id]?'Reopen':(m.type==='problem'?'Mark resolved':'Mark done');
  setHTML($('#rdActions'),`<div class="act-grid">
    ${(m.type==='approval'||m.type==='problem')?decBtn('approve','✓','Approve')+decBtn('deny','✕','Deny')+decBtn('changes','✎','Request changes'):''}
    <button type="button" class="abtn" data-mail-act="resolve">${m.type==='problem'&&!mb.resolved[m.id]?'⚑':'☑'} ${resolveLabel}</button>
    <button type="button" class="abtn" data-mail-act="archive">${mb.archived[m.id]?'↩ Unarchive':'▤ Archive'}</button>
    <button type="button" class="abtn" data-mail-act="read">${mb.read[m.id]?'● Mark unread':'○ Mark read'}</button>
    <button type="button" class="abtn" data-mail-act="flag" aria-pressed="${!!mb.flagged[m.id]}">${mb.flagged[m.id]?'★ Starred':'☆ Star'}</button>
    ${s.bot&&!s.bot.human?`<button type="button" class="abtn" data-open-chat="${esc(s.bot.id)}">Chat with ${esc(s.bot.name)}</button>`:''}
  </div>`);
  // composer (not re-rendered while typing)
  const target=IX.byId.get(m.from)||null;
  const can=!!(target&&target.teammateId);
  const canReal=can&&isRealSendable(m);
  const csig=[m.id,mailUI.mode,can,canReal,target?target.id:''].join('|');
  const comp=$('#rdComposer');
  harvestMailDraft();
  const prevMailTa=$('#mailNote');
  const keepMailFocus=!!(prevMailTa&&document.activeElement===prevMailTa);
  const mailSel=keepMailFocus?[prevMailTa.selectionStart,prevMailTa.selectionEnd]:null;
  const keepMailComposer=!!(prevMailTa&&(keepMailFocus||prevMailTa.value||mailUI.draft));
  if(comp._sig!==csig){
    comp._sig=csig;
    const modeName={reply:'Reply',approve:'Approve',deny:'Deny',changes:'Request changes'}[mailUI.mode]||'Reply';
    const word=ACTION_WORD[mailUI.mode]||'Reply';
    const botsOpt=cfg.bots.filter(b=>!b.human).map(b=>`<option value="${esc(b.id)}" ${b.id===mailUI.assignTo?'selected':''}>${esc(whoLabel(b))} · ${esc(b.role)}</option>`).join('');
    const chatName=target?target.name:s.name;
    const exampleNote=!isRealSendable(m)?`<p class="note" id="exampleSendNote">This is an example message the office generated, so decisions stay on this page. ${target&&!target.human?`Use <button type="button" class="linkbtn" data-open-chat="${esc(target.id)}">Chat with ${esc(chatName)}</button> to message the real bot.`:'Use Chat with the bot to message the real bot.'}</p>`:'';
    const noTeammateNote=isRealSendable(m)&&!can?'<p class="note">No real teammate is linked to this sender, so the real-send option is hidden. Your instruction is saved here and the simulated bot reacts.</p>':'';
    comp.innerHTML=`<div class="composer">
      <div class="mode-chip">${esc(modeName)} <span class="note">to ${esc(target?whoLabel(target):s.name)}</span>${mailUI.mode!=='reply'?'<button type="button" class="linkbtn" data-mail-act="mode-reply">switch to plain reply</button>':''}</div>
      <label class="note" for="mailNote">${esc(canReal?REPLY_LABEL:'Optional note. This stays on the page.')}</label>
      <textarea id="mailNote" rows="3" placeholder="${mailUI.mode==='reply'?'Write your reply…':'Optional note for the bot…'}">${esc(mailUI.draft)}</textarea>
      <div class="send-row">
        ${canReal?`<button type="button" class="abtn gold" data-mail-send="real">Send ${esc(word)} to real bot ↗</button>`:''}
        <button type="button" class="abtn" data-mail-send="local">${canReal?'Save here only (simulated)':'Send (simulated only)'}</button>
      </div>
      ${exampleNote}${noTeammateNote}
      <div class="assign-row"><label class="note" for="mailAssign">Assign or forward to another bot</label>
        <div class="send-row"><select id="mailAssign" aria-label="Assign to bot"><option value="">Choose a bot…</option>${botsOpt}</select>
        <button type="button" class="abtn" data-mail-act="assign">Assign / forward</button></div></div>
    </div>`;
    const newTa=$('#mailNote');
    if(keepMailFocus&&newTa){newTa.focus(); if(mailSel) try{newTa.setSelectionRange(mailSel[0],mailSel[1]);}catch(err){}}
  }
}

/* ---------- actions ---------- */
function withMsg(fn){const m=findMsg(mailUI.id);if(m)fn(m);}
function doAct(act){
  const mb=MB(), id=mailUI.id; if(!id) return;
  const m=findMsg(id); if(!m) return;
  if(act.startsWith('mode-')){mailUI.draft=($('#mailNote')||{}).value||mailUI.draft;mailUI.mode=act.slice(5);$('#rdComposer')._sig='';paintMail();const ta=$('#mailNote');if(ta)ta.focus();return;}
  if(act==='read'){if(mb.read[id])delete mb.read[id];else mb.read[id]=true;persistMail();}
  else if(act==='archive'){if(mb.archived[id])delete mb.archived[id];else mb.archived[id]=true;persistMail();}
  else if(act==='flag'){if(mb.flagged[id])delete mb.flagged[id];else mb.flagged[id]=true;persistMail();}
  else if(act==='resolve'){addEntry(m,mb.resolved[id]?'reopen':'resolve','',{quiet:true});persistMail();toast(mb.resolved[id]?'Marked resolved. Escalation stopped.':'Reopened');}
  else if(act==='assign'){
    const to=($('#mailAssign')||{}).value; if(!to){toast('Choose a bot to assign this to');return;}
    const text=(($('#mailNote')||{}).value||'').trim();
    const e=addEntry(m,'assign',text,{assignTo:to,quiet:true});persistMail();mailUI.draft='';$('#rdComposer')._sig='';
    const assigned=(IX.byId.get(to)||{name:to}).name;
    toast(isRealSendable(m)?'Assigned to '+assigned+'. Use “Send to real bot” in the thread to deliver it.':'Assigned to '+assigned+'. This stays on the page because the message is an example.');
  }
  paintMail();
}
function submitComposer(real){
  const m=findMsg(mailUI.id); if(!m) return;
  harvestMailDraft();
  const ta=$('#mailNote'), text=liveComposerText('#mailNote', mailUI.draft).trim(), mode=mailUI.mode||'reply';
  if(mode==='reply'&&!text){toast('Write a reply first');if(ta)ta.focus();return;}
  if(real&&!isRealSendable(m)){toast(realSendError(m));return;}
  const e=addEntry(m,mode,text,{quiet:true});
  let r=null;
  if(real){
    try{r=sendEntry(e);}catch(err){persistMail();toast(err.message);mailUI.draft='';mailUI.mode='reply';$('#rdComposer')._sig='';paintMail();return;}
  } else persistMail();
  if(r&&r.truncated) warnTruncated(r);
  else if(real&&!r) toast('No real teammate is linked to this bot. Saved here only.');
  else if(r) toast('GitHub opened in a new tab. Press “Submit new issue” there to send it.');
  mailUI.draft='';mailUI.mode='reply';$('#rdComposer')._sig='';
  paintMail();
}
function bulk(kind){
  const t=simNow(), {items}=visibleItems(t), mb=MB();
  const sel=items.filter(m=>mailUI.sel.has(m.id));
  if(kind==='all'){items.forEach(m=>mailUI.sel.add(m.id));}
  else if(kind==='none'){mailUI.sel.clear();}
  else if(kind==='read'){const tgt=sel.length?sel:items;const kids=mailModel(t).kids;tgt.forEach(m=>{mb.read[m.id]=true;(kids[m.id]||[]).forEach(c=>{mb.read[c.id]=true;});});persistMail();toast(tgt.length+' marked read');}
  else if(kind==='archive'){const un=mailUI.folder==='archived';sel.forEach(m=>{if(un)delete mb.archived[m.id];else mb.archived[m.id]=true;});mailUI.sel.clear();persistMail();toast((un?'Unarchived ':'Archived ')+sel.length);}
  else if(kind==='approve'){
    const tgt=sel.filter(m=>m.type==='approval'||m.type==='problem');
    if(!tgt.length) return;
    if(Date.now()-mailUI.confirmAt>=4500){mailUI.confirmAt=Date.now();paintMail();setTimeout(()=>{if(mailUI.selecting)paintMail();},4600);return;}
    mailUI.confirmAt=0;
    tgt.forEach(m=>addEntry(m,'approve','',{quiet:true}));
    mailUI.sel.clear();persistMail();
    toast('Approved '+tgt.length+' here. Open each one to send the approval to the real bot.');
  }
  paintMail();
}

/* ---------- org chart ---------- */
function paintOrg(){
  const kids={};
  cfg.bots.forEach(b=>{const p=b.reportsTo||'';(kids[p]||(kids[p]=[])).push(b);});
  Object.values(kids).forEach(arr=>arr.sort((a,b)=>(a.employeeNo||a.name).localeCompare(b.employeeNo||b.name,undefined,{numeric:true})));
  const roots=(kids['']||[]).slice();
  function node(b){
    const d=IX.dept.get(b.department);
    return `<button type="button" class="org-node ${b.human?'ceo':''} ${b.lookPlaceholder?'ph':''}" data-open-bot="${esc(b.id)}">
      <span style="width:36px;height:48px;flex:none;overflow:hidden">${avatarSVG(b,{cls:'pv',noLegs:true})}</span>
      <span><span class="on">${esc(b.name)}${b.employeeNo?' · #'+esc(b.employeeNo):''}</span><br><span class="or">${esc(b.role)}${d?' · '+esc(d.name):''}</span></span>
    </button>`;
  }
  function branch(b){
    const ch=kids[b.id]||[];
    if(!ch.length) return `<div class="org-col">${node(b)}</div>`;
    return `<div class="org-col">${node(b)}<div class="org-kids">${ch.map(branch).join('')}</div></div>`;
  }
  $('#orgWrap').innerHTML=`<div class="org-tree">${roots.map(branch).join('')}</div>
    <p class="note" style="text-align:center;margin-top:24px">Dashed cards are placeholder looks that can be edited later. Reporting lines come from each bot's reportsTo field.</p>`;
}

/* ---------- profile / department sections ---------- */
function commandSectionBot(b,t){
  const memos=iterMemos(t-36*3600000,t);
  const sent=memos.filter(m=>m.from===b.id && hopsAt(m,t).length);
  const rec=memos.filter(m=>m.from!==b.id && hopsAt(m,t).some(h=>h.id===b.id));
  const mb=MB();
  const item=m=>{
    const last=hopsAt(m,t).slice(-1)[0], atHQ=arrivedHQ(m,t);
    const res=mb.resolved[m.id]?' · resolved':'';
    return `<li><time>${fmtTime.format(new Date(m.created))}</time>${typeTag(m.type)} <button type="button" class="linkbtn" data-open-mail="${esc(m.id)}">${esc(m.title)}</button>
      <div class="note">${esc(trailText(m.hops))}${atHQ?' · in HQ mailbox':last?' · with '+esc(whoLabel(IX.byId.get(last.id))):''}${res}</div></li>`;
  };
  const ins=[];
  Object.values(mb.thread).forEach(list=>list.forEach(e=>{if(e.to===b.id&&REACT[e.action])ins.push(e);}));
  ins.sort((x,y)=>y.at-x.at);
  const insHTML=ins.slice(0,5).map(e=>{
    const ack=e.at+ackDelay(e)<=t;
    return `<li><time>${fmtTime.format(new Date(e.at))}</time><b>${esc(ACTION_NOUN[e.action]||e.action)}</b> · ${esc(e.re)}<div class="note">${ack?'Acknowledged (simulated)':'Waiting to acknowledge'}${e.delivery==='sent'?' · '+(statusLabel(instructionStatus(e))||'Sent, awaiting relay'):''}</div></li>`;
  }).join('');
  const look=b.lookPlaceholder?'<p class="note">Look <span class="lookph">Placeholder</span> — this bot can change its look later (Edit bot).</p>':'';
  const chain=chainOf(b.id);
  return `${look}
    <div class="sec">Chain of command <span class="badge-sim" style="text-transform:none;letter-spacing:0">Simulated</span></div>
    <p>${esc(chain.map(whoLabel).join(' → '))||'—'}</p>
    <div class="sec">Instructions from Jamel</div>
    <ul class="mini">${insHTML||'<li>None yet. Reply, approve or assign from the HQ mailbox.</li>'}</ul>
    <div class="sec">Sent up</div>
    <ul class="mini">${sent.slice(0,6).map(item).join('')||'<li>No memos sent in the last 36 hours.</li>'}</ul>
    <div class="sec">Received from below</div>
    <ul class="mini">${rec.slice(0,6).map(item).join('')||'<li>No memos received in the last 36 hours.</li>'}</ul>`;
}
function commandSectionDept(d,t){
  const members=cfg.bots.filter(b=>b.department===d.id).map(b=>b.id), mb=MB();
  const memos=iterMemos(t-36*3600000,t).filter(m=>members.includes(m.from) && hopsAt(m,t).length);
  return `<div class="sec">Chain of command traffic <span class="badge-sim" style="text-transform:none;letter-spacing:0">Simulated</span></div>
    <ul class="mini">${memos.slice(0,8).map(m=>`<li><time>${fmtTime.format(new Date(m.created))}</time>${typeTag(m.type)} <button type="button" class="linkbtn" data-open-mail="${esc(m.id)}">${esc(m.title)}</button><div class="note">${esc(trailText(m.hops))}${mb.resolved[m.id]?' · resolved':''}</div></li>`).join('')||'<li>No memos from this department in the last 36 hours.</li>'}</ul>`;
}


/* ---------- Chat with a bot (drawer) ---------- */
const DIR_CHIPS=[
  {id:'status',label:'Status update?',text:'Status update?'},
  {id:'priority',label:'Make this top priority: ',text:'Make this top priority: ',urgent:true},
  {id:'pause',label:'Pause current work',text:'Pause current work'},
  {id:'report',label:'Send your report to HQ',text:'Send your report to HQ'},
  {id:'handoff',label:'Hand this off to: ',text:'Hand this off to: '}
];
const chatUI={draft:'',priority:'normal',botId:'',edit:false};
function harvestChatDraft(){const ta=$('#botChatNote'); if(ta) chatUI.draft=ta.value; return chatUI.draft;}
function harvestMailDraft(){const ta=$('#mailNote'); if(ta) mailUI.draft=ta.value; return mailUI.draft;}
function liveComposerText(id, fallback){const ta=$(id); return ta?ta.value:(fallback||'');}
function syncComposerDraft(e){
  const t=e&&e.target; if(!t||!t.id) return;
  if(t.id==='botChatNote') chatUI.draft=t.value;
  if(t.id==='mailNote') mailUI.draft=t.value;
}
function grokBotHref(b){
  if(b.chatUrl&&isChatLink(b.chatUrl)) return b.chatUrl;
  if(b.teammateId) return 'grokbot://app/v1/agent?id='+encodeURIComponent(b.teammateId);
  return '';
}
function hasPendingDirection(botId){
  if(!cfg.mailbox) return false;
  const lists=Object.values(MB().thread||{});
  for(const list of lists){
    for(const e of list){
      if(e.to!==botId||e.action!=='direct') continue;
      const st=instructionStatus(e);
      if(e.delivery==='sent'&&st==='sent') return true;
      if(e.delivery==='local'&&simNow()<e.at+ackDelay(e)) return true;
    }
  }
  return false;
}
function instructionTarget(iss,p){
  p=p||parseFence(iss&&iss.body,'office-instruction')||{};
  if(p.to_id&&IX.byId.get(p.to_id)) return IX.byId.get(p.to_id);
  if(p.teammate_id){const b=cfg.bots.find(x=>x.teammateId&&x.teammateId===String(p.teammate_id));if(b)return b;}
  const tm=String(iss&&iss.title||'').match(/^\[To:\s*([^\]]+?)\]/);
  if(tm) return matchBot('','',tm[1].trim());
  return null;
}
function conversationWith(botId,t){
  t=t||simNow();
  const items=[], seen=new Set();
  const push=(it,key)=>{if(!it||seen.has(key))return;seen.add(key);items.push(it);};
  const mb=MB();
  Object.keys(mb.thread||{}).forEach(mid=>(mb.thread[mid]||[]).forEach(e=>{
    if(e.to!==botId) return;
    if(e.action==='note'||e.action==='reopen') return;
    push({kind:'you',at:e.at,e,mid},'you|'+e.id);
    const R=REACT[e.action]; if(!R) return;
    const at=e.at+ackDelay(e); if(at>t) return;
    push({kind:'bot',at,from:botId,text:R.ack(e),action:e.action,sentEntry:e.delivery==='sent',id:'b|'+e.id},'bot|'+e.id);
  }));
  allRealMemos().filter(m=>m.from===botId).forEach(r=>push({kind:'real',at:r.created,r},'real|'+r.id));
  const commentSeen=new Set();
  function addComments(m){
    if(!m) return;
    commentsFor(m).forEach(c=>{
      if(commentSeen.has(c.id)) return;
      if(c.from===botId||m.from===botId||(m.chat&&m.from===botId)||(m.id==='chat|'+botId)){
        commentSeen.add(c.id);
        push({kind:'real',at:c.created,r:c},'c|'+c.id);
      }
    });
  }
  addComments(findMsg('chat|'+botId));
  allRealMemos().filter(m=>m.from===botId).forEach(addComments);
  Object.keys(mb.thread||{}).forEach(mid=>{
    if(mid==='chat|'+botId) return;
    if((mb.thread[mid]||[]).some(e=>e.to===botId)) addComments(findMsg(mid));
  });
  (gh.lists.instruction||[]).forEach(iss=>{
    if(!iss||iss.pull_request) return;
    const p=parseFence(iss.body,'office-instruction')||{};
    const bot=instructionTarget(iss,p);
    if(!bot||bot.id!==botId) return;
    const already=Object.values(mb.thread||{}).some(list=>(list||[]).some(e=>e.issue&&String(e.issue)===String(iss.number)));
    if(already) return;
    const at=Date.parse(iss.created_at); const created=Number.isFinite(at)?at:0;
    const e={id:'e|gh-iss|'+iss.number,action:p.action||'direct',text:String(p.message||stripFences(iss.body)||''),at:created,to:botId,re:p.re_subject||'Direct chat',reId:p.re_message_id||('chat|'+botId),delivery:'sent',issue:String(iss.number),htmlUrl:iss.html_url||'',priority:p.priority||'',ghost:true};
    push({kind:'you',at:created,e,mid:'gh-iss'},'you|'+e.id);
    commentsFor({id:'gh-iss|'+iss.number,issueNum:String(iss.number)}).forEach(c=>{
      if(commentSeen.has(c.id)) return;
      commentSeen.add(c.id);
      if(c.from===botId||true) push({kind:'real',at:c.created,r:c},'c|'+c.id);
    });
  });
  items.sort((a,b)=>a.at-b.at||String(a.id||'').localeCompare(String(b.id||'')));
  return items;
}
function chatItemHTML(it){
  if(it.kind==='you'){
    const e=it.e, st=instructionStatus(e), noun=ACTION_NOUN[e.action]||'Direction';
    let chip='';
    if(e.delivery==='sent'||e.ghost){
      const r=e.ghost?null:issueUrlFor(e,{quiet:true,rebuild:true});
      const url=e.htmlUrl||(r&&r.url)||'';
      chip=`<span class="mtag ${esc(st||'sent')}">${esc(statusLabel(st)||'Sent, awaiting relay')}</span>${url?` <a class="linkbtn" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${e.htmlUrl?'Open issue ↗':'Open GitHub issue again ↗'}</a>`:''}`;
    } else chip='<span class="mtag local">Saved here only · the real bot has not been told</span>';
    return `<div class="tmsg you"><div class="th"><b>You (Jamel)</b> · ${esc(noun)}${e.priority==='urgent'?' <span class="mtag approval">Urgent</span>':''}<time>${fmtTime.format(new Date(e.at))}</time></div>${e.text?`<div class="tb">${esc(e.text).replace(/\n/g,'<br>')}</div>`:''}<div class="tc">${chip}</div></div>`;
  }
  if(it.kind==='bot'){
    const bb=IX.byId.get(it.from);
    return `<div class="tmsg bot"><div class="th"><b>${esc(bb?whoLabel(bb):it.from)}</b> <span class="badge-sim">Simulated</span><time>${fmtTime.format(new Date(it.at))}</time></div><div class="tb">${esc(it.text)}</div>${it.sentEntry?'<div class="tc"><span class="note">This is a simulated acknowledgement. The real bot has not replied yet.</span></div>':''}</div>`;
  }
  const r=it.r;
  return `<div class="tmsg real"><div class="th"><b>${esc(r.fromName)}</b> <span class="badge-real">✓ Real</span> ${r.type?typeTag(r.type):''}<time>${fmtTime.format(new Date(r.created||r.at||it.at))}</time></div><div class="tb">${r.title?`<b>${esc(r.title)}</b><br>`:''}${esc(r.body||'').replace(/\n/g,'<br>')}</div>${r.htmlUrl?`<div class="tc"><a class="linkbtn" href="${esc(r.htmlUrl)}" target="_blank" rel="noopener noreferrer">View on GitHub ↗</a></div>`:''}</div>`;
}
function renderBotChat(b,t,full){
  const root=$('#botChat'); if(!root||!b) return;
  t=t||simNow();
  harvestChatDraft();
  if(chatUI.botId!==b.id){chatUI.botId=b.id;chatUI.draft='';chatUI.priority='normal';chatUI.edit=false;}
  const existingTa=$('#botChatNote');
  const keepComposer=!!(existingTa&&(document.activeElement===existingTa||existingTa.value||chatUI.draft));
  if((full||!root.querySelector('.bot-chat'))&&!keepComposer){
    const can=!(!b.human&&b.teammateId);
    const canCompose=!b.human&&!!b.teammateId;
    const href=grokBotHref(b);
    const why=b.human?"Jamel is a real person, so this seat has no bot to direct.":"No real teammate is linked to this bot, so the composer is hidden.";
    const chips=DIR_CHIPS.map(c=>`<button type="button" class="abtn sm" data-chat-chip="${c.id}">${esc(c.label)}</button>`).join('');
    root.innerHTML=`<div class="sec">Chat with ${esc(b.name)}</div>
      <div class="bot-chat">
        <div id="botChatThread" class="chat-thread" aria-live="polite"></div>
        ${canCompose?`<div class="composer" id="botChatComposer">
          <div class="chat-chips" role="group" aria-label="Quick directions">${chips}</div>
          <div class="pri-row" role="group" aria-label="Priority">
            <button type="button" class="abtn sm" data-chat-pri="normal" aria-pressed="true">Normal</button>
            <button type="button" class="abtn sm" data-chat-pri="urgent" aria-pressed="false">Urgent</button>
          </div>
          <label class="note" for="botChatNote">${esc(REPLY_LABEL)}</label>
          <textarea id="botChatNote" rows="3" placeholder="Write a direction for ${esc(b.name)}…">${esc(chatUI.draft)}</textarea>
          <div class="send-row">
            <button type="button" class="abtn gold" data-chat-send="real">Send to ${esc(b.name)} ↗</button>
            <button type="button" class="abtn" data-chat-send="local">Save note only</button>
          </div>
        </div>`:`<p class="note" id="botChatWhy">${esc(why)}</p>`}
        <div class="grok-row">
          ${href?`<a class="abtn" id="grokBotOpen" href="${esc(href)}">${/^grokbot:/i.test(href)||!b.chatUrl?`Open ${esc(b.name)} in Grok Bot ↗`:`Open ${esc(b.name)} ↗`}</a><p class="note">works on devices with the Grok Bot app</p>`:''}
          <button type="button" class="linkbtn" data-chat-edit aria-expanded="false">Edit</button>
          <div id="customChat" class="custom-chat" hidden>
            <label class="note" for="chatUrl">Custom chat link <input type="text" id="chatUrl" value="${esc(b.chatUrl||'')}" placeholder="https:// or grokbot://" aria-label="Custom chat link"></label>
            <button type="button" class="abtn sm" id="chatSave">Save</button>
          </div>
        </div>
      </div>`;
    const save=$('#chatSave');
    if(save) save.onclick=()=>{
      const v=(($('#chatUrl')||{}).value||'').trim();
      if(v&&!isChatLink(v)){toast('Links need to start with https://, http:// or grokbot://');return;}
      b.chatUrl=v; persist(); drawer.key=''; refreshDrawer(true); toast(v?'Custom chat link saved':'Custom chat link cleared');
    };
    syncChatPriButtons();
  } else {
    // Live textarea is the source of truth — never overwrite it from a stale draft.
    syncChatPriButtons();
  }
  const th=$('#botChatThread');
  if(th){
    const html=conversationWith(b.id,t).map(chatItemHTML).join('')||'<p class="note">No conversation yet. Send a direction and it will appear here.</p>';
    if(th._h!==html){const stick=th.scrollHeight-th.scrollTop-th.clientHeight<48;th.innerHTML=html;th._h=html;if(stick)th.scrollTop=th.scrollHeight;}
  }
}
function syncChatPriButtons(){
  document.querySelectorAll('[data-chat-pri]').forEach(btn=>{
    const on=btn.dataset.chatPri===chatUI.priority;
    btn.setAttribute('aria-pressed',String(on));
    btn.classList.toggle('gold',on);
  });
}
function paintOpenChat(){
  if(drawer.kind==='bot'){const b=IX.byId.get(drawer.id);if(b&&$('#botChat'))renderBotChat(b,simNow(),false);}
}
function openBotChat(id,opener){
  if(typeof closeMail==='function') closeMail();
  if(typeof closeOrg==='function') closeOrg();
  openDrawer('bot',id,opener,{chat:true});
}
function submitDirect(real){
  const b=IX.byId.get(drawer.id); if(!b) return;
  harvestChatDraft();
  const text=liveComposerText('#botChatNote', chatUI.draft).trim();
  if(!text){toast('Write a direction first');return;}
  const msg=findMsg('chat|'+b.id);
  const e=addEntry(msg,'direct',text,{quiet:true});
  e.priority=chatUI.priority||'normal';
  let r=null;
  if(real){r=sendEntry(e); if(r&&r.truncated) warnTruncated(r); else toast(r?'GitHub opened in a new tab. Press “Submit new issue” there to send it.':'No real teammate is linked to this bot.');}
  else persistMail();
  chatUI.draft='';
  if($('#botChatNote')) $('#botChatNote').value='';
  renderBotChat(b,simNow(),false);
  if(!(r&&r.truncated)) toast(real?'Direction sent — awaiting relay.':'Saved here only. The simulated bot will acknowledge it.');
}


/* ---------- API ---------- */
function apiResult(e){const r=issueUrlFor(e,{quiet:true});return {entryId:e.id,delivery:e.delivery,sendable:!!r,issueUrl:r?r.url:null,title:r?r.title:null,truncated:r?r.truncated:false,cutChars:r&&r.cutChars||0};}
if(window.officeAPI){
  officeAPI.report=function(spec,opts){
    const from=(spec&&spec.from), type=String((spec&&spec.type)||'report').toLowerCase();
    const b=IX.byId.get(from); if(!b) throw new Error('Unknown bot: '+from);
    if(!MTYPE[type]) throw new Error('Unknown type: '+type+' (use report, progress, problem, approval)');
    const now=simNow(); const k=Math.floor(now/SLOT_MS);
    const m=assembleMemo(b,k+'live'+now,type,String((spec&&spec.title)||('Note from '+b.name)),String((spec&&spec.body)||''),now);
    m.id='live|'+b.id+'|'+now+'|'+type; m.simulated=false; m.live=true;
    if(opts&&opts.immediate){m.hops.forEach(h=>h.at=now);}
    MB().live.push(m); persistMail(); mailUI.lastPaint=0; tickCommand(now);
    return m.id;
  };
  officeAPI.reply=function(id,text,opts){
    const m=findMsg(id); if(!m) throw new Error('Unknown message: '+id);
    if(opts&&opts.open&&!isRealSendable(m)) throw new Error(realSendError(m));
    const e=addEntry(m,'reply',String(text||''));
    if(opts&&opts.open) sendEntry(e);
    return apiResult(e);
  };
  officeAPI.decide=function(id,action,text,opts){
    const a=String(action||'').toLowerCase();
    if(!['approve','deny','changes'].includes(a)) throw new Error("Unknown decision: "+action+" (use 'approve', 'deny' or 'changes')");
    const m=findMsg(id); if(!m) throw new Error('Unknown message: '+id);
    if(opts&&opts.open&&!isRealSendable(m)) throw new Error(realSendError(m));
    const e=addEntry(m,a,String(text||''));
    if(opts&&opts.open) sendEntry(e);
    return apiResult(e);
  };
  officeAPI.assign=function(id,botId,text,opts){
    const m=findMsg(id); if(!m) throw new Error('Unknown message: '+id);
    if(!IX.byId.get(botId)) throw new Error('Unknown bot: '+botId);
    if(opts&&opts.open&&!isRealSendable(m)) throw new Error(realSendError(m));
    const e=addEntry(m,'assign',String(text||''),{assignTo:botId});
    if(opts&&opts.open) sendEntry(e);
    return apiResult(e);
  };
  officeAPI.resolve=function(id){const m=findMsg(id);if(!m)throw new Error('Unknown message: '+id);const e=addEntry(m,MB().resolved[id]?'reopen':'resolve','');return {entryId:e.id,resolved:!!MB().resolved[id]};};
  officeAPI.issueUrl=function(entryId){const e=findEntry(entryId);if(!e)throw new Error('Unknown entry: '+entryId);const r=issueUrlFor(e);return r?{url:r.url,title:r.title,body:r.body,payload:r.payload,truncated:r.truncated}:null;};
  officeAPI.thread=function(id,at){const t=at||simNow();const m=findMsg(id);if(!m)return null;const model=mailModel(t);
    return threadItems(m,model.kids,t).map(it=>it.kind==='you'?{kind:'you',action:it.e.action,text:it.e.text,at:it.at,delivery:it.e.delivery,to:it.e.to,issue:it.e.issue||'',id:it.e.id,status:instructionStatus(it.e)}:it.kind==='bot'?{kind:'bot',simulated:true,action:it.action,text:it.text,at:it.at,from:it.from}:{kind:'real',real:true,from:it.r.from,fromName:it.r.fromName,title:it.r.title,text:it.r.body,at:it.at,id:it.r.id,comment:!!it.r.comment});};
  officeAPI.direct=function(botId,text,opts){
    opts=opts||{};
    const b=IX.byId.get(botId); if(!b) throw new Error('Unknown bot: '+botId);
    if(b.human) throw new Error('Cannot send a direction to Jamel');
    const msg=findMsg('chat|'+botId); if(!msg) throw new Error('Unknown bot: '+botId);
    const e=addEntry(msg,'direct',String(text||''),{quiet:true});
    const pri=String((opts.priority||'normal')).toLowerCase();
    e.priority=pri==='urgent'?'urgent':'normal';
    persistMail();
    if(opts.open){const sent=sendEntry(e); if(sent&&sent.truncated) warnTruncated(sent);}
    paintOpenChat();
    const r=apiResult(e); r.priority=e.priority; return r;
  };
  officeAPI.chat=function(botId,at){
    const b=IX.byId.get(botId); if(!b) return null;
    return conversationWith(botId,at||simNow()).map(it=>{
      if(it.kind==='you') return {kind:'you',action:it.e.action,text:it.e.text,at:it.at,delivery:it.e.delivery,to:it.e.to,issue:it.e.issue||'',id:it.e.id,status:instructionStatus(it.e),priority:it.e.priority||'',reId:it.e.reId};
      if(it.kind==='bot') return {kind:'bot',simulated:true,action:it.action,text:it.text,at:it.at,from:it.from,id:it.id};
      return {kind:'real',real:true,from:it.r.from,fromName:it.r.fromName,title:it.r.title,text:it.r.body,at:it.at,id:it.r.id,comment:!!it.r.comment};
    });
  };
  officeAPI.refreshRealMail=fetchRealMail;
  officeAPI.refreshGitHub=syncGitHub;
  officeAPI.githubState=function(){return {lastSync:gh.lastSync,paused:!!(gh.paused&&Date.now()<gh.backoffUntil),backoffUntil:gh.backoffUntil};};
  officeAPI.chainOf=function(id){return chainOf(id).map(b=>({id:b.id,name:b.name,role:b.role,employeeNo:b.employeeNo}));};
  officeAPI.mailbox=function(at){const t=at||simNow();const mb=MB();return hqMail(t).map(m=>({id:m.id,type:m.type,from:m.from,title:m.title,arrived:arrivedAt(m),trail:trailText(m.hops),flagged:m.flagged,real:!!m.real,read:!!mb.read[m.id],archived:!!mb.archived[m.id],resolved:!!mb.resolved[m.id]}));};
  officeAPI.memosFrom=function(id,at){const t=at||simNow();return iterMemos(t-36*3600000,t).filter(m=>m.from===id);};
}

/* ---------- wiring ---------- */
document.addEventListener('click',e=>{
  const q=s=>e.target.closest(s); let el;
  if((el=q('[data-open-mail]'))){e.preventDefault();e.stopPropagation();openMail(el.getAttribute('data-open-mail')||undefined);return;}
  if((el=q('[data-mail-folder]'))){mailUI.folder=el.dataset.mailFolder;mailUI.id=null;mailUI.sel.clear();$('#mailview').classList.remove('reading');paintMail();return;}
  if(q('[data-mail-sel]')||q('.msel')) return;   // handled by the change event
  if((el=q('[data-mail-id]'))){
    const id=el.dataset.mailId;
    if(mailUI.selecting){if(mailUI.sel.has(id))mailUI.sel.delete(id);else mailUI.sel.add(id);paintMail();return;}
    selectMessage(id);
    $('#mailview').classList.add('reading');
    paintMail();
    return;
  }
  if((el=q('[data-mail-act]'))){doAct(el.dataset.mailAct);return;}
  if((el=q('[data-mail-send]'))){submitComposer(el.dataset.mailSend==='real');return;}
  if((el=q('[data-mail-resend]'))){const en=findEntry(el.dataset.mailResend);if(en){try{const r=sendEntry(en);toast(r?'GitHub opened in a new tab. Press “Submit new issue” there to send it.':'No real teammate is linked to this bot.');}catch(err){toast(err.message);}paintMail();}return;}
  if((el=q('[data-mail-bulk]'))){bulk(el.dataset.mailBulk);return;}
  if((el=q('[data-open-chat]'))){e.preventDefault();e.stopPropagation();openBotChat(el.dataset.openChat,el);return;}
  if((el=q('[data-chat-chip]'))){
    const c=DIR_CHIPS.find(x=>x.id===el.dataset.chatChip); if(!c) return;
    chatUI.draft=c.text; if(c.urgent) chatUI.priority='urgent';
    const ta=$('#botChatNote'); if(ta){ta.value=chatUI.draft;ta.focus();ta.setSelectionRange(ta.value.length,ta.value.length);}
    syncChatPriButtons(); return;
  }
  if((el=q('[data-chat-pri]'))){chatUI.priority=el.dataset.chatPri||'normal';syncChatPriButtons();return;}
  if((el=q('[data-chat-send]'))){submitDirect(el.dataset.chatSend==='real');return;}
  if((el=q('[data-chat-edit]'))){
    const box=$('#customChat'); if(!box) return;
    const on=box.hidden; box.hidden=!on; el.setAttribute('aria-expanded',String(on));
    chatUI.edit=on; if(on){const i=$('#chatUrl'); if(i)i.focus();}
    return;
  }
}, true);
document.addEventListener('change',e=>{
  const t=e.target;
  if(t.matches&&t.matches('[data-mail-sel]')){const id=t.getAttribute('data-mail-sel');if(t.checked)mailUI.sel.add(id);else mailUI.sel.delete(id);paintMail();}
  else if(t.id==='mailAssign'){mailUI.assignTo=t.value;}
  else if(t.matches&&t.matches('[data-issue-for]')){const en=findEntry(t.getAttribute('data-issue-for'));if(en){en.issue=String(t.value||'').replace(/[^0-9]/g,'');persistMail();setTimeout(paintMail,0);toast(en.issue?'Linked to issue #'+en.issue+'. Real replies that name it will thread here.':'Issue link cleared');}}
});
['input','change','compositionend','compositionupdate'].forEach(ev=>document.addEventListener(ev,syncComposerDraft));
document.addEventListener('blur',syncComposerDraft,true);
document.addEventListener('keydown',e=>{
  if(e.key!=='Escape') return;
  if($('#mailview').classList.contains('open')){e.stopPropagation();closeMail();e.preventDefault();}
  else if($('#orgview').classList.contains('open')){e.stopPropagation();closeOrg();e.preventDefault();}
}, true);

$('#btnMail').onclick=()=>openMail();
$('#btnOrg').onclick=()=>openOrg();
$('#mailClose').onclick=closeMail;
$('#orgClose').onclick=closeOrg;
$('#mailBack').onclick=()=>{$('#mailview').classList.remove('reading');mailUI.id=null;paintMail();};
$('#mailSearch').addEventListener('input',()=>{mailUI.q=$('#mailSearch').value;paintMail();});
$('#mailDept').addEventListener('change',()=>{mailUI.dept=$('#mailDept').value;$('#mailDept')._sig='';paintMail();});
$('#mailSelectToggle').onclick=()=>{mailUI.selecting=!mailUI.selecting;if(!mailUI.selecting)mailUI.sel.clear();paintMail();};

function tickCommand(t){
  const model=mailModel(t), mb=MB();
  setMailBadges(model.list.filter(m=>!mb.archived[m.id]&&rowUnread(m,model.kids)).length);
  if($('#mailview').classList.contains('open')&&Date.now()-(mailUI.lastPaint||0)>1500){mailUI.lastPaint=Date.now();paintMail();}
  paintOpenChat();
}
function commandDrawerBot(b,t){return commandSectionBot(b,t);}
function commandDrawerDept(d,t){return commandSectionDept(d,t);}

fetchRealMail();
syncGitHub();
setInterval(fetchRealMail,Math.max(60000,+(cfg.settings&&cfg.settings.realMailEveryMs)||300000));
setInterval(syncGitHub,Math.max(GH_MIN_MS,+(cfg.settings&&cfg.settings.githubEveryMs)||300000));
tickCommand(simNow());
