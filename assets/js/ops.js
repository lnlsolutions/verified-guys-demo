/* Verified Guys operations views (pipeline, channel performance, follow-up queue, spend by ZIP).
   Extracted from the standalone console so the same working pipeline lives inside the single dashboard. */

const STAGES=['New','Contacted','Estimate','Won'];
const SEED=[
 {id:1,name:'Marcus Hale',area:'Ahwatukee',ch:'LSA',svc:'Roof replacement · solar detach/reset',val:18400,stage:'New',fu:today(),notes:[{t:'Lead came in from Local Services, 7:42am',k:'System',d:today()}]},
 {id:2,name:'Danielle Ortiz',area:'Gilbert',ch:'Meta',svc:'Roof + solar quote',val:22600,stage:'New',fu:today(),notes:[{t:'Clicked Instagram lead form, requested evening call',k:'System',d:today()}]},
 {id:3,name:'Ray Whitfield',area:'Chandler',ch:'LSA',svc:'Panel upgrade',val:4200,stage:'Contacted',fu:tomorrow(),notes:[{t:'Spoke with homeowner, wants estimate Friday',k:'Call',d:today()}]},
 {id:4,name:'Priya Raman',area:'Scottsdale',ch:'Referral',svc:'Full roof, tile',val:31500,stage:'Estimate',fu:inDays(2),notes:[{t:'Estimate delivered, reviewing with spouse',k:'Note',d:today()}]},
 {id:5,name:'Tom & Alyssa Beck',area:'Queen Creek',ch:'Meta',svc:'Roof replacement',val:19750,stage:'Estimate',fu:tomorrow(),notes:[{t:'Insurance adjuster scheduled Thursday',k:'Note',d:today()}]},
 {id:6,name:'Gil Marquez',area:'Mesa',ch:'Google',svc:'Roof repair',val:1450,stage:'Won',fu:'',notes:[{t:'Signed, deposit collected',k:'Note',d:today()}]},
 {id:7,name:'Sandra Coyne',area:'Peoria',ch:'LSA',svc:'Solar detach/reset',val:2600,stage:'Won',fu:'',notes:[{t:'Paid in full',k:'Note',d:today()}]},
 {id:8,name:'Derrick Nash',area:'Tempe',ch:'Meta',svc:'Electrical panel + roof',val:8900,stage:'Contacted',fu:inDays(3),notes:[{t:'Left voicemail, texted intro',k:'Text',d:today()}]}
];
const CHAN=[{k:'LSA',spend:1450,proj:true},{k:'Meta',spend:1100,proj:true},{k:'Google',spend:620,proj:false},{k:'Referral',spend:0,proj:false}];
const ZIPMAP={Ahwatukee:'85048',Gilbert:'85234',Chandler:'85225',Scottsdale:'85251','Queen Creek':'85142',Mesa:'85201',Peoria:'85345',Tempe:'85281','Apache Junction':'85120',Goodyear:'85338',Laveen:'85339','Fountain Hills':'85268'};
const ZIPS=[
 {zip:'85251',area:'Scottsdale',lsa:460,meta:180},
 {zip:'85234',area:'Gilbert',lsa:310,meta:240},
 {zip:'85225',area:'Chandler',lsa:250,meta:150},
 {zip:'85048',area:'Ahwatukee',lsa:180,meta:120},
 {zip:'85201',area:'Mesa',lsa:140,meta:110},
 {zip:'85142',area:'Queen Creek',lsa:0,meta:180},
 {zip:'85345',area:'Peoria',lsa:110,meta:60},
 {zip:'85281',area:'Tempe',lsa:0,meta:60},
 {zip:'85338',area:'Goodyear',lsa:0,meta:0},
 {zip:'85339',area:'Laveen',lsa:0,meta:0},
 {zip:'85120',area:'Apache Junction',lsa:0,meta:0},
 {zip:'85268',area:'Fountain Hills',lsa:0,meta:0}
];


function today(){return new Date().toISOString().slice(0,10)}
function tomorrow(){return inDays(1)}
function inDays(n){const d=new Date();d.setDate(d.getDate()+n);return d.toISOString().slice(0,10)}
function load(){try{const s=localStorage.getItem('vg_crm_v2');if(s)return JSON.parse(s)}catch(e){}return JSON.parse(JSON.stringify(SEED))}
function save(){localStorage.setItem('vg_crm_v2',JSON.stringify(leads))}
let leads=load(), active=null;
leads.forEach(l=>{l.zip=l.zip||ZIPMAP[l.area]||'—'});

function money(n){return '$'+n.toLocaleString('en-US')}

function renderKpis(){
  const mtd=leads.length;
  const est=leads.filter(l=>['Estimate','Won'].includes(l.stage));
  const won=leads.filter(l=>l.stage==='Won');
  const pipe=leads.filter(l=>l.stage!=='Won').reduce((s,l)=>s+l.val,0);
  const rev=won.reduce((s,l)=>s+l.val,0);
  const spend=CHAN.reduce((s,c)=>s+c.spend,0);
  const cpl=spend/Math.max(mtd,1);
  const close=mtd?Math.round(won.length/mtd*100):0;
  document.getElementById('opsKpis').innerHTML=`
  <div class="kpi"><div class="l">Leads MTD</div><div class="v">${mtd}</div><div class="d">${leads.filter(l=>l.fu&&l.fu<=today()).length} need follow-up</div></div>
  <div class="kpi"><div class="l">Estimates booked</div><div class="v">${est.length}</div><div class="d">${Math.round(est.length/mtd*100)}% of leads</div></div>
  <div class="kpi"><div class="l">Open pipeline</div><div class="v">${money(pipe)}</div><div class="d">Across ${leads.filter(l=>l.stage!=='Won').length} live leads</div></div>
  <div class="kpi"><div class="l">Closed won</div><div class="v">${money(rev)}</div><div class="d">${close}% close rate</div></div>
  <div class="kpi"><div class="l">Blended CPL</div><div class="v">$${Math.round(cpl)}</div><div class="d warn">${money(spend)} spend MTD</div></div>`;
}

function renderKan(){
  const k=document.getElementById('kan');
  k.innerHTML=STAGES.map(st=>{
    const items=leads.filter(l=>l.stage===st);
    return `<div class="col"><h3>${st}<span>${items.length}</span></h3>
      ${items.map(l=>`<div class="lead ${l.fresh?'new':''}" onclick="openLead(${l.id})">
        <b>${l.name}</b><div class="m">${l.area} · ${money(l.val)}</div>
        <span class="tag ${l.ch}">${l.ch}</span>
        ${l.fu?`<div class="m" style="margin-top:6px">↻ ${l.fu===today()?'Today':l.fu}</div>`:''}
      </div>`).join('')||'<div class="m" style="font-size:10.5px;color:#8B9AB5;padding:6px 2px">Nothing here</div>'}
    </div>`;
  }).join('');
  leads.forEach(l=>delete l.fresh);
}

function renderChan(){
  const rows=CHAN.map(c=>{
    const ls=leads.filter(l=>l.ch===c.k);
    const cpl=ls.length?(c.spend/ls.length):0;
    const won=ls.filter(l=>l.stage==='Won').reduce((s,l)=>s+l.val,0);
    const roi=c.spend?(won/c.spend).toFixed(1)+'x':'—';
    const max=Math.max(...CHAN.map(x=>x.spend),1);
    return `<tr><td><b>${c.k}</b>${c.proj?' <span style="font-size:9px;color:#8A5B00;font-weight:800">MODELED</span>':''}</td>
      <td class="n">${money(c.spend)}<div class="bar"><i style="width:${c.spend/max*100}%"></i></div></td>
      <td class="n">${ls.length}</td><td class="n">${cpl?money(Math.round(cpl)):'—'}</td><td class="n">${won?money(won):'—'}</td><td class="n">${roi}</td></tr>`;
  }).join('');
  document.getElementById('chan').innerHTML='<tr><th>Channel</th><th>Spend</th><th>Leads</th><th>CPL</th><th>Won</th><th>ROI</th></tr>'+rows;
}

function renderQueue(){
  const q=leads.filter(l=>l.fu&&l.fu<=today()).sort((a,b)=>a.fu.localeCompare(b.fu));
  document.getElementById('queue').innerHTML=q.length?q.map(l=>`<div class="lead" onclick="openLead(${l.id})"><b>${l.name}</b><div class="m">${l.area} · ${l.svc}</div><div class="m" style="color:#B45309;font-weight:700">${l.fu<today()?'Overdue':'Due today'}</div></div>`).join(''):'<div class="m" style="font-size:11px;color:#8B9AB5">Clear for today.</div>';
}


let zsort={k:'spend',dir:-1};
function zipRows(){
  const spendByChannel=k=>ZIPS.reduce((s,z)=>s+(z[k==='LSA'?'lsa':'meta']||0),0);
  const rows=ZIPS.map(z=>{
    const ls=leads.filter(l=>l.zip===z.zip);
    const spend=(z.lsa||0)+(z.meta||0);
    const booked=ls.filter(l=>['Estimate','Won'].includes(l.stage)).length;
    const won=ls.filter(l=>l.stage==='Won').reduce((s,l)=>s+l.val,0);
    return {zip:z.zip,area:z.area,lsa:z.lsa||0,meta:z.meta||0,spend,leads:ls.length,
      cpl:ls.length?spend/ls.length:0,booked,cpb:booked?spend/booked:0,won,roas:spend?won/spend:0};
  });
  rows.sort((a,b)=>{const k=zsort.k;const av=a[k],bv=b[k];
    if(typeof av==='string')return zsort.dir*av.localeCompare(bv);
    return zsort.dir*(av-bv)});
  return rows;
}
function renderZips(){
  const rows=zipRows();
  const tot=rows.reduce((t,r)=>({lsa:t.lsa+r.lsa,meta:t.meta+r.meta,spend:t.spend+r.spend,leads:t.leads+r.leads,
    booked:t.booked+r.booked,won:t.won+r.won}),{lsa:0,meta:0,spend:0,leads:0,booked:0,won:0});
  const maxS=Math.max(...rows.map(r=>r.spend),1), maxW=Math.max(...rows.map(r=>r.won),1);
  const verdict=r=>{
    if(!r.spend&&!r.leads) return '<span class="vchip idle">No spend</span>';
    if(!r.spend) return '<span class="vchip book">Organic</span>';
    if(r.roas>=3) return '<span class="vchip good">Scale</span>';
    if(r.roas>=1) return '<span class="vchip mid">Watch</span>';
    if(!r.leads) return '<span class="vchip bad">No leads</span>';
    return '<span class="vchip mid">Early</span>';
  };
  const th=(k,l)=>`<th onclick="zset('${k}')" style="cursor:pointer">${l}${zsort.k===k?(zsort.dir<0?' ↓':' ↑'):''}</th>`;
  document.getElementById('ziptbl').innerHTML =
   '<tr>'+th('zip','ZIP')+th('area','Area')+th('lsa','LSA spend')+th('meta','Meta spend')+th('spend','Total spend')+
   th('leads','Leads')+th('cpl','Cost / lead')+th('booked','Booked')+th('cpb','Cost / booked')+th('won','Revenue')+th('roas','Return')+'<th>Reading</th></tr>'
   + rows.map(r=>`<tr>
      <td><b>${r.zip}</b></td><td>${r.area}</td>
      <td class="n">${r.lsa?money(r.lsa):'—'}</td><td class="n">${r.meta?money(r.meta):'—'}</td>
      <td class="n"><b>${r.spend?money(r.spend):'—'}</b><div class="bar"><i style="width:${r.spend/maxS*100}%"></i></div></td>
      <td class="n">${r.leads||'—'}</td><td class="n">${r.cpl?money(Math.round(r.cpl)):'—'}</td>
      <td class="n">${r.booked||'—'}</td><td class="n">${r.cpb?money(Math.round(r.cpb)):'—'}</td>
      <td class="n"><b>${r.won?money(r.won):'—'}</b><div class="bar gold"><i style="width:${r.won/maxW*100}%"></i></div></td>
      <td class="n">${r.spend?(r.roas?r.roas.toFixed(1)+'x':'0.0x'):(r.won?'—':'—')}</td>
      <td>${verdict(r)}</td></tr>`).join('')
   + `<tr class="tot"><td colspan="2">All ZIPs</td><td class="n">${money(tot.lsa)}</td><td class="n">${money(tot.meta)}</td>
      <td class="n"><b>${money(tot.spend)}</b></td><td class="n"><b>${tot.leads}</b></td>
      <td class="n">${tot.leads?money(Math.round(tot.spend/tot.leads)):'—'}</td><td class="n"><b>${tot.booked}</b></td>
      <td class="n">${tot.booked?money(Math.round(tot.spend/tot.booked)):'—'}</td><td class="n"><b>${money(tot.won)}</b></td>
      <td class="n">${tot.spend?(tot.won/tot.spend).toFixed(1)+'x':'—'}</td><td></td></tr>`;
}
function zset(k){zsort.dir = (zsort.k===k? -zsort.dir : -1); zsort.k=k; renderZips();}
function render(){renderKpis();renderKan();renderChan();renderQueue();renderZips();save()}

function openLead(id){
  active=leads.find(l=>l.id===id);
  document.getElementById('d-name').textContent=active.name;
  document.getElementById('d-meta').textContent=`${active.area} ${active.zip||''} · ${active.svc} · ${money(active.val)} · ${active.ch}`;
  document.getElementById('d-stages').innerHTML=STAGES.map(s=>`<div class="chip ${s===active.stage?'on':''}" onclick="setStage('${s}')">${s}</div>`).join('');
  document.getElementById('d-date').value=active.fu||'';
  document.getElementById('d-log').innerHTML=active.notes.map(n=>`<div class="log"><b>${n.k}</b> · ${n.d}<br>${n.t}</div>`).join('');
  document.getElementById('opsScrim').classList.add('on');
  document.getElementById('opsDrawer').classList.add('on');
}
function closeDrawer(){document.getElementById('opsScrim').classList.remove('on');document.getElementById('opsDrawer').classList.remove('on');active=null}
function setStage(s){active.stage=s;active.notes.unshift({t:'Stage changed to '+s,k:'System',d:today()});openLead(active.id);render();toast('Moved to '+s)}
function saveDate(){active.fu=document.getElementById('d-date').value;render();toast('Follow-up set')}
function addNote(kind){
  const v=document.getElementById('d-note').value.trim(); if(!v&&kind==='Note'){toast('Write a note first');return}
  active.notes.unshift({t:v||kind+' logged',k:kind,d:today()});
  document.getElementById('d-note').value='';openLead(active.id);render();toast(kind+' added');
}
function advance(){
  const i=STAGES.indexOf(active.stage);
  if(i<STAGES.length-1){active.stage=STAGES[i+1];active.notes.unshift({t:'Advanced to '+active.stage,k:'System',d:today()});openLead(active.id);render();toast('Now in '+active.stage)}
  else toast('Already closed won');
}
const NEW=[['Jenna Powell','Goodyear','LSA','Roof inspection + quote',12400],['Curtis Lang','Apache Junction','Meta','Roof replacement',16900],['Marisol Vega','Laveen','Meta','Solar detach/reset',2950],['Owen Brady','Fountain Hills','LSA','Tile roof repair',5400]];
let ni=0;
function simulateLead(){
  const n=NEW[ni++%NEW.length];
  const l={id:Date.now(),name:n[0],area:n[1],ch:n[2],svc:n[3],val:n[4],zip:ZIPMAP[n[1]]||'—',stage:'New',fu:today(),fresh:true,notes:[{t:'Inbound from '+n[2]+' — new lead captured',k:'System',d:today()}]};
  leads.unshift(l);render();toast('New '+n[2]+' lead: '+n[0]);
}
function exportCsv(){
  const rows=[['Name','Area','Channel','Service','Value','Stage','Follow-up','Notes']];
  leads.forEach(l=>rows.push([l.name,l.area,l.ch,l.svc,l.val,l.stage,l.fu||'',l.notes.map(n=>n.k+': '+n.t).join(' | ')]));
  const csv=rows.map(r=>r.map(x=>'"'+String(x).replace(/"/g,'""')+'"').join(',')).join('\n');
  const a=document.createElement('a');a.href='data:text/csv;charset=utf-8,'+encodeURIComponent(csv);a.download='verified-guys-leads.csv';a.click();
  toast('CSV exported');
}
let tt;
function toast(m){const e=document.getElementById('toast');e.textContent=m;e.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>e.classList.remove('on'),2200)}
render();
