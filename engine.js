/* engine: rules only. Flow, rendering and storage live in ui.js; boards in boards/*.js.
   The engine calls log/hint/renderAll/showDice/createTokens/recordScores — those are
   provided by ui.js, which loads after this file. */
const S=50000; // naira per Monopoly unit: every amount lands on a multiple of 50,000
let boardId='lagos',BOARD=BOARDS.lagos.board,CHANCE=BOARDS.lagos.chance,CHEST=BOARDS.lagos.chest;
const PC=['#d9634e','#6fb98a','#e9c46a','#7fb3d5'];
let players=[],cur=0,P=null,deckC=[],deckH=[],started=false,won=false,state='roll',lastRoll=0,dbl=false,turns=0;
let flashAt=-1,glowAt=-1,shakeAt=-1;

function fmt(n){const s=n<0?'-':'';const v=Math.abs(n);return v>=1e6?s+'₦'+Number((v/1e6).toFixed(2))+'m':s+'₦'+Number((v/1e3).toFixed(0))+'k';}
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));const t=a[i];a[i]=a[j];a[j]=t;}return a;}
function mineCount(t){let c=0;BOARD.forEach(b=>{if(b.t===t&&b.o===cur)c++;});return c;}
function fullGroup(b){return BOARD.filter(q=>q.g===b.g).every(q=>q.o===cur);}
function owned(t,o){let c=0;BOARD.forEach(b=>{if(b.t===t&&b.o===o)c++;});return c;}
function priceOf(b){return(b.p||(b.t==='rail'?200:150))*S;}
function rentFor(i){const b=BOARD[i],o=b.o;
 if(b.t==='rail')return [25,50,100,200][owned('rail',o)-1]*S;
 if(b.t==='util')return (owned('util',o)===2?10:4)*lastRoll*S;
 return b.r[b.h||0]*(b.h===0&&BOARD.filter(q=>q.g===b.g).every(q=>q.o===o)?2:1)*S;
}
function totalAssets(i){let v=players[i].money;BOARD.forEach(b=>{if(b.o===i)v+=(b.p+(b.h||0)*(b.p/2))*S;});return v;}

function gain(n){P.money+=n*S;log(`${P.name} takes ${fmt(n*S)}.`);}
function pay(n){P.money-=n*S;log(`${P.name} pays ${fmt(n*S)}.`);if(P.money<0)bust();}
function payEach(n){const c=players.filter(q=>q!==P&&!q.dead).length;P.money-=n*S*c;log(`${P.name} pays ${fmt(n*S)} to every other driver.`);if(P.money<0)bust();}
function receiveEach(n){let got=0;players.forEach(q=>{if(q!==P&&!q.dead){q.money-=n*S;got+=n*S;if(q.money<0){q.dead=true;log(`${q.name} is bankrupt.`);}}});P.money+=got;log(`${P.name} collects ${fmt(got)}.`);}
function payHouses(hPer,hotelPer){let h=0,t=0;BOARD.forEach(b=>{if(b.o===cur){if(b.h>=1&&b.h<=4)h+=b.h;if(b.h===5)t++;}});const amt=(hPer*h+hotelPer*t)*S;if(amt){P.money-=amt;log(`${P.name} pays ${fmt(amt)} for houses and hotels.`);if(P.money<0)bust();}}
function gainHouses(hPer,hotelPer){let h=0,t=0;BOARD.forEach(b=>{if(b.o===cur){if(b.h>=1&&b.h<=4)h+=b.h;if(b.h===5)t++;}});const amt=(hPer*h+hotelPer*t)*S;if(amt){P.money+=amt;log(`${P.name} sells stock for ${fmt(amt)}.`);}}
function toTile(i){P.pos=i;land();}
function step(n){const from=P.pos;P.pos=(from+n+40)%40;if(from+n>=40){log(`Past Start: ${fmt(200*S)}.`);P.money+=200*S;glowAt=0;}}
function toNear(kind,back){for(let k=1;k<40;k++){const i=back?(P.pos-k+40)%40:(P.pos+k)%40;if(BOARD[i].t===kind){P.pos=i;land();return;}}}
function toNearUtil(){for(let k=1;k<40;k++){const i=(P.pos+k)%40;if(BOARD[i].t==='util'){P.pos=i;land();return;}}}
function toNearUnowned(){for(let k=1;k<40;k++){const i=(P.pos+k)%40;if(BOARD[i].t==='p'&&BOARD[i].o==null){P.pos=i;land();return;}}}
function toNearProp(){for(let k=1;k<40;k++){const i=(P.pos+k)%40;if(BOARD[i].t==='p'&&BOARD[i].o==null){P.pos=i;land();return;}}for(let k=1;k<40;k++){const i=(P.pos+k)%40;if(BOARD[i].t==='p'){P.pos=i;land();return;}}}
function goJail(){P.pos=10;P.inJail=true;P.jail=0;log(`${P.name} is stuck in the traffic jam.`);}
function freeJail(){if(P.inJail){P.inJail=false;log(`${P.name} walks out of the traffic jam.`);}}

function land(){const b=BOARD[P.pos];
 if(b.t==='go'){log(`On Start: ${fmt(200*S)}.`);P.money+=200*S;}
 else if(b.t==='tax'){log(`${P.name} pays ${fmt(b.p*S)} to ${b.n}.`);P.money-=b.p*S;bust();}
 else if(b.t==='chance')drawCard(deckC);
 else if(b.t==='chest')drawCard(deckH);
 else if(b.t==='tojail')goJail();
 else if(b.t==='jail'||b.t==='park'){}
 else if(b.o==null){hint(`You may buy ${b.n}.`);}
 else if(b.o!==cur){const r=rentFor(P.pos)*(dbl?2:1);shakeAt=P.pos;log(`${P.name} pays ${fmt(r)} at ${b.n}. ${players[b.o].name} keeps the state.`);P.money-=r;bust();}
 dbl=false;
}
function drawCard(deck){const c=deck.shift();deck.push(c);cardFly(c.t);log(c.t);c.f();}
function bust(){if(P.money<0){P.dead=true;log(`${P.name} is bankrupt.`);const alive=players.filter(q=>!q.dead);if(alive.length===1){won=true;log(`${alive[0].name} owns the board. Game over.`);recordScores();}else end();}}

function canBuy(){const b=BOARD[P.pos];return(b.t==='p'||b.t==='rail'||b.t==='util')&&b.o==null&&P.money>=priceOf(b);}
function buy(){const b=BOARD[P.pos];if(b.o==null){const c=priceOf(b);if(P.money>=c){b.o=cur;P.money-=c;flashAt=P.pos;log(`${P.name} buys ${b.n} for ${fmt(c)}.`);}}}
function canBuild(){const b=BOARD[P.pos];if(b.t!=='p'||b.o!==cur||b.h>=5||!fullGroup(b))return false;const grp=BOARD.filter(q=>q.g===b.g);return b.h<=Math.min(...grp.map(q=>q.h||0))&&P.money>=(b.p/2)*S;}
function build(){const b=BOARD[P.pos];if(canBuild()){const c=(b.p/2)*S;P.money-=c;b.h=(b.h||0)+1;log(`House on ${b.n} for ${fmt(c)}.`);}}
function canSell(){const b=BOARD[P.pos];return b.t==='p'&&b.o===cur&&b.h>0;}
function sell(){const b=BOARD[P.pos];if(canSell()){b.h--;P.money+=(b.p/4)*S;log(`A house comes back from ${b.n}.`);}}
function leave(){if(P.inJail&&P.money>=50*S){P.money-=50*S;P.inJail=false;P.jail=0;log(`${P.name} pays ₦2.5m and walks out.`);state='roll';renderAll();}}

/* trade: give property x to driver j, ask for property y from j.
   The other driver weighs the printed prices and answers. */
function trade(i,j,x,y){const A=BOARD[x],B=BOARD[y];if(A.o!==i||B.o!==j)return;
 const oa={o:A.o,h:A.h||0},ob={o:B.o,h:B.h||0};
 A.o=j;B.o=i;A.h=0;B.h=0;
 log(`${players[i].name} offers ${A.n} for ${B.n}.`);
 if(priceOf(B)>=priceOf(A)){log(`${players[j].name} agrees — the swap is worth it.`);}
 else{A.o=oa.o;B.o=ob.o;A.h=oa.h;B.h=ob.h;log(`${players[j].name} declines: ${B.n} is worth more than ${A.n}.`);}
}

function roll(){const me=cur;const d1=1+Math.floor(Math.random()*6),d2=1+Math.floor(Math.random()*6),s=d1+d2;lastRoll=s;dbl=false;showDice(d1,d2);
 log(`${P.name} rolls ${d1} + ${d2} = ${s}.`);
 if(P.inJail){
  if(d1===d2){P.inJail=false;log('Doubles: out of the traffic jam.');}
  else{P.jail++;if(P.jail>=3){P.money-=50*S;P.inJail=false;log('Three tries: ₦2.5m to get out and walk.');}else{log(`Still stuck (${P.jail}/3).`);renderAll();return;}}
 }
 step(s);land();
 if(P.dead||won||cur!==me){renderAll();return;}
 if(d1===d2){hint('Doubles — roll again.');state='roll';}else state='after';
 renderAll();
}
function end(){turns++;
 if(turns>=1200&&!won){won=true;let best=0;players.forEach((q,i)=>{if(!q.dead&&totalAssets(i)>totalAssets(best))best=i;});log(`Sudden death after ${turns} rolls: ${players[best].name} owns the most of the board.`);recordScores();}
 do{cur=(cur+1)%players.length;}while(players[cur].dead);P=players[cur];state='roll';hint(`Your turn: ${P.name}.`);renderAll();
}
function start(n){BOARD.forEach(b=>{b.o=null;b.h=0;});players=[];for(let i=0;i<n;i++){const r=roster[i]||{name:'Driver '+(i+1),token:'🚁'};players.push({name:r.name,token:r.token,pos:0,prev:0,money:1500*S,inJail:false,jail:0,dead:false});}cur=0;P=players[0];deckC=shuffle(CHANCE.slice());deckH=shuffle(CHEST.slice());started=true;won=false;turns=0;state='roll';createTokens();log('New board. ₦75m each. Buy the areas, keep the crown.');hint(`Your turn: ${players[0].name}. Tap the dice.`);renderAll();}
function pick(id){const b=BOARDS[id];if(!b)return;boardId=id;BOARD=b.board;CHANCE=b.chance;CHEST=b.chest;log(`Playing the ${b.name} board.`);}
