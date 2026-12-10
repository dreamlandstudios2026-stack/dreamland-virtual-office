<script>
'use strict';
/* =====================================================================
   DREAMLAND VIRTUAL OFFICE — CONFIG
   ---------------------------------------------------------------------
   Edit this object by hand, or use the in-app forms (＋ Department,
   ＋ Hire a bot, Edit, Remove). In-app edits are saved to this browser's
   localStorage and override this default; Data ▸ Reset restores it.

   EVERYTHING ON THE FLOOR IS A PURE FUNCTION OF (CONFIG, CURRENT TIME).
   The schedule is seeded (settings.seed) and driven by real wall-clock
   time in America/Los_Angeles, so the office "keeps going" while the page
   is closed and two devices with the same config show the same thing.
   Activity is SIMULATED — it is not the bots' real work.

   departments[]:
     id         unique slug (letters, numbers, dashes)
     name       shown on the room sign
     color      room accent tint (hex). Green/amber/red are reserved for health.
     headTitle  title of the head seat, e.g. "Head of Sales"
     strategy   one-line strategy shown on the room's Strategy board
     headBotId  (optional) a bot who leads this department from another room
     kind       "exec" only for Executive HQ (mission/vision/values board)
     placeholder true = show a Placeholder badge (used by Side Ventures)

   bots[]:
     id, name, employeeNo, role
     department  a department id
     reportsTo   a bot id (drives handoffs: findings go up, specs go down)
     isHead      true = sits in the department's head seat
     human       true = real person; shown at their desk, never simulated
     chatUrl     optional override for “Open in Grok Bot” (https:// or grokbot://)
     look        avatar, fully data-driven:
                   skinTone, hairStyle (side-part | undercut | twists | curly |
                   afro | bob | slick | pompadour | fade | top-knot | chonmage), hairColor,
                   hairExtras [swoop, streak, beard, mustache], streakColor,
                   outfit (blazer | vest | turtleneck | turtleneck-vest | bomber |
                   cardigan | apron | hoodie | tee), top, inner, tie, pants,
                   shoes, accent, glasses ('' | round | wire | pushed-up),
                   headset ('' | mic | one-ear | over-ear), hat ('' | beret | cap), hatColor,
                   pencil, rolledSleeves, scarf, watch, trim, patch (reel), turtleneck, tieLoose, chair (director),
                   pocketSquare, monitors (1-3), screen (code | chart | candles |
                   bars3 | layout | spec | social | ledger)
     props       desk props [{type, label}]; first 3 are drawn on the desk
     personality energetic | calm | precise | playful | focused (animation tempo)
     gestures    plain-English gestures; keywords (point, nod, fist pump,
                 lean, tilt, chin, tap, steeple, wipe, kiss, bounce, hold,
                 push up glasses, stand...) pick the animation
     catchphrase default speech-bubble text while working
     tasks       what they work on ({project} is filled from CONFIG.projects)
     deliverables what they hand off to their manager / reports
     checkIns    true = walks other desks for check-ins (used by Bot Manager)
     deskOrder   lower numbers sit further left in Executive HQ (after the CEO)
   ===================================================================== */
const CONFIG = {
  version: 9.7,
  settings: {
    seed: 'dreamland-2026',      // change to reshuffle every schedule
    timezone: 'America/Los_Angeles',
    feedHours: 12,               // history shown in the activity feed
    awayMaxHours: 24,            // longest "While you were away" window
    issueRepo: 'dreamlandstudios2026-stack/dreamland-virtual-office', // GitHub repo that receives office-instruction issues (public)
    issueLabel: 'office-instruction',
    reportLabel: 'office-report',
    realMailUrl: './data/real-mail.json', // optional extra source; GitHub issues are the primary real-mail feed
    realMailEveryMs: 300000, // 5 minutes (same as the GitHub poll; do not poll GitHub faster)
    githubEveryMs: 300000
  },
  studio: {
    name: 'Dreamland Studios Hollywood',
    mission: 'Make films, music and content that move audiences, and own the rights to what we make.',
    vision: 'A full-stack entertainment studio where every release runs on a repeatable system.',
    values: 'Craft first. Own your lane. Ship on schedule. Protect the catalog.'
  },
  projects: ['DSH-001 manga', 'anime teaser', 'soundtrack single', 'feature screenplay', 'comic issue #1',
             'character bible', 'art print drop', 'digital asset pack', 'series pitch deck',
             'GENJITSU chapter', 'GENJITSU merch drop'],
  departments: [
    { id:'exec', kind:'exec', name:'Executive HQ', color:'#D4A72C', headTitle:'Founder & CEO',
      strategy:'Set the slate, protect the catalog, and keep every district on a repeatable system.' },
    { id:'ventures', name:'Side Ventures', color:'#C4783A', headTitle:'Head of Side Ventures', headBotId:'jamel', placeholder:true,
      strategy:'Independent ventures run alongside the studio. (Placeholder group — more desks can be added as new side businesses join.)' },
    { id:'marketing', name:'Marketing', color:'#E0609E', headTitle:'Head of Marketing', headBotId:'ted',
      strategy:'Find the buyers, not just the views: turn audience growth into paying fans for every release.' },
    { id:'sales', name:'Sales', color:'#FF9466', headTitle:'Head of Sales',
      strategy:'Package every release into clear offers, licensing deals and bundles that close.' },
    { id:'product', name:'Product & Service', color:'#9B7BFF', headTitle:'Head of Product & Service',
      strategy:'Turn big ideas into buildable specs and ship catalog products on a repeatable pipeline.' },
    { id:'operations', name:'Operations', color:'#22C3D6', headTitle:'Head of Operations',
      strategy:'Run every release on schedule with clean data, live dashboards and tidy handoffs.' },
    { id:'studio', name:'Studio Production', color:'#5C7A8A', headTitle:'Production & Delivery Director',
      strategy:'Turn approved briefs and scripts into on-time, on-budget deliveries, with a quality check before anything ships.' },
    { id:'finance', name:'Finance & Budget', color:'#4C8DFF', headTitle:'Finance & Budget Director',
      strategy:'Keep money visible: project budgets, tool costs, margins, and a monthly spend summary. Estimates stay labeled.' },
    { id:'hr', name:'Human Resources', color:'#D58BFF', headTitle:'Head of Human Resources',
      strategy:'Hire the right bot for each lane and keep reporting lines clear.' },
    { id:'it', name:'Information Technology', color:'#A5B4FC', headTitle:'Head of Information Technology',
      strategy:'Keep the tools, pages and automations that run the studio fast and reliable.' },
    { id:'legal', name:'Legal & Rights', color:'#94A3B8', headTitle:'Legal & Rights Director',
      strategy:'Keep the studio\'s rights, clearances and contracts organized before anything ships.' },
    { id:'rnd', name:'Research & Development', color:'#3EB6A8', headTitle:'Head of Research & Development',
      strategy:'Prove tools and methods in a lab corner before the studio adopts them. Findings go up; owners run what is approved.' }
  ],
  bots: [
    { id:'jamel', name:'Jamel', employeeNo:'', role:'Founder & CEO', department:'exec', reportsTo:'', human:true, isHead:true, chatUrl:'',
      look:{ skinTone:'#8E5A3A', hairStyle:'fade', hairColor:'#15100C', hairExtras:['beard'], outfit:'blazer', top:'#15161C', inner:'#F4F1EA', tie:'#D4A72C', pants:'#1C1D24', shoes:'#0F0F13', accent:'#D4A72C', glasses:'', headset:'', pocketSquare:true, monitors:1, screen:'chart' },
      props:[{type:'award',label:'Gold studio award'},{type:'nameplate',label:'Founder nameplate'}],
      personality:'calm', gestures:['nods'], catchphrase:'Building Dreamland, one release at a time.', tasks:[], deliverables:[] },

    { id:'ted', teammateId:'7ef64372-2ef1-4eb8-b3ac-9f90383f9cc1', name:'Ted', employeeNo:'001', role:'Chief Marketing & Commercial Strategy Officer', department:'exec', reportsTo:'jamel', chatUrl:'',
      look:{ skinTone:'#A0643F', hairStyle:'side-part', hairColor:'#1A130E', hairExtras:['swoop'], outfit:'blazer', top:'#1F2A44', inner:'#F6F4EE', tie:'#D4A72C', pants:'#3A3D44', shoes:'#16161B', accent:'#D4A72C', glasses:'', headset:'', monitors:1, screen:'chart' },
      props:[{type:'chart',label:'Glowing up-trending bar chart with a gold "A" priority badge',badge:'A'},{type:'mug',label:'DREAMLAND mug',text:'D'}],
      personality:'precise', gestures:['points at the chart','taps his chin','thumbs-up','leans in to review'],
      catchphrase:"Popularity isn't profit. Let's find the buyers.",
      tasks:['Reviewing the weekly commercial report','Scoring {project} for commercial potential','Pricing the {project} bundle','Reviewing the go-to-market plan for {project}','Checking buyer demand signals for {project}'],
      deliverables:['the weekly commercial report','a pricing decision on {project}','the go-to-market brief for {project}'] },

    { id:'botmanager', teammateId:'f039f814-005c-46f8-81c5-084c692f8f09', name:'Bot Manager', employeeNo:'', role:'Bot Manager (Roster & Check-ins)', department:'exec', reportsTo:'jamel', chatUrl:'', checkIns:true, deskOrder:1,
      look:{ skinTone:'#A26842', hairStyle:'fade', hairColor:'#0E0C0A', hairExtras:[], outfit:'blazer', top:'#1F2A44', inner:'#D4A72C', tie:'', turtleneck:true, pants:'#3A3D44', shoes:'#F4F4F6', accent:'#D4A72C', glasses:'', headset:'mic', monitors:1, screen:'spec' },
      props:[{type:'clipboard',label:'Clipboard with a mini org chart'},{type:'roster-board',label:'Wall board of colored sticky notes, one per bot'}],
      personality:'precise', gestures:['quick nods','points at the sticky board','thumbs-up when a task clears'],
      catchphrase:"Everyone's on track - what's next, boss?",
      tasks:["Checked in on the {department} queue",'Routed a request to {colleague}','Compiled the team status rundown for Jamel','Flagged a stalled handoff'],
      deliverables:['the team status rundown for Jamel','a routed request','a stalled-handoff flag'] },

    { id:'architect', teammateId:'3e346354-8360-4bc1-810b-a829102ed65e', name:'Product Architect', employeeNo:'002', role:'Head of Product & Service', department:'product', reportsTo:'jamel', isHead:true, chatUrl:'',
      look:{ skinTone:'#A66A44', hairStyle:'undercut', hairColor:'#17120E', hairExtras:[], outfit:'turtleneck-vest', top:'#2E3238', inner:'#2E3238', tie:'', vest:'#55708F', pants:'#3B3F46', shoes:'#1A1B20', accent:'#2F6FDE', glasses:'wire', headset:'', monitors:1, screen:'spec' },
      props:[{type:'blueprint',label:'Rolled blueprint tube'},{type:'folders',label:'Color-coded spec folders'},{type:'manga',label:'Tiny manga mockup DSH-001-M1',text:'M1'}],
      personality:'precise', gestures:['unrolls blueprints','taps a stylus','nods while checking off','stands to pin a card on a board'],
      catchphrase:'Turning big ideas into buildable specs.',
      tasks:['Writing the build spec for {project}','Breaking {project} into milestones','Pinning feature cards on the spec board','Reviewing the DSH-001-M1 manga mockup','Checking scope on {project}'],
      deliverables:['the build spec for {project}','the milestone plan for {project}','feature cards for {project}'] },

    { id:'audience', teammateId:'923f711a-9ea4-4034-ab05-c3ba596fba8c', name:'Audience Growth', employeeNo:'003', role:'Marketing & Audience Growth Specialist', department:'marketing', reportsTo:'ted', chatUrl:'',
      look:{ skinTone:'#9E6440', hairStyle:'twists', hairColor:'#1B140F', hairExtras:[], outfit:'bomber', top:'#D62E8A', inner:'#121216', tie:'', pants:'#24262D', shoes:'#F4F4F6', accent:'#D62E8A', glasses:'', headset:'one-ear', monitors:1, screen:'social' },
      props:[{type:'ringlight',label:'Phone on a ring light showing a rising chart'},{type:'megaphone',label:'Small megaphone'}],
      personality:'energetic', gestures:['bounces on the heels','points at the screen','fist pump','holds up the phone to film'],
      catchphrase:'Views are nice. Subscribers are better.',
      tasks:['Drafting a short-form video plan for {project}','Checking subscriber growth on the channel','Testing hooks for the {project} teaser','Scheduling community posts','Replying to fan comments on {project}'],
      deliverables:['the audience growth report','a teaser performance recap for {project}','the subscriber funnel numbers'] },

    { id:'researcher', teammateId:'089f2285-19d8-47b5-9bb3-7e4a2d317956', name:'Market Researcher', employeeNo:'004', role:'Market Researcher', department:'marketing', reportsTo:'ted', chatUrl:'',
      look:{ skinTone:'#A26842', hairStyle:'curly', hairColor:'#1A1310', hairExtras:[], outfit:'cardigan', top:'#1F8A84', inner:'#F1E9D6', tie:'', pants:'#373A41', shoes:'#D8A62A', accent:'#1F8A84', glasses:'pushed-up', headset:'', monitors:1, screen:'bars3' },
      props:[{type:'magnifier',label:'Magnifying glass on sticky-note printouts'},{type:'sticky-notes',label:'Sticky-note printouts'},{type:'mug',label:'Tiny bar-chart mug',text:'▮'}],
      personality:'focused', gestures:['leans in to squint','taps the magnifier','jots a note and nods'],
      catchphrase:'Show me the source.',
      tasks:['Scanning competitor pricing for {project}','Sizing the market for {project}','Verifying sources for the trend brief','Mapping buyer segments for {project}','Reading reviews of similar titles to {project}'],
      deliverables:['competitor pricing findings','the market sizing for {project}','a sourced trend brief'] },

    { id:'developer', teammateId:'ef205ea9-aa2b-4c92-bf68-298cfd892718', name:'Product Developer', employeeNo:'005', role:'Product Developer', department:'product', reportsTo:'architect', chatUrl:'',
      look:{ skinTone:'#9A603C', hairStyle:'twists', hairColor:'#18120D', hairExtras:[], outfit:'apron', top:'#2E3238', inner:'#2E3238', apron:'#1E8C8A', tie:'', pants:'#B99A72', shoes:'#F2F2F2', accent:'#1E8C8A', glasses:'', headset:'', pencil:true, rolledSleeves:true, monitors:1, screen:'layout' },
      props:[{type:'cutting-mat',label:'Cutting mat with manga proofs'},{type:'prototype',label:'Mini 3D-printed prototype box'},{type:'ruler',label:'Ruler'},{type:'mug',label:'Steaming mug',text:''}],
      personality:'calm', gestures:['measures with the ruler','flips proofs','holds up the prototype','satisfied nod'],
      catchphrase:'Specs first, magic second.',
      tasks:['Building the prototype for {project}','Proofing manga pages for DSH-001','Measuring print layouts for {project}','Packaging production files for {project}'],
      deliverables:['a working prototype of {project}','proofed pages for {project}','print-ready files for {project}'] },

    { id:'brand', teammateId:'cff85b69-852b-458d-9600-ab3b4c38b43d', name:'Brand Director', employeeNo:'006', role:'Brand Director', department:'marketing', reportsTo:'ted', chatUrl:'',
      look:{ skinTone:'#A36945', hairStyle:'bob', hairColor:'#0E0C0C', hairExtras:['streak'], streakColor:'#D4A72C', outfit:'blazer', top:'#33363D', inner:'#B3203A', tie:'', turtleneck:true, pants:'#141418', shoes:'#F4F4F6', accent:'#B3203A', glasses:'round', headset:'', monitors:1, screen:'layout' },
      props:[{type:'swatch-fan',label:'Color swatch fan'},{type:'katana',label:'Mini katana letter opener'},{type:'frame',label:'Framed logo sketch'}],
      personality:'precise', gestures:['steeples fingers','holds a swatch up to the light','sharp nod and a framing hand gesture'],
      catchphrase:"If it's not on-brand, it's not going out.",
      tasks:['Reviewing brand consistency on {project} art','Choosing the color palette for {project}','Sketching logo lockups','Approving key art for {project}'],
      deliverables:['brand approval for {project}','the {project} style guide','final logo lockups'] },

    { id:'content', teammateId:'934fa13d-4051-4236-978d-6cf7582384ae', name:'Content Strategist', employeeNo:'007', role:'Content Strategist', department:'marketing', reportsTo:'audience', chatUrl:'',
      look:{ skinTone:'#9C6342', hairStyle:'afro', hairColor:'#1C1511', hairExtras:[], outfit:'cardigan', top:'#D6A228', inner:'#1F8A84', tie:'', pants:'#2B3A55', shoes:'#F4F4F6', accent:'#D6A228', glasses:'', headset:'', pencil:true, monitors:1, screen:'social' },
      props:[{type:'calendar-wall',label:'Pastel sticky-note content calendar'},{type:'ringlight',label:'Phone on a mini ring-light tripod'}],
      personality:'playful', gestures:['scribbles','moves sticky notes','checks the phone','snap-point'],
      catchphrase:'Every post has a plan.',
      tasks:["Planning next week's content calendar",'Writing captions for {project}','Moving posts around the content calendar','Outlining a behind-the-scenes series for {project}'],
      deliverables:["next week's content calendar",'a caption pack for {project}','the behind-the-scenes series outline'] },

    { id:'socialmedia', teammateId:'d9b5014f-7e7e-44d2-b3d6-3f12545a6b7b', name:'Social Media', employeeNo:'', role:'Social Media Manager', department:'marketing', reportsTo:'jamel', chatUrl:'',
      bio:"Runs the studio's social media accounts.",
      look:{ skinTone:'#A56B45', hairStyle:'bob', hairColor:'#1A1410', hairExtras:[], outfit:'blazer', top:'#3A3F55', inner:'#F4F1EA', tie:'', pants:'#2A2D36', shoes:'#F4F4F6', accent:'#E0609E', glasses:'', headset:'', monitors:1, screen:'layout' },
      props:[{type:'calendar-wall',label:'Content calendar'},{type:'mug',label:'Mug'}],
      personality:'calm', gestures:['nods','leans in to review'],
      catchphrase:'Keep the studio calendar tidy.',
      tasks:['Reviewing the studio content calendar','Checking the posting schedule','Updating a calendar note'],
      deliverables:['a calendar note'] },

    { id:'sales', teammateId:'b263234f-2a73-4823-80b2-951ff2d2bb4e', name:'Sales Manager', employeeNo:'008', role:'Head of Sales', department:'sales', reportsTo:'ted', isHead:true, chatUrl:'',
      look:{ skinTone:'#A1663F', hairStyle:'fade', hairColor:'#16110D', hairExtras:['swoop'], outfit:'blazer', top:'#1F2A44', inner:'#F6F6F6', tie:'', tee:true, pants:'#3A3D44', shoes:'#17171C', accent:'#D4A72C', pocketSquare:true, glasses:'', headset:'', monitors:1, screen:'chart' },
      props:[{type:'price-tag',label:'Gold $ price-tag sign'},{type:'chart',label:'Mini up-trending chart'},{type:'headset',label:'Headset on the desk'}],
      personality:'energetic', gestures:['leans in and taps a clipboard','finger-point','fist pump on a deal'],
      catchphrase:'Every great story deserves a great offer.',
      tasks:['Packaging an offer for {project}','Drafting a licensing pitch for {project}','Updating the sales pipeline','Setting bundle tiers for {project}'],
      deliverables:['the offer sheet for {project}','a pipeline update','a licensing pitch for {project}'] },

    { id:'analyst', teammateId:'414a8375-f2da-40fc-8134-d17dda39157f', name:'Data Analyst', employeeNo:'009', role:'Data Analyst', department:'marketing', reportsTo:'ted', chatUrl:'',
      look:{ skinTone:'#94603F', hairStyle:'undercut', hairColor:'#15110E', hairExtras:[], outfit:'vest', top:'#333A40', inner:'#1FA7A0', tie:'', pants:'#1E2A44', shoes:'#16161B', accent:'#1FA7A0', glasses:'wire', headset:'', rolledSleeves:true, monitors:2, screen:'bars3' },
      props:[{type:'mug',label:"'n=?' mug",text:'n=?'},{type:'chart',label:'3-bar rising chart (teal, gold, coral)',colors:['#1FA7A0','#D4A72C','#FF7A6B']}],
      personality:'precise', gestures:['types in bursts','squints','pushes up the glasses','nods'],
      catchphrase:'Estimate ≠ result. Show me the data.',
      tasks:['Building the weekly KPI dashboard','Checking estimates against actuals for {project}','Cleaning release data','Running a cohort analysis on subscribers'],
      deliverables:['the weekly KPI dashboard','an actuals-vs-estimate check on {project}','the subscriber cohort analysis'] },

    { id:'ben', teammateId:'899b0cd1-758e-455c-bce7-8c5940fac8d2', name:'Ben', employeeNo:'012', role:'Asset and Catalogue Manager', department:'finance', reportsTo:'jamel', chatUrl:'',
      look:{ skinTone:'#A46A43', hairStyle:'fade', hairColor:'#17120E', hairExtras:['swoop'], outfit:'vest', top:'#1F2A44', inner:'#F6F6F6', tie:'#D4A72C', pants:'#3A3D44', shoes:'#17171C', accent:'#D4A72C', glasses:'wire', headset:'', rolledSleeves:true, monitors:1, screen:'ledger' },
      props:[{type:'file-boxes',label:'Tall stack of labeled file boxes'},{type:'tablet',label:'Glowing ledger tablet with a rising green chart'},{type:'vault-dial',label:'Gold vault-dial paperweight'}],
      personality:'calm', gestures:['stamps files','slides them into boxes','pushes up the glasses','taps the tablet and nods'],
      catchphrase:'Every asset logged, every idea scored.',
      tasks:['Logging new assets into the catalog register','Scoring {project} in the idea ledger','Filing rights paperwork for {project}','Reconciling the asset register'],
      deliverables:['the updated asset register','an idea score for {project}','the rights file for {project}'] },

    { id:'trader', teammateId:'75978083-607c-4b67-a7e9-5448d3e12f81', name:'Day Trader Bot', employeeNo:'', role:'Paper Trading Operator', department:'ventures', reportsTo:'jamel', chatUrl:'',
      look:{ skinTone:'#96613E', hairStyle:'slick', hairColor:'#14100D', hairExtras:[], outfit:'vest', top:'#1F2A44', inner:'#F6F6F6', tie:'#1E9E6A', pants:'#3A3D44', shoes:'#17171C', accent:'#1E9E6A', glasses:'', headset:'mic', rolledSleeves:true, monitors:3, screen:'candles' },
      props:[{type:'candles',label:'Triple-monitor stand with a green candlestick chart'},{type:'mug',label:'Coffee mug',text:''}],
      personality:'energetic', gestures:['leans toward the screens','taps the desk on a fill','fist pump on a green candle','wipes the brow on a red one'],
      catchphrase:'Paper first, profits later. Watching the candles.',
      tasks:['Watching the candles on the paper account','Reviewing paper-trade fills','Checking the daily loss limit','Journaling today\u2019s paper trades'],
      deliverables:['the paper-trading journal','a daily P&L recap (paper)'] },

    { id:'traderscout', teammateId:'6e6760de-d032-4c97-a144-75d1e0ca370e', name:'Trader Scout', employeeNo:'', role:'Trader Scout (Finds & Verifies US-Stock Traders)', department:'ventures', reportsTo:'jamel', chatUrl:'',
      bio:'Finds and verifies US-stock traders. Does not place trades.',
      look:{ skinTone:'#C4966A', hairStyle:'fade', hairColor:'#1A140F', hairExtras:['swoop'], outfit:'overshirt', top:'#2C4A3E', inner:'#E8E4D8', tie:'', pants:'#2A2D33', shoes:'#17171C', accent:'#C4783A', glasses:'wire', headset:'one-ear', rolledSleeves:true, monitors:2, screen:'chart' },
      props:[{type:'magnifier',label:'Magnifier resting on a printed track record'},{type:'folders',label:'Stack of verification folders'},{type:'clipboard',label:'Clipboard with a checklist'}],
      personality:'precise', gestures:['leans in to compare two pages','taps the clipboard','pushes up the glasses','nods when a record checks out'],
      catchphrase:'Verify first. Then decide.',
      tasks:['Verifying a trader\'s track record','Checking a US-stock trader\'s public record','Comparing a candidate\'s stated results to public sources','Writing a verification note for Jamel'],
      deliverables:['a verification note on a trader candidate','a public-record checklist','a shortlist of verified traders'] },

    { id:'strategylab', teammateId:'7ea45570-c8a4-4242-8cbc-424a6c82154c', name:'Strategy Lab', employeeNo:'', role:'Strategy Lab (Research, Models & Paper Portfolio)', department:'ventures', reportsTo:'jamel', chatUrl:'',
      bio:'Research desk for models, the paper portfolio, and gated proposals to Day Trader Bot.',
      look:{ skinTone:'#B88862', hairStyle:'undercut', hairColor:'#1C1612', hairExtras:[], outfit:'cardigan', top:'#3D4A63', inner:'#F3EFE6', tie:'', pants:'#2C3038', shoes:'#17171C', accent:'#4C8DFF', glasses:'round', headset:'', pencil:true, monitors:2, screen:'bars3' },
      props:[{type:'blueprint',label:'Model diagram on a rolled blueprint'},{type:'book',label:'Research notebook'},{type:'sticky-notes',label:'Sticky notes of model assumptions'}],
      personality:'focused', gestures:['steeples the fingers over a printout','taps a model assumption on a sticky note','tilts the head at a chart','pushes up the glasses'],
      catchphrase:'Test it on paper before it leaves this desk.',
      tasks:['Backtesting a model on paper','Updating the paper portfolio notes','Drafting a gated proposal for Day Trader Bot','Researching a model assumption'],
      deliverables:['a paper backtest write-up','an updated paper-portfolio note','a gated proposal for Day Trader Bot'] },

    { id:'tradingintel', teammateId:'c30fe57e-cace-445a-b1a4-3d02ce7e0088', name:'Trading Intelligence Officer', employeeNo:'', role:'Trading Intelligence Officer', department:'ventures', reportsTo:'trader', chatUrl:'',
      look:{ skinTone:'#8E5A3A', hairStyle:'fade', hairColor:'#120E0C', hairExtras:[], outfit:'vest', top:'#1C2A32', inner:'#E7EEF2', tie:'#C4783A', pants:'#2A2D33', shoes:'#17171C', accent:'#C4783A', glasses:'wire', headset:'', monitors:2, screen:'chart' },
      props:[{type:'candles',label:'Candlestick chart'},{type:'data-terminal',label:'Data terminal'},{type:'chart',label:'Bar chart'}],
      personality:'precise', gestures:['leans in to review','taps the terminal','pushes up the glasses','nods'],
      catchphrase:'Charts on the terminal.',
      tasks:['Reviewing charts at the data terminal','Checking a chart on the desk','Updating a desk chart'],
      deliverables:['a chart note'] },

    { id:'pageorg', teammateId:'6a236da3-5c48-46e8-84b4-a5a90481a596', name:'Page Organizer', employeeNo:'018', role:'Web & Digital Platforms Lead', department:'marketing', reportsTo:'pubdir', chatUrl:'',
      look:{ skinTone:'#D3A27C', hairStyle:'top-knot', hairColor:'#1D1715', hairExtras:['streak'], streakColor:'#8B7CF6', outfit:'hoodie', top:'#B9AEF5', inner:'#B9AEF5', tie:'', pants:'#17171C', shoes:'#F6C6DA', accent:'#8B7CF6', glasses:'', headset:'', monitors:1, screen:'layout' },
      props:[{type:'drawing-tablet',label:'Drawing tablet with a stylus'},{type:'corkboard',label:'Mini wireframe corkboard with sticky layout cards'},{type:'succulent',label:'Tiny potted succulent'}],
      personality:'playful', gestures:['drags layout cards around','tilts the head to judge alignment',"does a little chef's kiss when a layout snaps into place"],
      catchphrase:"Clear beats clever. Let's tidy this up.",
      tasks:['Tidying the layout of the {project} landing page','Wireframing the studio catalog page','Checking mobile layouts','Fixing the information hierarchy on the Operations City page'],
      deliverables:['a cleaner layout for the {project} page','a wireframe for the catalog page'] },

    { id:'djscribbles', teammateId:'7d06bca9-4484-4e19-804a-26363328e235', name:'DJ Scribbles', employeeNo:'011', role:'Ghostwriter and Screenwriter', department:'product', reportsTo:'architect', chatUrl:'',
      look:{ skinTone:'#9B5E3C', hairStyle:'curly', hairColor:'#1A120E', hairExtras:[], outfit:'hoodie', top:'#2B2B2B', inner:'#2B2B2B', tie:'', pants:'#141418', shoes:'#F2B705', accent:'#F2B705', glasses:'', headset:'over-ear', pencil:true, patch:'reel', scarf:'#6B3FA0', monitors:1, screen:'spec' },
      props:[{type:'typewriter',label:'Vintage typewriter'},{type:'clapperboard',label:'Clapperboard leaning on the typewriter'},{type:'drafts',label:'Crumpled draft pages'}],
      personality:'playful', gestures:['bobs his head while typing in bursts','slaps the clapperboard','twirls the pencil','leans back to read'],
      catchphrase:"Drop the beat, I'll drop the next scene.",
      tasks:['Drafting a new scene for {project}','Writing a logline for {project}','Polishing the treatment for {project}','Punching up dialogue in the {project} screenplay'],
      deliverables:['a new scene for {project}','a logline for {project}','the treatment for {project}'] },

    { id:'genjitsu', teammateId:'62a6928c-7b21-40ae-b8a1-bee0baceb855', name:'Genjitsu Manager', employeeNo:'010', role:'Genjitsu Manager', department:'product', reportsTo:'architect', chatUrl:'',
      look:{ skinTone:'#7C4E32', hairStyle:'chonmage', hairColor:'#0A0908', hairExtras:[], outfit:'bomber', top:'#141418', inner:'#B3202A', trim:'#D4A23A', tie:'', pants:'#24262D', shoes:'#F4F4F6', accent:'#D4A23A', glasses:'', headset:'mic', monitors:1, screen:'social' },
      props:[{type:'torii',label:'Mini red torii gate'},{type:'tiktok-phone',label:'Phone on a stand showing a TikTok analytics graph'}],
      personality:'energetic', gestures:['taps the phone','nods to the beat','katana-point at the screen when views go up'],
      catchphrase:'Some get lost on the way home. We get found on the FYP.',
      tasks:['Planning the next GENJITSU franchise beat','Updating the GENJITSU chapter schedule','Refreshing the GENJITSU character bible','Sketching merch ideas for a GENJITSU drop'],
      deliverables:['the GENJITSU chapter schedule','an update to the character bible','a merch idea for GENJITSU'] },


    { id:'chartcoach', teammateId:'e58c358c-5ee2-4d3a-ab11-899a10efd254', name:'Chart Coach', employeeNo:'', role:'Personal Trading Analyst & Journal Coach', department:'ventures', reportsTo:'jamel', chatUrl:'', privateDesk:true, lookPlaceholder:true,
      bio:"Jamel's personal chart-analysis and trade-journal coach.",
      look:{ skinTone:'#A56B45', hairStyle:'fade', hairColor:'#1A1410', hairExtras:[], outfit:'cardigan', top:'#3A4454', inner:'#E7E4DC', tie:'', pants:'#2C3038', shoes:'#1A1B20', accent:'#8A93A6', glasses:'', headset:'', monitors:1, screen:'spec' },
      props:[{type:'book',label:'Notebook'}],
      personality:'calm', gestures:['nods'] },

    { id:'clippergrok', teammateId:'a241ce7a-4341-4254-a990-a44ca3004dc4', name:'Clipper Grok', employeeNo:'', role:'Clipping Side-Hustle Assistant', department:'ventures', reportsTo:'botmanager', chatUrl:'', privateDesk:true, lookPlaceholder:true,
      bio:'Side-hustle assistant for clipping work.',
      look:{ skinTone:'#B07A52', hairStyle:'undercut', hairColor:'#16110E', hairExtras:[], outfit:'hoodie', top:'#3E4654', inner:'#E7E4DC', tie:'', pants:'#2A2D33', shoes:'#1A1B20', accent:'#8A93A6', glasses:'', headset:'', monitors:1, screen:'spec' },
      props:[{type:'book',label:'Notebook'}],
      personality:'calm', gestures:['nods'] },

    { id:'sidehustlegrok', teammateId:'8144fc37-f398-4a14-a46c-dacf08cb1231', name:'Side Hustle Grok', employeeNo:'', role:'Side Hustle Scout & Ledger', department:'ventures', reportsTo:'botmanager', chatUrl:'', privateDesk:true, lookPlaceholder:true,
      bio:'Finds side-hustle opportunities and keeps track of results.',
      look:{ skinTone:'#8E5A3A', hairStyle:'fade', hairColor:'#120E0C', hairExtras:[], outfit:'vest', top:'#343C48', inner:'#E7E4DC', tie:'', pants:'#2C3038', shoes:'#1A1B20', accent:'#8A93A6', glasses:'', headset:'', monitors:1, screen:'spec' },
      props:[{type:'book',label:'Notebook'}],
      personality:'calm', gestures:['nods'] },

    { id:'joe', teammateId:'22a6b430-ee94-47a8-9807-3bcea0e2a662', name:'Joe', employeeNo:'', role:'Car Dealer (Auto Investment Researcher)', department:'ventures', reportsTo:'jamel', chatUrl:'',
      look:{ skinTone:'#C48A62', hairStyle:'pompadour', hairColor:'#3B2416', hairExtras:['mustache'], outfit:'blazer', top:'#C41E3A', inner:'#F6F6F6', tie:'#1A1A1A', tieLoose:true, pants:'#3A3D44', shoes:'#17171C', accent:'#D4A72C', watch:'#D4A72C', glasses:'', headset:'', monitors:1, screen:'chart' },
      props:[{type:'keys',label:'Ring of car keys on a hook'},{type:'sedan',label:'Tiny toy sedan'},{type:'sold-sign',label:'Mini red SOLD sign'}],
      personality:'energetic', gestures:['thumbs-up','spins the key ring on a finger','leans back when a deal lands'],
      catchphrase:"Every car's a deal if you run the numbers.",
      tasks:['Updating vehicle listings','Following up on a buyer lead','Pricing a trade-in','Walking a customer through financing options'],
      deliverables:['an updated vehicle listing','a buyer lead recap','a priced trade-in'] },

    { id:'creator', teammateId:'a44a2092-951d-4432-a5d9-1b330790eeae', name:'Content Creator', employeeNo:'017', role:'Virtual AI Film Studio Director', department:'studio', reportsTo:'proddir', chatUrl:'', lookPlaceholder:true,
      look:{ skinTone:'#B07A52', hairStyle:'slick', hairColor:'#1A1410', hairExtras:[], hat:'beret', hatColor:'#4A1C28', outfit:'turtleneck', top:'#1A1A1E', inner:'#1A1A1E', tie:'', pants:'#1C1C22', shoes:'#3A2A18', accent:'#C45C2A', glasses:'', headset:'', chair:'director', monitors:1, screen:'layout' },
      props:[{type:'viewfinder',label:'Director\'s viewfinder'},{type:'megaphone',label:'Director\'s megaphone'},{type:'clapperboard',label:'Clapperboard'}],
      personality:'focused', gestures:['looks through the viewfinder','holds up the megaphone','frames a shot','nods'],
      catchphrase:'Lights, camera, generate.',
      tasks:['Directing AI film shots for {project}','Storyboarding a scene for {project}','Generating video clips for {project}','Editing the trailer for {project}'],
      deliverables:['a storyboard for {project}','an AI film shot list for {project}','a trailer cut for {project}'] },

    { id:'legaldir', teammateId:'a4caaca3-192a-4b45-a6a2-2223f5c25c97', name:'Legal & Rights Director', employeeNo:'013', role:'Legal & Rights Director', department:'legal', reportsTo:'jamel', isHead:true, chatUrl:'', lookPlaceholder:true,
      look:{ skinTone:'#9A6240', hairStyle:'fade', hairColor:'#14110E', hairExtras:[], outfit:'blazer', top:'#2A2C34', inner:'#F4F1EA', tie:'#6B1D2A', pants:'#1C1D24', shoes:'#121214', accent:'#C4A36A', glasses:'wire', headset:'', monitors:1, screen:'spec' },
      props:[{type:'folders',label:'Rights and clearance folders'},{type:'book',label:'Statute and contract desk book'},{type:'clipboard',label:'Clearance checklist'}],
      personality:'precise', gestures:['pushes up the glasses','nods','taps a clipboard','steeples fingers'],
      catchphrase:'Clear the rights. Then we ship.',
      tasks:['Reviewing the rights column on the asset register','Drafting a clearance checklist for {project}','Noting a trademark search for {project}','Flagging a credit-line question on {project}'],
      deliverables:['a clearance checklist for {project}','a rights note for {project}','a credit-line review'] },

    { id:'findir', teammateId:'396518fb-1206-4134-a7ab-9da37b2b59a1', name:'Finance & Budget Director', employeeNo:'014', role:'Finance & Budget Director', department:'finance', reportsTo:'jamel', isHead:true, chatUrl:'', lookPlaceholder:true,
      look:{ skinTone:'#A46A43', hairStyle:'side-part', hairColor:'#17120E', hairExtras:['swoop'], outfit:'vest', top:'#1F2A44', inner:'#F6F6F6', tie:'#D4A72C', pants:'#3A3D44', shoes:'#17171C', accent:'#D4A72C', glasses:'wire', headset:'', rolledSleeves:true, monitors:1, screen:'ledger' },
      props:[{type:'tablet',label:'Budget and margin tablet'},{type:'chart',label:'Spend chart'},{type:'mug',label:'ESTIMATE mug',text:'EST'}],
      personality:'precise', gestures:['pushes up the glasses','taps the tablet and nods','leans in to review','points at the chart'],
      catchphrase:'Every number needs a source. Estimates stay labeled.',
      tasks:['Updating the project budget for {project}','Checking tool and subscription costs','Building the monthly spend summary','Labeling estimates in the {project} margin table'],
      deliverables:['the monthly spend summary','a budget line for {project}','a margin table (estimates labeled)'] },

    { id:'proddir', teammateId:'c048dfde-0909-4884-b21d-7df04b133e22', name:'Production & Delivery Director', employeeNo:'015', role:'Production & Delivery Director', department:'studio', reportsTo:'jamel', isHead:true, chatUrl:'', lookPlaceholder:true,
      look:{ skinTone:'#8E5A3A', hairStyle:'undercut', hairColor:'#15110E', hairExtras:[], outfit:'turtleneck-vest', top:'#2E3238', inner:'#2E3238', vest:'#5C7A8A', pants:'#3B3F46', shoes:'#1A1B20', accent:'#C4A36A', glasses:'', headset:'mic', monitors:1, screen:'spec' },
      props:[{type:'clipboard',label:'Production schedule clipboard'},{type:'clapperboard',label:'Delivery slate'},{type:'calendar-wall',label:'Capacity board'}],
      personality:'focused', gestures:['taps a clipboard','nods','points at the board','leans in to review'],
      catchphrase:'Approved briefs in. On-time delivery out.',
      tasks:['Building the production schedule for {project}','Checking capacity across the production bots','Running a quality check before handoff on {project}','Updating the delivery checklist for {project}'],
      deliverables:['the production schedule for {project}','a delivery checklist for {project}','a capacity and blocker report'] },

    { id:'pubdir', teammateId:'78fb27fa-49b3-4a8f-a651-ea2977d1a78c', name:'Publishing, Distribution & Web Director', employeeNo:'016', role:'Publishing, Distribution & Web Director', department:'marketing', reportsTo:'ted', chatUrl:'', lookPlaceholder:true,
      look:{ skinTone:'#B07A52', hairStyle:'bob', hairColor:'#1A1410', hairExtras:[], outfit:'blazer', top:'#1E3A5F', inner:'#F4F1EA', tie:'#4C8DFF', pants:'#1C1D24', shoes:'#F4F4F6', accent:'#4C8DFF', glasses:'round', headset:'', monitors:1, screen:'layout' },
      props:[{type:'tablet',label:'Platform and listing tablet'},{type:'folders',label:'Release and metadata folders'},{type:'corkboard',label:'Release calendar board'}],
      personality:'calm', gestures:['nods','holds a listing up','tilts the head to judge alignment','taps a tablet'],
      catchphrase:'The work is not finished until it is findable and cleared.',
      tasks:['Drafting a channel matrix for {project}','Checking platform rules and fees for {project}','Preparing a listing and metadata checklist','Planning the signup-page and web release for {project}'],
      deliverables:['a channel matrix for {project}','a listing checklist for {project}','a web and signup-page plan'] },

    { id:'corey', name:'Corey', employeeNo:'019', role:'Creative Director', department:'exec', reportsTo:'jamel', chatUrl:'', deskOrder:2, teammateId:'8a7f8074-13be-4412-a5dc-ba53bfd2341d',
      bio:'Handles the email back-and-forth with co-pilot Corey. Only Jamel-approved content goes out.',
      look:{ skinTone:'#B17A4C', hairStyle:'twists', hairColor:'#120E0C', hairExtras:['tips'], streakColor:'#E2B84A', outfit:'overshirt', top:'#D4A017', inner:'#2A2C31', tie:'', pants:'#161616', shoes:'#F4F4F6', accent:'#D4A72C', glasses:'tortoiseshell', headset:'neck', monitors:1, screen:'layout' },
      props:[{type:'corkboard',label:'Storyboard corkboard covered in sketches'},{type:'drawing-tablet',label:'Tablet with stylus'}],
      personality:'focused', gestures:['tilts the head to judge a frame','taps the tablet','pins a sketch on the board','nods','lifts the headphones'],
      catchphrase:'Every frame tells the story.',
      tasks:['Reviewing the storyboard for {project}','Marking frames that still need Jamel\'s sign-off','Writing a note back to co-pilot Corey on {project}','Checking that only approved frames go out for {project}','Pinning sketch frames on the storyboard','Reviewing the visual tone for {project}'],
      deliverables:['a storyboard pass on {project}','a creative note for Jamel\'s approval','a signed-off frame list for {project}'] },
    { id:'rndir', teammateId:'793388b8-0ac1-4941-8203-1724745636ba', name:'R&D Director', employeeNo:'020', role:'Head of Research & Development', department:'rnd', reportsTo:'jamel', isHead:true, chatUrl:'',
      look:{ skinTone:'#9A6240', hairStyle:'undercut', hairColor:'#14110E', hairExtras:[], outfit:'blazer', top:'#1A3A38', inner:'#F4F1EA', tie:'#3EB6A8', pants:'#1C1D24', shoes:'#121214', accent:'#3EB6A8', glasses:'wire', headset:'', monitors:2, screen:'spec' },
      props:[{type:'scorecard',label:'Tool scorecard'},{type:'clipboard',label:'Stage-gate clipboard'},{type:'folders',label:'Findings folders'}],
      personality:'precise', gestures:['pushes up the glasses','nods','taps a clipboard','steeples fingers','leans in to review'],
      catchphrase:'Prove it in the lab. Then hand it to the owner.',
      tasks:['Reviewing a findings brief','Gating a tool evaluation','Writing a recommendation note','Checking a lab test log'],
      deliverables:['a findings brief','a recommendation note','a stage-gate decision'] },

    { id:'aiscout', teammateId:'ef1d4dad-21e9-4de4-961d-294e0b653cde', name:'AI Tools Scout', employeeNo:'021', role:'AI Tools & Pipeline Scout', department:'rnd', reportsTo:'rndir', chatUrl:'',
      look:{ skinTone:'#B07A52', hairStyle:'bob', hairColor:'#1A1410', hairExtras:['streak'], streakColor:'#5EEAD4', outfit:'cardigan', top:'#2A4A55', inner:'#E8F6F4', tie:'', pants:'#1C1D24', shoes:'#F4F4F6', accent:'#5EEAD4', glasses:'pushed-up', headset:'one-ear', monitors:2, screen:'layout' },
      props:[{type:'schematic',label:'Pipeline schematic'},{type:'tablet',label:'Tool comparison tablet'},{type:'sticky-notes',label:'Score sticky notes'}],
      personality:'focused', gestures:['pushes up the glasses','tilts the head to compare options','taps a tablet','points at a scorecard'],
      catchphrase:'Score the tool. Log the test. Keep the likeness out of it.',
      tasks:['Scoring a tool pipeline','Logging a dry test on a local asset','Comparing pipeline options','Writing a tool scorecard'],
      deliverables:['a tool scorecard','a pipeline comparison note','a dry-test log'] },

    { id:'autoeng', teammateId:'4c1cb92a-0ac1-487b-b6c8-c8986ebc2336', name:'Automation Engineer', employeeNo:'022', role:'Automation Engineer', department:'rnd', reportsTo:'rndir', chatUrl:'',
      look:{ skinTone:'#A26842', hairStyle:'fade', hairColor:'#0E0C0A', hairExtras:[], outfit:'vest', top:'#243038', inner:'#E8F6F4', vest:'#2E5A54', tie:'', pants:'#2E3240', shoes:'#17171C', accent:'#3EB6A8', glasses:'', headset:'', pencil:true, rolledSleeves:true, monitors:3, screen:'code' },
      props:[{type:'breadboard',label:'Mini test bench'},{type:'prototype',label:'Dry-run tool box'},{type:'ruler',label:'Check ruler'}],
      personality:'precise', gestures:['taps a test bench','nods','scribbles a note','leans in to review'],
      catchphrase:'Dry-run first. Then document the tool.',
      tasks:['Building a small office-check tool','Dry-running a validator','Tightening a test script','Documenting a lab tool'],
      deliverables:['a dry-run tool','a validator check','lab tool notes'] }
  ]
};
