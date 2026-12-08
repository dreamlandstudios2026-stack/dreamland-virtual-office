/* =====================================================================
   ART — avatars, desk props, decor (all generated SVG, no images)
   ===================================================================== */
const HAIR_STYLES=['side-part','undercut','twists','curly','afro','bob','slick','pompadour','fade','top-knot','chonmage'];
const OUTFITS=['blazer','vest','turtleneck','turtleneck-vest','overshirt','bomber','cardigan','apron','hoodie','tee'];
const GLASSES=['','round','wire','pushed-up','tortoiseshell'];
const HEADSETS=['','mic','one-ear','over-ear','neck'];
const HATS=['','beret','cap'];
const PERSONALITIES={energetic:.7,playful:.85,precise:1,focused:1.1,calm:1.35};
const SCREENS=['code','chart','candles','bars3','layout','spec','social','ledger'];
const SKIN_PRESETS=['#F1C9A5','#D3A27C','#B9805A','#A66A44','#A0643F','#94603F','#8E5A3A','#6E4329','#4F2F1E'];
const PROP_TYPES={
  'chart':'Bar chart','mug':'Mug','blueprint':'Blueprint tube','folders':'Spec folders','manga':'Manga mockup',
  'ringlight':'Phone ring light','megaphone':'Megaphone','magnifier':'Magnifying glass','sticky-notes':'Sticky notes',
  'ruler':'Ruler','prototype':'Prototype box','cutting-mat':'Cutting mat','swatch-fan':'Swatch fan','katana':'Katana letter opener',
  'frame':'Framed sketch','price-tag':'Price tag','headset':'Headset','file-boxes':'File boxes','tablet':'Ledger tablet',
  'vault-dial':'Vault dial','drawing-tablet':'Drawing tablet','corkboard':'Corkboard','succulent':'Succulent',
  'calendar-wall':'Content calendar','candles':'Candlestick chart','award':'Award','nameplate':'Nameplate','plant':'Plant','book':'Book stack',
  'clipboard':'Org-chart clipboard','roster-board':'Roster sticky board','keys':'Car key ring','sedan':'Toy sedan','sold-sign':'SOLD sign',
  'typewriter':'Vintage typewriter','clapperboard':'Clapperboard','drafts':'Crumpled draft pages','torii':'Mini torii gate','tiktok-phone':'Phone with analytics',
  'viewfinder':'Director\'s viewfinder','directors-chair':'Director\'s chair',
  'scorecard':'Tool scorecard','schematic':'Pipeline schematic','breadboard':'Mini test bench',
  'data-terminal':'Data terminal'
};
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function shade(hex,amt){ // amt -1..1
  let h=String(hex||'#888888').replace('#',''); if(h.length===3) h=h.split('').map(c=>c+c).join('');
  let n=parseInt(h,16); if(isNaN(n)) n=0x888888;
  let r=n>>16&255,g=n>>8&255,b=n&255;
  const f=v=>Math.max(0,Math.min(255,Math.round(amt<0?v*(1+amt):v+(255-v)*amt)));
  return '#'+[f(r),f(g),f(b)].map(v=>v.toString(16).padStart(2,'0')).join('');
}
function rgba(hex,a){let h=String(hex||'#888').replace('#','');if(h.length===3)h=h.split('').map(c=>c+c).join('');const n=parseInt(h,16)||0;return `rgba(${n>>16&255},${n>>8&255},${n&255},${a})`;}

function hairSVG(L,layer){
  const c=L.hairColor||'#1a1410', hi=shade(c,.22), st=L.streakColor||'#D4A72C', ex=L.hairExtras||[];
  const s=L.hairStyle||'fade';
  if(layer==='back'){
    if(s==='afro') return `<circle cx="24" cy="14" r="14.5" fill="${c}"/><circle cx="12" cy="18" r="5" fill="${c}"/><circle cx="36" cy="18" r="5" fill="${c}"/>`;
    if(s==='bob') return `<path d="M11.5 16 Q11 4.5 24 4.5 Q37 4.5 36.5 16 L37 26 Q33 27.5 30 25 L18 25 Q14 27 11 25.5 Z" fill="${c}"/>`;
    if(s==='top-knot') return `<circle cx="24" cy="3.6" r="4.6" fill="${c}"/><path d="M21.5 1.6 Q24 -0.2 26.5 1.4" stroke="${st}" stroke-width="1.4" fill="none"/>`;
    if(s==='chonmage') return `<circle cx="24" cy="3.2" r="3.6" fill="${c}"/><path d="M22.2 1.4 Q24 0 25.8 1.4" stroke="${hi}" stroke-width="1" fill="none"/>`;
    return '';
  }
  let o='';
  const cap=`<path d="M13.2 17.5 Q12.6 5.8 24 5.4 Q35.4 5.8 34.8 17.5 Q33.6 11.6 28 10.6 Q21 9.8 16.6 11.8 Q14.2 13.4 13.2 17.5Z" fill="${c}"/>`;
  switch(s){
    case 'side-part': o=cap+`<path d="M15 12.5 Q19 5.5 30 7.6 Q24 7.8 20 11.4 Q17.4 12.4 15 12.5Z" fill="${hi}"/><path d="M19.5 6.6 L18.2 11" stroke="${shade(c,-.5)}" stroke-width=".7"/>`; break;
    case 'undercut': o=`<path d="M13.4 18 Q13 9 17 7.6 L31 7.6 Q35 9 34.6 18 Q33.8 13 31 12 L17 12 Q14.2 13 13.4 18Z" fill="${shade(c,.12)}" opacity=".75"/><path d="M15 12.6 Q15 3.8 25 3.6 Q34 4 33.4 11.6 Q30 9.6 24 10 Q18.6 10.4 15 12.6Z" fill="${c}"/><path d="M18 6 Q24 3.6 30 6.8" stroke="${hi}" stroke-width="1" fill="none"/>`; break;
    case 'twists': o=cap; for(let i=0;i<7;i++){const x=14.6+i*2.75,y=3.4+Math.abs(3-i)*.9,h=8.4-Math.abs(3-i)*.6;o+=`<rect x="${x}" y="${y}" width="2.5" height="${h}" rx="1.25" fill="${i%2?c:hi}"/>`; if(ex.includes('streak')||ex.includes('tips')) o+=`<rect x="${x}" y="${y}" width="2.5" height="2.35" rx="1.2" fill="${st}"/>`;} o+=`<path d="M13.4 17 Q13.6 13 15 12" stroke="${shade(c,.15)}" stroke-width="1.6" fill="none" opacity=".7"/><path d="M34.6 17 Q34.4 13 33 12" stroke="${shade(c,.15)}" stroke-width="1.6" fill="none" opacity=".7"/>`; break;
    case 'curly': o=cap; [[15,10],[18,7],[21.5,5.6],[25.5,5.4],[29.5,6.4],[32.6,9],[34,12.6],[14,13.4],[23.5,8.2],[27.8,8.6],[19,9.6]].forEach(([x,y],i)=>o+=`<circle cx="${x}" cy="${y}" r="${2.7}" fill="${i%3?c:hi}"/>`); break;
    case 'afro': [[14,9],[18,5.5],[23,4.2],[28,4.6],[32.5,7],[35,11],[13,13]].forEach(([x,y],i)=>o+=`<circle cx="${x}" cy="${y}" r="3.6" fill="${i%2?c:hi}"/>`); o+=`<path d="M14 15 Q16 10.5 24 10.2 Q32 10.5 34 15 Q30 12.6 24 12.6 Q18 12.6 14 15Z" fill="${c}"/>`; break;
    case 'bob': o=`<path d="M12.6 17 Q13 6.6 24 6 Q34.6 6.4 35.4 19 Q31 11 25 11.4 Q19 12 16.4 15.4 Q14 17 12.6 17Z" fill="${c}"/>`; if(ex.includes('streak')) o+=`<path d="M26.5 6.6 Q32 9 34.6 18" stroke="${st}" stroke-width="1.8" fill="none" stroke-linecap="round"/>`; break;
    case 'slick': o=`<path d="M13.4 16.4 Q12.8 5.6 24 5.2 Q35.2 5.6 34.6 16.4 Q33 10.4 24 10 Q15 10.4 13.4 16.4Z" fill="${c}"/><path d="M17 8.6 Q24 5.6 32 9.4 M17.4 10.4 Q24 7.6 31 10.8" stroke="${hi}" stroke-width=".7" fill="none"/><path d="M19.3 6 L18.6 10" stroke="${shade(c,-.5)}" stroke-width=".7"/>`; break;
    case 'pompadour': o=`<path d="M13.4 16.6 Q12.6 7.4 18 4.2 Q24 0.6 31.4 4.6 Q35.2 7.6 34.6 16.6 Q33 10 24 9.8 Q15.2 10 13.4 16.6Z" fill="${c}"/><ellipse cx="22.4" cy="5.4" rx="7.4" ry="4.2" fill="${c}"/><path d="M16 7.2 Q22 1.6 30.8 6.2 M16.6 9 Q23 4 30 8.4" stroke="${hi}" stroke-width=".8" fill="none"/><path d="M20.6 3.2 L19.4 8" stroke="${shade(c,-.45)}" stroke-width=".6"/>`; break;
    case 'chonmage': o=`<path d="M14 16.4 Q13.8 8.4 24 8 Q34.2 8.4 34 16.4 Q32.8 12 28 11.4 Q22 10.8 17.4 12 Q14.8 13.2 14 16.4Z" fill="${c}"/><path d="M14 16.2 Q13.8 13.4 15 12 M34 16.2 Q34.2 13.4 33 12" stroke="${shade(c,.28)}" stroke-width="1.3" fill="none" opacity=".65"/><circle cx="24" cy="6.2" r="3.2" fill="${c}"/><path d="M22.4 4.6 Q24 3.2 25.6 4.6" stroke="${hi}" stroke-width=".8" fill="none"/>`; break;
    case 'top-knot': o=cap+`<path d="M16 11.4 Q22 6.8 31.6 10" stroke="${hi}" stroke-width=".9" fill="none"/>`; if(ex.includes('streak')) o+=`<path d="M27 6.1 Q31 7.8 33.4 12" stroke="${st}" stroke-width="1.7" fill="none" stroke-linecap="round"/>`; break;
    default: /* fade */ o=`<path d="M13.6 16 Q13.4 6.4 24 6 Q34.6 6.4 34.4 16 Q33 11.4 28 10.8 Q22 10.2 17 11.6 Q14.6 12.8 13.6 16Z" fill="${c}"/><path d="M13.6 16 Q13.5 13 14.4 11.6 M34.4 16 Q34.5 13 33.6 11.6" stroke="${shade(c,.25)}" stroke-width="1.2" fill="none" opacity=".6"/>`;
      if(ex.includes('swoop')) o+=`<path d="M16 11.5 Q20 6.8 29.5 8.6 Q24 9 20.4 11.6Z" fill="${hi}"/><path d="M19.4 7 L18.4 11.2" stroke="${shade(c,-.5)}" stroke-width=".6"/>`;
  }
  if(s!=='side-part'&&s!=='fade'&&ex.includes('swoop')) o+=`<path d="M16 11.5 Q20 6.8 29.5 8.6 Q24 9 20.4 11.6Z" fill="${hi}"/>`;
  return o;
}

function outfitSVG(L){
  const top=L.top||'#334', inner=L.inner||'#eee', tie=L.tie, acc=L.accent||'#D4A72C', o=L.outfit||'tee';
  const torsoPath='M14.8 30.5 Q15 27 19.4 27 L28.6 27 Q33 27 33.2 30.5 L34 46 L14 46 Z';
  const tieSVG=tie?`<g transform="${L.tieLoose?'rotate(14 24 32)':''}"><path d="M23.1 29 L24.9 29 L25.6 38.5 L24 40.6 L22.4 38.5 Z" fill="${tie}"/><path d="M22.8 28 L25.2 28 L24.9 29.6 L23.1 29.6Z" fill="${shade(tie,-.15)}"/></g>`:'';
  let s='';
  switch(o){
    case 'blazer': {
      const innerCol=inner;
      s=`<path d="${torsoPath}" fill="${top}"/><path d="M20.4 27 L24 37.5 L27.6 27Z" fill="${innerCol}"/>`;
      if(L.turtleneck) s+=`<rect x="20.4" y="25.6" width="7.2" height="3.4" rx="1.4" fill="${innerCol}"/>`;
      s+=tieSVG+`<path d="M20.4 27 L24 37.5 L21.2 33 L18.6 29.4Z M27.6 27 L24 37.5 L26.8 33 L29.4 29.4Z" fill="${shade(top,-.25)}"/>`;
      s+=`<circle cx="24" cy="40.6" r=".7" fill="${shade(top,.3)}"/><circle cx="24" cy="43" r=".7" fill="${shade(top,.3)}"/>`;
      if(L.pocketSquare) s+=`<path d="M28.4 32.6 L31 32.6 L30.6 31.2 L29.6 32 L29 31 Z" fill="${acc}"/><circle cx="19.4" cy="31.6" r=".8" fill="${acc}"/>`;
      break;}
    case 'vest':
      s=`<path d="${torsoPath}" fill="${inner}"/>`+tieSVG+`<path d="M16 30.6 L20.6 27.6 L24 37 L27.4 27.6 L32 30.6 L33.2 46 L14.8 46Z" fill="${top}"/><circle cx="24" cy="40" r=".6" fill="${shade(top,.35)}"/><circle cx="24" cy="42.6" r=".6" fill="${shade(top,.35)}"/>`;
      break;
    case 'turtleneck':
      s=`<path d="${torsoPath}" fill="${top}"/><rect x="20" y="25.4" width="8" height="3.6" rx="1.5" fill="${shade(top,.08)}"/>`; break;
    case 'overshirt':
      s=`<path d="${torsoPath}" fill="${inner}"/><rect x="20" y="25.4" width="8" height="3.6" rx="1.5" fill="${shade(inner,.1)}"/><path d="M15 30.4 Q15 27 19.2 27 L21.4 27 L22.2 46 L14 46Z M33 30.4 Q33 27 28.8 27 L26.6 27 L25.8 46 L34 46Z" fill="${top}"/><path d="M21.4 27 L22.2 46 M26.6 27 L25.8 46" stroke="${shade(top,-.25)}" stroke-width=".6"/><rect x="16.2" y="37.4" width="4" height="3.2" rx=".5" fill="${shade(top,-.18)}"/><rect x="27.8" y="37.4" width="4" height="3.2" rx=".5" fill="${shade(top,-.18)}"/>`;
      break;
    case 'turtleneck-vest': {
      const v=L.vest||acc;
      s=`<path d="${torsoPath}" fill="${top}"/><rect x="20" y="25.4" width="8" height="3.6" rx="1.5" fill="${shade(top,.1)}"/><path d="M15.6 30.4 L20.4 28 L22.6 46 L14.6 46Z M32.4 30.4 L27.6 28 L25.4 46 L33.4 46Z" fill="${v}"/><rect x="16.2" y="37" width="4" height="3" rx=".6" fill="${shade(v,-.2)}"/><rect x="27.8" y="37" width="4" height="3" rx=".6" fill="${shade(v,-.2)}"/><rect x="28.6" y="32" width="2.6" height="2.4" rx=".4" fill="${shade(v,-.2)}"/>`;
      break;}
    case 'bomber':
      s=`<path d="${torsoPath}" fill="${top}"/><path d="M21 27 L27 27 L26.6 44 L21.4 44Z" fill="${inner}"/>`;
      if(L.trim){s+=`<path d="M21 27 L27 27 L26.6 29.4 L21.4 29.4Z" fill="${L.trim}"/><path d="M21.2 27 L21.6 44 M26.8 27 L26.4 44" stroke="${L.trim}" stroke-width=".7"/>`;}
      else s+=`<path d="M24 31.4 l.9 1.8 2 .3 -1.45 1.4 .35 2 -1.8 -.95 -1.8 .95 .35 -2 -1.45 -1.4 2 -.3z" fill="#D4A72C"/>`;
      s+=`<rect x="14.2" y="43" width="19.6" height="3" rx="1" fill="${shade(top,-.3)}"/><rect x="19.4" y="26.2" width="9.2" height="2.4" rx="1.2" fill="${L.trim||shade(top,-.3)}"/>`;
      break;
    case 'cardigan':
      s=`<path d="${torsoPath}" fill="${inner}"/><path d="M15 30.5 Q15 27 19.4 27 L21.6 27 L22.8 46 L14 46Z M33 30.5 Q33 27 28.6 27 L26.4 27 L25.2 46 L34 46Z" fill="${top}"/><circle cx="22.4" cy="34" r=".7" fill="${shade(top,-.35)}"/><circle cx="22.6" cy="38" r=".7" fill="${shade(top,-.35)}"/><circle cx="22.8" cy="42" r=".7" fill="${shade(top,-.35)}"/><rect x="16.4" y="39" width="3.6" height="3" rx=".6" fill="${shade(top,-.15)}"/>`;
      break;
    case 'apron': {
      const ap=L.apron||acc;
      s=`<path d="${torsoPath}" fill="${top}"/><path d="M18 31.6 L30 31.6 L30.6 46.4 L17.4 46.4Z" fill="${ap}"/><path d="M18 31.6 L20.4 27.4 M30 31.6 L27.6 27.4" stroke="${ap}" stroke-width="1.2"/><rect x="20.6" y="37" width="6.8" height="3.6" rx=".8" fill="${shade(ap,-.2)}"/>`;
      break;}
    case 'hoodie':
      s=`<path d="M17 28.4 Q24 23.4 31 28.4 L29.6 30.2 Q24 27 18.4 30.2Z" fill="${shade(top,-.18)}"/><path d="${torsoPath}" fill="${top}"/><path d="M22.4 28.6 L22 34 M25.6 28.6 L26 34" stroke="#fff" stroke-width=".7"/>`;
      if(L.patch==='reel') s+=`<g transform="translate(18.6 36.2)"><rect x="0" y="0" width="10.8" height="7.2" rx="1.2" fill="${shade(top,-.2)}"/><circle cx="3.6" cy="3.6" r="2.3" fill="none" stroke="${L.accent||'#F2B705'}" stroke-width=".8"/><circle cx="7.2" cy="3.6" r="2.3" fill="none" stroke="${L.accent||'#F2B705'}" stroke-width=".8"/><circle cx="3.6" cy="3.6" r=".6" fill="${L.accent||'#F2B705'}"/><circle cx="7.2" cy="3.6" r=".6" fill="${L.accent||'#F2B705'}"/></g>`;
      else s+=`<rect x="18.4" y="37.2" width="11.2" height="5.6" rx="1.8" fill="${shade(top,-.12)}"/><path d="M20.6 37.4 v5.2 M22.8 37.4 v5.2 M25 37.4 v5.2 M27.2 37.4 v5.2 M18.6 39.8 h10.8" stroke="${L.accent||'#8B7CF6'}" stroke-width=".45" opacity=".9"/>`;
      break;
    default:
      s=`<path d="${torsoPath}" fill="${top}"/><path d="M21 27 Q24 29.6 27 27" stroke="${shade(top,-.3)}" stroke-width="1" fill="none"/>`;
  }
  if(L.scarf) s+=`<path d="M17.4 27.6 Q24 31.6 30.6 27.6 L32 36.4 Q24 33.2 16 36.4 Q17.2 31 17.4 27.6Z" fill="${L.scarf}"/><path d="M28.6 30.4 Q31 35 30.2 40" stroke="${shade(L.scarf,-.15)}" stroke-width="2.2" fill="none"/>`;
  return s;
}


function hatSVG(L){
  const c=L.hatColor||'#2A1A1A', hi=shade(c,.22);
  if(L.hat==='beret') return `<ellipse cx="21.6" cy="7.4" rx="12.2" ry="5.4" fill="${c}" transform="rotate(-14 21.6 7.4)"/><ellipse cx="21.2" cy="6.6" rx="8" ry="2.6" fill="${hi}" opacity=".35" transform="rotate(-14 21.2 6.6)"/><path d="M32.4 5.8 Q35.2 4.6 36.2 3.2" stroke="${c}" stroke-width="1.7" fill="none" stroke-linecap="round"/>`;
  if(L.hat==='cap') return `<path d="M12.6 11.6 Q13 4.8 24 4.6 Q35 4.8 35.4 11.6 Q30 9.6 24 9.6 Q18 9.6 12.6 11.6Z" fill="${c}"/><path d="M10.4 11.2 Q17 13.6 24 13.8 Q31 13.6 37.6 11.2 Q32 11.8 24 11.8 Q16 11.8 10.4 11.2Z" fill="${shade(c,-.15)}"/>`;
  return '';
}

function avatarSVG(b,opts={}){
  const L=b.look||{}; const skin=L.skinTone||'#A0643F';
  const sleeve=(L.outfit==='vest')?(L.inner||'#eee'):(L.outfit==='apron'||L.outfit==='turtleneck-vest')?(L.top):(L.top||'#334');
  const rolled=!!L.rolledSleeves, pants=L.pants||'#333', shoes=L.shoes||'#111';
  const arm=(x,cls)=>`<g class="${cls}"><rect x="${x}" y="28.6" width="5.2" height="${rolled?9:12.6}" rx="2.6" fill="${sleeve}"/>${rolled?`<rect x="${x}" y="36.2" width="5.2" height="2" rx="1" fill="${shade(sleeve,-.12)}"/><rect x="${x+.5}" y="37.4" width="4.2" height="5.6" rx="2" fill="${skin}"/>`:''}<circle cx="${x+2.6}" cy="43" r="2.5" fill="${skin}"/>${cls==='armL'&&L.watch?`<rect x="${x-0.5}" y="41" width="6.2" height="2.4" rx="0.7" fill="${L.watch}"/><rect x="${x+0.7}" y="41.3" width="3.8" height="1.8" rx="0.3" fill="#F7E7A8"/>`:''}</g>`;
  const g=L.glasses, gl=g==='round'?`<g fill="none" stroke="#1d1d22" stroke-width=".9"><circle cx="20" cy="18.2" r="2.7"/><circle cx="28" cy="18.2" r="2.7"/><path d="M22.7 18 h2.6"/></g>`
    :g==='wire'?`<g fill="none" stroke="#D9D9E2" stroke-width=".6"><circle cx="20" cy="18.2" r="2.6"/><circle cx="28" cy="18.2" r="2.6"/><path d="M22.6 18 h2.8"/></g>`
    :g==='pushed-up'?`<g fill="none" stroke="#D9D9E2" stroke-width=".7"><circle cx="20.4" cy="10.4" r="2.4"/><circle cx="27.6" cy="10.4" r="2.4"/><path d="M22.8 10.3 h2.4"/></g>`
    :g==='tortoiseshell'?`<g fill="none"><g stroke="#4A2C18" stroke-width="1.15"><circle cx="20" cy="18.2" r="2.85"/><circle cx="28" cy="18.2" r="2.85"/><path d="M22.7 18 h2.6"/><path d="M17.2 18.2 Q14.8 16.6 13.4 15.6 M30.8 18.2 Q33.2 16.6 34.6 15.6"/></g><g stroke="#C4843A" stroke-width=".5" stroke-dasharray="1.15 .7"><circle cx="20" cy="18.2" r="2.85"/><circle cx="28" cy="18.2" r="2.85"/></g></g>`:'';
  const hs=L.headset, hd=hs==='mic'?`<path d="M13.6 15 Q14 5.4 24 5 Q34 5.4 34.4 15" stroke="#22252c" stroke-width="1.1" fill="none"/><rect x="12" y="14.4" width="3" height="5" rx="1.4" fill="#22252c"/><path d="M13.6 19 Q15 23.6 20 23.4" stroke="#22252c" stroke-width=".8" fill="none"/><circle cx="20.4" cy="23.3" r=".9" fill="#444"/>`
    :hs==='one-ear'?`<rect x="33" y="14.6" width="3" height="5" rx="1.4" fill="#ECECF2"/><path d="M34 19.4 Q33 23.4 28 23.4" stroke="#ECECF2" stroke-width=".8" fill="none"/><circle cx="27.6" cy="23.4" r=".9" fill="#D62E8A"/>`
    :hs==='over-ear'?`<path d="M12.6 16 Q13 3.6 24 3.2 Q35 3.6 35.4 16" stroke="#1A1A1E" stroke-width="2.2" fill="none"/><rect x="8.4" y="12.4" width="6.4" height="11.2" rx="3" fill="#1A1A1E"/><rect x="9.4" y="13.6" width="4.4" height="8.8" rx="2" fill="#3A3A44"/><rect x="33.2" y="12.4" width="6.4" height="11.2" rx="3" fill="#1A1A1E"/><rect x="34.2" y="13.6" width="4.4" height="8.8" rx="2" fill="#3A3A44"/>`
    :hs==='neck'?`<g class="neckphones"><path d="M16.2 28.4 Q24 33.2 31.8 28.4" stroke="#1A1A1E" stroke-width="1.7" fill="none"/><rect x="12.2" y="25.8" width="5.4" height="8.4" rx="2.5" fill="#1A1A1E"/><rect x="13" y="26.8" width="3.8" height="6.4" rx="1.7" fill="#3A3A44"/><rect x="30.4" y="25.8" width="5.4" height="8.4" rx="2.5" fill="#1A1A1E"/><rect x="31.2" y="26.8" width="3.8" height="6.4" rx="1.7" fill="#3A3A44"/></g>`:'';
  const pencil=L.pencil?`<g transform="rotate(-28 34 13)"><rect x="32" y="9" width="1.8" height="9" fill="#F2C94C"/><path d="M32 18 L32.9 20 L33.8 18Z" fill="#E8C9A0"/><rect x="32" y="8.2" width="1.8" height="1.2" fill="#E57373"/></g>`:'';
  const beard=(L.hairExtras||[]).includes('beard')?`<path d="M15.4 20 Q16 27.6 24 28 Q32 27.6 32.6 20 Q31 24.4 27.6 24.6 Q24 23 20.4 24.6 Q17 24.4 15.4 20Z" fill="${L.hairColor||'#111'}"/>`:'';
  const stache=(L.hairExtras||[]).includes('mustache')?`<path d="M19.6 21.2 Q21.6 22.8 24 21.6 Q26.4 22.8 28.4 21.2 Q26.2 24 24 23.2 Q21.8 24 19.6 21.2Z" fill="${L.hairColor||'#111'}"/>`:'';
  const legs=opts.noLegs?'':`<g class="legs"><g class="legL"><rect x="17.6" y="44" width="5.4" height="13.4" rx="2.2" fill="${pants}"/><ellipse cx="20" cy="58.4" rx="4" ry="2.2" fill="${shoes}"/></g><g class="legR"><rect x="25" y="44" width="5.4" height="13.4" rx="2.2" fill="${pants}"/><ellipse cx="28" cy="58.4" rx="4" ry="2.2" fill="${shoes}"/></g></g>`;
  return `<svg class="${opts.cls||'body'}" viewBox="0 0 48 64" aria-hidden="true" focusable="false">
<ellipse cx="24" cy="61" rx="11" ry="2.4" fill="#000" opacity=".28"/>
${legs}
<g class="torso">${arm(10.6,'armL')}${outfitSVG(L)}${arm(32.2,'armR')}
<g class="head">${hairSVG(L,'back')}<rect x="21.4" y="23" width="5.2" height="5" rx="1.6" fill="${shade(skin,-.12)}"/>
<ellipse cx="13.4" cy="18.6" rx="1.8" ry="2.4" fill="${shade(skin,-.06)}"/><ellipse cx="34.6" cy="18.6" rx="1.8" ry="2.4" fill="${shade(skin,-.06)}"/>
<circle cx="24" cy="17" r="10.6" fill="${skin}"/>${beard}${stache}
<g class="eyes"><ellipse cx="20" cy="18.2" rx="1.25" ry="1.5" fill="#17151c"/><ellipse cx="28" cy="18.2" rx="1.25" ry="1.5" fill="#17151c"/><circle cx="20.4" cy="17.7" r=".4" fill="#fff"/><circle cx="28.4" cy="17.7" r=".4" fill="#fff"/></g>
<path d="M18.4 15.2 h3 M26.6 15.2 h3" stroke="${shade(L.hairColor||'#111',.1)}" stroke-width=".9" stroke-linecap="round"/>
<path d="M21.4 22 Q24 24.2 26.6 22" stroke="#4a2a1c" stroke-width=".9" fill="none" stroke-linecap="round"/>
<circle cx="17.2" cy="21.2" r="1.5" fill="#ff7a7a" opacity=".22"/><circle cx="30.8" cy="21.2" r="1.5" fill="#ff7a7a" opacity=".22"/>
${hairSVG(L,'front')}${gl}${hd}${pencil}${hatSVG(L)}
<text class="spark" x="35" y="20" font-size="7" fill="#F1CB5B">✦</text></g></g></svg>`;
}

/* desk props: 20x20 icons */
function propSVG(p,acc){
  const t=p.type, a=acc||'#D4A72C', w=(inner)=>`<svg viewBox="0 0 20 20" aria-hidden="true">${inner}</svg>`;
  const cols=p.colors||['#2EC4B6','#7AA2FF',a];
  switch(t){
    case 'chart': return w(`<rect x="1.5" y="2" width="17" height="16" rx="2.5" fill="#101a30"/><rect x="4" y="11" width="3" height="5" fill="${cols[0]}"/><rect x="8.5" y="8" width="3" height="8" fill="${cols[1]}"/><rect x="13" y="4.5" width="3" height="11.5" fill="${cols[2]}"/>${p.badge?`<circle cx="15.5" cy="4.5" r="4" fill="#D4A72C"/><text x="15.5" y="6.3" font-size="5.6" text-anchor="middle" font-weight="800" fill="#1a1405" font-family="Inter,sans-serif">${esc(p.badge)}</text>`:''}`);
    case 'mug': return w(`<rect x="4" y="6" width="10" height="12" rx="2" fill="#F4F1EA"/><path d="M14 9 h2 a2.4 2.4 0 0 1 0 5 h-2" stroke="#F4F1EA" stroke-width="1.6" fill="none"/>${p.text?`<text x="9" y="14.5" font-size="${p.text.length>2?3.6:5}" text-anchor="middle" font-weight="800" fill="${a}" font-family="Inter,sans-serif">${esc(p.text)}</text>`:''}<path d="M7 4 q1 -1.5 0 -3 M10.5 4 q1 -1.5 0 -3" stroke="#cfd8ea" stroke-width=".8" fill="none" opacity=".7"/>`);
    case 'blueprint': return w(`<rect x="2" y="7" width="16" height="6" rx="3" fill="#2F6FDE" transform="rotate(-20 10 10)"/><path d="M4 12 L16 6" stroke="#cfe0ff" stroke-width=".6" stroke-dasharray="1.5 1"/>`);
    case 'folders': return w(`<rect x="3" y="12" width="14" height="4" rx="1" fill="#F25F9C"/><rect x="2.5" y="8.5" width="14" height="4" rx="1" fill="#2F6FDE"/><rect x="3.5" y="5" width="14" height="4" rx="1" fill="#F5B83D"/>`);
    case 'manga': return w(`<rect x="5" y="3" width="10" height="14" rx="1" fill="#F4F1EA"/><rect x="5" y="3" width="2" height="14" fill="#1a1a22"/><text x="11" y="12" font-size="4.6" text-anchor="middle" font-weight="800" fill="#2F6FDE" font-family="Inter,sans-serif">${esc(p.text||'M')}</text>`);
    case 'ringlight': return w(`<circle cx="10" cy="8" r="6.4" fill="none" stroke="#FFF6D6" stroke-width="2"/><rect x="7.6" y="4" width="4.8" height="8" rx="1" fill="#1d2233"/><path d="M8.4 10.5 l1.2 -1.6 1 .8 1.2 -2.2" stroke="${a}" stroke-width=".8" fill="none"/><path d="M10 14.6 V18 M7.6 18 h4.8" stroke="#8892a8" stroke-width="1"/>`);
    case 'megaphone': return w(`<path d="M3 8 L12 4 L12 16 L3 12Z" fill="${a}"/><rect x="12" y="6.6" width="4" height="6.8" rx="1.4" fill="#E9ECF5"/><rect x="4" y="12" width="2.4" height="4" rx=".8" fill="#9aa3b8"/>`);
    case 'magnifier': return w(`<rect x="2" y="9" width="9" height="8" fill="#FFE27A" transform="rotate(-8 6 13)"/><circle cx="11" cy="8" r="4.6" fill="#cfe7ff66" stroke="#C8CFDB" stroke-width="1.6"/><path d="M14.4 11.4 L18 15" stroke="#8a5a34" stroke-width="2.2" stroke-linecap="round"/>`);
    case 'sticky-notes': return w(`<rect x="2" y="6" width="7" height="7" fill="#FFE27A"/><rect x="8" y="3" width="7" height="7" fill="#9EE6C9"/><rect x="10" y="10" width="7" height="7" fill="#FFB3C7"/>`);
    case 'ruler': return w(`<rect x="1" y="8" width="18" height="4.4" rx=".8" fill="#E8C66A" transform="rotate(-24 10 10)"/><path d="M4 12 l.6 1.2 M7 10.6 l.6 1.2 M10 9.3 l.6 1.2 M13 7.9 l.6 1.2 M16 6.6 l.6 1.2" stroke="#7a5a10" stroke-width=".6" transform="rotate(0)"/>`);
    case 'prototype': return w(`<path d="M10 3 L17 6.5 L10 10 L3 6.5Z" fill="${shade(a,.3)}"/><path d="M3 6.5 L10 10 L10 17.5 L3 14Z" fill="${a}"/><path d="M17 6.5 L10 10 L10 17.5 L17 14Z" fill="${shade(a,-.25)}"/>`);
    case 'cutting-mat': return w(`<rect x="1" y="7" width="18" height="11" rx="1.5" fill="#1E8C8A"/><path d="M5 7 v11 M9 7 v11 M13 7 v11 M1 11 h18 M1 14.6 h18" stroke="#7fd6d0" stroke-width=".4"/><rect x="5" y="4" width="8" height="10" fill="#F4F1EA" transform="rotate(6 9 9)"/>`);
    case 'swatch-fan': return w(`<g transform="translate(10 17)"><rect x="-1.6" y="-14" width="3.2" height="14" rx="1" fill="#B3203A" transform="rotate(-36)"/><rect x="-1.6" y="-14" width="3.2" height="14" rx="1" fill="#D4A72C" transform="rotate(-12)"/><rect x="-1.6" y="-14" width="3.2" height="14" rx="1" fill="#1d1d22" transform="rotate(12)"/><rect x="-1.6" y="-14" width="3.2" height="14" rx="1" fill="#F4F1EA" transform="rotate(36)"/><circle r="1.4" fill="#888"/></g>`);
    case 'katana': return w(`<path d="M3 16 L15 4" stroke="#DDE3EE" stroke-width="1.3" stroke-linecap="round"/><path d="M2 17 L5.4 13.6" stroke="#B3203A" stroke-width="2.2" stroke-linecap="round"/><path d="M4.6 12.4 L6.8 14.6" stroke="#D4A72C" stroke-width="1.2"/>`);
    case 'frame': return w(`<rect x="3" y="2.5" width="14" height="15" rx="1" fill="#2a2a30" stroke="#D4A72C" stroke-width="1.4"/><rect x="5" y="4.5" width="10" height="11" fill="#F4F1EA"/><path d="M7 12 q3 -6 6 0" stroke="#B3203A" stroke-width="1.2" fill="none"/>`);
    case 'price-tag': return w(`<path d="M3 9 L10 2 L17 2 L17 9 L10 16Z" fill="#D4A72C"/><circle cx="14.2" cy="4.8" r="1.2" fill="#1a1405"/><text x="10" y="12.4" font-size="7" text-anchor="middle" font-weight="800" fill="#1a1405" font-family="Inter,sans-serif">$</text>`);
    case 'headset': return w(`<path d="M4 12 Q4 3 10 3 Q16 3 16 12" stroke="#2a2d36" stroke-width="1.8" fill="none"/><rect x="2.6" y="10.6" width="3.6" height="5.4" rx="1.4" fill="#2a2d36"/><rect x="13.8" y="10.6" width="3.6" height="5.4" rx="1.4" fill="#2a2d36"/>`);
    case 'file-boxes': return w(`<rect x="3" y="12" width="14" height="6" rx="1" fill="#C9A26A"/><rect x="3.6" y="6.4" width="12.8" height="6" rx="1" fill="#D8B47C"/><rect x="4.2" y="1" width="11.6" height="5.8" rx="1" fill="#C9A26A"/><rect x="8" y="14" width="4" height="2" fill="#F4F1EA"/><rect x="8" y="8.4" width="4" height="2" fill="#F4F1EA"/><rect x="8" y="3" width="4" height="2" fill="#F4F1EA"/>`);
    case 'tablet': return w(`<rect x="3" y="3" width="14" height="14" rx="2" fill="#141c2e" stroke="#3b4668"/><path d="M5 14 L8.4 10.4 L11 12 L15 6" stroke="#3DD68C" stroke-width="1.4" fill="none"/>`);
    case 'vault-dial': return w(`<circle cx="10" cy="11" r="7" fill="#D4A72C"/><circle cx="10" cy="11" r="4.4" fill="#9C7414"/><path d="M10 4 v2 M17 11 h-2 M10 18 v-2 M3 11 h2" stroke="#1a1405" stroke-width=".9"/><circle cx="10" cy="11" r="1.2" fill="#F1CB5B"/>`);
    case 'drawing-tablet': return w(`<rect x="2" y="6" width="16" height="11" rx="2" fill="#2a2440"/><rect x="4" y="8" width="12" height="7" rx="1" fill="#8B7CF6" opacity=".55"/><path d="M14 3 L18 12" stroke="#F4F1EA" stroke-width="1.2" stroke-linecap="round"/>`);
    case 'corkboard': return w(`<rect x="2" y="3" width="16" height="13" rx="1" fill="#B9875A" stroke="#7a5534"/><rect x="4" y="5" width="5" height="4" fill="#F4F1EA"/><path d="M5 7.2 Q6.5 5.8 8 7.4" stroke="#2a2a30" stroke-width=".45" fill="none"/><rect x="11" y="5" width="5" height="3" fill="#C9C1FF"/><path d="M12 6.2 h3 M12 7.2 h2.4" stroke="#4A3A80" stroke-width=".4"/><rect x="4" y="10.5" width="5" height="3.6" fill="#FFD6E6"/><path d="M5.2 12 Q6.5 11.2 8.2 12.6" stroke="#7A2040" stroke-width=".45" fill="none"/><rect x="11" y="9.6" width="5" height="4.6" fill="#F4F1EA"/><path d="M12.2 11.2 q2 1.6 3.6 0" stroke="#2a2a30" stroke-width=".45" fill="none"/><circle cx="5.2" cy="5.4" r=".45" fill="#C0392B"/><circle cx="12.2" cy="5.4" r=".45" fill="#C0392B"/><circle cx="5.2" cy="10.9" r=".45" fill="#2F6FDE"/><circle cx="12.2" cy="10" r=".45" fill="#C0392B"/>`);
    case 'succulent': return w(`<path d="M6 13 h8 l-1 5 h-6z" fill="#C97B5A"/><ellipse cx="10" cy="10" rx="2" ry="4" fill="#6FCF97"/><ellipse cx="7" cy="11" rx="1.6" ry="3.4" fill="#57B884" transform="rotate(-30 7 11)"/><ellipse cx="13" cy="11" rx="1.6" ry="3.4" fill="#57B884" transform="rotate(30 13 11)"/>`);
    case 'calendar-wall': return w(`<rect x="1.5" y="2.5" width="17" height="15" rx="1.5" fill="#F4F1EA"/>${[0,1,2].map(r=>[0,1,2].map(c=>`<rect x="${3+c*5}" y="${4.4+r*4.4}" width="4" height="3.4" fill="${['#FFD6E6','#C9F2E2','#FFF0B3','#D6E4FF'][(r+c)%4]}"/>`).join('')).join('')}`);
    case 'candles': return w(`<rect x="1" y="2" width="18" height="16" rx="2" fill="#0d1424"/><path d="M4 6 v9 M8 4 v10 M12 7 v8 M16 3 v8" stroke="#8a95ad" stroke-width=".6"/><rect x="3" y="9" width="2" height="4" fill="#3DD68C"/><rect x="7" y="6" width="2" height="5" fill="#3DD68C"/><rect x="11" y="9" width="2" height="3" fill="#F25F5C"/><rect x="15" y="4" width="2" height="5" fill="#3DD68C"/>`);
    case 'award': return w(`<path d="M7 3 h6 v4 a3 3 0 0 1 -6 0z" fill="#F1CB5B"/><rect x="9" y="10" width="2" height="4" fill="#D4A72C"/><rect x="6" y="14" width="8" height="3" rx=".6" fill="#2a2213" stroke="#D4A72C" stroke-width=".6"/>`);
    case 'nameplate': return w(`<path d="M2 15 L4 9 L16 9 L18 15Z" fill="#D4A72C"/><path d="M5 12 h10" stroke="#1a1405" stroke-width=".8"/>`);
    case 'book': return w(`<rect x="3" y="12" width="14" height="3" fill="#E0609E"/><rect x="4" y="9" width="12" height="3" fill="#7AA2FF"/><rect x="3.5" y="6" width="13" height="3" fill="#F1CB5B"/>`);
    case 'clipboard': return w(`<rect x="4" y="2" width="12" height="16" rx="1.2" fill="#F3E6C8" stroke="#C9A26A"/><rect x="7.2" y="1.2" width="5.6" height="3" rx="1" fill="#9AA3B8"/><rect x="7" y="5.6" width="3" height="2.2" rx=".4" fill="#1F2A44"/><rect x="6" y="9" width="2.8" height="2" rx=".3" fill="#7AA2FF"/><rect x="11.2" y="9" width="2.8" height="2" rx=".3" fill="#E0609E"/><path d="M8.5 7.8 L7.4 9 M10 7.8 L12.6 9" stroke="#1F2A44" stroke-width=".5"/>`);
    case 'roster-board': return w(`<rect x="1.5" y="2" width="17" height="16" rx="1.2" fill="#F4F1EA" stroke="#8a7a60"/>${['#F25F5C','#F5B83D','#3DD68C','#7AA2FF','#C79BFF','#D4A72C','#22C3D6','#E0609E','#FF9466','#A5B4FC','#D58BFF','#94A3B8'].map((c,i)=>`<rect x="${3.2+(i%4)*3.6}" y="${4+(Math.floor(i/4)*4.2)}" width="3" height="3" rx=".4" fill="${c}"/>`).join('')}`);
    case 'keys': return w(`<circle cx="8" cy="8" r="3.2" fill="none" stroke="#D4A72C" stroke-width="1.6"/><path d="M10.6 10.2 L16.4 16.2 M16.4 16.2 h-2.4 M15.2 16.2 v-2" stroke="#C9A26A" stroke-width="1.3" stroke-linecap="round"/><path d="M11.2 10.8 L14.8 14.6 M14.8 14.6 h-2" stroke="#B08A4A" stroke-width="1.1" stroke-linecap="round"/>`);
    case 'sedan': return w(`<path d="M3 13 L5 9 L8 7 H13 L17 10 L18 13 Z" fill="#C41E3A"/><path d="M7.2 9 L8.4 7.4 H12.4 L15.4 10 H6.6Z" fill="#cfe0ff" opacity=".85"/><circle cx="6.4" cy="13.4" r="1.8" fill="#1a1a22"/><circle cx="14.8" cy="13.4" r="1.8" fill="#1a1a22"/><circle cx="6.4" cy="13.4" r=".7" fill="#889"/><circle cx="14.8" cy="13.4" r=".7" fill="#889"/>`);
    case 'sold-sign': return w(`<rect x="2" y="5" width="16" height="10" rx="1.2" fill="#C41E3A"/><text x="10" y="12.2" font-size="5.2" text-anchor="middle" font-weight="800" fill="#F4F1EA" font-family="Inter,sans-serif">SOLD</text>`);
    case 'typewriter': return w(`<rect x="2" y="8" width="16" height="9" rx="1.2" fill="#3A3A44"/><rect x="4" y="3" width="10" height="7" fill="#F4F1EA"/><path d="M6 5 h6 M6 7 h5" stroke="#1a1a22" stroke-width=".6"/><circle cx="5" cy="13.2" r=".7" fill="#F4F1EA"/><circle cx="7.2" cy="13.2" r=".7" fill="#F4F1EA"/><circle cx="9.4" cy="13.2" r=".7" fill="#F4F1EA"/><circle cx="11.6" cy="13.2" r=".7" fill="#F4F1EA"/><circle cx="13.8" cy="13.2" r=".7" fill="#F4F1EA"/>`);
    case 'clapperboard': return w(`<path d="M3 5 L17 5 L16.2 8 L3.8 8Z" fill="#1a1a22"/><path d="M4 5 L7 2 L9.2 2 L6.2 5Z" fill="#F4F1EA"/><path d="M8.4 5 L11.4 2 L13.6 2 L10.6 5Z" fill="#F4F1EA"/><rect x="3" y="8" width="14" height="9" fill="#1a1a22"/><path d="M5 11 h10 M5 13.6 h7" stroke="#F4F1EA" stroke-width=".8"/>`);
    case 'drafts': return w(`<g transform="rotate(-18 7 11)"><rect x="2" y="6" width="9" height="11" fill="#F4F1EA"/><path d="M4 9 h5 M4 11 h4" stroke="#c8c0b0" stroke-width=".6"/></g><g transform="rotate(16 13 10)"><rect x="8" y="5" width="9" height="11" fill="#FFF6D6"/><path d="M10 8 h5 M10 10 h4" stroke="#c8c0b0" stroke-width=".6"/></g>`);
    case 'torii': return w(`<path d="M2 5 H18 L16.6 7.2 H3.4Z" fill="#C41E3A"/><rect x="3.2" y="3.4" width="13.6" height="1.6" fill="#C41E3A"/><rect x="5.2" y="7" width="1.8" height="11" fill="#C41E3A"/><rect x="13" y="7" width="1.8" height="11" fill="#C41E3A"/><rect x="6.4" y="9.2" width="7.2" height="1.2" fill="#D4A23A"/>`);
    case 'tiktok-phone': return w(`<rect x="6" y="1.5" width="8" height="14" rx="1.4" fill="#1d2233" stroke="#889"/><path d="M7.6 12 L9.4 9.2 L11 10.4 L13 5.6" stroke="#F2B705" stroke-width="1" fill="none"/><path d="M9 16.4 V18.6 M6.6 18.6 h6.8" stroke="#8892a8" stroke-width="1"/>`);
    case 'viewfinder': return w(`<circle cx="8.2" cy="10" r="5.2" fill="#2A2A30" stroke="#C9A26A" stroke-width="1.2"/><circle cx="8.2" cy="10" r="3.1" fill="none" stroke="#89C4E8" stroke-width="1.1"/><circle cx="8.2" cy="10" r="1.2" fill="#1a1a22"/><rect x="12.8" y="8.4" width="5.4" height="3.2" rx=".6" fill="#3A3A44"/><rect x="17.6" y="9" width="1.6" height="2" fill="#C9A26A"/>`);
    case 'directors-chair': return w(`<path d="M5 18 L7 8 H13 L15 18" stroke="#8A6038" stroke-width="1.3" fill="none"/><path d="M4 18 h12 M6.6 12.4 h6.8" stroke="#8A6038" stroke-width="1.2"/><rect x="6.6" y="3" width="6.8" height="5.4" rx=".6" fill="#C45C2A"/><text x="10" y="7" font-size="3.4" text-anchor="middle" font-weight="800" fill="#F4F1EA" font-family="Inter,sans-serif">DIR</text>`);
    case 'scorecard': return w(`<rect x="2.5" y="1.8" width="15" height="16.4" rx="1.2" fill="#F4F1EA" stroke="#3EB6A8"/><path d="M5 5.4 h10 M5 8.2 h7 M5 11 h9" stroke="#3A4A48" stroke-width=".7"/><rect x="13.2" y="4.4" width="2.6" height="2.2" rx=".3" fill="#3EB6A8"/><rect x="13.2" y="7.4" width="2.6" height="2.2" rx=".3" fill="#F5B83D"/><rect x="13.2" y="10.4" width="2.6" height="2.2" rx=".3" fill="#7AA2FF"/>`);
    case 'schematic': return w(`<rect x="1.5" y="2.2" width="17" height="15.6" rx="1.2" fill="#0F1A22" stroke="#3EB6A8"/><circle cx="5" cy="6" r="1.4" fill="none" stroke="#5EEAD4" stroke-width=".8"/><circle cx="15" cy="14" r="1.4" fill="none" stroke="#5EEAD4" stroke-width=".8"/><path d="M6.4 6 H10 V10 H14.2 M10 10 V14 H13.6" stroke="#7AA2FF" stroke-width=".8" fill="none"/><rect x="9" y="9" width="2" height="2" fill="#3EB6A8"/>`);
    case 'breadboard': return w(`<rect x="1.6" y="5" width="16.8" height="11" rx="1" fill="#E8E2D4" stroke="#8A7A60"/><path d="M4 7.2 h12 M4 9.4 h12 M4 11.6 h12 M4 13.8 h12" stroke="#C9BBA0" stroke-width=".5"/><circle cx="5.2" cy="7.2" r=".55" fill="#3EB6A8"/><circle cx="8.2" cy="9.4" r=".55" fill="#7AA2FF"/><circle cx="11.4" cy="11.6" r=".55" fill="#E0609E"/><circle cx="14.2" cy="13.8" r=".55" fill="#F5B83D"/><path d="M5.2 7.2 C7 5.4 10 5.4 11.4 11.6" stroke="#2A2A30" stroke-width=".7" fill="none"/>`);
    case 'data-terminal': return w(`<rect x="2" y="2" width="16" height="12" rx="1.4" fill="#101820" stroke="#C4783A" stroke-width=".8"/><rect x="3.4" y="3.4" width="13.2" height="9.2" rx=".6" fill="#0B141C"/><path d="M5 6 h6 M5 8.2 h8 M5 10.4 h5" stroke="#7DDBB0" stroke-width=".8"/><path d="M13.2 5.2 l1.6 2.2 -1.6 2.2" stroke="#F1CB5B" stroke-width=".8" fill="none"/><rect x="7.2" y="14.2" width="5.6" height="1.4" rx=".4" fill="#3A4454"/><rect x="5.4" y="15.6" width="9.2" height="1.6" rx=".4" fill="#2A3342"/>`);
    default: return w(`<path d="M7 13 h6 l-1 5 h-4z" fill="#C97B5A"/><circle cx="10" cy="9" r="4.6" fill="#57B884"/>`);
  }
}

function screenSVG(type,acc){
  const a=acc||'#7AA2FF';
  switch(type){
    case 'chart': return `<svg viewBox="0 0 20 14"><rect x="3" y="8" width="3" height="4" fill="${a}"/><rect x="8" y="5" width="3" height="7" fill="${a}"/><rect x="13" y="2" width="3" height="10" fill="#F1CB5B"/></svg>`;
    case 'candles': return `<svg viewBox="0 0 20 14"><rect x="2" y="6" width="2" height="5" fill="#3DD68C"/><rect x="6" y="4" width="2" height="5" fill="#3DD68C"/><rect x="10" y="6" width="2" height="3" fill="#F25F5C"/><rect x="14" y="2" width="2" height="6" fill="#3DD68C"/><path d="M3 4v9M7 2v9M11 4v7M15 1v9" stroke="#9aa6c0" stroke-width=".4"/></svg>`;
    case 'bars3': return `<svg viewBox="0 0 20 14"><rect x="3" y="7" width="3.4" height="5" fill="#1FA7A0"/><rect x="8.3" y="4.6" width="3.4" height="7.4" fill="#D4A72C"/><rect x="13.6" y="2" width="3.4" height="10" fill="#FF7A6B"/></svg>`;
    case 'layout': return `<svg viewBox="0 0 20 14"><rect x="2" y="2" width="16" height="3" fill="${a}"/><rect x="2" y="6.4" width="7" height="5.6" fill="#ffffff88"/><rect x="10.4" y="6.4" width="7.6" height="2.4" fill="#ffffff66"/><rect x="10.4" y="9.6" width="7.6" height="2.4" fill="#ffffff66"/></svg>`;
    case 'spec': return `<svg viewBox="0 0 20 14"><path d="M3 3h14M3 6h10M3 9h12M3 12h7" stroke="#cfe0ff" stroke-width="1.1"/><rect x="14" y="8" width="4" height="4" fill="none" stroke="${a}" stroke-width=".8"/></svg>`;
    case 'social': return `<svg viewBox="0 0 20 14"><rect x="3" y="2" width="6" height="10" rx="1" fill="${a}"/><path d="M11 11 L13 8 L15 9 L18 3" stroke="#F1CB5B" stroke-width="1.2" fill="none"/></svg>`;
    case 'ledger': return `<svg viewBox="0 0 20 14"><path d="M3 3h14M3 6h14M3 9h14" stroke="#cfe0ff" stroke-width=".6"/><path d="M3 12 L8 9 L12 10 L17 4" stroke="#3DD68C" stroke-width="1.2" fill="none"/></svg>`;
    default: return `<svg viewBox="0 0 20 14"><path d="M3 3h7M5 6h9M5 9h6M3 12h8" stroke="${a}" stroke-width="1.1"/></svg>`;
  }
}

const DECO={
  plant:`<svg viewBox="0 0 30 40"><path d="M8 28 h14 l-2 11 h-10z" fill="#B8714F"/><rect x="7" y="26" width="16" height="4" rx="1.5" fill="#CF8a63"/><ellipse cx="15" cy="16" rx="4" ry="11" fill="#4FB37C"/><ellipse cx="8.5" cy="19" rx="3.4" ry="9" fill="#3E9C69" transform="rotate(-30 8.5 19)"/><ellipse cx="21.5" cy="19" rx="3.4" ry="9" fill="#3E9C69" transform="rotate(30 21.5 19)"/></svg>`,
  shelf:`<svg viewBox="0 0 50 34"><rect x="0" y="0" width="50" height="34" rx="2" fill="#5B4430"/><rect x="2" y="15" width="46" height="2" fill="#3b2b1e"/><rect x="4" y="4" width="4" height="11" fill="#E0609E"/><rect x="9" y="6" width="4" height="9" fill="#7AA2FF"/><rect x="14" y="3" width="3" height="12" fill="#F1CB5B"/><rect x="30" y="5" width="5" height="10" fill="#9B7BFF"/><rect x="5" y="20" width="12" height="11" fill="#C9A26A"/><rect x="24" y="22" width="5" height="9" fill="#22C3D6"/><rect x="31" y="20" width="4" height="11" fill="#FF9466"/></svg>`,
  coffee:`<svg viewBox="0 0 44 56"><rect x="2" y="4" width="40" height="50" rx="5" fill="#2B3247"/><rect x="6" y="8" width="32" height="12" rx="2" fill="#151a28"/><text x="22" y="17" font-size="7" text-anchor="middle" fill="#F1CB5B" font-family="Inter,sans-serif" font-weight="800">COFFEE</text><rect x="12" y="24" width="20" height="18" rx="2" fill="#0f1320"/><rect x="18" y="33" width="8" height="8" rx="1" fill="#F4F1EA"/><circle cx="35" cy="28" r="2" fill="#3DD68C"/><path d="M20 30 q1 -2 0 -4 M24 30 q1 -2 0 -4" stroke="#cfd8ea" stroke-width=".8" fill="none"/></svg>`,
  cooler:`<svg viewBox="0 0 24 50"><rect x="5" y="0" width="14" height="16" rx="5" fill="#8FD3FE" opacity=".85"/><rect x="2" y="16" width="20" height="33" rx="3" fill="#E9ECF5"/><rect x="8" y="22" width="8" height="4" rx="1" fill="#4C8DFF"/></svg>`,
  couch:`<svg viewBox="0 0 150 52"><rect x="4" y="4" width="142" height="26" rx="10" fill="#6C4A8E"/><rect x="0" y="18" width="22" height="30" rx="8" fill="#5A3C78"/><rect x="128" y="18" width="22" height="30" rx="8" fill="#5A3C78"/><rect x="18" y="24" width="114" height="22" rx="6" fill="#7E58A6"/><path d="M56 26 v18 M94 26 v18" stroke="#5A3C78" stroke-width="2"/></svg>`,
  table:`<svg viewBox="0 0 200 90"><ellipse cx="100" cy="50" rx="96" ry="38" fill="#000" opacity=".3"/><ellipse cx="100" cy="44" rx="94" ry="36" fill="#8A6038"/><ellipse cx="100" cy="41" rx="94" ry="35" fill="#B58552"/><ellipse cx="100" cy="41" rx="70" ry="22" fill="none" stroke="#ffffff22"/><rect x="70" y="30" width="22" height="14" rx="2" fill="#F4F1EA" transform="rotate(-8 81 37)"/><rect x="110" y="34" width="20" height="13" rx="2" fill="#F4F1EA" transform="rotate(10 120 40)"/><circle cx="140" cy="40" r="4" fill="#F4F1EA"/></svg>`,
  whiteboard:`<svg viewBox="0 0 120 44"><rect x="0" y="0" width="120" height="44" rx="3" fill="#EEF1F7" stroke="#9aa6c0" stroke-width="2"/><path d="M10 12 h40 M10 20 h30 M10 28 h44" stroke="#4C8DFF" stroke-width="2"/><path d="M70 32 L80 20 L90 26 L108 10" stroke="#E0609E" stroke-width="2.4" fill="none"/></svg>`,
  rug:`<svg viewBox="0 0 100 60" preserveAspectRatio="none"><rect x="0" y="0" width="100" height="60" rx="8" fill="#D4A72C" opacity=".14"/><rect x="4" y="4" width="92" height="52" rx="6" fill="none" stroke="#D4A72C" stroke-opacity=".18" vector-effect="non-scaling-stroke"/></svg>`,
  window:`<svg viewBox="0 0 100 10" preserveAspectRatio="none"><rect width="100" height="10" fill="#8fb4ff" opacity=".25"/><path d="M25 0v10M50 0v10M75 0v10" stroke="#ffffff55" stroke-width=".6"/></svg>`,
  cafe:`<svg viewBox="0 0 80 50"><ellipse cx="40" cy="44" rx="30" ry="5" fill="#000" opacity=".25"/><circle cx="14" cy="34" r="7" fill="#3a4566"/><circle cx="66" cy="34" r="7" fill="#3a4566"/><rect x="37" y="22" width="6" height="20" fill="#555d75"/><ellipse cx="40" cy="20" rx="20" ry="8" fill="#C9A26A"/><rect x="34" y="13" width="5" height="6" rx="1" fill="#F4F1EA"/><rect x="42" y="14" width="5" height="5" rx="1" fill="#F4F1EA"/></svg>`,
  lamp:`<svg viewBox="0 0 20 40"><path d="M4 10 L16 10 L13 2 L7 2Z" fill="#F1CB5B"/><rect x="9" y="10" width="2" height="26" fill="#555"/><rect x="5" y="35" width="10" height="3" rx="1" fill="#555"/></svg>`,
  workbench:`<svg viewBox="0 0 66 56"><rect x="2" y="22" width="62" height="8" rx="1" fill="#8A6038"/><rect x="4" y="30" width="6" height="24" fill="#6E4A2A"/><rect x="56" y="30" width="6" height="24" fill="#6E4A2A"/><rect x="6" y="8" width="28" height="16" rx="1.5" fill="#1A2430" stroke="#3EB6A8" stroke-width="1.2"/><rect x="8" y="10.5" width="24" height="11" fill="#0E1822"/><path d="M10 18 L16 13 L20 16 L26 11" stroke="#5EEAD4" stroke-width="1.1" fill="none"/><rect x="36" y="12" width="24" height="12" rx="1" fill="#EEF1F7" stroke="#9aa6c0"/><path d="M39 16 h10 M39 19 h7" stroke="#3EB6A8" stroke-width="1.1"/><rect x="14" y="26" width="10" height="4" rx=".6" fill="#C9A26A"/><rect x="28" y="26" width="8" height="4" rx=".6" fill="#3EB6A8"/><circle cx="48" cy="28" r="2.2" fill="#F5B83D"/></svg>`
};
