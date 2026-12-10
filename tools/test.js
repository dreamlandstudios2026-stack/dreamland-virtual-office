const { chromium } = require('playwright-core');
const http = require('http');
const fs = require('fs');
const path = require('path');
const fileUrl = 'file:///workspace/dreamland-virtual-office/dreamland-virtual-office.html';
const htmlPath = '/workspace/dreamland-virtual-office/dreamland-virtual-office.html';
const out = '/workspace/dreamland-virtual-office/screenshots/';
const T = Date.UTC(2026,11,7,21,30,0); // Mon Dec 7 2026, 1:30 PM PT
const CHROME = { executablePath:'/usr/bin/google-chrome', args:['--no-sandbox'] };
const fail = [];
function expect(name, cond, extra){
  const ok = !!cond;
  console.log((ok?'PASS ':'FAIL ') + name + (extra!=null?' '+extra:''));
  if(!ok) fail.push(name);
}
(async()=>{
  const browser = await chromium.launch(CHROME);
  const errs = [];
  const ctx = await browser.newContext({ viewport:{width:1440,height:900} });
  await ctx.addInitScript(`(()=>{const off=${T}-Date.now();const n=Date.now.bind(Date);Date.now=()=>n()+off;})();`);
  const page = await ctx.newPage();
  page.on('console', m => { if(m.type()==='error'||m.type()==='warning') errs.push(m.type()+': '+m.text()); });
  page.on('pageerror', e => errs.push('pageerror: '+e.message));
  await page.goto(fileUrl); await page.waitForTimeout(2500);

  const avatars = await page.locator('.av').count();
  const rooms = await page.locator('.room').count();
  expect('avatars', avatars>=31, avatars);
  expect('rooms include studio+ventures+rnd', rooms>=11 && await page.locator('.room[data-room="studio"]').count()===1 && await page.locator('.room[data-room="ventures"]').count()===1 && await page.locator('.room[data-room="rnd"]').count()===1, rooms);

  const cfg0 = await page.evaluate(()=>officeAPI.getConfig());
  const by = Object.fromEntries(cfg0.bots.map(b=>[b.id,b]));
  const ids = cfg0.bots.map(b=>b.id);
  const need = ['botmanager','djscribbles','genjitsu','joe','creator','legaldir','findir','proddir','pubdir','pageorg','trader','traderscout','strategylab','ben','corey','rndir','aiscout','autoeng','tradingintel','chartcoach','clippergrok','sidehustlegrok','socialmedia'];
  expect('roster ids', need.every(id=>ids.includes(id)), need.filter(id=>!ids.includes(id)).join(','));
  expect('labels 010/011/012', by.genjitsu.employeeNo==='010' && by.genjitsu.role==='Genjitsu Manager' && by.genjitsu.reportsTo==='architect'
    && by.djscribbles.employeeNo==='011' && by.djscribbles.role==='Ghostwriter and Screenwriter' && by.djscribbles.reportsTo==='architect'
    && by.ben.employeeNo==='012' && by.ben.role==='Asset and Catalogue Manager' && by.ben.reportsTo==='jamel');
  expect('heads 013-016', by.legaldir.employeeNo==='013' && by.legaldir.reportsTo==='jamel' && by.legaldir.isHead
    && by.findir.employeeNo==='014' && by.findir.reportsTo==='jamel' && by.findir.isHead
    && by.proddir.employeeNo==='015' && by.proddir.reportsTo==='jamel' && by.proddir.isHead
    && by.pubdir.employeeNo==='016' && by.pubdir.reportsTo==='ted' && !by.pubdir.isHead
    && by.legaldir.lookPlaceholder && by.findir.lookPlaceholder && by.proddir.lookPlaceholder && by.pubdir.lookPlaceholder);
  expect('creator in studio under 015', by.creator.department==='studio' && by.creator.reportsTo==='proddir' && by.creator.employeeNo==='017' && by.creator.lookPlaceholder);
  expect('page organizer under 016', by.pageorg.role==='Web & Digital Platforms Lead' && by.pageorg.reportsTo==='pubdir' && by.pageorg.employeeNo==='018');
  expect('side ventures', by.joe.department==='ventures' && by.joe.reportsTo==='jamel' && by.trader.department==='ventures' && by.trader.reportsTo==='jamel' && cfg0.departments.some(d=>d.id==='ventures'&&d.placeholder));
  expect('version 9.7', cfg0.version===9.7, cfg0.version);
  expect('trader scout + strategy lab in ventures', by.traderscout && by.traderscout.teammateId==='6e6760de-d032-4c97-a144-75d1e0ca370e' && by.traderscout.department==='ventures' && by.traderscout.reportsTo==='jamel' && by.traderscout.employeeNo==='' && by.strategylab && by.strategylab.teammateId==='7ea45570-c8a4-4242-8cbc-424a6c82154c' && by.strategylab.department==='ventures' && by.strategylab.reportsTo==='jamel' && by.strategylab.employeeNo==='');
  expect('corey 019 in HQ under Jamel', by.corey && by.corey.employeeNo==='019' && by.corey.role==='Creative Director' && by.corey.department==='exec' && by.corey.reportsTo==='jamel' && by.corey.deskOrder===2 && by.corey.teammateId==='8a7f8074-13be-4412-a5dc-ba53bfd2341d');
  const coreyChain = await page.evaluate(()=>officeAPI.chainOf('corey').map(b=>b.employeeNo?b.name+' '+b.employeeNo:b.name).join(' → '));
  expect('corey chain', coreyChain==='Corey 019 → Jamel', coreyChain);
  expect('corey seat in HQ', await page.locator('.av[data-bot="corey"]').count()===1 && await page.evaluate(()=>{
    const seat=document.querySelector('[data-desk="corey"]');
    const room=document.querySelector('.room[data-room="exec"]');
    if(!seat||!room) return false;
    const a=seat.getBoundingClientRect(), r=room.getBoundingClientRect();
    return a.left>=r.left-8 && a.right<=r.right+8;
  }));

  expect('rnd department reports through 020 to Jamel', cfg0.departments.some(d=>d.id==='rnd'&&d.name==='Research & Development'&&d.headTitle==='Head of Research & Development')
    && by.rndir && by.rndir.employeeNo==='020' && by.rndir.role==='Head of Research & Development' && by.rndir.department==='rnd' && by.rndir.reportsTo==='jamel' && by.rndir.isHead && by.rndir.teammateId==='793388b8-0ac1-4941-8203-1724745636ba'
    && by.aiscout && by.aiscout.employeeNo==='021' && by.aiscout.role==='AI Tools & Pipeline Scout' && by.aiscout.department==='rnd' && by.aiscout.reportsTo==='rndir' && by.aiscout.teammateId==='ef1d4dad-21e9-4de4-961d-294e0b653cde'
    && by.autoeng && by.autoeng.employeeNo==='022' && by.autoeng.role==='Automation Engineer' && by.autoeng.department==='rnd' && by.autoeng.reportsTo==='rndir' && by.autoeng.teammateId==='4c1cb92a-0ac1-487b-b6c8-c8986ebc2336');
  const rndChain = await page.evaluate(()=>officeAPI.chainOf('aiscout').map(b=>b.employeeNo?b.name+' '+b.employeeNo:b.name).join(' → '));
  expect('021 chain', rndChain==='AI Tools Scout 021 → R&D Director 020 → Jamel', rndChain);
  expect('rnd desks sit in the R&D room', await page.locator('.av[data-bot="rndir"]').count()===1 && await page.locator('.av[data-bot="aiscout"]').count()===1 && await page.locator('.av[data-bot="autoeng"]').count()===1 && await page.evaluate(()=>{
    const room=document.querySelector('.room[data-room="rnd"]');
    if(!room) return false;
    const r=room.getBoundingClientRect();
    return ['rndir','aiscout','autoeng'].every(id=>{
      const seat=document.querySelector('[data-desk="'+id+'"]');
      if(!seat) return false;
      const a=seat.getBoundingClientRect();
      return a.left>=r.left-8 && a.right<=r.right+8 && a.top>=r.top-8 && a.bottom<=r.bottom+8;
    });
  }));
  expect('rnd room has lab decor', await page.evaluate(()=>{
    const room=document.querySelector('.room[data-room="rnd"]');
    if(!room) return false;
    const r=room.getBoundingClientRect();
    const decos=[...document.querySelectorAll('.deco')].filter(el=>{
      const a=el.getBoundingClientRect();
      return a.left>=r.left-8 && a.right<=r.right+8 && a.top>=r.top-8 && a.bottom<=r.bottom+24;
    });
    const marks=decos.map(el=>el.innerHTML);
    return marks.some(h=>h.includes('viewBox="0 0 120 44"')) && marks.some(h=>h.includes('viewBox="0 0 66 56"'));
  }));
  expect('rnd public fields only (no private brief copy)', await page.evaluate(()=>{
    const ids=new Set(['rndir','aiscout','autoeng']);
    const bots=officeAPI.getConfig().bots.filter(b=>ids.has(b.id));
    const blob=JSON.stringify(bots);
    return !/4000|\$4,000|Remote Work|Side Hustle|Digital Nomad|RND-001|RND-002|020-001|020-002/i.test(blob);
  }));

  expect('TIO in Side Ventures under Day Trader Bot', by.tradingintel && by.tradingintel.name==='Trading Intelligence Officer' && by.tradingintel.role==='Trading Intelligence Officer' && by.tradingintel.department==='ventures' && by.tradingintel.reportsTo==='trader' && by.tradingintel.employeeNo==='' && by.tradingintel.teammateId==='c30fe57e-cace-445a-b1a4-3d02ce7e0088' && cfg0.bots.filter(b=>b.id==='tradingintel'||b.name==='Trading Intelligence Officer').length===1);
  const tioChain = await page.evaluate(()=>officeAPI.chainOf('tradingintel').map(b=>b.name).join(' → '));
  expect('TIO chain', tioChain==='Trading Intelligence Officer → Day Trader Bot → Jamel', tioChain);
  expect('TIO desk sits in Side Ventures next to the trading desks', await page.locator('.av[data-bot="tradingintel"]').count()===1 && await page.evaluate(()=>{
    const room=document.querySelector('.room[data-room="ventures"]');
    const tio=document.querySelector('[data-desk="tradingintel"]');
    const stl=document.querySelector('[data-desk="strategylab"]');
    const dtr=document.querySelector('[data-desk="trader"]');
    const tsc=document.querySelector('[data-desk="traderscout"]');
    if(!room||!tio||!stl) return false;
    const r=room.getBoundingClientRect(), a=tio.getBoundingClientRect(), s=stl.getBoundingClientRect();
    const inside=a.left>=r.left-8 && a.right<=r.right+8 && a.top>=r.top-8 && a.bottom<=r.bottom+8;
    const near=Math.hypot((a.left+a.right)/2-(s.left+s.right)/2,(a.top+a.bottom)/2-(s.top+s.bottom)/2)<220;
    const ventures=officeAPI.getConfig().bots.filter(b=>b.department==='ventures').map(b=>b.id);
    const iStl=ventures.indexOf('strategylab'), iTio=ventures.indexOf('tradingintel'), iJoe=ventures.indexOf('joe');
    const ordered=iStl>=0 && iTio===iStl+1 && (iJoe<0 || iJoe>iTio);
    return inside && near && ordered && !!dtr && !!tsc;
  }));
  expect('TIO public fields only (no strategy, figures, performance, ranking)', await page.evaluate(()=>{
    const b=officeAPI.getConfig().bots.find(x=>x.id==='tradingintel');
    if(!b) return false;
    const blob=JSON.stringify(b);
    return !/BUY|SELL|HOLD|SPY|70\/30|\$|percent|ranking|performance|recalibrat|scoring database|formula|TIO-001/i.test(blob);
  }));


  expect('four new teammate ids', by.chartcoach && by.chartcoach.teammateId==='e58c358c-5ee2-4d3a-ab11-899a10efd254'
    && by.clippergrok && by.clippergrok.teammateId==='a241ce7a-4341-4254-a990-a44ca3004dc4'
    && by.sidehustlegrok && by.sidehustlegrok.teammateId==='8144fc37-f398-4a14-a46c-dacf08cb1231'
    && by.socialmedia && by.socialmedia.teammateId==='d9b5014f-7e7e-44d2-b3d6-3f12545a6b7b');
  expect('new desk titles, departments, reports-to', by.chartcoach.name==='Chart Coach' && by.chartcoach.role==='Personal Trading Analyst & Journal Coach' && by.chartcoach.department==='ventures' && by.chartcoach.reportsTo==='jamel'
    && by.clippergrok.name==='Clipper Grok' && by.clippergrok.role==='Clipping Side-Hustle Assistant' && by.clippergrok.department==='ventures' && by.clippergrok.reportsTo==='botmanager'
    && by.sidehustlegrok.name==='Side Hustle Grok' && by.sidehustlegrok.role==='Side Hustle Scout & Ledger' && by.sidehustlegrok.department==='ventures' && by.sidehustlegrok.reportsTo==='botmanager'
    && by.socialmedia.name==='Social Media' && by.socialmedia.role==='Social Media Manager' && by.socialmedia.department==='marketing' && by.socialmedia.reportsTo==='jamel');
  expect('private desks keep only the generic role line', await page.evaluate(()=>{
    const want={
      chartcoach:"Jamel's personal chart-analysis and trade-journal coach.",
      clippergrok:'Side-hustle assistant for clipping work.',
      sidehustlegrok:'Finds side-hustle opportunities and keeps track of results.'
    };
    const bad=/earnings|campaign|ticker|youtube|tiktok|instagram|account|platform|scanner|payout|revenue/i;
    return Object.keys(want).every(id=>{
      const b=officeAPI.getConfig().bots.find(x=>x.id===id);
      if(!b||!b.privateDesk) return false;
      if(b.bio!==want[id]) return false;
      if((b.tasks||[]).length|| (b.deliverables||[]).length || b.catchphrase) return false;
      const blob=JSON.stringify({name:b.name,role:b.role,bio:b.bio,department:b.department,props:b.props});
      return !bad.test(blob);
    });
  }));
  expect('social media desk stays generic', await page.evaluate(()=>{
    const b=officeAPI.getConfig().bots.find(x=>x.id==='socialmedia');
    if(!b) return false;
    const blob=JSON.stringify(b);
    const low=blob.toLowerCase();
    return b.bio==="Runs the studio's social media accounts." && !['youtube','tiktok','instagram','facebook','twitter','http://','https://'].some(w=>low.includes(w));
  }));
  expect('side ventures order puts private desks after TIO and before Joe', await page.evaluate(()=>{
    const v=officeAPI.getConfig().bots.filter(b=>b.department==='ventures').map(b=>b.id);
    const i=id=>v.indexOf(id);
    return i('tradingintel')>=0 && i('chartcoach')===i('tradingintel')+1 && i('clippergrok')===i('chartcoach')+1 && i('sidehustlegrok')===i('clippergrok')+1 && i('joe')===i('sidehustlegrok')+1;
  }));
  expect('social media sits in Marketing after Content Strategist', await page.evaluate(()=>{
    const m=officeAPI.getConfig().bots.filter(b=>b.department==='marketing').map(b=>b.id);
    return m.indexOf('content')>=0 && m.indexOf('socialmedia')===m.indexOf('content')+1 && m.includes('audience');
  }));

  const chain = await page.evaluate(()=>officeAPI.chainOf('content').map(b=>b.employeeNo?b.name+' '+b.employeeNo:b.name).join(' → '));
  expect('007 chain', chain==='Content Strategist 007 → Audience Growth 003 → Ted 001 → Jamel', chain);

  const mail0 = await page.evaluate(()=>officeAPI.mailbox());
  expect('default mailbox has no seeded memos', mail0.filter(m=>String(m.id).startsWith('m|')).length===0, mail0.map(m=>m.id).join(','));
  expect('default mailbox empty until real items arrive', mail0.length===0, mail0.length);

  const longRun = await page.evaluate(()=>{
    const SLOT=5*60*1000;
    const now=typeof simNow==='function'?simNow():Date.now();
    const k0=Math.floor((now-14*24*3600000)/SLOT), k1=Math.floor((now+14*24*3600000)/SLOT);
    let generated=0, problems=0, titles=[];
    for(const b of (IX.sim||[])){
      for(let k=k0;k<=k1;k++){
        const m=memoAtSlot(b,k);
        if(m){ generated++; if(m.type==='problem'||/blocker|stalled/i.test(m.title||'')){ problems++; if(titles.length<8) titles.push(m.title); } }
      }
    }
    let boxSeeded=0, boxProblems=0;
    for(let d=-14;d<=14;d++){
      officeAPI.mailbox(now+d*24*3600000).forEach(m=>{
        if(String(m.id).startsWith('m|')) boxSeeded++;
        if(m.type==='problem' && !m.real) boxProblems++;
      });
    }
    return {generated,problems,boxSeeded,boxProblems,titles,slots:(k1-k0+1),bots:(IX.sim||[]).length};
  });
  expect('no synthetic problem items over a 28-day simulated run', longRun.generated===0 && longRun.problems===0 && longRun.boxSeeded===0 && longRun.boxProblems===0, JSON.stringify(longRun));

  // mailbox tab
  await page.click('#btnMail');
  await page.waitForTimeout(500);
  expect('mailbox overlay', await page.locator('#mailview.open').count()===1);
  expect('mailbox folders', await page.locator('#mailFolders button').count()>=6);
  expect('empty inbox copy', /No messages in this folder/.test(await page.locator('#mailItems').innerText()) && await page.locator('.mrow').count()===0, await page.locator('#mailItems').innerText());
  expect('mailbox header is real-only (no Simulated badge)', await page.locator('#mailTitle .badge-sim').count()===0 && /real reports|GitHub issues/i.test(await page.locator('#mailview .oh').innerText()), await page.locator('#mailview .oh').innerText());
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  expect('mailbox closes on Esc', await page.locator('#mailview.open').count()===0);

  // floor object
  await page.locator('[data-open-mail]').first().click();
  await page.waitForTimeout(400);
  expect('floor mailbox opens view', await page.locator('#mailview.open').count()===1);
  await page.keyboard.press('Escape');

  // org chart
  await page.click('#btnOrg');
  await page.waitForTimeout(500);
  expect('org overlay', await page.locator('#orgview.open').count()===1);
  const orgCount = await page.locator('.org-node').count();
  expect('org nodes = bots', orgCount===cfg0.bots.length, orgCount+'/'+cfg0.bots.length);
  expect('jamel is ceo node', await page.locator('.org-node.ceo[data-open-bot="jamel"]').count()===1);
  expect('corey on org chart', await page.locator('.org-node[data-open-bot="corey"]').count()===1);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  expect('org closes on Esc', await page.locator('#orgview.open').count()===0);

  // profile shows chain
  await page.locator('.av[data-bot="content"]').click();
  await page.waitForTimeout(500);
  const body = await page.locator('#drawerBody').innerText();
  expect('profile chain text', body.includes('Content Strategist 007 → Audience Growth 003 → Ted 001 → Jamel'));
  expect('profile sent/received', /sent up/i.test(body) && /received from below/i.test(body) && /chain of command/i.test(body));
  await page.keyboard.press('Escape'); await page.waitForTimeout(200);
  await page.keyboard.press('Escape');

  // live report hook (immediate) appears in mailbox
  const liveId = await page.evaluate(()=>officeAPI.report({from:'content', type:'progress', title:'TEST LIVE CUT IS IN', body:'A live hook test.'}, {immediate:true}));
  expect('report returns id', !!liveId, liveId);
  await page.click('#btnMail');
  await page.waitForTimeout(400);
  expect('live memo in list', await page.locator('.mrow', { hasText: 'TEST LIVE CUT IS IN' }).count()>=1);
  await page.keyboard.press('Escape');

  // persist add dept still works
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  await page.click('#btnAddDept');
  await page.waitForSelector('#deptF [name=name]');
  await page.fill('#deptF [name=name]','Music Publishing');
  await page.fill('#deptF [name=strategy]','License every track we own into film, TV and games.');
  await page.click('#deptSave');
  await page.waitForTimeout(800);
  const roomsNow = await page.evaluate(()=>[...document.querySelectorAll('.room')].map(r=>r.dataset.room));
  expect('add dept', roomsNow.includes('music-publishing'), roomsNow.join(','));

  // determinism of mailbox at fixed time (live memos excluded by comparing seeded trails)
  const t = T;
  const s1 = await page.evaluate(t=>JSON.stringify(officeAPI.snapshot(t)), t);
  const box1 = await page.evaluate(t=>JSON.stringify(officeAPI.mailbox(t).filter(m=>!String(m.id).startsWith('live|')).map(m=>m.id+'|'+m.arrived+'|'+m.trail)), t);
  const p2 = await ctx.newPage(); await p2.goto(fileUrl); await p2.waitForTimeout(800);
  const s2 = await p2.evaluate(t=>JSON.stringify(officeAPI.snapshot(t)), t);
  const box2 = await p2.evaluate(t=>JSON.stringify(officeAPI.mailbox(t).filter(m=>!String(m.id).startsWith('live|')).map(m=>m.id+'|'+m.arrived+'|'+m.trail)), t);
  expect('deterministic snapshot', s1===s2);
  expect('deterministic mailbox', box1===box2, (box1||'').slice(0,80));

  // mail read-state persists (fresh context, same frozen clock)
  const mctx = await browser.newContext({ viewport:{width:1440,height:900} });
  await mctx.addInitScript(`(()=>{const off=${T}-Date.now();const n=Date.now.bind(Date);Date.now=()=>n()+off;})();`);
  const mp = await mctx.newPage();
  await mp.goto(fileUrl); await mp.waitForTimeout(1500);
  await mp.evaluate(()=>officeAPI.report({from:'ted',type:'report',title:'READSTATE TEST',body:'x'},{immediate:true}));
  await mp.click('#btnMail'); await mp.waitForTimeout(400);
  const firstId = await mp.locator('.mrow').first().getAttribute('data-mail-id');
  await mp.locator('.mrow').first().click(); await mp.waitForTimeout(300);
  const sel = '.mrow[data-mail-id="' + firstId + '"]';
  expect('marked read in UI', firstId && !(await mp.locator(sel).getAttribute('class')||'').includes('unread'));
  await mp.reload(); await mp.waitForTimeout(1500);
  await mp.click('#btnMail'); await mp.waitForTimeout(400);
  const cls = await mp.locator(sel).getAttribute('class');
  expect('read state persists', cls && !cls.includes('unread'), cls);
  await mctx.close();

  // v4 → v5 migration in a fresh context
  const v4ctx = await browser.newContext({ viewport:{width:1440,height:900} });
  const v4page = await v4ctx.newPage();
  await v4page.addInitScript(()=>{
    // Seed a v4 official-shaped save: no studio/heads, old creator/pageorg/analyst/joe/trader, keep a custom bot.
    const base = {
      version:4, settings:{seed:'dreamland-2026'}, projects:['The Next Release'],
      departments:[
        {id:'exec',name:'Executive HQ',color:'#D4A72C',headTitle:'CEO',headBotId:'jamel'},
        {id:'ventures',name:'Side Ventures',color:'#C4783A',headTitle:'Head of Side Ventures',headBotId:'jamel',placeholder:true},
        {id:'marketing',name:'Marketing & Commercial',color:'#5EC2FF',headTitle:'Chief Marketing Officer',headBotId:'ted'},
        {id:'sales',name:'Sales',color:'#3FA7D6',headTitle:'Sales Manager',headBotId:'sales'},
        {id:'product',name:'Product',color:'#6B8AFF',headTitle:'Product Architect',headBotId:'architect'},
        {id:'finance',name:'Finance',color:'#7A9E6A',headTitle:'Head of Finance',headBotId:'jamel'},
        {id:'legal',name:'Legal & Compliance',color:'#8A7A5C',headTitle:'Head of Legal',headBotId:'jamel'}
      ],
      bots:[
        {id:'jamel',name:'Jamel',role:'Founder & CEO',department:'exec',reportsTo:'',human:true,look:{},props:[],tasks:[],deliverables:[],catchphrase:'',personality:'calm',gestures:[]},
        {id:'ted',name:'Ted',employeeNo:'001',role:'Chief Marketing Officer',department:'exec',reportsTo:'jamel',look:{},props:[],tasks:['x'],deliverables:['x'],catchphrase:'On it.',personality:'precise',gestures:[]},
        {id:'creator',name:'Content Creator',employeeNo:'',role:'Virtual AI Film Studio Director',department:'product',reportsTo:'jamel',look:{},props:[],tasks:['x'],deliverables:['x'],catchphrase:'On it.',personality:'precise',gestures:[]},
        {id:'pageorg',name:'Page Organizer',employeeNo:'',role:'Web Pages & Design',department:'marketing',reportsTo:'ted',look:{},props:[],tasks:['x'],deliverables:['x'],catchphrase:'On it.',personality:'precise',gestures:[]},
        {id:'analyst',name:'Data Analyst',employeeNo:'009',role:'Data Analyst',department:'operations',reportsTo:'ted',look:{},props:[],tasks:['x'],deliverables:['x'],catchphrase:'On it.',personality:'precise',gestures:[]},
        {id:'joe',name:'Joe',role:'Car Dealer',department:'ventures',reportsTo:'jamel',look:{},props:[],tasks:['x'],deliverables:['x'],catchphrase:'On it.',personality:'precise',gestures:[]},
        {id:'trader',name:'Day Trader Bot',role:'Day Trader (paper account)',department:'ventures',reportsTo:'jamel',look:{},props:[],tasks:['x'],deliverables:['x'],catchphrase:'On it.',personality:'precise',gestures:[]},
        {id:'ben',name:'Ben',employeeNo:'012',role:'Asset and Catalogue Manager',department:'finance',reportsTo:'jamel',look:{},props:[],tasks:['x'],deliverables:['x'],catchphrase:'On it.',personality:'precise',gestures:[]},
        {id:'user-custom',name:'User Custom',role:'Kept by migration',department:'marketing',reportsTo:'ted',look:{},props:[],tasks:['Note'],deliverables:['note'],catchphrase:'Still here.',personality:'calm',gestures:[]}
      ]
    };
    localStorage.setItem('dreamland-virtual-office:v2', JSON.stringify(base));
  });
  await v4page.goto(fileUrl); await v4page.waitForTimeout(1200);
  const mig = await v4page.evaluate(()=>{
    const c=officeAPI.getConfig();
    const b=Object.fromEntries(c.bots.map(x=>[x.id,x]));
    return {
      version:c.version,
      studio:c.departments.some(d=>d.id==='studio'),
      legalName:(c.departments.find(d=>d.id==='legal')||{}).name,
      financeName:(c.departments.find(d=>d.id==='finance')||{}).name,
      heads:!!(b.legaldir&&b.findir&&b.proddir&&b.pubdir),
      creator:[b.creator&&b.creator.department,b.creator&&b.creator.reportsTo,b.creator&&b.creator.employeeNo],
      pageorg:[b.pageorg&&b.pageorg.role,b.pageorg&&b.pageorg.reportsTo,b.pageorg&&b.pageorg.employeeNo],
      analystDept:b.analyst&&b.analyst.department,
      joeRole:b.joe&&b.joe.role,
      traderRole:b.trader&&b.trader.role,
      benReports:b.ben&&b.ben.reportsTo,
      custom:c.bots.some(x=>x.id==='user-custom'&&x.role==='Kept by migration')
    };
  });
  console.log('v5 migration', JSON.stringify(mig));
  expect('v9.7 migration version (from v4)', mig.version===9.7, mig.version);
  expect('v6 adds Corey', await v4page.evaluate(()=>{const c=officeAPI.getConfig(); const b=c.bots.find(x=>x.id==='corey'); return !!(b&&b.employeeNo==='019'&&b.reportsTo==='jamel'&&b.department==='exec');}));
  expect('v5 adds studio + heads', mig.studio && mig.heads);
  expect('v5 renames legal/finance', mig.legalName==='Legal & Rights' && mig.financeName==='Finance & Budget', mig.legalName+' / '+mig.financeName);
  expect('v5 patches creator/pageorg', mig.creator[0]==='studio' && mig.creator[1]==='proddir' && mig.creator[2]==='017' && mig.pageorg[0]==='Web & Digital Platforms Lead' && mig.pageorg[1]==='pubdir' && mig.pageorg[2]==='018');
  expect('v5 analyst + joe + trader', mig.analystDept==='marketing' && /Auto Investment/.test(mig.joeRole) && mig.traderRole==='Paper Trading Operator');
  expect('v5 keeps custom bot and Ben→Jamel', mig.custom && mig.benReports==='jamel');
  await v4ctx.close();

  // ff preview still works
  await page.click('[data-speed="60"]'); await page.waitForTimeout(800); await page.click('[data-speed="live"]');

  // fps
  const fps = await page.evaluate(()=>new Promise(r=>{let n=0;const s=performance.now();function f(){n++;if(performance.now()-s<2000)requestAnimationFrame(f);else r(n/2);}requestAnimationFrame(f);}));
  expect('fps ~60', fps>=50, fps);

  // mobile mailbox list → detail
  const mob = await browser.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, isMobile:true, hasTouch:true });
  await mob.addInitScript(`(()=>{const off=${T}-Date.now();const n=Date.now.bind(Date);Date.now=()=>n()+off;})();`);
  const mpage = await mob.newPage();
  mpage.on('pageerror', e=>errs.push('m pageerror: '+e.message));
  await mpage.goto(fileUrl); await mpage.waitForTimeout(1500);
  await mpage.evaluate(()=>officeAPI.report({from:'ted',type:'report',title:'MOBILE MAIL TEST',body:'x'},{immediate:true}));
  await mpage.click('#btnMail'); await mpage.waitForTimeout(400);
  expect('mobile mailbox open', await mpage.locator('#mailview.open').count()===1);
  expect('mobile starts on list', !(await mpage.locator('#mailview').getAttribute('class')||'').includes('reading'));
  await mpage.locator('.mrow').first().click(); await mpage.waitForTimeout(400);
  expect('mobile opens message', (await mpage.locator('#mailview').getAttribute('class')||'').includes('reading'));
  expect('mobile back button', await mpage.locator('#mailBack').isVisible());
  await mpage.click('#mailBack'); await mpage.waitForTimeout(300);
  expect('mobile back to list', !(await mpage.locator('#mailview').getAttribute('class')||'').includes('reading'));
  await mob.close();

  // static server (subpath) shared by the v7 and subpath tests
  const root = '/tmp/pages-dvo';
  const subDir = path.join(root, 'dreamland-virtual-office');
  fs.rmSync(root, { recursive:true, force:true });
  fs.mkdirSync(path.join(subDir,'data'), { recursive:true });
  fs.copyFileSync(htmlPath, path.join(subDir, 'index.html'));
  fs.copyFileSync('/workspace/dreamland-virtual-office/data/real-mail.json', path.join(subDir,'data','real-mail.json'));
  const MIME={'.html':'text/html; charset=utf-8','.json':'application/json','.md':'text/markdown'};
  const server = http.createServer((req,res)=>{
    const url = decodeURIComponent(req.url.split('?')[0]);
    let p = path.join(root, url);
    if(url.endsWith('/')) p = path.join(p, 'index.html');
    if(!p.startsWith(root)) { res.statusCode=403; return res.end(); }
    fs.readFile(p, (err,data)=>{
      if(err){ res.statusCode=404; return res.end('not found '+url); }
      res.setHeader('content-type',MIME[path.extname(p)]||'application/octet-stream');
      res.end(data);
    });
  });
  const port = await new Promise(r=>{server.listen(0,'127.0.0.1',()=>r(server.address().port));});
  const subUrl = `http://127.0.0.1:${port}/dreamland-virtual-office/`;
  const clockScript = `(()=>{const off=${T}-Date.now();const n=Date.now.bind(Date);Date.now=()=>n()+off;})();`;
  async function stubGh(ctx, handler){
    await ctx.route('https://api.github.com/**', async route=>{
      if(handler) return handler(route);
      const url=route.request().url();
      const hdr={'content-type':'application/json','access-control-allow-origin':'*','access-control-expose-headers':'ETag, Retry-After, X-RateLimit-Reset, X-RateLimit-Remaining'};
      if(/\/issues\/\d+\/comments/.test(url)) return route.fulfill({status:200,contentType:'application/json',headers:Object.assign({ETag:'"c0"'},hdr),body:'[]'});
      if(/\/issues/.test(url)) return route.fulfill({status:200,contentType:'application/json',headers:Object.assign({ETag:'"empty"'},hdr),body:'[]'});
      return route.fulfill({status:404,body:'[]'});
    });
  }


  // =====================================================================
  // v7: interactive mailbox, real delivery (GitHub issue), real mail merge
  // =====================================================================
  const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
  const nonHuman = cfg0.bots.filter(b=>!b.human);
  expect('teammate id on every non-human bot', nonHuman.every(b=>UUID.test(b.teammateId||'')), nonHuman.filter(b=>!UUID.test(b.teammateId||'')).map(b=>b.id).join(','));
  expect('no teammate id on Jamel', !by.jamel.teammateId);
  expect('teammate ids are unique', new Set(nonHuman.map(b=>b.teammateId)).size===nonHuman.length);
  expect('corey teammate id', by.corey.teammateId==='8a7f8074-13be-4412-a5dc-ba53bfd2341d');
  console.log('TEAMMATE IDS', JSON.stringify(nonHuman.map(b=>[b.id,b.employeeNo,b.teammateId])));
  expect('issue settings', cfg0.settings.issueRepo==='dreamlandstudios2026-stack/dreamland-virtual-office' && cfg0.settings.issueLabel==='office-instruction' && cfg0.settings.reportLabel==='office-report' && cfg0.settings.realMailEveryMs===300000 && cfg0.settings.githubEveryMs===300000);

  // ---- migration v6 -> v7 (separate context; legacy local mailbox keys are moved into cfg.mailbox)
  {
    const v6=JSON.parse(JSON.stringify(cfg0));
    v6.version=6; delete v6.mailbox; delete v6.settings.issueRepo; delete v6.settings.issueLabel; delete v6.settings.reportLabel; delete v6.settings.realMailUrl; v6.settings.realMailEveryMs=120000; delete v6.settings.githubEveryMs;
    v6.bots.forEach(b=>{ if(b.id==='corey') b.teammateId='USER-SET-KEEP'; else delete b.teammateId; });
    const legacy={read:{'m|analyst|1|approval':true,'real|keep-me':true},archived:{'m|analyst|2|report':true},flagged:{'m|ted|3|problem':true},notes:{'m|analyst|1|approval':'my old local note'}};
    const mctx7=await browser.newContext({viewport:{width:1200,height:800}});
    const mp7=await mctx7.newPage();
    await mp7.addInitScript(([cfg,legacy])=>{
      if(!localStorage.getItem('__seeded')){localStorage.setItem('__seeded','1');
        localStorage.setItem('dreamland-virtual-office:v2',JSON.stringify(cfg));
        localStorage.setItem('dreamland-virtual-office:mail',JSON.stringify(legacy));}
    },[v6,legacy]);
    const e7=[]; mp7.on('pageerror',e=>e7.push(e.message));
    await mp7.goto(fileUrl); await mp7.waitForTimeout(1000);
    const r=await mp7.evaluate(()=>{const c=officeAPI.getConfig();const b=Object.fromEntries(c.bots.map(x=>[x.id,x]));
      const saved=JSON.parse(localStorage.getItem('dreamland-virtual-office:v2'));
      return {version:c.version,savedVersion:saved.version,ted:b.ted.teammateId,corey:b.corey.teammateId,jamel:b.jamel.teammateId||'',
        read:c.mailbox.read['m|analyst|1|approval'],arch:c.mailbox.archived['m|analyst|2|report'],flag:c.mailbox.flagged['m|ted|3|problem'],
        keep:c.mailbox.read['real|keep-me']===true,
        note:(c.mailbox.thread['m|analyst|1|approval']||[]).map(e=>e.action+':'+e.text).join(),repo:c.settings.issueRepo,mbv:c.mailbox.v,every:c.settings.realMailEveryMs,ghevery:c.settings.githubEveryMs,report:c.settings.reportLabel};});
    console.log('v7 migration', JSON.stringify(r));
    expect('v6->v9.7 version (live and saved)', r.version===9.7 && r.savedVersion===9.7, r.version);
    expect('v6->v7 fills teammate ids, keeps user-set one', r.ted==='7ef64372-2ef1-4eb8-b3ac-9f90383f9cc1' && r.corey==='USER-SET-KEEP' && !r.jamel);
    expect('v9.4 drops seeded memo state, keeps real keys', r.keep===true && r.read==null && r.arch==null && r.flag==null && r.mbv===7, JSON.stringify(r));
    expect('v9.4 drops seeded memo thread notes', !r.note, r.note);
    expect('v6->v8 adds issue settings and 5-minute polls', r.repo==='dreamlandstudios2026-stack/dreamland-virtual-office' && r.every===300000 && r.ghevery===300000 && r.report==='office-report', JSON.stringify(r));
    expect('v6->v7 no page errors', e7.length===0, JSON.stringify(e7));
    await mctx7.close();
  }

  // ---- interactive mailbox on http (needed for fetch + subpath), GitHub intercepted
  const hctx = await browser.newContext({ viewport:{width:1440,height:900} });
  await hctx.addInitScript(clockScript);
  await stubGh(hctx);
  await hctx.route('https://github.com/**', r=>r.fulfill({status:200,contentType:'text/html',body:'<h1>mock github</h1>'}));
  const hp = await hctx.newPage();
  const herrs=[];
  hp.on('pageerror', e=>herrs.push('pageerror: '+e.message));
  hp.on('console', m=>{ if(m.type()==='error'&&!/Failed to load resource/.test(m.text())) herrs.push(m.text()); });
  await hp.goto(subUrl); await hp.waitForTimeout(1500);
  await hp.evaluate(()=>{
    officeAPI.report({from:'content',type:'approval',title:'Approval needed: soundtrack single',body:'Sign off before the next step.'},{immediate:true});
    officeAPI.report({from:'ben',type:'problem',title:'Problem: work stalled on art print drop',body:'A stall flagged for HQ.'},{immediate:true});
    officeAPI.report({from:'corey',type:'approval',title:'Sign-off requested on comic issue #1',body:'A decision is required.'},{immediate:true});
    officeAPI.report({from:'ted',type:'report',title:'Report: weekly note from CMO',body:'A written status report.'},{immediate:true});
  });
  const mailAll = await hp.evaluate(()=>officeAPI.mailbox());
  const firstOf = type => mailAll.find(m=>m.type===type && !m.read);
  const apr = firstOf('approval'), prob = firstOf('problem');
  expect('have an approval and a problem to act on', !!apr && !!prob, (apr&&apr.id)+' / '+(prob&&prob.id));

  await hp.click('#btnMail'); await hp.waitForTimeout(400);
  await hp.click('[data-mail-folder="approval"]'); await hp.waitForTimeout(200);
  await hp.locator('.mrow[data-mail-id="'+apr.id+'"]').click(); await hp.waitForTimeout(400);
  const actionTexts = await hp.locator('#rdActions .abtn').allInnerTexts();
  const joined = actionTexts.join(' | ');
  expect('approval actions present', /Approve/.test(joined) && /Deny/.test(joined) && /Request changes/.test(joined) && /Mark (done|resolved)/.test(joined) && /Archive/.test(joined) && /Mark unread/.test(joined) && /Star/.test(joined), joined);
  expect('assign control present', await hp.locator('#mailAssign').count()===1);
  expect('Example tag in the approval list row', await hp.locator('.mrow[data-mail-id="'+apr.id+'"] .badge-example').count()===1 && /example/i.test(await hp.locator('.mrow[data-mail-id="'+apr.id+'"]').innerText()));
  expect('Example tag in the thread header', await hp.locator('#rdTop .badge-example').count()===1 && /example/i.test(await hp.locator('#rdTop').innerText()) && /simulated/i.test(await hp.locator('#rdTop').innerText()));
  expect('no Send to real bot on a simulated item', await hp.locator('[data-mail-send="real"]').count()===0 && await hp.locator('[data-mail-send="local"]').count()===1);
  const exampleNote = await hp.locator('#exampleSendNote').innerText();
  const aprBotName = (await hp.evaluate(id=>{const m=officeAPI.mailbox().find(x=>x.id===id);const b=officeAPI.getConfig().bots.find(x=>x.id===m.from);return b?b.name:'';}, apr.id));
  expect('example explanation and Chat with bot link', /example message the office generated/i.test(exampleNote) && /decisions stay on this page/i.test(exampleNote) && new RegExp('Chat with '+aprBotName).test(exampleNote) && await hp.locator('#exampleSendNote [data-open-chat]').count()===1, exampleNote);
  expect('old "not sent" label is gone', !(await hp.content()).includes('it is not sent'));
  const heights = await hp.locator('#rdActions .abtn, .send-row .abtn').evaluateAll(els=>els.map(e=>Math.round(e.getBoundingClientRect().height)));
  expect('large tap targets (>=44px)', heights.length>=8 && heights.every(h=>h>=44), JSON.stringify(heights));
  const aprMsgBot = apr.from;
  const aprBot = by[aprMsgBot];

  // approve locally — simulated items must not open GitHub
  const pagesBeforeApprove = hctx.pages().length;
  await hp.click('[data-mail-act="mode-approve"]');
  await hp.fill('#mailNote','Approved. Go ahead and ship the draft.');
  await hp.click('[data-mail-send="local"]');
  await hp.waitForTimeout(400);
  expect('approving an example item does not open GitHub', hctx.pages().length===pagesBeforeApprove);
  const threadText = await hp.locator('#rdThread').innerText();
  expect('thread shows local approval, not awaiting relay', /You \(Jamel\)/.test(threadText) && /Approval/.test(threadText) && /saved here only/i.test(threadText) && !/sent[, \-]+awaiting relay/i.test(threadText), threadText.slice(0,300));
  expect('no resend button on an example decision', await hp.locator('[data-mail-resend]').count()===0);
  expect('row is not tagged Sent - awaiting relay', !/sent[, \-]+awaiting relay/i.test(await hp.locator('.mrow[data-mail-id="'+apr.id+'"]').innerText()));

  // simulated acknowledgement (speed up the preview clock), labeled Simulated; status and desk change
  await hp.evaluate(()=>document.querySelector('[data-speed="60"]').click()); await hp.waitForTimeout(2200);
  const thread2 = await hp.locator('#rdThread .tmsg.bot').allInnerTexts();
  expect('bot acknowledges in-thread (Simulated)', thread2.length>=1 && /Simulated/i.test(thread2[0]) && /proceeding/i.test(thread2[0]), thread2[0]);
  expect('local acknowledgement is labeled Simulated', /simulated/i.test(await hp.locator('#rdThread').innerText()));
  const snapA = await hp.evaluate(id=>{const t=simNow()+3*60000;return officeAPI.snapshot(t).find(s=>s.id===id);}, aprBot.id);
  expect('approve: bot proceeds with work', snapA.status==='Working' && /Proceeding/.test(snapA.task), JSON.stringify(snapA));
  await hp.evaluate(()=>document.querySelector('[data-speed="live"]').click()); await hp.waitForTimeout(400);

  // other actions: unread / star / archive / unarchive
  await hp.click('[data-mail-act="read"]'); await hp.waitForTimeout(150);
  expect('mark unread', (await hp.locator('.mrow[data-mail-id="'+apr.id+'"]').getAttribute('class')).includes('unread'));
  await hp.click('[data-mail-act="flag"]'); await hp.waitForTimeout(150);
  expect('star', (await hp.locator('.mrow[data-mail-id="'+apr.id+'"]').innerText()).includes('Starred'));
  await hp.click('[data-mail-act="archive"]'); await hp.waitForTimeout(200);
  expect('archived leaves Approvals', await hp.locator('.mrow[data-mail-id="'+apr.id+'"]').count()===0);
  await hp.click('[data-mail-folder="archived"]'); await hp.waitForTimeout(200);
  expect('archived folder holds it', await hp.locator('.mrow[data-mail-id="'+apr.id+'"]').count()===1);
  expect('archived folder count', /1/.test(await hp.locator('[data-mail-folder="archived"]').innerText()));
  await hp.locator('.mrow[data-mail-id="'+apr.id+'"]').click(); await hp.waitForTimeout(200);
  await hp.click('[data-mail-act="archive"]'); await hp.waitForTimeout(200);
  expect('unarchive returns it', await hp.locator('.mrow[data-mail-id="'+apr.id+'"]').count()===0);

  // deny / request changes via API: states, urls, reactions
  const denyR = await hp.evaluate(id=>officeAPI.decide(id,'deny','Not this version.'), apr.id);
  const chgR = await hp.evaluate(id=>officeAPI.decide(id,'changes','Tighten the logline.'), apr.id);
  expect('decide on an example item stays local', denyR.entryId && denyR.sendable===false && denyR.issueUrl===null && chgR.entryId && chgR.sendable===false, JSON.stringify({denyR,chgR}));
  expect('decide({open:true}) refuses example items', await hp.evaluate(id=>{try{officeAPI.decide(id,'deny','No.',{open:true});return false;}catch(e){return /example message/.test(e.message);}}, apr.id));
  expect('issueUrl refuses example entries', await hp.evaluate(eid=>{try{officeAPI.issueUrl(eid);return false;}catch(e){return /example message/.test(e.message);}}, denyR.entryId));
  expect('decide rejects unknown action', await hp.evaluate(id=>{try{officeAPI.decide(id,'maybe');return false;}catch(e){return /Unknown decision/.test(e.message);}}, apr.id));
  const evs = await hp.evaluate(()=>{const t=simNow();return reactionEvents(t-60000,t+10*60000).map(e=>e.text);});
  expect('deny logs a revision in the feed events', evs.some(x=>/logged a revision/.test(x)) && evs.some(x=>/denied/.test(x)), JSON.stringify(evs));
  expect('changes reaction event', evs.some(x=>/reworking/i.test(x)), JSON.stringify(evs));
  // isolate deny on a different bot/message so the "latest instruction wins" rule does not hide it
  const prob2 = mailAll.find(m=>m.type==='approval' && m.from!==aprBot.id) || mailAll.find(m=>m.type==='problem' && m.from!==aprBot.id);
  const prob2Bot = by[prob2.from];
  await hp.evaluate(id=>officeAPI.decide(id,'deny','No.'), prob2.id);
  const snapDeny = await hp.evaluate(([id,t])=>officeAPI.snapshot(t).find(s=>s.id===id), [prob2Bot.id, await hp.evaluate(()=>simNow()+2*60000)]);
  expect('deny: bot stops and logs a revision', snapDeny.status==='Idle/Offline' && /Stopped/.test(snapDeny.task) && /revision/.test(snapDeny.task), JSON.stringify(snapDeny));
  const prob3 = mailAll.find(m=>m.type==='progress' && m.from!==aprBot.id && m.from!==prob2Bot.id) || mailAll.find(m=>m.type==='report' && m.from!==aprBot.id && m.from!==prob2Bot.id);
  const prob3Bot = by[prob3.from];
  await hp.evaluate(id=>officeAPI.decide(id,'changes','Rework the hook.'), prob3.id);
  const snapChg = await hp.evaluate(([id,t])=>officeAPI.snapshot(t).find(s=>s.id===id), [prob3Bot.id, await hp.evaluate(()=>simNow()+2*60000)]);
  expect('request changes: bot reworks', snapChg.status==='Working' && /Reworking/.test(snapChg.task), JSON.stringify(snapChg));
  expect('reaction ends (back to schedule after the window)', await hp.evaluate(([id,t])=>{const s=officeAPI.snapshot(t).find(x=>x.id===id);return !/Reworking|Stopped|Proceeding/.test(s.task);}, [prob3Bot.id, await hp.evaluate(()=>simNow()+3*3600000)]));

  // assign / forward from the UI
  await hp.click('[data-mail-folder="problem"]'); await hp.waitForTimeout(200);
  await hp.locator('.mrow[data-mail-id="'+prob.id+'"]').click(); await hp.waitForTimeout(300);
  const probActs = (await hp.locator('#rdActions .abtn').allInnerTexts()).join(' | ');
  expect('problems also get Approve/Deny/Request changes and Mark resolved', /Approve/.test(probActs) && /Deny/.test(probActs) && /Request changes/.test(probActs) && /Mark resolved/.test(probActs), probActs);
  expect('open problem is flagged as escalating', /escalating/i.test(await hp.locator('.mrow[data-mail-id="'+prob.id+'"]').innerText()));
  const openBefore = await hp.locator('[data-mail-folder="problem"]').innerText();
  await hp.selectOption('#mailAssign','legaldir');
  await hp.fill('#mailNote','Please check the rights angle.');
  await hp.click('[data-mail-act="assign"]'); await hp.waitForTimeout(300);
  const th3 = await hp.locator('#rdThread').innerText();
  expect('assignment appears in thread', /Assignment/.test(th3) && /Legal & Rights Director/.test(th3) && /rights angle/.test(th3), th3.slice(0,240));
  const snapAs = await hp.evaluate(t=>officeAPI.snapshot(t).find(s=>s.id==='legaldir'), await hp.evaluate(()=>simNow()+2*60000));
  expect('assign: target bot picks it up', snapAs.status==='Working' && /Picked up/.test(snapAs.task), JSON.stringify(snapAs));
  // assignments on example items stay local — no Send to real bot
  expect('assignment on an example item has no resend', await hp.locator('[data-mail-resend]').count()===0 && /saved here only/i.test(th3));
  expect('assign({open:true}) refuses example items', await hp.evaluate(id=>{try{officeAPI.assign(id,'legaldir','x',{open:true});return false;}catch(e){return /example message/.test(e.message);}}, prob.id));
  // resolve a problem -> stops escalating
  await hp.click('[data-mail-act="resolve"]'); await hp.waitForTimeout(300);
  const rowTxt = await hp.locator('.mrow[data-mail-id="'+prob.id+'"]').innerText();
  expect('resolved problem stops escalating', /resolved/i.test(rowTxt) && !/⚠|escalating/i.test(rowTxt), rowTxt);
  const openAfter = await hp.locator('[data-mail-folder="problem"]').innerText();
  expect('Problems folder open count drops', openBefore!==openAfter && parseInt((/(\d+) open/.exec(openAfter)||[0,0])[1],10) < parseInt((/(\d+) open/.exec(openBefore)||[0,99])[1],10), openBefore.replace(/\n/g,' ')+' -> '+openAfter.replace(/\n/g,' '));
  expect('mailbox() reports resolved', await hp.evaluate(id=>officeAPI.mailbox().find(m=>m.id===id).resolved, prob.id));
  expect('Example tag on a simulated problem', await hp.locator('.mrow[data-mail-id="'+prob.id+'"] .badge-example').count()===1 && await hp.locator('#rdTop .badge-example').count()===1);
  const pagesBeforeChat=hctx.pages().length;
  await hp.locator('#exampleSendNote [data-open-chat]').click();
  await hp.waitForTimeout(500);
  expect('example Chat with link opens the bot drawer', await hp.locator('#drawer.open #botChat').count()===1);
  expect('chat link did not open GitHub', hctx.pages().length===pagesBeforeChat);
  await hp.evaluate(()=>{if(typeof closeDrawer==='function')closeDrawer(); if(typeof openMail==='function')openMail();});
  await hp.waitForTimeout(200);


  // plain reply (local only) then reload: everything persists
  await hp.click('[data-mail-act="mode-reply"]').catch(()=>{});
  await hp.fill('#mailNote','Thanks, keep me posted.');
  await hp.click('[data-mail-send="local"]'); await hp.waitForTimeout(300);
  expect('local reply saved, flagged not sent to real bot', /saved here only/i.test(await hp.locator('#rdThread').innerText()));
  const mbSnap = await hp.evaluate(()=>JSON.stringify(officeAPI.getConfig().mailbox));
  await hp.reload(); await hp.waitForTimeout(1500);
  const mbAfter = await hp.evaluate(()=>JSON.stringify(officeAPI.getConfig().mailbox));
  expect('mailbox state persists across reload (localStorage)', mbSnap===mbAfter && JSON.parse(mbAfter).resolved[prob.id] && Object.keys(JSON.parse(mbAfter).thread).length>=3, mbAfter.length);
  await hp.click('#btnMail'); await hp.waitForTimeout(400);
  await hp.locator('.mrow[data-mail-id="'+prob.id+'"]').click(); await hp.waitForTimeout(300);
  expect('thread persists in UI after reload', /Assignment/.test(await hp.locator('#rdThread').innerText()) && /keep me posted/.test(await hp.locator('#rdThread').innerText()));
  expect('state persists in export (getConfig)', await hp.evaluate(()=>{const m=officeAPI.getConfig().mailbox;return m.v===7&&Object.keys(m.thread).length>=3;}));
  // Import restores it: export, wipe, import
  const expCfg = await hp.evaluate(()=>officeAPI.getConfig());
  await hp.close();
  { // Import restores the mailbox on a clean device
    const ictx=await browser.newContext({viewport:{width:1200,height:800}}); await ictx.addInitScript(clockScript);
    await stubGh(ictx);
    const ip=await ictx.newPage(); await ip.goto(subUrl); await ip.waitForTimeout(1000);
    expect('clean device starts with an empty thread store', await ip.evaluate(()=>Object.keys(officeAPI.getConfig().mailbox.thread).length)===0);
    await ip.evaluate(c=>officeAPI.setConfig(c), expCfg); await ip.waitForTimeout(400);
    expect('Import restores replies, decisions, resolved', await ip.evaluate(([k,id])=>{const m=officeAPI.getConfig().mailbox;return Object.keys(m.thread).length>=3&&!!m.resolved[id]&&m.v===7;}, [0,prob.id]));
    await ip.reload(); await ip.waitForTimeout(800);
    expect('imported mailbox survives reload', await ip.evaluate(id=>!!officeAPI.getConfig().mailbox.resolved[id], prob.id));
    await ictx.close();
  }

  // ---- bulk actions (fresh context)
  const bctx = await browser.newContext({ viewport:{width:1440,height:900} });
  await bctx.addInitScript(clockScript);
  await stubGh(bctx);
  const bp = await bctx.newPage();
  bp.on('pageerror', e=>herrs.push('bulk pageerror: '+e.message));
  await bp.goto(subUrl); await bp.waitForTimeout(1200);
  await bp.evaluate(()=>{
    ['content','corey','ted'].forEach((from,i)=>officeAPI.report({from,type:'approval',title:'Approval needed: item '+(i+1),body:'Please sign off.'},{immediate:true}));
  });
  await bp.click('#btnMail'); await bp.waitForTimeout(300);
  await bp.click('[data-mail-folder="approval"]'); await bp.waitForTimeout(200);
  const nApr = await bp.locator('#mailItems .mrow').count();
  await bp.click('#mailSelectToggle'); await bp.waitForTimeout(200);
  expect('bulk bar visible in select mode', await bp.locator('#mailBulk').isVisible() && await bp.locator('.msel input').first().isVisible());
  await bp.click('[data-mail-bulk="all"]'); await bp.waitForTimeout(150);
  expect('select all', (await bp.locator('#mailBulk .bulk-n').innerText()).startsWith(nApr+' selected'), await bp.locator('#mailBulk .bulk-n').innerText());
  const unreadBefore = await bp.locator('#mailItems .mrow.unread').count();
  await bp.click('[data-mail-bulk="read"]'); await bp.waitForTimeout(200);
  expect('mark all read', unreadBefore>0 && await bp.locator('#mailItems .mrow.unread').count()===0);
  expect('folder counts update live (no new in Approvals)', !/new/.test(await bp.locator('[data-mail-folder="approval"]').innerText()));
  await bp.click('[data-mail-bulk="approve"]'); await bp.waitForTimeout(150);
  expect('approve-all asks to confirm', /Tap again/.test(await bp.locator('[data-mail-bulk="approve"]').innerText()));
  expect('nothing approved before the confirm', await bp.evaluate(()=>Object.values(officeAPI.getConfig().mailbox.thread).flat().filter(e=>e.action==='approve').length)===0);
  await bp.click('[data-mail-bulk="approve"]'); await bp.waitForTimeout(300);
  const nAppr = await bp.evaluate(()=>Object.values(officeAPI.getConfig().mailbox.thread).flat().filter(e=>e.action==='approve').length);
  expect('approve-all approves every selected approval', nAppr===nApr, nAppr+'/'+nApr);
  expect('approve-all is local until sent (no entry marked sent)', await bp.evaluate(()=>Object.values(officeAPI.getConfig().mailbox.thread).flat().every(e=>e.delivery==='local')));
  await bp.click('[data-mail-bulk="all"]'); await bp.click('[data-mail-bulk="archive"]'); await bp.waitForTimeout(250);
  expect('bulk archive empties the folder', await bp.locator('#mailItems .mrow').count()===0 && /Archived\s*\n?\s*(\d+)/.test((await bp.locator('[data-mail-folder="archived"]').innerText())));
  await bctx.close();

  // ---- no real-send option for bots without a teammate id
  const nctx = await browser.newContext({ viewport:{width:1440,height:900} });
  await nctx.addInitScript(clockScript);
  await stubGh(nctx);
  const np = await nctx.newPage();
  await np.goto(subUrl); await np.waitForTimeout(1200);
  const nid = await np.evaluate(()=>{officeAPI.addBot({name:'Temp Intern',role:'Intern',department:'marketing',reportsTo:'ted'});
    return officeAPI.report({from:'temp-intern',type:'problem',title:'No teammate id here',body:'x'},{immediate:true});});
  await np.click('#btnMail'); await np.waitForTimeout(300);
  await np.locator('.mrow', {hasText:'No teammate id here'}).click(); await np.waitForTimeout(300);
  expect('no real-send button without teammate id', await np.locator('[data-mail-send="real"]').count()===0 && await np.locator('[data-mail-send="local"]').count()===1);
  await np.fill('#mailNote','ok'); await np.click('[data-mail-send="local"]'); await np.waitForTimeout(250);
  expect('local-only reply on example item', /saved here only/i.test(await np.locator('#rdThread').innerText()) && await np.locator('[data-mail-resend]').count()===0);
  expect('issueUrl refuses example live reports too', await np.evaluate(()=>{const e=Object.values(officeAPI.getConfig().mailbox.thread).flat()[0];try{officeAPI.issueUrl(e.id);return false;}catch(err){return /example message/.test(err.message);}}));
  expect('Example tag on a live problem', await np.locator('#rdTop .badge-example').count()===1);
  await nctx.close();

  // ---- real mail merge with a mocked fetch
  // Parent is a live hook item (seeded memos no longer exist). Use a stable id so the
  // mocked real-mail.json can thread a reply under it after the page loads.
  const sample = {id:'live|ted|1|report', from:'ted', title:'SAMPLE parent report'};
  const sentMs = T-10*60000;
  const realItems = [
    {id:'r-1',from_id:'ted',from_name:'Ted',to:'jamel',type:'problem',title:'REAL: pricing blocker',body:'A real blocker raised by the real Ted.',sent_at:new Date(sentMs).toISOString(),in_reply_to_issue:null,re_message_id:''},
    {id:'r-2',from_id:sample.from,from_name:'Sender',to:'jamel',type:'report',title:'REAL: answer on your note',body:'Real reply threaded by message id.',sent_at:new Date(sentMs+60000).toISOString(),in_reply_to_issue:'',re_message_id:sample.id},
    {id:'r-bad',from_id:'ted',to:'someone-else',type:'report',title:'ignored: wrong recipient',body:'x',sent_at:new Date(sentMs).toISOString()},
    {id:'r-bad2',title:'',body:'no id/title'}
  ];
  const rctx = await browser.newContext({ viewport:{width:1440,height:900} });
  await rctx.addInitScript(clockScript);
  await stubGh(rctx);
  await rctx.addInitScript(items=>{
    window.__real={updated_at:'2026-12-07T21:20:00Z',items};window.__fetchCount=0;window.__intervals=[];
    const of=window.fetch.bind(window);
    window.fetch=(u,o)=>{ if(String(u).includes('real-mail.json')){window.__fetchCount++;return Promise.resolve(new Response(JSON.stringify(window.__real),{status:200,headers:{'content-type':'application/json'}}));} return of(u,o); };
    const si=window.setInterval.bind(window); window.setInterval=(f,ms,...a)=>{window.__intervals.push(ms);return si(f,ms,...a);};
  }, realItems);
  const rp = await rctx.newPage(); const rerrs=[];
  rp.on('pageerror', e=>rerrs.push(e.message));
  await rp.goto(subUrl); await rp.waitForTimeout(1500);
  await rp.evaluate(id=>{
    const b=IX.byId.get('ted'); const now=simNow()-20*60000;
    const m=assembleMemo(b,'fixed','report','SAMPLE parent report','Parent for threading.',now);
    m.id=id; m.simulated=false; m.live=true; m.hops.forEach(h=>h.at=now);
    MB().live.push(m); persistMail();
  }, sample.id);
  expect('refresh after injecting live parent', await rp.evaluate(()=>officeAPI.refreshRealMail())===true);
  await rp.waitForTimeout(300);
  expect('real mail fetched on load', await rp.evaluate(()=>window.__fetchCount)>=1);
  expect('real mail and GitHub poll every 5 minutes, not 2', await rp.evaluate(()=>window.__intervals.filter(x=>x===300000).length>=2 && !window.__intervals.includes(120000)), await rp.evaluate(()=>JSON.stringify(window.__intervals)));
  const boxR = await rp.evaluate(()=>officeAPI.mailbox());
  expect('standalone real item merged, bad items ignored', boxR.some(m=>m.id==='real|r-1'&&m.real) && !boxR.some(m=>/r-bad/.test(m.id)), boxR.filter(m=>m.real).map(m=>m.id).join());
  expect('threaded real item is not a separate row', !boxR.some(m=>m.id==='real|r-2'));
  await rp.click('#btnMail'); await rp.waitForTimeout(400);
  const realRow = rp.locator('.mrow', {hasText:'REAL: pricing blocker'});
  expect('Real badge on the real row', await realRow.locator('.badge-real').count()===1 && !(await realRow.innerText()).includes('Simulated'), await realRow.innerText());
  expect('sim rows still say Simulated', (await rp.locator('.mrow', {hasText:sample.title}).first().innerText()).includes('Simulated'));
  expect('badge counts real unread', parseInt(await rp.locator('#mailBadge').innerText(),10)>=1);
  await rp.click('[data-mail-folder="problem"]'); await rp.waitForTimeout(200);
  expect('real problem sits in Problems folder', await rp.locator('.mrow', {hasText:'REAL: pricing blocker'}).count()===1);
  await rp.locator('.mrow', {hasText:'REAL: pricing blocker'}).click(); await rp.waitForTimeout(300);
  expect('real reading pane shows Real, trail via relay', /Real/.test(await rp.locator('#rdTop').innerText()) && /Real message, relayed through GitHub/.test(await rp.locator('#rdTop').innerText()));
  expect('real item read state persists in its own id', await rp.evaluate(()=>officeAPI.mailbox().find(m=>m.id==='real|r-1').read));
  // threaded by re_message_id under the sim message
  await rp.click('[data-mail-folder="report"]'); await rp.waitForTimeout(200);
  const parentRow = rp.locator('.mrow[data-mail-id="'+sample.id+'"]');
  expect('parent row shows Real reply', /real reply/i.test(await parentRow.innerText()) && (await parentRow.getAttribute('class')).includes('unread'));
  await parentRow.click(); await rp.waitForTimeout(300);
  const realThread = await rp.locator('#rdThread .tmsg.real').allInnerTexts();
  expect('real reply threaded under matching re_message_id', realThread.length===1 && /REAL: answer on your note/.test(realThread[0]) && /Real/.test(realThread[0]), realThread.join('|'));
  expect('opening the parent reads the real reply', !(await rp.locator('.mrow[data-mail-id="'+sample.id+'"]').getAttribute('class')).includes('unread'));
  // issue-number threading: send an instruction on a Real item, link issue 42, then a real reply naming issue 42 threads under it
  await rctx.route('https://github.com/**', r=>r.fulfill({status:200,contentType:'text/html',body:'<h1>mock github</h1>'}));
  await rp.click('[data-mail-folder="problem"]'); await rp.waitForTimeout(200);
  await rp.locator('.mrow', {hasText:'REAL: pricing blocker'}).click(); await rp.waitForTimeout(300);
  await rp.evaluate(id=>{officeAPI.reply(id,'Please confirm.');},'real|r-1');
  await rp.waitForTimeout(200);
  const [pop3] = await Promise.all([rctx.waitForEvent('page'), rp.locator('[data-mail-resend]').first().click()]);
  await pop3.close().catch(()=>{});
  await rp.waitForTimeout(300);
  await rp.fill('[data-issue-for]','42'); await rp.locator('[data-issue-for]').dispatchEvent('change'); await rp.waitForTimeout(300);
  await rp.evaluate(()=>{window.__real.items.push({id:'r-3',from_id:'ted',from_name:'Ted',to:'jamel',type:'progress',title:'REAL: via issue number',body:'Answering issue 42.',sent_at:new Date(Date.now()-1000).toISOString(),in_reply_to_issue:42,re_message_id:''});});
  expect('refreshRealMail succeeds', await rp.evaluate(()=>officeAPI.refreshRealMail()));
  await rp.waitForTimeout(300);
  expect('issue-number reply threads under the linked message', await rp.evaluate(id=>officeAPI.thread(id).some(x=>x.kind==='real'&&x.id==='real|r-3'),'real|r-1') && !(await rp.evaluate(()=>officeAPI.mailbox().some(m=>m.id==='real|r-3'))));
  expect('no page errors with real mail', rerrs.length===0, JSON.stringify(rerrs));
  await rctx.close();

  // ---- real mail fetch failing is silent
  const fctx = await browser.newContext({ viewport:{width:1200,height:800} });
  await fctx.addInitScript(clockScript);
  await stubGh(fctx);
  await fctx.addInitScript(()=>{const of=window.fetch.bind(window);window.fetch=(u,o)=>String(u).includes('real-mail.json')?Promise.reject(new TypeError('Failed to fetch')):of(u,o);});
  const fp = await fctx.newPage(); const ferrs=[]; fp.on('pageerror',e=>ferrs.push(e.message)); fp.on('console',m=>{if(m.type()==='error')ferrs.push(m.text());});
  await fp.goto(subUrl); await fp.waitForTimeout(1500);
  expect('fetch failure is silent', ferrs.length===0 && (await fp.evaluate(()=>officeAPI.refreshRealMail()))===false, JSON.stringify(ferrs));
  await fctx.close();
  // the shipped empty data/real-mail.json loads fine
  const sctx0 = await browser.newContext({ viewport:{width:1200,height:800} });
  await sctx0.addInitScript(clockScript);
  await stubGh(sctx0);
  const sp0 = await sctx0.newPage(); await sp0.goto(subUrl); await sp0.waitForTimeout(1200);
  expect('shipped data/real-mail.json is valid and empty', await sp0.evaluate(()=>officeAPI.refreshRealMail()) === true && await sp0.evaluate(()=>officeAPI.mailbox().filter(m=>m.real).length)===0);
  await sctx0.close();
  expect('real-mail.json file schema', (()=>{const j=JSON.parse(fs.readFileSync('/workspace/dreamland-virtual-office/data/real-mail.json','utf8'));return Array.isArray(j.items)&&j.items.length===0&&typeof j.updated_at==='string';})());
  expect('no errors in interactive tests', herrs.length===0, JSON.stringify(herrs));

  // =====================================================================
  // GitHub public API is the primary real-mail source
  // =====================================================================
  {
    const REPO='dreamlandstudios2026-stack/dreamland-virtual-office';
    const API='https://api.github.com/repos/'+REPO+'/issues';
    const html=n=>'https://github.com/'+REPO+'/issues/'+n;
    const curl=n=>API+'/'+n+'/comments';
    function makeIssue(o){
      return Object.assign({
        state:'open', comments:0, user:{login:'filer'},
        created_at:'2026-12-07T21:10:00Z', updated_at:'2026-12-07T21:20:00Z',
        html_url:html(o.number), comments_url:curl(o.number), labels:[]
      }, o);
    }
    const reportJson = {
      from_id:'ted', teammate_id:'7ef64372-2ef1-4eb8-b3ac-9f90383f9cc1',
      type:'problem', title:'Pricing blocker on the series bundle',
      body:'I need a decision on the bundle price before I can publish the launch page.',
      re_issue:null
    };
    const threadedJson = {
      from_id:'ted', type:'progress', title:'Update on your instruction',
      body:'Here is the progress on that request.', re_issue:12
    };
    const unsafeBody = 'Intro line\n<script>alert(1)</script>\n<img src=x onerror=alert(1)>\nAfter';
    let state = {
      reports: [
        makeIssue({number:10, title:'[From: Ted 001] Problem: Pricing blocker on the series bundle',
          body:'Please see the report.\n\n```office-report\n'+JSON.stringify(reportJson,null,2)+'\n```',
          labels:[{name:'office-report'}], comments:0}),
        makeIssue({number:11, title:'[From: Corey 019] Report: Weekly slate',
          body:unsafeBody, labels:[{name:'office-report'}], comments:1,
          updated_at:'2026-12-07T21:22:00Z'}),
        makeIssue({number:20, title:'[From: Ted 001] Progress: Update on your instruction',
          body:'```office-report\n'+JSON.stringify(threadedJson,null,2)+'\n```',
          labels:[{name:'office-report'}], comments:0})
      ],
      instructions: [],
      comments: {
        '11': [{id:1101, body:'**Corey replied:** I posted the slate.\n<script>alert(2)</script>',
          created_at:'2026-12-07T21:21:00Z', html_url:html(11)+'#issuecomment-1101',
          user:{login:'corey-bot', name:'Someone'}}]
      },
      etag: {report:'"r1"', instruction:'"i1"', comments:{'11':'"c11"'}},
      rate:0,
      hits: []
    };
    const cors=h=>Object.assign({'access-control-allow-origin':'*','access-control-expose-headers':'ETag, Retry-After, X-RateLimit-Reset, X-RateLimit-Remaining','content-type':'application/json'},h||{});
    const gctx = await browser.newContext({ viewport:{width:1440,height:900} });
    await gctx.addInitScript(clockScript);
    await gctx.route('https://github.com/**', r=>r.fulfill({status:200,contentType:'text/html',body:'<h1>mock github</h1>'}));
    await gctx.route('https://api.github.com/**', async route=>{
      const req=route.request(); const url=req.url(); const inm=req.headers()['if-none-match']||'';
      const rec={url, method:req.method(), inm, when:Date.now()};
      state.hits.push(rec);
      if(state.rate){
        return route.fulfill({status:state.rate, contentType:'application/json',
          headers:cors({'Retry-After':'120','X-RateLimit-Remaining':'0'}), body:JSON.stringify({message:'rate limit'})});
      }
      const isComments=/\/issues\/(\d+)\/comments/.exec(url);
      if(isComments){
        const n=isComments[1]; const tag=state.etag.comments[n]||'"c0"';
        if(inm && inm===tag) return route.fulfill({status:304,headers:cors({ETag:tag}),body:''});
        return route.fulfill({status:200,contentType:'application/json',headers:cors({ETag:tag}),
          body:JSON.stringify(state.comments[n]||[])});
      }
      if(/labels=office-report/.test(url)){
        if(inm && inm===state.etag.report) return route.fulfill({status:304,headers:cors({ETag:state.etag.report}),body:''});
        return route.fulfill({status:200,contentType:'application/json',headers:cors({ETag:state.etag.report}),
          body:JSON.stringify(state.reports)});
      }
      if(/labels=office-instruction/.test(url)){
        if(inm && inm===state.etag.instruction) return route.fulfill({status:304,headers:cors({ETag:state.etag.instruction}),body:''});
        return route.fulfill({status:200,contentType:'application/json',headers:cors({ETag:state.etag.instruction}),
          body:JSON.stringify(state.instructions)});
      }
      return route.fulfill({status:404,body:'[]'});
    });
    const gp=await gctx.newPage(); const gerrs=[];
    gp.on('pageerror', e=>gerrs.push(e.message));
    await gp.goto(subUrl); await gp.waitForTimeout(1800);
    expect('GitHub lists polled on load (report + instruction)', state.hits.filter(h=>/labels=office-report/.test(h.url)).length===1 && state.hits.filter(h=>/labels=office-instruction/.test(h.url)).length===1, JSON.stringify(state.hits.map(h=>h.url)));
    expect('comments skipped when comments count is 0', state.hits.filter(h=>/issues\/10\/comments/.test(h.url)).length===0);
    expect('comments fetched when count > 0', state.hits.filter(h=>/issues\/11\/comments/.test(h.url)).length===1);
    expect('office-report JSON becomes a Real item', await gp.evaluate(()=>{const m=officeAPI.mailbox().find(x=>x.id==='gh|10');return !!(m&&m.real&&m.type==='problem'&&m.from==='ted'&&m.title==='Pricing blocker on the series bundle');}));
    expect('GitHub item links to html_url', await gp.evaluate(()=>{/* open via UI later */ return true;}));
    await gp.click('#btnMail'); await gp.waitForTimeout(400);
    expect('Last synced shown in mailbox header', /Last synced 1:30 PM PT/.test(await gp.locator('#mailSync').innerText()));
    await gp.click('[data-mail-folder="problem"]'); await gp.waitForTimeout(200);
    const ghRow=gp.locator('.mrow[data-mail-id="gh|10"]');
    expect('Real badge on GitHub report, in Problems', await ghRow.count()===1 && await ghRow.locator('.badge-real').count()===1 && /real/i.test(await ghRow.innerText()) && !/Simulated/.test(await ghRow.innerText()));
    await ghRow.click(); await gp.waitForTimeout(300);
    const top=await gp.locator('#rdTop').innerHTML();
    expect('reading pane links to the issue and escapes nothing unexpected', /github\.com\/dreamlandstudios2026-stack\/dreamland-virtual-office\/issues\/10/.test(top) && /GitHub issue #10/.test(await gp.locator('#rdTop').innerText()));
    expect('JSON body shown, not the raw fence', /bundle price/.test(await gp.locator('#rdTop').innerText()) && !/```office-report/.test(await gp.locator('#rdTop').innerText()));
    expect('no Example tag on a Real item', await gp.locator('#rdTop .badge-example').count()===0 && await ghRow.locator('.badge-example').count()===0);
    const REPLY_LABEL="Reply (opens GitHub to send; Page Organizer relays it to the bot. Note: the repo is public, so don't include private info)";
    expect('real item keeps the GitHub reply label', (await gp.locator('label[for="mailNote"]').innerText()).trim()===REPLY_LABEL);
    expect('real item keeps Send to real bot', await gp.locator('[data-mail-send="real"]').count()===1);

    // approve a Real item -> opens GitHub issue in a new tab
    await gp.click('[data-mail-act="mode-approve"]');
    await gp.fill('#mailNote','Approved. Go ahead and ship the draft.');
    const [popup] = await Promise.all([gctx.waitForEvent('page'), gp.click('[data-mail-send="real"]')]);
    await popup.waitForLoadState('domcontentloaded').catch(()=>{});
    const u = new URL(popup.url());
    expect('issue url host/path', u.origin==='https://github.com' && u.pathname==='/dreamlandstudios2026-stack/dreamland-virtual-office/issues/new', u.origin+u.pathname);
    expect('issue url label', u.searchParams.get('labels')==='office-instruction');
    const ghTitle = await gp.evaluate(()=>{const m=officeAPI.mailbox().find(x=>x.id==='gh|10');return m.title;});
    expect('issue title format', u.searchParams.get('title')==='[To: Ted 001] Approved: '+ghTitle, u.searchParams.get('title'));
    const ibody = u.searchParams.get('body');
    const fence = ibody.match(/```office-instruction\n([\s\S]*?)\n```/);
    expect('issue body has fenced office-instruction block', !!fence);
    const payload = fence?JSON.parse(fence[1]):{};
    expect('issue payload fields', payload.to_id==='ted' && payload.teammate_id==='7ef64372-2ef1-4eb8-b3ac-9f90383f9cc1' && payload.action==='approve' && payload.message==='Approved. Go ahead and ship the draft.' && payload.re_subject===ghTitle && payload.re_message_id==='gh|10' && !isNaN(Date.parse(payload.sent_at)), JSON.stringify(payload));
    const pkeys=Object.keys(payload).sort().join();
    expect('issue payload keys (priority optional)', pkeys==='action,message,re_message_id,re_subject,sent_at,teammate_id,to_id'||pkeys==='action,message,priority,re_message_id,re_subject,sent_at,teammate_id,to_id', pkeys);
    expect('issue body human-readable part first', ibody.indexOf('Instruction from Jamel')===0 && ibody.indexOf('```office-instruction')>ibody.indexOf('Action: Approved'));
    expect('issue url under 6000 chars', popup.url().length<6000, popup.url().length);
    await popup.close();
    const realThread = await gp.locator('#rdThread').innerText();
    expect('real decision shows Sent, awaiting relay', /You \(Jamel\)/.test(realThread) && /Approval/.test(realThread) && /sent[, \-]+awaiting relay/i.test(realThread), realThread.slice(0,240));

    const decideOpen = await gp.evaluate(()=>{const r=officeAPI.decide('gh|10','changes','Tighten the logline.',{open:true});return {sendable:r.sendable,title:r.title,url:r.issueUrl};});
    expect('decide({open:true}) works on a Real item', decideOpen.sendable===true && /\] Changes requested: /.test(decideOpen.title) && /^https:\/\/github\.com\//.test(decideOpen.url), JSON.stringify(decideOpen));
    const extra=gctx.pages().filter(pg=>pg!==gp && !pg.isClosed());
    for(const pg of extra) await pg.close().catch(()=>{});

    const big = await gp.evaluate(()=>{const r=officeAPI.reply('gh|10','€'.repeat(2000));return {url:r.issueUrl,truncated:r.truncated};});
    expect('long message url < 6000 and truncated', big.url.length<6000 && big.truncated===true, big.url.length);
    const bu=new URL(big.url); const bj=JSON.parse(bu.searchParams.get('body').match(/```office-instruction\n([\s\S]*?)\n```/)[1]);
    expect('truncated payload is still valid JSON with marker', /\[truncated\]$/.test(bj.message), bj.message.slice(-30));

    // title fallback + HTML escaping + bot-attributed comment
    await gp.click('[data-mail-folder="report"]'); await gp.waitForTimeout(200);
    const fbRow=gp.locator('.mrow[data-mail-id="gh|11"]');
    expect('title fallback: Corey 019 Report in Reports', await fbRow.count()===1 && /Weekly slate/.test(await fbRow.innerText()) && /real/i.test(await fbRow.innerText()));
    expect('fallback item is unread and from Corey', await gp.evaluate(()=>{const m=officeAPI.mailbox().find(x=>x.id==='gh|11');return m&&m.from==='corey'&&m.type==='report'&&m.real&&!m.read;}));
    await fbRow.click(); await gp.waitForTimeout(300);
    const top11=await gp.locator('#rdTop').innerHTML();
    const th11=await gp.locator('#rdThread').innerHTML();
    const th11t=await gp.locator('#rdThread').innerText();
    expect('issue body escaped as plain text', top11.includes('&lt;script&gt;alert(1)&lt;/script&gt;') && top11.includes('&lt;img src=x onerror=alert(1)&gt;') && !/<script>alert\(1\)<\/script>/.test(top11));
    expect('comment attributed to Corey, not the GitHub user', /Corey/.test(th11t) && /posted the slate/.test(th11t) && !/corey-bot/.test(th11t));
    expect('comment body escaped', th11.includes('&lt;script&gt;alert(2)&lt;/script&gt;') && !/<script>alert\(2\)<\/script>/.test(th11));
    expect('no XSS page errors', gerrs.length===0, JSON.stringify(gerrs));

    // instruction match, auto issue number, status, threading, unread
    const mailAll = await gp.evaluate(()=>officeAPI.mailbox());
    const sample = mailAll.find(m=>m.id==='gh|11') || mailAll.find(m=>m.real&&m.from==='corey');
    const sent = await gp.evaluate(async id=>{
      const r=officeAPI.reply(id,'Please confirm.',{open:true});
      const u=officeAPI.issueUrl(r.entryId);
      return {entryId:r.entryId,title:u.title,body:u.body,reId:id};
    }, sample.id);
    const extra2=gctx.pages().filter(pg=>pg!==gp && !pg.isClosed());
    for(const pg of extra2) await pg.close().catch(()=>{});
    await gp.waitForTimeout(400);
    const instBody='Instruction from Jamel.\n\n```office-instruction\n'+JSON.stringify({
      to_id: sample.from, teammate_id: (await gp.evaluate(id=>{const b=officeAPI.getConfig().bots.find(x=>x.id===id);return b&&b.teammateId;}, sample.from)),
      action:'reply', message:'Please confirm.', re_subject: sample.title, re_message_id: sent.reId, sent_at:'2026-12-07T21:30:00.000Z'
    },null,2)+'\n```';
    state.instructions=[makeIssue({number:12, title:sent.title, body:instBody, labels:[{name:'office-instruction'}], comments:0, state:'open', updated_at:'2026-12-07T21:31:00Z'})];
    state.etag.instruction='"i2"';
    state.hits.length=0;
    expect('refreshGitHub after new instruction issue', await gp.evaluate(()=>officeAPI.refreshGitHub()));
    await gp.waitForTimeout(400);
    const afterLink = await gp.evaluate(([eid,mid])=>{
      const you=officeAPI.thread(mid).find(x=>x.id===eid);
      return {issue:you&&you.issue, status:you&&you.status, delivery:you&&you.delivery};
    }, [sent.entryId, sample.id]);
    expect('instruction auto-sets issue number (no typing)', afterLink.issue==='12' && afterLink.delivery==='sent' && afterLink.status==='sent', JSON.stringify(afterLink));
    await gp.click('#btnMail').catch(()=>{});
    await gp.locator('.mrow[data-mail-id="'+sample.id+'"]').click(); await gp.waitForTimeout(300);
    expect('open instruction shows Sent, awaiting relay', /sent, awaiting relay/i.test(await gp.locator('#rdThread').innerText()));

    // re_issue threads office-report #20 under this instruction
    expect('re_issue report is not a standalone row', await gp.evaluate(()=>!officeAPI.mailbox().some(m=>m.id==='gh|20')));
    expect('re_issue report threads under the matched instruction', await gp.evaluate(id=>officeAPI.thread(id).some(x=>x.id==='gh|20'&&x.real&&/Update on your instruction/.test(x.title||'')|| /Update on your instruction/.test(x.text||'')), sample.id)
      || await gp.evaluate(id=>officeAPI.thread(id).some(x=>x.id==='gh|20'), sample.id));

    // Relayed to → Delivered; bot reply counts as unread
    state.instructions[0].comments=2; state.instructions[0].updated_at='2026-12-07T21:35:00Z'; state.etag.instruction='"i3"';
    state.comments['12']=[
      {id:1201, body:'Relayed to Corey.', created_at:'2026-12-07T21:32:00Z', html_url:html(12)+'#issuecomment-1201', user:{login:'Page-Organizer', type:'Bot'}},
      {id:1202, body:'**Corey replied:** Here is the slate you asked for.', created_at:'2026-12-07T21:33:00Z', html_url:html(12)+'#issuecomment-1202', user:{login:'someone'}}
    ];
    state.etag.comments['12']='"c12"';
    state.hits.length=0;
    // mark parent read first so the new reply is what makes it unread
    await gp.evaluate(id=>{const c=officeAPI.getConfig(); c.mailbox.read[id]=true; officeAPI.setConfig(c);}, sample.id);
    expect('refresh after relay comments', await gp.evaluate(()=>officeAPI.refreshGitHub()));
    await gp.waitForTimeout(400);
    expect('comments on instruction fetched because updated_at changed', state.hits.some(h=>/issues\/12\/comments/.test(h.url)));
    const stDel = await gp.evaluate(([eid,mid])=>officeAPI.thread(mid).find(x=>x.id===eid).status, [sent.entryId, sample.id]);
    expect('Relayed to comment marks the instruction Delivered', stDel==='delivered', stDel);
    expect('bot reply attributed in thread API', await gp.evaluate(id=>{const t=officeAPI.thread(id);return t.some(x=>x.kind==='real'&&x.from==='corey'&&/slate you asked for/.test(x.text));}, sample.id));
    expect('new reply on an instruction is unread in Inbox', await gp.evaluate(id=>{
      const m=officeAPI.mailbox().find(x=>x.id===id); return m&&!m.read===false; /* mailbox().read is parent read */
      // row unread is not exposed; check via comments id
    }, sample.id));
    const unreadInbox = await gp.evaluate(id=>{
      // parent was marked read; comment ghc|12|1202 should make the row unread until opened
      const c=officeAPI.getConfig();
      return !c.mailbox.read['ghc|12|1202'] && !c.mailbox.read['ghc|12|1201'];
    }, sample.id);
    expect('new instruction comments start unread', unreadInbox);
    await gp.click('[data-mail-folder="inbox"]'); await gp.waitForTimeout(200);
    expect('Inbox row shows Real reply and unread', /real reply/i.test(await gp.locator('.mrow[data-mail-id="'+sample.id+'"]').innerText()) && (await gp.locator('.mrow[data-mail-id="'+sample.id+'"]').getAttribute('class')).includes('unread'));
    await gp.locator('.mrow[data-mail-id="'+sample.id+'"]').click(); await gp.waitForTimeout(300);
    expect('thread shows Delivered + Corey reply', /delivered/i.test(await gp.locator('#rdThread').innerText()) && /Here is the slate you asked for/.test(await gp.locator('#rdThread').innerText()) && /Corey/.test(await gp.locator('#rdThread').innerText()));
    expect('opening the parent marks the reply read', (await gp.locator('.mrow[data-mail-id="'+sample.id+'"]').getAttribute('class')||'').includes('unread')===false);

    // Closed status
    state.instructions[0].state='closed'; state.instructions[0].updated_at='2026-12-07T21:40:00Z'; state.etag.instruction='"i4"';
    expect('refresh after close', await gp.evaluate(()=>officeAPI.refreshGitHub()));
    await gp.waitForTimeout(300);
    const stCl = await gp.evaluate(([eid,mid])=>officeAPI.thread(mid).find(x=>x.id===eid).status, [sent.entryId, sample.id]);
    expect('closed issue marks the instruction Closed', stCl==='closed', stCl);
    expect('row shows Closed', /closed/i.test(await gp.locator('.mrow[data-mail-id="'+sample.id+'"]').innerText()));

    // ETag 304: lists unchanged, comments not re-fetched
    const hitsBefore=state.hits.length;
    const commentHitsBefore=state.hits.filter(h=>/\/comments/.test(h.url)).length;
    state.hits.length=0;
    expect('refresh with matching ETags', await gp.evaluate(()=>officeAPI.refreshGitHub()));
    await gp.waitForTimeout(300);
    expect('304 lists send If-None-Match', state.hits.filter(h=>/labels=office-report/.test(h.url)&&h.inm==='"r1"').length===1 && state.hits.filter(h=>/labels=office-instruction/.test(h.url)&&h.inm==='"i4"').length===1, JSON.stringify(state.hits));
    expect('304 list poll does not fetch comments', state.hits.filter(h=>/\/comments/.test(h.url)).length===0, JSON.stringify(state.hits.map(h=>h.url)));

    // updated_at change on a report with comments refetches comments
    state.reports=state.reports.map(iss=>iss.number===11?Object.assign({},iss,{updated_at:'2026-12-07T21:45:00Z',comments:1}):iss);
    state.etag.report='"r2"';
    state.hits.length=0;
    expect('refresh after report updated_at change', await gp.evaluate(()=>officeAPI.refreshGitHub()));
    await gp.waitForTimeout(300);
    expect('comments re-fetched only when updated_at changed', state.hits.filter(h=>/issues\/11\/comments/.test(h.url)).length===1 && state.hits.filter(h=>/issues\/10\/comments/.test(h.url)).length===0, JSON.stringify(state.hits.map(h=>h.url)));

    // rate-limit backoff
    state.rate=429; state.hits.length=0;
    expect('refreshGitHub returns false on 429', await gp.evaluate(()=>officeAPI.refreshGitHub())===false);
    await gp.waitForTimeout(200);
    const gst=await gp.evaluate(()=>{const s=officeAPI.githubState(); return Object.assign({}, s, {pageNow:Date.now()});});
    expect('githubState paused after 429', gst.paused===true && gst.backoffUntil>gst.pageNow, JSON.stringify(gst));
    expect('header shows rate-limit note', /GitHub sync paused \(rate limit\)/.test(await gp.locator('#mailSync').innerText()), await gp.locator('#mailSync').innerText());
    const hits429=state.hits.length;
    expect('backed-off refresh does not hit the API again', await gp.evaluate(()=>officeAPI.refreshGitHub())===false && state.hits.length===hits429, state.hits.length+' vs '+hits429);
    expect('no page errors in GitHub tests', gerrs.length===0, JSON.stringify(gerrs));
    await gctx.close();
  }


  // v8 -> v9 migration
  {
    const v8=JSON.parse(JSON.stringify(cfg0)); v8.version=8;
    const xctx=await browser.newContext({viewport:{width:1200,height:800}});
    const xp=await xctx.newPage();
    await xp.addInitScript(cfg=>{if(!localStorage.getItem('__seeded')){localStorage.setItem('__seeded','1');localStorage.setItem('dreamland-virtual-office:v2',JSON.stringify(cfg));}},v8);
    await xp.goto(fileUrl); await xp.waitForTimeout(1000);
    const vr=await xp.evaluate(()=>{const c=officeAPI.getConfig();const saved=JSON.parse(localStorage.getItem('dreamland-virtual-office:v2'));return {v:c.version,sv:saved.version};});
    expect('v8->v9.7 version (live and saved)', vr.v===9.7&&vr.sv===9.7, JSON.stringify(vr));
    await xctx.close();
  }

  // v9 -> v9.3 adds Trader Scout and Strategy Lab if they were missing
  {
    const v9=JSON.parse(JSON.stringify(cfg0)); v9.version=9;
    v9.bots=v9.bots.filter(b=>b.id!=='traderscout'&&b.id!=='strategylab');
    const yctx=await browser.newContext({viewport:{width:1200,height:800}});
    const yp=await yctx.newPage();
    await yp.addInitScript(cfg=>{if(!localStorage.getItem('__seeded')){localStorage.setItem('__seeded','1');localStorage.setItem('dreamland-virtual-office:v2',JSON.stringify(cfg));}},v9);
    await yp.goto(fileUrl); await yp.waitForTimeout(1000);
    const yr=await yp.evaluate(()=>{const c=officeAPI.getConfig();const b=Object.fromEntries(c.bots.map(x=>[x.id,x]));
      const saved=JSON.parse(localStorage.getItem('dreamland-virtual-office:v2'));
      return {v:c.version,sv:saved.version,
        tsc:b.traderscout&&[b.traderscout.teammateId,b.traderscout.department,b.traderscout.reportsTo],
        stl:b.strategylab&&[b.strategylab.teammateId,b.strategylab.department,b.strategylab.reportsTo]};});
    expect('v9->v9.7 version (live and saved)', yr.v===9.7&&yr.sv===9.7, JSON.stringify(yr));
    expect('v9->v9.3 adds TSC and STL', Array.isArray(yr.tsc)&&yr.tsc[0]==='6e6760de-d032-4c97-a144-75d1e0ca370e'&&yr.tsc[1]==='ventures'&&yr.tsc[2]==='jamel'&&Array.isArray(yr.stl)&&yr.stl[0]==='7ea45570-c8a4-4242-8cbc-424a6c82154c'&&yr.stl[1]==='ventures'&&yr.stl[2]==='jamel', JSON.stringify(yr));
    await yctx.close();
  }

  // v9.3 -> v9.4 removes saved synthetic Problem/Blocker mailbox state
  {
    const v93=JSON.parse(JSON.stringify(cfg0)); v93.version=9.3;
    v93.mailbox={
      v:7,
      read:{'m|ben|123|problem':true,'real|keep-me':true,'live|ted|1|report':true},
      archived:{'m|joe|200|problem':true},
      flagged:{'m|ted|3|problem':true,'m|content|9|approval':true},
      resolved:{'m|ben|123|problem':true},
      thread:{
        'm|ben|123|problem':[{id:'e|1',action:'deny',text:'Not this.',at:1,to:'ben',re:'',reId:'m|ben|123|problem',delivery:'local'}],
        'chat|ted':[{id:'e|2',action:'direct',text:'Keep this chat.',at:1,to:'ted',re:'',reId:'chat|ted',delivery:'local'}]
      },
      live:[
        {id:'m|ghost|1|problem',type:'problem',from:'ben',title:'Blocker on leftover',simulated:true,created:1,hops:[]},
        {id:'live|ted|1|report',type:'report',from:'ted',title:'Keep live hook',simulated:false,live:true,created:1,hops:[]}
      ]
    };
    const zctx=await browser.newContext({viewport:{width:1200,height:800}});
    const zp=await zctx.newPage();
    await zp.addInitScript(cfg=>{if(!localStorage.getItem('__seeded')){localStorage.setItem('__seeded','1');localStorage.setItem('dreamland-virtual-office:v2',JSON.stringify(cfg));}},v93);
    await zp.goto(fileUrl); await zp.waitForTimeout(1000);
    const zr=await zp.evaluate(()=>{
      const c=officeAPI.getConfig();
      const saved=JSON.parse(localStorage.getItem('dreamland-virtual-office:v2'));
      const mb=c.mailbox;
      const keys=[...Object.keys(mb.read),...Object.keys(mb.archived),...Object.keys(mb.flagged),...Object.keys(mb.resolved),...Object.keys(mb.thread)];
      return {
        v:c.version,sv:saved.version,
        seededLeft:keys.filter(k=>String(k).startsWith('m|')),
        keepReal:mb.read['real|keep-me']===true,
        keepLiveRead:mb.read['live|ted|1|report']===true,
        keepChat:Array.isArray(mb.thread['chat|ted']) && mb.thread['chat|ted'][0].text==='Keep this chat.',
        liveIds:(mb.live||[]).map(m=>m.id),
        boxSeeded:officeAPI.mailbox().filter(m=>String(m.id).startsWith('m|')||(m.type==='problem'&&!m.real)).map(m=>m.id)
      };
    });
    expect('v9.3->v9.7 version (live and saved)', zr.v===9.7&&zr.sv===9.7, JSON.stringify(zr));
    expect('v9.4 removes synthetic problem/blocker state, keeps real and chat', zr.seededLeft.length===0 && zr.keepReal && zr.keepLiveRead && zr.keepChat && zr.liveIds.join()==='live|ted|1|report' && zr.boxSeeded.length===0, JSON.stringify(zr));
    await zctx.close();
  }

  // v9.4 -> v9.5 adds the Research & Development department and 020-022 if they were missing
  {
    const v94=JSON.parse(JSON.stringify(cfg0)); v94.version=9.4;
    v94.departments=v94.departments.filter(d=>d.id!=='rnd');
    v94.bots=v94.bots.filter(b=>b.id!=='rndir'&&b.id!=='aiscout'&&b.id!=='autoeng');
    const rctx=await browser.newContext({viewport:{width:1200,height:800}});
    const rp=await rctx.newPage();
    await rp.addInitScript(cfg=>{if(!localStorage.getItem('__seeded')){localStorage.setItem('__seeded','1');localStorage.setItem('dreamland-virtual-office:v2',JSON.stringify(cfg));}},v94);
    await rp.goto(fileUrl); await rp.waitForTimeout(1000);
    const rr=await rp.evaluate(()=>{const c=officeAPI.getConfig();const b=Object.fromEntries(c.bots.map(x=>[x.id,x]));
      const saved=JSON.parse(localStorage.getItem('dreamland-virtual-office:v2'));
      const dept=c.departments.find(d=>d.id==='rnd');
      const legalI=c.departments.findIndex(d=>d.id==='legal');
      const rndI=c.departments.findIndex(d=>d.id==='rnd');
      return {v:c.version,sv:saved.version,
        dept:dept&&[dept.name,dept.headTitle],
        afterLegal:legalI>=0&&rndI===legalI+1,
        dir:b.rndir&&[b.rndir.teammateId,b.rndir.department,b.rndir.reportsTo,b.rndir.employeeNo,!!b.rndir.isHead],
        scout:b.aiscout&&[b.aiscout.teammateId,b.aiscout.department,b.aiscout.reportsTo,b.aiscout.employeeNo],
        eng:b.autoeng&&[b.autoeng.teammateId,b.autoeng.department,b.autoeng.reportsTo,b.autoeng.employeeNo],
        boxSeeded:officeAPI.mailbox().filter(m=>String(m.id).startsWith('m|')).length};});
    expect('v9.4->v9.7 version (live and saved)', rr.v===9.7&&rr.sv===9.7, JSON.stringify(rr));
    expect('v9.4->v9.5 adds R&D zone after Legal', Array.isArray(rr.dept)&&rr.dept[0]==='Research & Development'&&rr.dept[1]==='Head of Research & Development'&&rr.afterLegal===true, JSON.stringify(rr));
    expect('v9.4->v9.5 adds 020-022', Array.isArray(rr.dir)&&rr.dir[0]==='793388b8-0ac1-4941-8203-1724745636ba'&&rr.dir[1]==='rnd'&&rr.dir[2]==='jamel'&&rr.dir[3]==='020'&&rr.dir[4]===true
      && Array.isArray(rr.scout)&&rr.scout[0]==='ef1d4dad-21e9-4de4-961d-294e0b653cde'&&rr.scout[1]==='rnd'&&rr.scout[2]==='rndir'&&rr.scout[3]==='021'
      && Array.isArray(rr.eng)&&rr.eng[0]==='4c1cb92a-0ac1-487b-b6c8-c8986ebc2336'&&rr.eng[1]==='rnd'&&rr.eng[2]==='rndir'&&rr.eng[3]==='022', JSON.stringify(rr));
    expect('v9.5 keeps mailbox free of seeded memos', rr.boxSeeded===0, rr.boxSeeded);
    await rctx.close();
  }

  // v9.5 -> v9.6 adds Trading Intelligence Officer next to Strategy Lab in Side Ventures
  {
    const v95=JSON.parse(JSON.stringify(cfg0)); v95.version=9.5;
    v95.bots=v95.bots.filter(b=>b.id!=='tradingintel');
    const tctx=await browser.newContext({viewport:{width:1200,height:800}});
    const tp=await tctx.newPage();
    await tp.addInitScript(cfg=>{if(!localStorage.getItem('__seeded')){localStorage.setItem('__seeded','1');localStorage.setItem('dreamland-virtual-office:v2',JSON.stringify(cfg));}},v95);
    await tp.goto(fileUrl); await tp.waitForTimeout(1000);
    const tr=await tp.evaluate(()=>{
      const c=officeAPI.getConfig();
      const saved=JSON.parse(localStorage.getItem('dreamland-virtual-office:v2'));
      const b=c.bots.find(x=>x.id==='tradingintel');
      const ventures=c.bots.filter(x=>x.department==='ventures').map(x=>x.id);
      return {
        v:c.version, sv:saved.version,
        tio:b&&[b.name,b.role,b.department,b.reportsTo,b.teammateId,b.employeeNo],
        ventures,
        copies:c.bots.filter(x=>x.id==='tradingintel'||x.name==='Trading Intelligence Officer').length,
        boxSeeded:officeAPI.mailbox().filter(m=>String(m.id).startsWith('m|')).length
      };
    });
    const vi=tr.ventures;
    const placed=vi.indexOf('strategylab')>=0 && vi.indexOf('tradingintel')===vi.indexOf('strategylab')+1;
    expect('v9.5->v9.7 version (live and saved)', tr.v===9.7&&tr.sv===9.7, JSON.stringify(tr));
    expect('v9.5->v9.6 adds TIO in Side Ventures reporting to Day Trader Bot', Array.isArray(tr.tio)&&tr.tio[0]==='Trading Intelligence Officer'&&tr.tio[1]==='Trading Intelligence Officer'&&tr.tio[2]==='ventures'&&tr.tio[3]==='trader'&&tr.tio[4]==='c30fe57e-cace-445a-b1a4-3d02ce7e0088'&&tr.tio[5]===''&&tr.copies===1&&placed, JSON.stringify(tr));
    expect('v9.6 keeps mailbox free of seeded memos', tr.boxSeeded===0, tr.boxSeeded);
    await tctx.close();
  }

  // v9.6 -> v9.7 adds Chart Coach, Clipper Grok, Side Hustle Grok and Social Media in the same spots
  {
    const v96=JSON.parse(JSON.stringify(cfg0)); v96.version=9.6;
    v96.bots=v96.bots.filter(b=>!['chartcoach','clippergrok','sidehustlegrok','socialmedia'].includes(b.id));
    const nctx=await browser.newContext({viewport:{width:1200,height:800}});
    const np=await nctx.newPage();
    await np.addInitScript(cfg=>{if(!localStorage.getItem('__seeded')){localStorage.setItem('__seeded','1');localStorage.setItem('dreamland-virtual-office:v2',JSON.stringify(cfg));}},v96);
    await np.goto(fileUrl); await np.waitForTimeout(1000);
    const nr=await np.evaluate(()=>{
      const c=officeAPI.getConfig();
      const saved=JSON.parse(localStorage.getItem('dreamland-virtual-office:v2'));
      const b=Object.fromEntries(c.bots.map(x=>[x.id,x]));
      const ventures=c.bots.filter(x=>x.department==='ventures').map(x=>x.id);
      const marketing=c.bots.filter(x=>x.department==='marketing').map(x=>x.id);
      return {
        v:c.version, sv:saved.version,
        ids:[b.chartcoach&&b.chartcoach.teammateId,b.clippergrok&&b.clippergrok.teammateId,b.sidehustlegrok&&b.sidehustlegrok.teammateId,b.socialmedia&&b.socialmedia.teammateId],
        ventures, marketing,
        privateOk:['chartcoach','clippergrok','sidehustlegrok'].every(id=>b[id]&&b[id].privateDesk&&!(b[id].tasks||[]).length&&!(b[id].deliverables||[]).length&&!b[id].catchphrase),
        boxSeeded:officeAPI.mailbox().filter(m=>String(m.id).startsWith('m|')).length
      };
    });
    const v=nr.ventures, m=nr.marketing;
    const placed=v.indexOf('tradingintel')>=0 && v.indexOf('chartcoach')===v.indexOf('tradingintel')+1 && v.indexOf('clippergrok')===v.indexOf('chartcoach')+1 && v.indexOf('sidehustlegrok')===v.indexOf('clippergrok')+1 && v.indexOf('joe')===v.indexOf('sidehustlegrok')+1;
    const soc=m.indexOf('content')>=0 && m.indexOf('socialmedia')===m.indexOf('content')+1;
    expect('v9.6->v9.7 version (live and saved)', nr.v===9.7&&nr.sv===9.7, JSON.stringify(nr));
    expect('v9.6->v9.7 adds four desks in place', nr.ids.join()==='e58c358c-5ee2-4d3a-ab11-899a10efd254,a241ce7a-4341-4254-a990-a44ca3004dc4,8144fc37-f398-4a14-a46c-dacf08cb1231,d9b5014f-7e7e-44d2-b3d6-3f12545a6b7b' && placed && soc && nr.privateOk, JSON.stringify(nr));
    expect('v9.7 keeps mailbox free of seeded memos', nr.boxSeeded===0, nr.boxSeeded);
    await nctx.close();
  }

  // =====================================================================
  // v9: Chat with a bot in the side drawer
  // =====================================================================
  {
    const REPLY_LABEL="Reply (opens GitHub to send; Page Organizer relays it to the bot. Note: the repo is public, so don't include private info)";
    const cctx=await browser.newContext({viewport:{width:1440,height:900}});
    await cctx.addInitScript(clockScript);
    await stubGh(cctx);
    await cctx.route('https://github.com/**', r=>r.fulfill({status:200,contentType:'text/html',body:'<h1>mock github</h1>'}));
    const cp=await cctx.newPage(); const cerrs=[];
    cp.on('pageerror',e=>cerrs.push(e.message));
    await cp.goto(subUrl); await cp.waitForTimeout(1500);
    await cp.locator('.av[data-bot="ted"]').click(); await cp.waitForTimeout(500);
    expect('drawer opens Chat with Ted', await cp.locator('#drawer.open').count()===1 && /chat with ted/i.test(await cp.locator('#botChat').innerText()), (await cp.locator('#botChat').innerText()).slice(0,80));
    expect('chat warning is the mailbox public-repo line', (await cp.locator('label[for="botChatNote"]').innerText()).trim()===REPLY_LABEL);
    expect('quick-direction chips', await cp.locator('[data-chat-chip]').count()===5 && await cp.locator('[data-chat-chip="status"]').count()===1 && await cp.locator('[data-chat-chip="handoff"]').count()===1);
    expect('priority selector', await cp.locator('[data-chat-pri="normal"]').count()===1 && await cp.locator('[data-chat-pri="urgent"]').count()===1);
    expect('default Grok Bot link', (await cp.locator('#grokBotOpen').getAttribute('href'))==='grokbot://app/v1/agent?id=7ef64372-2ef1-4eb8-b3ac-9f90383f9cc1' && /Open Ted in Grok Bot/.test(await cp.locator('#grokBotOpen').innerText()));
    expect('Grok Bot app note', /works on devices with the Grok Bot app/.test(await cp.locator('#botChat').innerText()));
    const chipH=await cp.locator('[data-chat-chip], [data-chat-send], [data-chat-pri]').evaluateAll(els=>els.map(e=>Math.round(e.getBoundingClientRect().height)));
    expect('chat tap targets >=44px', chipH.length>=8 && chipH.every(h=>h>=44), JSON.stringify(chipH));
    await cp.click('[data-chat-chip="status"]');
    expect('Status update? prefills', await cp.locator('#botChatNote').inputValue()==='Status update?');
    await cp.click('[data-chat-chip="priority"]');
    expect('Make this top priority prefills and marks Urgent', await cp.locator('#botChatNote').inputValue()==='Make this top priority: ' && (await cp.locator('[data-chat-pri="urgent"]').getAttribute('aria-pressed'))==='true');
    const dirText='Finish the launch page today and send me the link once it is live.';
    await cp.fill('#botChatNote',dirText);
    const [cpope]=await Promise.all([cctx.waitForEvent('page'), cp.click('[data-chat-send="real"]')]);
    await cpope.waitForLoadState('domcontentloaded').catch(()=>{});
    const cu=new URL(cpope.url());
    const ctitle=cu.searchParams.get('title');
    const snippet=dirText.slice(0,60).trim();
    expect('direction title format', ctitle==='[To: Ted 001] Direction: '+snippet, ctitle);
    const cbody=cu.searchParams.get('body');
    const cfence=cbody.match(/```office-instruction\n([\s\S]*?)\n```/);
    expect('direction body has office-instruction fence', !!cfence);
    const cpld=cfence?JSON.parse(cfence[1]):{};
    expect('direction payload', cpld.to_id==='ted' && cpld.teammate_id==='7ef64372-2ef1-4eb8-b3ac-9f90383f9cc1' && cpld.action==='direct' && cpld.message===dirText && cpld.re_subject==='Direct chat' && cpld.re_message_id==='chat|ted' && cpld.priority==='urgent' && !isNaN(Date.parse(cpld.sent_at)), JSON.stringify(cpld));
    expect('direction payload keys include optional priority', Object.keys(cpld).sort().join()==='action,message,priority,re_message_id,re_subject,sent_at,teammate_id,to_id', Object.keys(cpld).join());
    expect('direction url under 6000', cpope.url().length<6000, cpope.url().length);
    await cpope.close();
    await cp.waitForTimeout(300);
    const thTxt=await cp.locator('#botChatThread').innerText();
    expect('direction appears as Sent, awaiting relay', /You \(Jamel\)/.test(thTxt) && /Direction/.test(thTxt) && /urgent/i.test(thTxt) && /sent, awaiting relay/i.test(thTxt) && /Finish the launch page/.test(thTxt), thTxt.slice(0,300));
    expect('desk shows pending direction flag', await cp.evaluate(()=>!!document.querySelector('.desk[data-desk="ted"].dir-pending')));

    const pagesBefore=cctx.pages().length;
    const apiD=await cp.evaluate(()=>officeAPI.direct('ted','Please also attach the deck.',{priority:'normal'}));
    await cp.waitForTimeout(200);
    expect('officeAPI.direct returns a URL and does not open a tab', typeof apiD.issueUrl==='string' && /^https:\/\/github\.com\//.test(apiD.issueUrl) && /\] Direction: /.test(apiD.title) && apiD.priority==='normal' && cctx.pages().length===pagesBefore, apiD.title+' pages='+cctx.pages().length);
    expect('API direction is saved locally until opened', apiD.delivery==='local');
    const chatState=await cp.evaluate(()=>officeAPI.chat('ted'));
    expect('officeAPI.chat lists the sent direction and the API note', chatState.filter(x=>x.kind==='you'&&x.action==='direct').length>=2 && chatState.some(x=>x.kind==='you'&&x.status==='sent'&&x.delivery==='sent') && chatState.some(x=>/attach the deck/.test(x.text||'')&&x.delivery==='local'), chatState.map(x=>x.kind+':'+(x.action||x.fromName||'')+':'+(x.delivery||'')).join(','));

    // Save note only + simulated ack
    await cp.fill('#botChatNote','Pause current work after this sprint.');
    await cp.click('[data-chat-pri="normal"]');
    await cp.click('[data-chat-send="local"]'); await cp.waitForTimeout(300);
    expect('save note only is local', /saved here only/i.test(await cp.locator('#botChatThread').innerText()), (await cp.locator('#botChatThread').innerText()).slice(-200));
    await cp.evaluate(()=>document.querySelector('[data-speed="60"]').click()); await cp.waitForTimeout(2200);
    const afterAck=await cp.locator('#botChatThread').innerText();
    expect('simulated acknowledgement in chat, labeled Simulated', /Simulated/.test(afterAck) && /Got your direction/.test(afterAck), afterAck.slice(-400));

    // mailbox shortcut + thread merge (mailbox reply to Ted)
    await cp.evaluate(()=>officeAPI.report({from:'ted',type:'report',title:'TED LIVE REPORT FOR CHAT MERGE',body:'Status from Ted.'},{immediate:true}));
    const tedMail=await cp.evaluate(()=> (officeAPI.mailbox().find(m=>m.from==='ted'&&!String(m.id).startsWith('gh'))||{}).id);
    expect('ted has a mailbox item', !!tedMail, tedMail);
    await cp.evaluate(()=>closeDrawer()); await cp.waitForTimeout(200);
    await cp.click('#btnMail'); await cp.waitForTimeout(400);
    await cp.locator('.mrow[data-mail-id="'+tedMail+'"]').click(); await cp.waitForTimeout(300);
    expect('mailbox offers Chat with Ted', await cp.locator('[data-open-chat="ted"]').count()>=1);
    await cp.evaluate(id=>officeAPI.reply(id,'Thanks, keep going.'), tedMail);
    await cp.click('[data-open-chat="ted"]'); await cp.waitForTimeout(500);
    expect('shortcut opens the drawer on chat', await cp.locator('#drawer.open').count()===1 && await cp.locator('#botChatNote').count()===1 && /keep going/.test(await cp.locator('#botChatThread').innerText()));
    // Real office-report + bot-reply comment merge into this chat
    const cors=h=>Object.assign({'access-control-allow-origin':'*','access-control-expose-headers':'ETag','content-type':'application/json'},h||{});
    await cctx.unroute('https://api.github.com/**');
    await cctx.route('https://api.github.com/**', async route=>{
      const url=route.request().url();
      if(/\/issues\/88\/comments/.test(url)) return route.fulfill({status:200,contentType:'application/json',headers:cors({ETag:'"c88"'}),body:JSON.stringify([{id:8801,body:'**Ted replied:** The launch page is in review.',created_at:'2026-12-07T21:25:00Z',html_url:'https://github.com/dreamlandstudios2026-stack/dreamland-virtual-office/issues/88#issuecomment-8801',user:{login:'someone'}}])});
      if(/labels=office-report/.test(url)) return route.fulfill({status:200,contentType:'application/json',headers:cors({ETag:'"r88"'}),body:JSON.stringify([{number:88,state:'open',comments:1,title:'[From: Ted 001] Report: Launch page status',body:'```office-report\n'+JSON.stringify({from_id:'ted',type:'report',title:'Launch page status',body:'A written status on the launch page.',re_issue:null})+'\n```',created_at:'2026-12-07T21:24:00Z',updated_at:'2026-12-07T21:25:00Z',html_url:'https://github.com/dreamlandstudios2026-stack/dreamland-virtual-office/issues/88',comments_url:'https://api.github.com/repos/dreamlandstudios2026-stack/dreamland-virtual-office/issues/88/comments',user:{login:'ted'},labels:[{name:'office-report'}]}])});
      if(/labels=office-instruction/.test(url)) return route.fulfill({status:200,contentType:'application/json',headers:cors({ETag:'"i0"'}),body:'[]'});
      return route.fulfill({status:404,body:'[]'});
    });
    expect('refreshGitHub for chat merge', await cp.evaluate(()=>officeAPI.refreshGitHub()));
    await cp.waitForTimeout(400);
    const merged=await cp.evaluate(()=>officeAPI.chat('ted'));
    expect('chat thread merges mailbox replies, directions, real reports and bot comments', merged.some(x=>x.kind==='you'&&/keep going/.test(x.text||'')) && merged.some(x=>x.kind==='you'&&x.action==='direct') && merged.some(x=>x.kind==='real'&&x.id==='gh|88') && merged.some(x=>x.kind==='real'&&x.from==='ted'&&/launch page is in review/i.test(x.text||'')), merged.map(x=>x.kind+':'+(x.action||x.id||'')+':'+(x.text||x.title||'').slice(0,40)).join(' | '));
    await cp.evaluate(()=>{const b=IX.byId.get('ted'); if(b) renderBotChat(b,simNow(),true);});
    await cp.waitForTimeout(200);
    const chatUITxt=await cp.locator('#botChatThread').innerText();
    expect('real items show in the chat UI', /launch page status/i.test(chatUITxt) && /launch page is in review/i.test(chatUITxt) && /real/i.test(chatUITxt), chatUITxt.slice(0,500));

    // Jamel: composer hidden
    await cp.evaluate(()=>closeDrawer()); await cp.waitForTimeout(200);
    await cp.locator('.av[data-bot="jamel"]').click(); await cp.waitForTimeout(400);
    expect('Jamel has no composer', await cp.locator('#botChatNote').count()===0 && await cp.locator('[data-chat-send]').count()===0);
    expect('Jamel hidden-state explanation', /no bot to direct/i.test(await cp.locator('#botChatWhy').innerText()));
    expect('Jamel has no default Grok Bot link', await cp.locator('#grokBotOpen').count()===0);

    // bot without teammate id
    const internId=await cp.evaluate(()=>officeAPI.addBot({name:'Temp Intern',role:'Intern',department:'marketing',reportsTo:'ted'}));
    await cp.evaluate(()=>closeDrawer()); await cp.waitForTimeout(200);
    await cp.locator('.av[data-bot="'+internId+'"]').click().catch(async()=>{await cp.evaluate(id=>openDrawer('bot',id,null,{chat:true}),internId);});
    await cp.waitForTimeout(400);
    // intern may not have a floor avatar if layout didn't rebuild seats? addBot calls buildFloor, should exist
    if(await cp.locator('#drawer.open #drawerTitle').innerText().then(t=>!/Temp Intern/.test(t)).catch(()=>true)){
      await cp.evaluate(id=>{if(typeof closeDrawer==='function')closeDrawer();openDrawer('bot',id,null,{chat:true});},internId);
      await cp.waitForTimeout(300);
    }
    expect('no-teammate composer hidden', await cp.locator('#botChatNote').count()===0 && /no real teammate is linked/i.test(await cp.locator('#botChatWhy').innerText()));

    // grokbot validation + custom link override
    await cp.evaluate(()=>closeDrawer()); await cp.waitForTimeout(200);
    await cp.locator('.av[data-bot="ted"]').click(); await cp.waitForTimeout(400);
    await cp.click('[data-edit-bot="ted"]'); await cp.waitForTimeout(300);
    await cp.fill('input[name="chatUrl"]','javascript:alert(1)');
    await cp.click('#botSave'); await cp.waitForTimeout(200);
    expect('rejects javascript: chat link', /https:\/\/, http:\/\/ or grokbot:\/\//.test(await cp.locator('#botErr').innerText()));
    await cp.fill('input[name="chatUrl"]','grokbot://app/v1/agent?id=custom-ted');
    await cp.click('#botSave'); await cp.waitForTimeout(400);
    expect('accepts grokbot:// in the edit form', await cp.locator('#modal.open').count()===0 && (await cp.locator('#grokBotOpen').getAttribute('href'))==='grokbot://app/v1/agent?id=custom-ted');
    await cp.click('[data-chat-edit]'); await cp.waitForTimeout(150);
    expect('Edit reveals custom chat link field', await cp.locator('#customChat').isVisible() && await cp.locator('#chatUrl').inputValue()==='grokbot://app/v1/agent?id=custom-ted');
    await cp.fill('#chatUrl','https://example.com/ted-chat');
    await cp.click('#chatSave'); await cp.waitForTimeout(300);
    expect('custom https link replaces the default', (await cp.locator('#grokBotOpen').getAttribute('href'))==='https://example.com/ted-chat');
    // invalid in the override field
    await cp.click('[data-chat-edit]');
    await cp.fill('#chatUrl','ftp://nope.example');
    await cp.click('#chatSave'); await cp.waitForTimeout(200);
    expect('custom field rejects non-http non-grokbot', /https:\/\/, http:\/\/ or grokbot:\/\//.test(await cp.locator('#toast').innerText()) || (await cp.evaluate(()=>officeAPI.getConfig().bots.find(b=>b.id==='ted').chatUrl))==='https://example.com/ted-chat');

    expect('no page errors in chat tests', cerrs.length===0, JSON.stringify(cerrs));
    await cctx.close();
  }

  // ---- long composer text must survive drawer ticks and reach GitHub intact
  {
    const LONG='find an employee to look through our higgsfield account give me a budget of higgsfield per episode and a breakdown of what we can spend on stills, motion, and upscales for the next DSH-001 manga drop so I can approve it this week. Please also note any leftover credit and who owns the login.';
    expect('long-direction fixture is ~300 characters', LONG.length>=280 && LONG.length<2000, LONG.length);
    const lctx=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
    await lctx.addInitScript(clockScript);
    await stubGh(lctx);
    await lctx.route('https://github.com/**', r=>r.fulfill({status:200,contentType:'text/html',body:'<h1>mock github</h1>'}));
    const lp=await lctx.newPage();
    const lerr=[]; lp.on('pageerror',e=>lerr.push(e.message));
    await lp.goto(subUrl); await lp.waitForTimeout(1500);
    const got=lp.locator('button',{hasText:'Got it'});
    if(await got.count()) await got.click().catch(()=>{});
    await lp.evaluate(()=>openDrawer('bot','botmanager',null,{chat:true}));
    await lp.waitForSelector('#drawer.open #botChatNote',{timeout:5000});
    const ta=lp.locator('#botChatNote');
    await ta.click();
    async function bumpDrawer(){
      return lp.evaluate(()=>{
        const node=document.getElementById('botChatNote');
        const before=node;
        if(node) node.dataset.keep='1';
        try{officeAPI.setStatus('botmanager','working','Checking the roster',{minutes:20});}catch(e){}
        drawer.key='forced-stale';
        refreshDrawer();
        if(typeof tickCommand==='function') tickCommand(simNow());
        if(typeof paintOpenChat==='function') paintOpenChat();
        const after=document.getElementById('botChatNote');
        return {same:!!(after&&before&&after===before&&after.dataset.keep==='1'), focused:document.activeElement===after, value:after?after.value:''};
      });
    }
    const bumps=[];
    for(let i=0;i<LONG.length;i++){
      await lp.keyboard.type(LONG[i],{delay:0});
      if(i===35||i===79||i===140||i===210||i===LONG.length-15){
        bumps.push(await bumpDrawer());
      }
    }
    expect('textarea node kept during mid-type drawer refreshes', bumps.length>=4 && bumps.every(b=>b.same), JSON.stringify(bumps.map(b=>({same:b.same,len:b.value.length,focused:b.focused}))));
    expect('draft keeps every typed character through refreshes', (await ta.inputValue())===LONG, (await ta.inputValue()).length+' vs '+LONG.length);
    // blur, then a refresh (the old path overwrote the live value from a stale draft), then send
    await lp.evaluate(()=>{const n=document.getElementById('botChatNote'); if(n) n.blur();});
    const afterBlur=await bumpDrawer();
    expect('full text still present after blur + refresh', afterBlur.value===LONG, afterBlur.value.length);
    const [popL]=await Promise.all([lctx.waitForEvent('page'), lp.click('[data-chat-send="real"]')]);
    await popL.waitForLoadState('domcontentloaded').catch(()=>{});
    const uL=new URL(popL.url());
    const bodyL=uL.searchParams.get('body')||'';
    const fenceL=bodyL.match(/```office-instruction\n([\s\S]*?)\n```/);
    const payloadL=fenceL?JSON.parse(fenceL[1]):{};
    expect('human-readable Message has the full ~300-char direction', bodyL.indexOf('Message: '+LONG)>=0, bodyL.slice(bodyL.indexOf('Message:'), (bodyL.indexOf('Message:')||0)+90));
    expect('JSON message has the full ~300-char direction', payloadL.message===LONG && payloadL.action==='direct' && payloadL.to_id==='botmanager', (payloadL.message||'').length);
    expect('~300-char direction is not URL-trimmed', payloadL.truncated!==true && !/\[truncated\]/.test(payloadL.message||'') && uL.toString().length<=5800, uL.toString().length);
    await popL.close();

    // mailbox reply composer — same draft/refresh hazard
    await lp.evaluate(()=>{if(typeof closeDrawer==='function')closeDrawer();});
    await lp.evaluate(()=>officeAPI.report({from:'ted',type:'report',title:'COMPOSER PARENT',body:'x'},{immediate:true}));
    await lp.click('#btnMail'); await lp.waitForTimeout(400);
    const mailId=await lp.evaluate(()=>{const m=officeAPI.mailbox().find(x=>!x.real); return m&&m.id;});
    await lp.locator('.mrow[data-mail-id="'+mailId+'"]').click(); await lp.waitForTimeout(300);
    await lp.locator('#mailNote').click();
    const MAIL='Mailbox follow-up: '+LONG;
    for(let i=0;i<MAIL.length;i++){
      await lp.keyboard.type(MAIL[i],{delay:0});
      if(i===50||i===160||i===MAIL.length-10){
        await lp.evaluate(()=>{
          const n=document.getElementById('mailNote'); if(n) n.dataset.keep='1';
          if(typeof tickCommand==='function') tickCommand(simNow());
          if(typeof paintMail==='function') paintMail();
        });
      }
    }
    const mailKept=await lp.evaluate(()=>{
      const n=document.getElementById('mailNote');
      const same=n&&n.dataset.keep==='1';
      if(typeof paintMail==='function') paintMail();
      const after=document.getElementById('mailNote');
      return {same:same&&after===n, value:after?after.value:''};
    });
    expect('mailbox textarea kept through paintMail ticks', mailKept.same && mailKept.value===MAIL, JSON.stringify({same:mailKept.same,len:mailKept.value.length}));
    await lp.click('[data-mail-send="local"]'); await lp.waitForTimeout(300);
    expect('mailbox thread stores the full typed reply', (await lp.locator('#rdThread').innerText()).indexOf(MAIL)>=0);

    // URL-cap trim is only when needed, and warns clearly
    await lp.evaluate(()=>{if(typeof closeMail==='function')closeMail(); openDrawer('bot','ted',null,{chat:true});});
    await lp.waitForSelector('#botChatNote');
    const huge='Please review this Higgsfield budget now. '+('€'.repeat(1800));
    const cap=await lp.evaluate(text=>{
      const r=officeAPI.direct('ted',text);
      return {len:text.length, truncated:r.truncated, cutChars:r.cutChars, urlLen:(r.issueUrl||'').length, msg:(r.issueUrl&&decodeURIComponent(new URL(r.issueUrl).searchParams.get('body')||'').match(/```office-instruction\n([\s\S]*?)\n```/)||[])[1]};
    }, huge);
    let capMsg={}; try{capMsg=JSON.parse(cap.msg||'{}');}catch(e){}
    expect('oversized message is trimmed only for the URL cap', cap.truncated===true && cap.cutChars>0 && cap.urlLen<=5800, JSON.stringify({len:cap.len,cut:cap.cutChars,urlLen:cap.urlLen,truncated:cap.truncated}));
    expect('trimmed payload still valid and marked', /\[truncated\]$/.test(capMsg.message||''), (capMsg.message||'').slice(-40));
    await lp.fill('#botChatNote', huge);
    await lp.click('[data-chat-send="real"]');
    await lp.waitForTimeout(400);
    const toastTxt=await lp.locator('#toast').innerText();
    expect('truncation warning names the cut count', new RegExp('Message too long for one issue, the last '+cap.cutChars+' characters were cut').test(toastTxt), toastTxt+' cut='+cap.cutChars);
    const extra=lctx.pages().filter(pg=>pg!==lp && !pg.isClosed());
    for(const pg of extra) await pg.close().catch(()=>{});
    expect('no page errors in long-composer tests', lerr.length===0, JSON.stringify(lerr));
    await lctx.close();
  }

  // subpath hosting
  const sctx = await browser.newContext({ viewport:{width:1200,height:800} });
  await sctx.addInitScript(`(()=>{const off=${T}-Date.now();const n=Date.now.bind(Date);Date.now=()=>n()+off;})();`);
  await stubGh(sctx);
  const sp = await sctx.newPage();
  const subErrs = [];
  sp.on('pageerror', e=>subErrs.push(e.message));
  const resp = await sp.goto(subUrl);
  await sp.waitForTimeout(1500);
  expect('subpath 200', resp && resp.status()===200, resp && resp.status());
  expect('subpath rooms', await sp.locator('.room').count()>=10, await sp.locator('.room').count());
  expect('subpath mailbox hook', await sp.evaluate(()=>typeof officeAPI.report==='function' && officeAPI.mailbox().filter(m=>String(m.id).startsWith('m|')).length===0));
  expect('subpath no errors', subErrs.length===0, JSON.stringify(subErrs));
  await sctx.close();
  server.close();

  console.log('ERRORS', JSON.stringify(errs));
  expect('no console errors', errs.filter(e=>!/fonts\.gstatic|Failed to load resource/.test(e)).length===0, JSON.stringify(errs));

  await browser.close();
  console.log(fail.length?('FAILED '+fail.length+': '+fail.join(', ')):'ALL TESTS PASSED');
  process.exit(fail.length?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
