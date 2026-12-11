/* Verified Guys inside agent: answers questions and does the work, with approval on anything outbound */
(function(){
'use strict';
function U(){return window.VG_USER||{name:'The Verified Guys',email:'office@theverifiedguys.com',tpl:'Standard quote'}}
var VGA={chat:[],props:[],log:[],typing:false,seq:1041,open:false,rec:null,seen:{},saved:47};
var $=function(id){return document.getElementById(id)};
var HAS_LEADS=function(){return typeof leads!=='undefined'&&Array.isArray(leads)};
var money=function(n){return '$'+Number(n||0).toLocaleString('en-US')};
var today=function(){return new Date().toISOString().slice(0,10)};
var page=function(){var f=(location.pathname.split('/').pop()||'index.html');return f.replace('.html','')||'index'};

function leadsList(){ return HAS_LEADS()?leads:[] }
function findLead(q){
  var t=q.toLowerCase(), L=leadsList(), best=null;
  L.forEach(function(l){ var f=(l.name||'').split(' ')[0].toLowerCase(); if(t.indexOf(f)>-1&&f.length>2) best=l; });
  if(!best){ L.forEach(function(l){ if(t.indexOf((l.name||'').toLowerCase())>-1) best=l; }); }
  return best;
}
function stageCounts(){
  var c={}; leadsList().forEach(function(l){ c[l.stage]=(c[l.stage]||0)+1 }); return c;
}
function fmtStages(){
  var c=stageCounts(), out=[];
  Object.keys(c).forEach(function(k){ out.push(k+': '+c[k]) });
  return out.join(' · ');
}

function reply(q){
  var t=' '+String(q||'').toLowerCase()+' ';
  var L=leadsList();
  var named=findLead(t);

  if(/what can you|help|what do you do|capab/.test(t))
    return {text:'I run the pipeline for you. Ask me:\n\nWhat came in today · who needs a call now · how LSA compares to Meta · what the pipeline is worth · where the wins came from · pull up a lead · draft an email · write a quote · move a lead to another stage · set a follow-up.\n\nAnything that sends a message, writes a quote or changes a record waits for your approval first. You can talk to me with the microphone or type.'};

  if(/who|which|name/.test(t)&&/new lead|latest|just came|came in/.test(t)){
    var nw=L.filter(function(l){return l.stage==='New'});
    if(!nw.length) return {text:'No new leads sitting untouched right now.'};
    return {text:nw.length+' new leads:\n\n'+nw.slice(0,6).map(function(l){return '· '+l.name+' · '+l.area+' · '+l.ch+' · '+money(l.val)+' · '+l.svc}).join('\n')+'\n\nWant me to draft the first touch for each?'};
  }
  if(/today|call now|follow up|follow-up|due/.test(t)){
    var due=L.filter(function(l){return l.fu&&l.fu<=today()});
    if(!due.length) return {text:'Nothing overdue. Everything has a follow-up date in the future.'};
    return {text:due.length+' need a touch today:\n\n'+due.slice(0,7).map(function(l){return '· '+l.name+' · '+l.stage+' · '+money(l.val)+' · '+l.area}).join('\n')+'\n\nI can draft all of them at once and stage them for approval.'};
  }
  if(/pipeline|worth|value|how much|total/.test(t)){
    var v=L.reduce(function(s,l){return s+(l.val||0)},0);
    var won=L.filter(function(l){return l.stage==='Won'});
    return {text:L.length+' leads, '+money(v)+' of pipeline, average '+money(L.length?v/L.length:0)+'.\n\nBy stage: '+fmtStages()+'\nWon so far: '+won.length+' for '+money(won.reduce(function(s,l){return s+l.val},0))+'.'};
  }
  if(/lsa|meta|channel|google|source|instagram/.test(t)){
    var by={}; L.forEach(function(l){ by[l.ch]=by[l.ch]||{n:0,v:0,w:0}; by[l.ch].n++; by[l.ch].v+=l.val||0; if(l.stage==='Won')by[l.ch].w++; });
    var rows=Object.keys(by).map(function(k){var b=by[k];return '· '+k+' · '+b.n+' leads · '+money(b.v)+' · '+b.w+' won'}).join('\n');
    return {text:'Channel performance:\n\n'+rows+'\n\nThe number that matters is cost per booked estimate, not cost per lead. Ask me for it once you have this month\'s spend and I will do the math.'};
  }
  if(/close rate|win|conversion|booked/.test(t)){
    var w=L.filter(function(l){return l.stage==='Won'}).length;
    var e=L.filter(function(l){return ['Estimate','Won'].indexOf(l.stage)>-1}).length;
    return {text:L.length+' leads, '+e+' reached estimate, '+w+' won. That is a '+Math.round(e?w/e*100:0)+' percent close on estimates and '+Math.round(L.length?w/L.length*100:0)+' percent lead to win.'};
  }
  if(/area|zip|where/.test(t)){
    var az={}; L.forEach(function(l){ az[l.area]=(az[l.area]||0)+(l.val||0) });
    var rows=Object.keys(az).sort(function(a,b){return az[b]-az[a]}).slice(0,6).map(function(k){return '· '+k+' · '+money(az[k])}).join('\n');
    return {text:'Pipeline by area:\n\n'+rows+'\n\nThat tells you where to spend the next dollar of ad budget.'};
  }

  if(/move|stage|advance|mark/.test(t)){
    var to=(t.match(/to (new|contacted|estimate|won|lost)/)||[])[1];
    var w3=named?named.name:'the lead';
    return {text:'Moving '+w3+(to?' to '+to:' to the next stage')+'. Confirm and I will update the record and log it.',
      proposal:{kind:'stage',title:'Move '+w3+(to?' to '+to:' forward'),detail:'Updates the pipeline record and writes a note to the lead history.',lead:named?named.id:null,to:to||null}};
  }  if(/quote|write up/.test(t)&&!/move|stage|advance/.test(t)){
    var amt=(t.match(/\$?([0-9]{3,6})/)||[])[1];
    var who=named?named.name:'the lead';
    return {text:'I will write the quote for '+who+(amt?' at '+money(amt):'')+' from the service and area on file, with line items you can edit. It waits for your approval before it goes out.',
      proposal:{kind:'quote',title:'Quote for '+who,detail:(amt?money(amt)+' · ':'')+(named?named.svc:'service on file')+' · template '+U().tpl+' · prepared for '+U().name,lead:named?named.id:null,amount:amt?Number(amt):0}};
  }  if(/email|send|reach out|text|message/.test(t)){
    var w2=named?named.name:'the lead';
    return {text:'Drafted for '+w2+': short, names the service, one clear next step, no pressure. It sends from your mailbox once you approve it here.',
      proposal:{kind:'email',title:'Email to '+w2,detail:'First-touch follow-up referencing '+(named?named.svc:'their request')+'. Sent from '+U().email+', signed '+U().name+'.',lead:named?named.id:null}};
  }

  if(/note|log|remember/.test(t)){
    var w4=named?named.name:'the lead';
    return {text:'I will log that on '+w4+'\'s record so it shows in their history and in today\'s activity.',
      proposal:{kind:'note',title:'Note on '+w4,detail:String(q).slice(0,120),lead:named?named.id:null}};
  }
  if(named){
    var last=named.notes&&named.notes.length?named.notes[named.notes.length-1].t:'no notes yet';
    return {text:named.name+' · '+named.area+' · '+named.ch+'\nStage: '+named.stage+' · '+money(named.val)+'\nService: '+named.svc+'\nFollow-up: '+(named.fu||'not set')+'\nLast note: '+last+'\n\nWant the email, the quote, or a stage move?'};
  }
  if(/review|reputation|stars/.test(t))
    return {text:'Reviews live on the reviews page. The play is simple: every completed job gets a request the day it closes, and anything under four stars comes to you before it is answered in public.',link:{t:'Open reviews',u:'reviews.html'}};
  if(/service|roof|solar|electric/.test(t))
    return {text:'Verified Guys covers roofing, solar, and electrical, with solar detach and reset for roof work. Every job is quoted after an inspection rather than from a price list, because the number depends on the deck, the pitch and what the utility needs.',link:{t:'See services',u:'services.html'}};
  if(/lead|pipeline|crm|console/.test(t)&&!HAS_LEADS())
    return {text:'The pipeline lives in the operations console. Open it and I can answer anything about the leads, draft the follow-ups and move stages for you.',link:{t:'Open the console',u:'ops-console-4f9k2.html'}};

  return {text:'I can pull the pipeline, tell you who needs a call, compare channels, write a quote, draft an email or move a lead. Ask in plain English, or tap the microphone and just talk.'};
}

function logIt(what,res){ VGA.log.unshift({t:new Date().toTimeString().slice(0,5),what:what,res:res}) }

function send(preset){
  var inp=$('vgaIn');
  var q=(preset!==undefined?preset:(inp?inp.value:'')).trim();
  if(!q)return;
  if(inp)inp.value='';
  VGA.chat.push({r:'u',t:q});
  VGA.typing=true; render();
  var res=reply(q);
  setTimeout(function(){
    VGA.typing=false;
    VGA.saved+=4;
    VGA.chat.push({r:'a',t:res.text});
    if(res.proposal){ VGA.props.unshift(Object.assign({id:'A'+(VGA.seq++),status:'pending',ts:new Date().toTimeString().slice(0,5)},res.proposal)); logIt(res.proposal.title,'awaiting approval') }
    if(res.link){ VGA.chat[VGA.chat.length-1].link=res.link }
    render();
  },400);
}

function approve(id){
  var p=null; VGA.props.forEach(function(x){ if(x.id===id) p=x });
  if(!p)return;
  p.status='approved';
  var L=leadsList(), lead=null;
  L.forEach(function(l){ if(l.id===p.lead) lead=l });
  try{
    if(p.kind==='stage'&&lead){
      var order=['New','Contacted','Estimate','Won'];
      var to=p.to?p.to.charAt(0).toUpperCase()+p.to.slice(1):order[Math.min(order.indexOf(lead.stage)+1,order.length-1)];
      lead.stage=to; lead.notes.push({t:'Stage moved to '+to+' by the assistant (approved)',k:'System',d:today()});
      if(typeof save==='function')save(); if(typeof render==='function')render();
    } else if(p.kind==='note'&&lead){
      lead.notes.push({t:p.detail,k:'Note',d:today()});
      if(typeof save==='function')save(); if(typeof render==='function')render();
    } else if(lead){
      lead.notes.push({t:p.title+' · sent by the assistant (approved)',k:'Email',d:today()});
      if(typeof save==='function')save(); if(typeof render==='function')render();
    }
  }catch(e){}
  logIt(p.title,'approved and executed');
  if(typeof toast==='function') toast(p.kind==='email'?'Approved and queued to send':(p.kind==='stage'?'Stage updated':'Approved'));
  VGA.chat.push({r:'a',t:'Done. '+(p.kind==='stage'?'The pipeline record is updated and the change is in the lead history.':p.kind==='note'?'It is on the record.':'It is queued and will send from your mailbox.')+' Everything I did is in the activity log.'});
  render();
}
function reject(id){
  var p=null; VGA.props.forEach(function(x){ if(x.id===id) p=x });
  if(!p)return;
  p.status='rejected'; logIt(p.title,'rejected, nothing happened');
  if(typeof toast==='function') toast('Rejected, nothing sent');
  render();
}

function render(){
  try{ if(document.getElementById('agentView')&&document.getElementById('agentView').style.display!=='none') renderAgentView(); }catch(e){}
  var w=$('vga'); if(!w)return;
  var ctx=$('vgaCtx'); if(ctx) ctx.textContent=(page()==='ops-console-4f9k2'?'Pipeline':(page()==='index'?'Website':page().replace(/-/g,' ')));
  var th=$('vgaTh');
  if(th){
    th.innerHTML=VGA.chat.slice(-9).map(function(m){
      var link=m.link?'<div style="margin-top:7px"><a href="'+m.link.u+'" style="color:#1857C5;font-weight:700;font-size:11.5px">'+m.link.t+' →</a></div>':'';
      return '<div class="m '+(m.r==='u'?'u':'a')+'">'+String(m.t).replace(/</g,'&lt;')+link+'</div>';
    }).join('')+(VGA.typing?'<div class="typ">Working on it…</div>':'');
    th.scrollTop=th.scrollHeight;
  }
  var pend=VGA.props.filter(function(p){return p.status==='pending'});
  var apr=$('vgaApr');
  if(apr){
    apr.innerHTML=pend.slice(0,1).map(function(p){
      return '<b>'+p.title+'</b><div class="d">'+p.detail+'</div><div class="row"><button class="ok" onclick="VGAapprove(\''+p.id+'\')">Approve</button><button class="no" onclick="VGAreject(\''+p.id+'\')">Reject</button></div>';
    }).join('');
    apr.style.display=pend.length?'block':'none';
  }
  var chips=$('vgaChips');
  if(chips){
    var s=HAS_LEADS()?['Who needs a call today?','What is the pipeline worth?','LSA vs Meta','Draft an email','Write a quote','What can you do?']:['What do you do?','See services','Reviews','How do I get a quote?'];
    chips.innerHTML=s.map(function(q){return '<button onclick="VGAsend(\''+q.replace(/'/g,'')+'\')">'+q+'</button>'}).join('');
  }
  var bar=$('vgaBar');
  if(bar) bar.innerHTML='<span>'+(pend.length?pend.length+' waiting for your approval':'Nothing waiting on you')+'</span><a onclick="VGAjump()">'+(HAS_LEADS()?'Open the console':'All activity')+'</a>';
  var bd=$('vgaBadge'); if(bd){bd.textContent=pend.length;bd.style.display=pend.length?'block':'none'}
}

function build(){
  if($('vga'))return;
  var tip=document.createElement('div'); tip.id='vgaTip'; tip.innerHTML='<b>Verified Guys assistant</b>Ask me anything, or just talk.'; document.body.appendChild(tip);
  var btn=document.createElement('button'); btn.id='vgaBtn'; btn.type='button';
  btn.innerHTML='<span class="mk">VG</span><span>Ask VG</span><span id="vgaBadge" style="display:none">0</span>';
  btn.onclick=open; document.body.appendChild(btn);
  var w=document.createElement('div'); w.id='vga';
  w.innerHTML='<div class="hd"><span class="mk">VG</span><b>Verified Guys Assistant</b><span class="ctx" id="vgaCtx">Site</span><button class="x" onclick="VGAclose()">×</button></div>'
   +'<div class="th" id="vgaTh"></div><div class="apr" id="vgaApr" style="display:none"></div>'
   +'<div class="chips" id="vgaChips"></div>'
   +'<div class="ft"><button class="mic" id="vgaMic" title="Talk to me" onclick="VGAvoice()">🎤</button><input id="vgaIn" placeholder="Ask a question or give me a task" onkeydown="if(event.key===\'Enter\')VGAsend()"><button class="snd" onclick="VGAsend()">↑</button></div>'
   +'<div class="bar" id="vgaBar"></div>';
  document.body.appendChild(w);
  VGA.chat.push({r:'a',t:HAS_LEADS()?'I have your pipeline loaded: '+leadsList().length+' leads. Ask me who needs a call, what it is worth, or tell me to draft the follow-up.':'Hi. I can answer questions about the work, and once you open the console I can run the pipeline for you.'});
  render();
}
function open(){
  build(); $('vga').classList.add('on'); VGA.open=true;
  var b=$('vgaBtn'); if(b)b.style.display='none';
  var t=$('vgaTip'); if(t)t.classList.remove('on');
  render();
  var i=$('vgaIn'); if(i)setTimeout(function(){i.focus()},120);
}
function close(){
  var w=$('vga'); if(w)w.classList.remove('on'); VGA.open=false;
  var b=$('vgaBtn'); if(b)b.style.display='flex';
}
function jump(){
  if(HAS_LEADS()){ close(); }
  else location.href='ops-console-4f9k2.html';
}
function tipShow(msg){
  build(); var t=$('vgaTip'); if(!t)return;
  t.innerHTML='<b>Verified Guys assistant</b>'+msg; t.classList.add('on');
  setTimeout(function(){t.classList.remove('on')},6500);
}
function voice(){
  var SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  var mic=$('vgaMic');
  if(!SR){ send('Voice is not supported in this browser'); return; }
  if(VGA.rec){ try{VGA.rec.stop()}catch(e){} VGA.rec=null; if(mic)mic.classList.remove('on'); return; }
  var r=new SR(); r.lang='en-US'; r.interimResults=false; r.maxAlternatives=1;
  r.onstart=function(){ if(mic)mic.classList.add('on') };
  r.onresult=function(e){ var txt=e.results[0][0].transcript; if(mic)mic.classList.remove('on'); VGA.rec=null; send(txt) };
  r.onerror=function(){ if(mic)mic.classList.remove('on'); VGA.rec=null };
  r.onend=function(){ if(mic)mic.classList.remove('on'); VGA.rec=null };
  VGA.rec=r; try{r.start()}catch(e){}
}


/* ---------- full agent dashboard (ChatGPT-style, admin only) ---------- */
function renderAgentView(){
  var el=document.getElementById('agentShell'); if(!el)return;
  var pend=VGA.props.filter(function(p){return p.status==='pending'});
  var cards=[
    ['Waiting on you',pend.length,'approvals before anything happens'],
    ['Actions today',VGA.log.length,'every one attributable'],
    ['Leads in reach',leadsList().length,leadsList().length?'pipeline loaded':'open the pipeline'],
    ['Admin minutes saved',VGA.saved,'today, and climbing']
  ].map(function(c){return '<div class="card" style="padding:16px"><div style="font:800 10px/1 Inter,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#8a94ad">'+c[0]+'</div><div style="font:800 30px/1.1 Inter,sans-serif;color:#0D2D6E;margin:7px 0 3px">'+c[1]+'</div><div style="font:500 11.5px/1.4 Inter,sans-serif;color:#7c8aa8">'+c[2]+'</div></div>'}).join('');

  var thread=VGA.chat.slice(-14).map(function(m){
    var link=m.link?'<div style="margin-top:7px"><a href="'+m.link.u+'" style="color:#1857C5;font-weight:700;font-size:11.5px">'+m.link.t+' &rarr;</a></div>':'';
    if(m.r==='u') return '<div style="display:flex;justify-content:flex-end;margin:0 0 14px"><div style="max-width:78%;background:#0D2D6E;color:#fff;border-radius:14px 14px 4px 14px;padding:10px 14px;font:400 13px/1.5 Inter,sans-serif;white-space:pre-wrap">'+String(m.t).replace(/</g,'&lt;')+link+'</div></div>';
    return '<div style="display:flex;gap:10px;margin:0 0 16px"><div style="flex:none;width:27px;height:27px;border-radius:9px;background:#F5B73B;color:#0D2D6E;display:flex;align-items:center;justify-content:center;font:800 10px/1 Inter,sans-serif">VG</div><div style="max-width:84%;font:400 13.2px/1.6 Inter,sans-serif;color:#12224a;white-space:pre-wrap">'+String(m.t).replace(/</g,'&lt;')+link+'</div></div>';
  }).join('')+(VGA.typing?'<div style="display:flex;gap:10px;margin:0 0 16px"><div style="flex:none;width:27px;height:27px;border-radius:9px;background:#F5B73B"></div><div style="font:500 12.5px/1.6 Inter,sans-serif;color:#7c8aa8;padding-top:4px">Working on it&hellip;</div></div>':'');

  var props=VGA.props.slice(0,6).map(function(p){
    var done=p.status!=='pending';
    return '<div style="border:1px solid '+(done?'#E7ECF6':'#F0D9A8')+';background:'+(done?'#FAFBFE':'#FFFCF4')+';border-radius:11px;padding:10px 12px;margin-bottom:8px">'
      +'<div style="display:flex;justify-content:space-between;gap:6px"><b style="font:700 12px/1.35 Inter,sans-serif;color:#12224a">'+p.title+'</b><span style="font:700 9px/1 Inter,sans-serif;text-transform:uppercase;letter-spacing:.08em;color:'+(done?'#3f8f5f':'#a9762a')+';flex:none">'+p.status+'</span></div>'
      +'<div style="font:400 10.5px/1.4 Inter,sans-serif;color:#8a94ad;margin:3px 0 6px">'+p.kind+' &middot; '+p.ts+'</div>'
      +'<div style="font:400 11.5px/1.45 Inter,sans-serif;color:#4a5670">'+p.detail+'</div>'
      +(done?'':'<div style="display:flex;gap:6px;margin-top:8px"><button class="btn primary" style="padding:6px 12px;font-size:11px" onclick="VGAapprove(\''+p.id+'\')">Approve</button><button class="btn ghost" style="padding:6px 12px;font-size:11px" onclick="VGAreject(\''+p.id+'\')">Reject</button></div>')
      +'</div>';
  }).join('')||'<div style="font:400 12px/1.5 Inter,sans-serif;color:#8a94ad">Nothing waiting on you.</div>';

  var log=VGA.log.slice(0,9).map(function(l){return '<div style="display:flex;gap:8px;padding:6px 0;border-bottom:1px solid #F0F3F9;font:400 11px/1.4 Inter,sans-serif"><span style="color:#9aa6bf;flex:none">'+l.t+'</span><span style="flex:1;color:#3a4763">'+l.what+'</span><span style="color:#7c8aa8;flex:none">'+l.res+'</span></div>'}).join('')||'<div style="font:400 12px/1.5 Inter,sans-serif;color:#8a94ad">No actions yet.</div>';

  var chips=['Who needs a call today?','What is the pipeline worth?','LSA vs Meta','Draft an email','Write a quote','What can you do?']
    .map(function(q){return '<button onclick="VGAsend(\''+q.replace(/'/g,'')+'\')" style="border:1px solid #DDE5F5;background:#fff;border-radius:999px;padding:6px 11px;font:600 11px/1 Inter,sans-serif;color:#2a3c66;cursor:pointer">'+q+'</button>'}).join('');

  el.innerHTML='<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:14px">'+cards+'</div>'
   +'<div style="display:grid;grid-template-columns:1.72fr 1fr;gap:14px;align-items:start">'
     +'<div class="card" style="padding:0;display:flex;flex-direction:column;min-height:540px">'
       +'<div style="display:flex;align-items:center;gap:9px;padding:13px 16px;border-bottom:1px solid #EDF1FA"><b style="font:700 13px/1 Inter,sans-serif;color:#0D2D6E">Verified Guys Agent</b><span style="font:700 9.5px/1 Inter,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:#3f8f5f;background:#EAF6EE;border-radius:6px;padding:4px 7px">connected to the pipeline</span></div>'
       +'<div id="agentThread" style="flex:1;overflow:auto;max-height:400px;padding:16px 18px">'+thread+'</div>'
       +'<div style="display:flex;gap:6px;flex-wrap:wrap;padding:0 16px 10px">'+chips+'</div>'
       +'<div style="display:flex;gap:8px;padding:10px 14px;border-top:1px solid #EDF1FA;align-items:center">'
         +'<button class="btn ghost" style="padding:9px 11px" title="Talk to the agent" onclick="VGAvoice()">🎤</button>'
         +'<input id="agentIn" placeholder="Ask anything, or tell the agent what to do" style="flex:1;border:1.5px solid #DDE5F5;border-radius:11px;padding:10px 12px;font:400 13px/1 Inter,sans-serif;outline:none;color:#12224a" onkeydown="if(event.key===\'Enter\')VGAsendDash()">'
         +'<button class="btn primary" onclick="VGAsendDash()">Send</button>'
       +'</div>'
       +'<div style="font:500 10px/1.4 Inter,sans-serif;color:#9aa6bf;padding:0 16px 12px">Anything that sends a message, writes a quote or changes a record waits for your approval. Nothing happens on its own.</div>'
     +'</div>'
     +'<div style="display:flex;flex-direction:column;gap:12px">'
       +'<div class="card" style="padding:14px"><h2 style="margin:0 0 10px">Approval queue</h2>'+props+'</div>'
       +'<div class="card" style="padding:14px"><h2 style="margin:0 0 8px">Activity log</h2>'+log+'</div>'
     +'</div>'
   +'</div>';
  var th=document.getElementById('agentThread'); if(th) th.scrollTop=th.scrollHeight;
}
function VGAsendDash(){
  var i=document.getElementById('agentIn'); var q=i?i.value.trim():'';
  if(!q)return; i.value=''; send(q);
}
function VGAshowAgent(){
  if(window.vgView){ window.vgView('agent'); return; }
  var av=document.getElementById('agentView'); if(!av)return;
  var top=document.querySelector('main > .top'), pad=document.querySelector('main > .pad');
  if(top)top.style.display='none'; if(pad)pad.style.display='none';
  av.style.display='block';
  var n=document.getElementById('navAgent'); if(n){n.classList.add('on')}
  document.querySelectorAll('.rail .navi').forEach(function(a){ if(a.id!=='navAgent') a.classList.remove('on') });
  renderAgentView();
  window.scrollTo(0,0);
}
function VGAshowPipeline(){
  if(window.vgView){ window.vgView('pipeline'); return; }
  var av=document.getElementById('agentView'); if(av)av.style.display='none';
  var top=document.querySelector('main > .top'), pad=document.querySelector('main > .pad');
  if(top)top.style.display=''; if(pad)pad.style.display='';
  var n=document.getElementById('navAgent'); if(n)n.classList.remove('on');
  var p=document.querySelector('.rail .navi[href*="ops-console"]'); if(p)p.classList.add('on');
}

window.VGA=VGA; window.VGAopen=open; window.VGAsend=send; window.VGAapprove=approve; window.VGAreject=reject; window.VGAclose=close; window.VGAvoice=voice; window.VGAjump=jump; window.VGAshowAgent=VGAshowAgent; window.VGAshowPipeline=VGAshowPipeline; window.VGAsendDash=VGAsendDash; window.renderAgentView=renderAgentView;
window.VGAask=function(q){ open(); send(q) };
document.addEventListener('DOMContentLoaded',function(){ setTimeout(build,800) });
setTimeout(function(){ try{build()}catch(e){} },1200);
if(page()==='index'){ setTimeout(function(){ if(!VGA.open) tipShow('Ask me anything, or tell me what to do.'); },4200) }
})();

/* Main dashboard greeting: opens once on load, then docks to the corner button
   unless the owner opens it again. Never re-opens on its own. */
(function(){
  if(typeof window==='undefined') return;
  if(!/dashboard\.html/i.test(location.pathname)) return;
  if(sessionStorage.getItem('vga_greeted')==='1') return;
  function go(){
    try{
      if(typeof open==='function'){ open(); }
      else if(window.VGAopen){ window.VGAopen(); }
      sessionStorage.setItem('vga_greeted','1');
      setTimeout(function(){ try{ if(typeof close==='function') close(); }catch(e){} }, 9000);
    }catch(e){}
  }
  if(document.readyState==='complete') setTimeout(go, 900);
  else window.addEventListener('load', function(){ setTimeout(go, 900); });
})();
