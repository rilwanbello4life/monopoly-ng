/* ui: flow screens, rendering, storage. Rules live in engine.js, boards in boards/*.js. */
const logEl=document.getElementById('log'),panelEl=document.getElementById('panel'),actEl=document.getElementById('actions'),hintEl=document.getElementById('hint'),tilesEl=document.querySelector('.tiles'),tlayerEl=document.querySelector('.tlayer'),ctEl=document.getElementById('ct'),csEl=document.getElementById('cs'),flowEl=document.getElementById('flow'),diceEl=document.getElementById('dice'),stageEl=document.getElementById('stage'),tradeEl=document.getElementById('trade'),tcardEl=document.getElementById('tcard'),cardflyEl=document.getElementById('cardfly');

function log(t){const d=document.createElement('div');d.textContent=t;logEl.prepend(d);while(logEl.children.length>60)logEl.removeChild(logEl.lastChild);}
function hint(t){hintEl.textContent=t;}

/* ---------- flow: one centered card at a time; the board stays hidden until play ---------- */
let me={name:'',token:'🚳',dice:'clay'},roster=[],flowStep='signup',tr=null;
const TOKENS=[['🚳','Okokari'],['🛳','Port ferry'],['🚁','News chopper'],['🐐','Market goat'],['🪙','Naira coin'],['🧊','Cooler box']];
const SKINS=[['clay','Clay'],['gold','Gold'],['adinkra','Adinkra']];
function sleep(ms){return new Promise(r=>setTimeout(r,ms));}
function gearRows(){let h='<div class="frow">';TOKENS.forEach(t=>{h+=`<button onclick="me.token='${t[0]}';renderFlow()">${t[1]}${me.token===t[0]?' ✓':''}</button>`;});h+='</div><div class="frow">';SKINS.forEach(s=>{h+=`<button onclick="me.dice='${s[0]}';renderFlow()">${s[1]}${me.dice===s[0]?' ✓':''}</button>`;});return h+'</div>';}
function signupGo(){me.name=document.getElementById('fname').value.trim()||'You';flowStep='state';renderFlow();}
function renderFlow(){
 flowEl.style.display='none';stageEl.style.display='';
 if(flowStep==='play')return;
 flowEl.style.display='';stageEl.style.display='none';flowEl.innerHTML='';flowEl.classList.add('rise');setTimeout(()=>flowEl.classList.remove('rise'),350);
 if(flowStep==='signup'){flowEl.innerHTML='<div class="fstep">Sign in</div><p class="fnote">Your name is what the leaderboard keeps scores under. Leave it blank to play as “You”.</p><input id="fname" style="width:100%;background:var(--panel);color:var(--ink);border:1px solid var(--line);border-radius:6px;padding:8px" placeholder="Your name"><button class="go" onclick="signupGo()">Continue</button>';}
 else if(flowStep==='state'){flowEl.innerHTML='<div class="fstep">Pick your state — the whole board is that city.</div>'+Object.keys(BOARDS).map(id=>`<div class="fcard"><div class="pickname">${BOARDS[id].name}</div><div class="picksub">${BOARDS[id].sub}</div><button class="go" onclick="pick('${id}');flowStep='gear';renderFlow()">Play ${BOARDS[id].name}</button></div>`).join('');}
 else if(flowStep==='gear'){flowEl.innerHTML='<div class="fstep">Choose your token and dice. Defaults are set — you can still change them during the countdown.</div>'+gearRows()+'<button class="go" onclick="flowStep=\'mode\';renderFlow()">Continue</button>';}
 else if(flowStep==='mode'){flowEl.innerHTML='<div class="fstep">Solo or online?</div><div class="frow">'+[2,3,4].map(n=>`<button onclick="roster=[{name:me.name,token:me.token}];flowStep='play';renderFlow();start(${n})">Solo · ${n} drivers</button>`).join('')+'</div><div class="frow"><button onclick="findGame()">Find a table online</button></div>';}
}
function renderPool(frac,n){flowEl.innerHTML=`<div class="fstep">Searching ${BOARDS[boardId].name} tables — ${n} at the table. A game starts at 2, up to 4.</div><div class="lbar"><div class="lfill" style="width:${Math.round(frac*100)}%"></div></div>`+gearRows()+'<button onclick="flowStep=\'mode\';renderFlow()">Play solo instead</button>';}
async function findGame(){flowStep='pool';const city=boardId;const t0=Date.now();
 try{await fetch('/pool?city='+city+'&name='+encodeURIComponent(me.name)+'&token='+encodeURIComponent(me.token),{method:'POST'});}catch(e){}
 let others=[];
 for(;;){const el=Date.now()-t0;if(el>=20000)break;
  try{const d=await(await fetch('/pool?city='+city)).json();others=d.filter(x=>x.city===city&&x.name!==me.name).slice(0,3);}catch(e){}
  renderPool(el/20000,1+others.length);await sleep(2000);}
 if(others.length){roster=[{name:me.name,token:me.token},...others.map(o=>({name:o.name,token:o.token||'🚁'}))];flowStep='play';start(Math.min(4,roster.length));}
 else{flowStep='mode';renderFlow();hint('No one at the table yet. Play solo or search again.');}}

/* ---------- trade picker: shown only while a trade is being built ---------- */
function canTrade(){if(cur!==0||state!=='after')return false;const mine=BOARD.some(b=>b.o===0);const other=players.some((q,i)=>i!==0&&!q.dead&&BOARD.some(b=>b.o===i));return mine&&other;}
function tradeBtn(){if(!tr)tr={};renderTrade();}
function renderTrade(){
 tradeEl.style.display='none';tradeEl.innerHTML='';
 if(!tr)return;
 const live=[];players.forEach((q,i)=>{if(i!==0&&!q.dead)live.push(i);});
 const mine=[];BOARD.forEach((b,i)=>{if(b.o===0)mine.push(i);});
 const theirs=j=>{const a=[];BOARD.forEach((b,i)=>{if(b.o===j)a.push(i);});return a;};
 let h='<div class="fstep">Trade · pick a driver, then the area you give, then the area you want back.</div>';
 if(tr.t==null)h+=live.map(j=>`<button onclick="tr.t=${j};renderTrade()">${players[j].name}</button>`).join('');
 else if(tr.x==null)h+=mine.map(i=>`<button onclick="tr.x=${i};renderTrade()">${BOARD[i].n}</button>`).join('');
 else h+=theirs(tr.t).map(i=>`<button onclick="confirmTrade(${i})">${BOARD[i].n}</button>`).join('');
 h+='<button onclick="tr=null;renderTrade()">Cancel</button>';
 tradeEl.innerHTML=h;tradeEl.style.display='';
}
function confirmTrade(y){trade(0,tr.t,tr.x,y);tr=null;renderTrade();renderAll();}

/* ---------- leaderboard: per board, per match size ---------- */
async function loadScores(){let s=null;try{const r=await fetch('scores.json',{cache:'no-store',mode:'same-origin'});if(r.ok)s=await r.text();}catch(e){}if(!s){try{s=localStorage.getItem('ng-scores');}catch(e){}}if(!s)return{};try{return JSON.parse(s);}catch(e){return{};}}
async function saveScores(d){try{localStorage.setItem('ng-scores',JSON.stringify(d));}catch(e){}try{await fetch('scores.json',{method:'POST',body:JSON.stringify(d),mode:'same-origin'});}catch(e){}}
async function recordScores(){const d=await loadScores();const k=boardId+'-'+players.length;d[k]=d[k]||{games:[],played:0,lifetime:0};const scores=players.map((p,i)=>({name:p.name,score:totalAssets(i)}));d[k].games.push({when:Date.now(),scores});if(d[k].games.length>5)d[k].games.shift();d[k].played++;d[k].lifetime+=Math.max(0,...scores.map(s=>s.score));await saveScores(d);}
async function showBoard(){const d=await loadScores();const k=boardId+'-'+players.length;const e=d[k];let h='<h2>Leaderboard · '+BOARDS[boardId].name+' · '+players.length+' drivers</h2>';
 if(e&&e.games.length){const all=[];e.games.forEach(g=>g.scores.forEach(s=>all.push(s)));all.sort((a,b)=>b.score-a.score);
  all.slice(0,5).forEach(s=>{h+=`<div class="row"><div class="amt">${fmt(s.score)}</div><div class="note">${s.name} · ${new Date(s.when).toDateString()}</div></div>`;});
  const best=Math.max(...e.games.map(g=>Math.max(...g.scores.map(s=>s.score))));
  h+=`<div class="note">All-time best ${fmt(best)} · games played ${e.played} · lifetime assets ${fmt(e.lifetime)}</div>`;}
 else h+='<div class="note">No games recorded yet on this board.</div>';
 panelEl.innerHTML+=h;await sleep(0);}

/* ---------- rendering ---------- */
function place(i){
 if(i%10===0){const c={0:[90,90],10:[0,90],20:[0,0],30:[90,0]}[i];return{x:c[0],y:c[1],w:10,h:10};}
 const s=Math.floor(i/10),k=i%10,u=80/9;
 if(s===0)return{x:90-u*k,y:90,w:u,h:10};
 if(s===1)return{x:0,y:90-u*k,w:10,h:u};
 if(s===2)return{x:u*k,y:0,w:u,h:10};
 return{x:90,y:u*k,w:10,h:u};
}
function renderTiles(){tlayerEl.innerHTML='';BOARD.forEach((b,i)=>{const p=place(i);const d=document.createElement('div');d.className='tile'+(i===flashAt?' flash':'')+(i===glowAt?' glow':'')+(i===shakeAt?' hit':'');d.style.left=p.x+'%';d.style.top=p.y+'%';d.style.width=p.w+'%';d.style.height=p.h+'%';d.onclick=()=>tileInfo(i,d);let h='';
 if(b.g)h+=`<div class="band" style="background:${G[b.g]}"></div>`;
 if(b.t==='rail'||b.t==='util')h+=`<div class="band" style="background:#5d6b70"></div>`;
 h+=`<div style="font-weight:700">${b.n}</div>`;
 if(b.t==='p'||b.t==='tax')h+=`<div class="price">${fmt(b.p*S)}</div>`;
 if(b.t==='rail')h+=`<div class="price">${fmt(200*S)}</div>`;
 if(b.t==='util')h+=`<div class="price">${fmt(150*S)}</div>`;
 if(b.o!=null)h+=`<div style="position:absolute;bottom:3px;right:3px;width:11px;height:11px;border-radius:6px;border:1px solid #fff;background:${PC[b.o]}"></div>`;
 if(b.h)h+=`<div style="font-size:9px;color:var(--green)">houses ${b.h}</div>`;
 d.innerHTML=h;tlayerEl.appendChild(d);});flashAt=-1;glowAt=-1;shakeAt=-1;}
/* property card: real-card look, pops open at the centre of the board; click it to close */
function tileInfo(i,el){const b=BOARD[i];const GN={brown:'Brown',light:'Light Blue',pink:'Pink',orange:'Orange',red:'Red',yellow:'Yellow',green:'Green',blue:'Dark Blue'};
 let head='',rows='',note='';
 if(b.t==='p'){head=`<div class="tcardhead" style="background:${G[b.g]}">${b.n}<b>${fmt(b.p*S)}</b></div>`;
  rows=`Rent — ${fmt(b.r[0]*S)}`;for(let k=1;k<=4;k++)rows+=`<br>${k} house${k>1?'s':''} — ${fmt(b.r[k]*S)}`;
  rows+=`<br>Hotel — ${fmt(b.r[5]*S)}<br>House cost — ${fmt((b.p/2)*S)}`;
  note=`If you own all ${GN[b.g]} areas, rent is doubled.`;}
 else if(b.t==='rail'){head=`<div class="tcardhead" style="background:#5d6b70">${b.n}<b>${fmt(200*S)}</b></div>`;
  rows=`Rent — ${fmt(25*S)}<br>2 hubs — ${fmt(50*S)}<br>3 hubs — ${fmt(100*S)}<br>All 4 hubs — ${fmt(200*S)}`;
  note='Hubs take no houses.';}
 else if(b.t==='util'){head=`<div class="tcardhead" style="background:#5d6b70">${b.n}<b>${fmt(150*S)}</b></div>`;
  rows=`Rent — 4× the dice<br>Both bills — 10× the dice`;
  note='Bills take no houses.';}
 else if(b.t==='tax'){head=`<div class="tcardhead" style="background:var(--line)">${b.n}</div>`;rows=`Pay ${fmt(b.p*S)} on landing.`;}
 else{head=`<div class="tcardhead" style="background:var(--line)">${b.n}</div>`;rows='No rent here.';}
 const own=b.o!=null?`Held by ${players[b.o].name}${b.h?(b.h===5?' · hotel':' · houses '+b.h):''}`:(b.t==='p'||b.t==='rail'||b.t==='util')?'Unowned — you may buy it':'';
 tcardEl.innerHTML=head+`<div class="tcardrent">${rows}</div>`+(note?`<div class="tcardnote">${note}</div>`:'')+(own?`<div class="tcardown">${own}</div>`:'');
 const r=tilesEl.getBoundingClientRect();
 tcardEl.style.left=(r.left+r.width/2)+'px';tcardEl.style.top=(r.top+r.height/2)+'px';
 tcardEl.style.display='';tcardEl.classList.add('pop');
 setTimeout(()=>tcardEl.classList.remove('pop'),350);
 tcardEl.onclick=()=>{tcardEl.style.display='none';};
}
/* chance/cargo cards flip open over the board */
function cardFly(t){cardflyEl.innerHTML=`<div class="cft">${t}</div>`;cardflyEl.classList.add('flip');setTimeout(()=>{cardflyEl.classList.remove('flip');cardflyEl.innerHTML='';},1700);}
function renderPanel(){let h='<h2>Drivers</h2>';players.forEach((q,i)=>{h+=`<div class="row"><div class="dot" style="background:${PC[i]}"></div><div class="${q.dead?'bad':'amt'}">${fmt(q.money)}</div><div class="note">${q.name} · ${BOARD[q.pos].n}${q.inJail?' · traffic jam':''}${q.dead?' · out':''}</div></div>`;});
 if(started&&!won){h+='<h2>Your areas</h2>';let n=0;BOARD.forEach((b,i)=>{if(b.o===0){n++;const rent=rentFor(i);h+=`<div class="row"><div class="note">${b.n}${b.h?' · '+(b.h===5?'hotel':'houses '+b.h):''}</div><div class="amt">${fmt(rent)}</div></div>`;}});if(!n)h+='<div class="note">Nothing yet — buy what you land on.</div>';}
 panelEl.innerHTML=h;}
function renderActions(){actEl.innerHTML='';const L=[];
 if(flowStep!=='play')return;
 if(!started||won){L.push(['again','Play again']);}
 else if(state==='roll'){L.push(['roll','Roll']);if(P.inJail)L.push(['leave','Leave for ₦2.5m']);}
 else{if(canBuy())L.push(['buy','Buy '+BOARD[P.pos].n]);if(canBuild())L.push(['build','Build']);if(canSell())L.push(['sell','Sell']);if(canTrade())L.push(['trade','Trade']);L.push(['end','End turn']);}
 L.forEach(([id,label])=>{const b=document.createElement('button');b.textContent=label;b.onclick=()=>ON[id]();actEl.appendChild(b);});}
const ON={roll, buy, build, sell, end, leave, trade:tradeBtn, again:()=>{flowStep='mode';renderFlow();}};
function createTokens(){tokEls.forEach(e=>e.remove());tokEls=[];players.forEach(q=>{const d=document.createElement('div');d.className='tok';d.textContent=q.token;d.style.left='1%';d.style.top='1%';tilesEl.appendChild(d);tokEls.push(d);});}
function renderTokens(){players.forEach((q,i)=>{const e=tokEls[i];if(!e)return;
 const delta=(q.pos-q.prev+40)%40;
 if(delta){q.prev=q.pos;const dir=delta<=20?1:-1,n=dir===1?delta:40-delta;const seq=[];for(let k=1;k<=n;k++)seq.push((q.pos-dir*n+dir*k+40)%40);
  const go=()=>{if(!seq.length){e._walk=false;return;}e._walk=true;const t=seq.shift();const pp=place(t);e.style.left=(pp.x+pp.w/2)+'%';e.style.top=(pp.y+pp.h/2)+'%';e.classList.add('hop');setTimeout(()=>e.classList.remove('hop'),240);setTimeout(go,250);};go();}
 else if(!e._walk){const p=place(q.pos);e.style.left=(p.x+p.w/2)+'%';e.style.top=(p.y+p.h/2)+'%';}
});}
let tokEls=[];
function dieSVG(n,skin){const c=skin==='gold'?'#e9c46a':skin==='adinkra'?'#6fb98a':'#d9634e';const pts={1:[[50,50]],2:[[28,28],[72,72]],3:[[28,28],[50,50],[72,72]],4:[[28,28],[72,28],[28,72],[72,72]],5:[[28,28],[72,28],[50,50],[28,72],[72,72]],6:[[28,28],[72,28],[28,50],[72,50],[28,72],[72,72]]}[n];let s=`<svg viewBox="0 0 100 100" style="width:46%;display:inline-block"><rect x="4" y="4" width="92" height="92" rx="18" fill="#f4f1e8" stroke="#2b3a40" stroke-width="3"/>`;pts.forEach(([x,y])=>{s+=`<circle cx="${x}" cy="${y}" r="9" fill="${c}"/>`;});return s+'</svg>';}
function showDice(a,b){diceEl.innerHTML=dieSVG(a,me.dice)+dieSVG(b,me.dice);diceEl.classList.add('tumble');setTimeout(()=>diceEl.classList.remove('tumble'),600);}
function renderAll(){ctEl.textContent=BOARDS[boardId].name;csEl.textContent='Roll to move · tap the dice · click an area for details';if(started&&!won&&!diceEl.innerHTML)showDice(1,1);renderTiles();renderTokens();renderPanel();renderActions();showBoard();}

diceEl.onclick=()=>{if(flowStep==='play'&&state==='roll'&&cur===0)roll();};
hint('Sign in first.');
renderFlow();
renderAll();
