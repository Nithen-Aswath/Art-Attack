let MY={correct:0,first:0,bestFirst:0,fastest:null,perfect:0,drawn:0};

const $=s=>document.querySelector(s);
(()=>{const r=document.documentElement,b=document.querySelector("#theme");let t=null;try{t=localStorage.getItem("aa-theme")}catch(e){}
if(t!=="dark")t="light";
const set=(x,save)=>{r.dataset.theme=x;b.textContent=x==="dark"?"☀️ Light mode":"🌙 Dark mode";if(save)try{localStorage.setItem("aa-theme",x)}catch(e){}};
set(t);b.onclick=()=>set(r.dataset.theme==="dark"?"light":"dark",1)})();
const h=(t,c,x,css)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;if(css)e.style.cssText=css;return e};
const WORDS=(window.AA_WORDS&&window.AA_WORDS.length>50)?window.AA_WORDS:"apple,bicycle,volcano,penguin,guitar,rainbow,castle,pizza,rocket,octopus,lighthouse,umbrella,snowman,dragon,camera,cactus,robot,bridge,pyramid,butterfly,telescope,sandwich,tornado,mermaid,skateboard,jellyfish,windmill,scarecrow,teapot,hammock,anchor,balloon,campfire,dinosaur,elephant,fireworks,giraffe,helicopter,igloo,kangaroo,ladder,mountain,notebook,owl,parachute,quilt,sailboat,treasure,unicorn,vampire,waterfall,zebra,popcorn,spider,toothbrush,submarine,crown,pirate,cupcake,compass".split(",");
const EM=["🦉","🦊","🐙","🐸","🐼","🦄","🐯","🦖"],CO=["var(--p1)","var(--p2)","var(--p3)","var(--p4)","var(--p5)","var(--p6)","var(--p7)","var(--p8)"];
let R=null,ME="me",G=null,col="#ff0000ff",tool="pen",ops=[],cur=null,pend=[],ft=null;
const cv=$("#cv"),cx=cv.getContext("2d");
const send=(t,d)=>{if(R)R.emit(t,d).catch(()=>{})};
// Random integer 0..n-1 from the browser's cryptographic generator (rejection sampling, so no modulo bias).
const rint=n=>{if(n<=1)return 0;const c=self.crypto;if(!c||!c.getRandomValues)return Math.random()*n|0;const b=new Uint32Array(1),lim=Math.floor(4294967296/n)*n;do c.getRandomValues(b);while(b[0]>=lim);return b[0]%n};
const rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[rint(a.length)],rd=p=>p.length>2?[Math.round(p[0]),Math.round(p[1]),p[2]]:[Math.round(p[0]),Math.round(p[1])];
const P=id=>G&&G.ps.find(p=>p.id===id),nameOf=id=>(P(id)||{}).n||"Someone";
function lev(a,b){const m=[...Array(a.length+1)].map((_,i)=>[i,...Array(b.length).fill(0)]);for(let j=1;j<=b.length;j++)m[0][j]=j;for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)m[i][j]=Math.min(m[i-1][j]+1,m[i][j-1]+1,m[i-1][j-1]+(a[i-1]===b[j-1]?0:1));return m[a.length][b.length]}
// ---------- canvas ----------
const rgb=x=>[1,3,5].map(i=>parseInt(x.slice(i,i+2),16));
const layerCv=document.createElement("canvas");layerCv.width=800;layerCv.height=540;const lx=layerCv.getContext("2d");
const pf=q=>.15+.85*((q==null?50:q)/100);
function strokeVar(g,o,col){
 g.strokeStyle=col;g.lineCap=g.lineJoin="round";const p=o.p;
 if(p.length===1){g.lineWidth=o.w*pf(p[0][2]);g.beginPath();g.moveTo(p[0][0],p[0][1]);g.lineTo(p[0][0]+.1,p[0][1]);g.stroke();return}
 for(let i=1;i<p.length;i++){g.lineWidth=o.w*(pf(p[i-1][2])+pf(p[i][2]))/2;g.beginPath();g.moveTo(p[i-1][0],p[i-1][1]);g.lineTo(p[i][0],p[i][1]);g.stroke()}
}
function drawOp(o){
 if(o.t==="fill"){floodFill(o.x,o.y,o.c);return}
 if(o.p.length&&o.p[0].length>2){ // stylus stroke with per-point pressure
  if(o.t==="erase"){strokeVar(cx,o,"#fff");return}
  const al=o.c.length>7?parseInt(o.c.slice(7,9),16)/255:1;
  if(al>=.99){strokeVar(cx,o,o.c.slice(0,7));return}
  lx.clearRect(0,0,800,540);strokeVar(lx,o,o.c.slice(0,7));cx.save();cx.globalAlpha=al;cx.drawImage(layerCv,0,0);cx.restore();return}
 cx.strokeStyle=o.t==="erase"?"#fff":o.c;cx.lineWidth=o.w;cx.lineCap=cx.lineJoin="round";cx.beginPath();
 o.p.forEach((q,i)=>i?cx.lineTo(q[0],q[1]):cx.moveTo(q[0],q[1]));if(o.p.length===1)cx.lineTo(o.p[0][0]+.1,o.p[0][1]);cx.stroke();
}
function redraw(){cx.fillStyle="#fff";cx.fillRect(0,0,800,540);ops.forEach(drawOp)}
// Flood fill. Matches colours within TOL of the clicked pixel, then re-tints the anti-aliased edge pixels around the area
// (each is a blend of paper and line colour) so no pale halo is left between the fill and the line.
function floodFill(x,y,c){
 const W=800,H=540,im=cx.getImageData(0,0,W,H),d=im.data;x|=0;y|=0;if(x<0||y<0||x>=W||y>=H)return;
 const i0=(y*W+x)*4,s=[d[i0],d[i0+1],d[i0+2]],n0=rgb(c),al=c.length>7?parseInt(c.slice(7,9),16)/255:1,n=n0.map((v,k)=>Math.round(s[k]+(v-s[k])*al));
 if(s[0]===n[0]&&s[1]===n[1]&&s[2]===n[2])return;
 const TOL=72,src=new Uint8ClampedArray(d),reg=new Uint8Array(W*H);
 const near=(a,i)=>Math.abs(a[i]-s[0])+Math.abs(a[i+1]-s[1])+Math.abs(a[i+2]-s[2])<TOL,m=(px,py)=>!reg[py*W+px]&&near(src,(py*W+px)*4),st=[[x,y]];
 let x0=x,x1=x,y0=y,y1=y;
 while(st.length){let[px,py]=st.pop();while(px>=0&&m(px,py))px--;px++;let up=0,dn=0;
  while(px<W&&m(px,py)){const k=py*W+px,i=k*4;reg[k]=1;d[i]=n[0];d[i+1]=n[1];d[i+2]=n[2];d[i+3]=255;if(px<x0)x0=px;if(px>x1)x1=px;if(py<y0)y0=py;if(py>y1)y1=py;
   if(py>0){const a=m(px,py-1);if(a&&!up){st.push([px,py-1]);up=1}else if(!a)up=0}
   if(py<H-1){const b=m(px,py+1);if(b&&!dn){st.push([px,py+1]);dn=1}else if(!b)dn=0}px++}}
 const fr=[];for(let py=Math.max(0,y0-1);py<=Math.min(H-1,y1+1);py++)for(let px=Math.max(0,x0-1);px<=Math.min(W-1,x1+1);px++){
  const k=py*W+px;if(reg[k]||near(src,k*4))continue; // pockets of paper colour that the fill couldn't reach stay as they are
  let t=0;for(let dy=-1;dy<=1&&!t;dy++)for(let dx=-1;dx<=1;dx++){const qx=px+dx,qy=py+dy;if(qx>=0&&qy>=0&&qx<W&&qy<H&&reg[qy*W+qx]){t=1;break}}
  if(t)fr.push(k)}
 for(const k of fr){const px=k%W,py=(k/W)|0,i=k*4;let L=null,best=-1;
  for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const qx=px+dx,qy=py+dy;if(qx<0||qy<0||qx>=W||qy>=H||reg[qy*W+qx])continue;const j=(qy*W+qx)*4,dist=Math.abs(src[j]-s[0])+Math.abs(src[j+1]-s[1])+Math.abs(src[j+2]-s[2]);if(dist>best){best=dist;L=j}}
  const v=[s[0]-src[L],s[1]-src[L+1],s[2]-src[L+2]],vv=v[0]*v[0]+v[1]*v[1]+v[2]*v[2];if(vv<400)continue;
  const w=Math.max(0,Math.min(1,((src[i]-src[L])*v[0]+(src[i+1]-src[L+1])*v[1]+(src[i+2]-src[L+2])*v[2])/vv));
  for(let q=0;q<3;q++)d[i+q]=Math.round(src[i+q]+(n[q]-s[q])*w)}
 cx.putImageData(im,0,0);
}
const usePr=e=>e.pointerType==="pen"&&$("#prs").checked;
const pt=e=>{const p=pos(e);if(usePr(e))p.push(Math.round(e.pressure*100));return p};
window.addEventListener("pointerover",e=>{if(e.pointerType==="pen")$("#prsl").hidden=false},{capture:true,passive:true});
window.addEventListener("pointerdown",e=>{if(e.pointerType==="pen")$("#prsl").hidden=false},{capture:true,passive:true});
const pos=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)*800/r.width,(e.clientY-r.top)*540/r.height]};
const canDraw=()=>G&&G.phase==="draw"&&G.drawerId===ME;
function flush(){ft=null;if(pend.length){send("ops",{a:"p",p:pend});pend=[]}}
let penAt=0;
cv.addEventListener("pointerdown",e=>{if(e.pointerType==="pen")penAt=Date.now();else if(e.pointerType==="touch"&&Date.now()-penAt<60000)return; // palm rejection while a stylus is being used
 if(!canDraw())return;const p=pt(e);if(tool!=="erase")useColor();
 if(tool==="fill"){const o={t:"fill",x:p[0],y:p[1],c:col};ops.push(o);drawOp(o);send("ops",{a:"f",x:Math.round(p[0]),y:Math.round(p[1]),c:col});return}
 try{cv.setPointerCapture(e.pointerId)}catch(_){}const w=brush*(tool==="erase"?2:1);
 cur={t:tool,c:col,w,p:[p]};ops.push(cur);drawOp(cur);send("ops",{a:"s",t:tool,c:col,w,p:[rd(p)]})});
cv.addEventListener("pointermove",e=>{if(!cur)return;const evs=e.getCoalescedEvents?e.getCoalescedEvents():[];for(const ev of(evs.length?evs:[e])){const p=pt(ev),l=cur.p[cur.p.length-1];if(Math.hypot(p[0]-l[0],p[1]-l[1])<1.2)continue;cur.p.push(p);pend.push(rd(p))}redraw();if(pend.length&&!ft)ft=setTimeout(flush,90)});
["pointerup","pointercancel"].forEach(n=>cv.addEventListener(n,()=>{if(cur){flush();cur=null}}));
// ---------- brush size (mouse wheel over the board) + brush-shaped cursor ----------
let brush=6;const bcur=$("#bcur");
function updBrush(){const r=cv.getBoundingClientRect(),k=r.width/800,d=Math.max(6,brush*(tool==="erase"?2:1)*k);bcur.style.width=bcur.style.height=d+"px";$("#bsz").textContent=brush;$("#bszr").value=brush;
 cv.style.cursor=canDraw()?(tool==="fill"?"crosshair":"none"):"default";if(!canDraw()||tool==="fill")bcur.hidden=true}
function moveCur(e){if(!canDraw()||tool==="fill"||e.pointerType==="touch"){bcur.hidden=true;return}const w=$("#wrap"),r=w.getBoundingClientRect();bcur.style.left=(e.clientX-r.left-w.clientLeft)+"px";bcur.style.top=(e.clientY-r.top-w.clientTop)+"px";bcur.hidden=false}
cv.addEventListener("wheel",e=>{if(!canDraw())return;e.preventDefault();const s=Math.max(1,Math.round(brush*.12));brush=Math.max(2,Math.min(40,brush+(e.deltaY<0?s:-s)));updBrush();moveCur(e)},{passive:false});
["pointermove","pointerenter","pointerdown"].forEach(n=>cv.addEventListener(n,moveCur));cv.addEventListener("pointerleave",()=>{bcur.hidden=true});
addEventListener("resize",updBrush);
$("#bszr").oninput=e=>{brush=+e.target.value;updBrush()};
function remoteOp(d){
 if(d.a==="s"){ops.push({t:d.t,c:d.c,w:d.w,p:d.p.slice()});redraw()}
 else if(d.a==="p"){const l=ops[ops.length-1];if(l&&l.p){l.p.push(...d.p);redraw()}}
 else if(d.a==="f"){const o={t:"fill",x:d.x,y:d.y,c:d.c};ops.push(o);drawOp(o)}
 else if(d.a==="b"){ops.push(d.op);drawOp(d.op)}
 else if(d.a==="u"){ops.pop();redraw()}
 else if(d.a==="c"){ops=[];redraw()}
}
// ---------- colour picker (HSV + opacity, recent swatches) ----------
let hsv={h:0,s:100,v:100,a:100},recent=[];const RK="aa-recent",DEF=["#111111ff","#ffffffff","#8a8fa8ff","#ff0000ff","#ff9f43ff","#ffe66dff","#2fa84fff","#2ec4a6ff","#3a6df0ff","#8b5fc9ff","#ff6bb5ff","#8b5a2bff"];
try{recent=JSON.parse(localStorage.getItem(RK)||"[]")}catch(e){}
if(!Array.isArray(recent))recent=[];
recent=recent.filter(x=>/^#[0-9a-f]{8}$/i.test(x)).slice(0,2);
const CH=$("#chue"),CS=$("#csat"),CV=$("#cval"),CA=$("#calp");
function hsv2hex(h,s,v,a){s/=100;v/=100;const f=n=>{const k=(n+h/60)%6;return v-v*s*Math.max(0,Math.min(k,4-k,1))},x=n=>Math.round(f(n)*255).toString(16).padStart(2,"0");return"#"+x(5)+x(3)+x(1)+Math.round(a*2.55).toString(16).padStart(2,"0")}
function hex2hsv(x){const r=parseInt(x.slice(1,3),16)/255,g=parseInt(x.slice(3,5),16)/255,b=parseInt(x.slice(5,7),16)/255,a=parseInt(x.slice(7,9),16)/255,mx=Math.max(r,g,b),d=mx-Math.min(r,g,b);let hh=0;
 if(d){hh=mx===r?((g-b)/d+6)%6:mx===g?(b-r)/d+2:(r-g)/d+4;hh*=60}return{h:Math.round(hh),s:Math.round(mx?d/mx*100:0),v:Math.round(mx*100),a:Math.round(a*100)}}
function syncCP(exact){
 col=exact||hsv2hex(hsv.h,hsv.s,hsv.v,hsv.a);
 CH.value=hsv.h;CS.value=hsv.s;CV.value=hsv.v;CA.value=hsv.a;
 $("#oh").textContent=hsv.h+"°";$("#os").textContent=hsv.s+"%";$("#ov2").textContent=hsv.v+"%";$("#oa").textContent=hsv.a+"%";
 const g=(el,a,b)=>el.style.setProperty("--g",`linear-gradient(90deg,${a},${b})`),hx=(s,v,al)=>hsv2hex(hsv.h,s,v,al);
 CH.style.setProperty("--g","linear-gradient(90deg,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)");
 g(CS,hx(0,hsv.v,100),hx(100,hsv.v,100));g(CV,hx(hsv.s,0,100),hx(hsv.s,100,100));g(CA,hx(hsv.s,hsv.v,0),hx(hsv.s,hsv.v,100));
 $("#cprev").style.setProperty("--cur",col);
 document.querySelectorAll("#swc button").forEach(b=>b.classList.toggle("on",b.dataset.c===col));
}
const sw=(c,lab)=>{const b=h("button");b.dataset.c=c;b.type="button";b.style.setProperty("--c",c);b.setAttribute("aria-label",lab+" "+c);return b};
function renderRec(){
 $("#dsw").replaceChildren(...DEF.map(c=>sw(c,"Colour")));
 $("#rec").replaceChildren(h("small",null,"Recent"),...[0,1].map(i=>recent[i]?sw(recent[i],"Recent colour"):h("span","slot")));
 syncCP(col);
}
function useColor(){if(DEF.includes(col)||recent[0]===col)return;recent=[col,...recent.filter(x=>x!==col)].slice(0,2);try{localStorage.setItem(RK,JSON.stringify(recent))}catch(e){}renderRec()}
[[CH,"h"],[CS,"s"],[CV,"v"],[CA,"a"]].forEach(([el,k])=>el.oninput=()=>{hsv[k]=+el.value;if(tool==="erase")setTool("pen");syncCP()});
$("#swc").onclick=e=>{const b=e.target.closest("button");if(!b)return;hsv=hex2hsv(b.dataset.c);if(tool==="erase")setTool("pen");syncCP(b.dataset.c)};
renderRec();
function setTool(t){tool=t;document.querySelectorAll(".tb[data-t]").forEach(x=>x.classList.toggle("on",x.dataset.t===t));updBrush()}
document.querySelectorAll(".tb[data-t]").forEach(b=>b.onclick=()=>setTool(b.dataset.t));
$("#undo").onclick=()=>{if(!canDraw())return;ops.pop();redraw();send("ops",{a:"u"})};
$("#clr").onclick=()=>{if(!canDraw())return;ops=[];redraw();send("ops",{a:"c"})};
// ---------- UI ----------
function say(who,txt,cls=""){const d=h("div",cls);if(who){d.append(h("b",null,who+": "))}d.append(txt);const l=$("#log");l.append(d);l.scrollTop=1e9}
function overlay(node){const o=$("#ov");o.replaceChildren();if(node)o.append(...[].concat(node));o.classList.toggle("on",!!node)}
const avImg=u=>{const i=h("img");i.src=u;i.alt="";i.referrerPolicy="no-referrer";return i};
function renderPlayers(){
 const rk=[...G.ps].sort((a,b)=>b.score-a.score);
 $("#players").replaceChildren(...G.ps.map(p=>{
  const d=h("div","pl"+(p.id===G.drawerId&&G.phase==="draw"?" draw":"")+(p.guessed?" ok":"")+(p.gone?" gone":""));
  const a=h("div","av",p.img?"":p.e);a.style.background=p.c;if(p.img)a.append(avImg(p.img));
  d.append(a,h("div",null,null));d.lastChild.append(h("b",null,p.n+(p.id===ME?" (you)":"")),h("small",null,`#${rk.indexOf(p)+1} · ${p.score} pts${p.streak>1?" · 🔥"+p.streak:""}${p.fs>1?" · ⚡"+p.fs:""}`));return d}));
}
function renderHint(){
 const hint=$("#hint");if(!G||!G.len){hint.replaceChildren();return}
 const w=G.myWord||(G.phase==="end"?G.endWord:null),box=h("div","letters");
 for(let i=0;i<G.len;i++)box.append(G.fx&&G.fx[i]!=null?h("span","lt fx",G.fx[i]===" "?"":G.fx[i]):h("span","lt",w?w[i]:(G.hint[i]||"")));
 hint.replaceChildren(h("small",null,G.myWord?"Draw this":`Guess this · ${G.len} letters`),box);
}
function setClock(){const pct=Math.max(0,G.left/G.total*100);$("#ct").textContent=Math.ceil(G.left);$("#cb").style.width=pct+"%";$("#clock").classList.toggle("low",pct<25)}
function setTools(){$("#tools").classList.toggle("off",!canDraw());updBrush()}
function merge(sc){(sc||[]).forEach(s=>{const p=P(s.id);if(p)Object.assign(p,s)});renderPlayers()}
function table(sc){const rows=[...G.ps].sort((a,b)=>b.delta-a.delta),t=h("table");
 rows.forEach(p=>{const r=h("tr"),a=h("td",null,p.e+" "+p.n+(p.id===G.drawerId?" ✏️":""));
  r.append(a,h("td","s",p.parts.map(x=>x[0]+" +"+x[1]).join(" · ")||"No guess"),h("td","n","+"+p.delta));t.append(r)});return t}
// ---------- client message handling ----------
function apply(m){
 if(!G&&m.k!=="start"&&!(m.k==="sync"&&m.to===ME)){busy(m.k!=="over");return}
 switch(m.k){
 case"start":{if(G&&G.phase!=="over")return;
  G={...m,isHost:m.host===ME,round:1,turn:0,phase:"wait",hint:{},len:0,left:m.total,drawerId:null,myWord:null};
  MY={correct:0,first:0,bestFirst:0,fastest:null,perfect:0,drawn:0};G.ps.forEach(p=>Object.assign(p,{score:0,streak:0,fs:0,first:false,guessed:false,delta:0,parts:[]}));
  $("#lobby").style.display="none";$("#game").style.display="grid";document.body.dataset.screen="game";$("#log").replaceChildren();$("#stop").style.display=G.isHost?"":"none";$("#stop").textContent="Stop game";$("#gcodeTxt").textContent=AA.roomCode||"solo";fitBoard();if(G.isHost)pushP();
  say("",`Game on! ${G.ps.length} players, ${G.rounds} rounds.`,"sys");if(G.test)say("","Test mode: a round only ends when the timer runs out or the host clicks End round.","sys");$("#skip").style.display=G.isHost&&G.test?"":"none";renderPlayers();
  if(G.isHost)setTimeout(hTurn,800);break}
 case"host":{const was=G.isHost;G.host=m.host;G.isHost=m.host===ME;if(was&&!G.isHost){clearInterval(G.tm);clearTimeout(G.auto);clearTimeout(G.pickTm);clearInterval(G.wt);$("#stop").style.display="none";$("#skip").style.display="none";pushP()}break}
 case"needword":if(m.to===ME&&G.myWord&&G.drawerId===ME)send("pick",{w:G.myWord,resync:1});break;
 case"ps":G.ps=m.ps;renderPlayers();if(m.say)say("",m.say,"sys");break;
 case"sync":{if(m.to!==ME||(G&&G.phase!=="over"))break;
  G={host:m.host,ps:m.ps,rounds:m.rounds,total:m.total,pn:m.pn,pt:m.pt,test:m.test,pool:m.pool,isHost:false,round:m.round,turn:0,phase:m.phase,hint:m.hint||{},len:m.len||0,fx:m.fx||{},left:m.left,drawerId:m.drawer,myWord:null,endWord:m.endWord};
  MY={correct:0,first:0,bestFirst:0,fastest:null,perfect:0,drawn:0};
  $("#lobby").style.display="none";$("#game").style.display="grid";document.body.dataset.screen="game";$("#log").replaceChildren();$("#stop").style.display="none";$("#skip").style.display="none";$("#gcodeTxt").textContent=AA.roomCode||"solo";
  ops=[];redraw();setClock();renderHint();setTools();renderPlayers();$("#rd").textContent=`Round ${G.round}/${G.rounds}`;
  overlay(G.phase==="choose"?h("h2",null,`${nameOf(G.drawerId)} is picking a word`):null);
  say("",`You rejoined the game with ${(P(ME)||{}).score||0} pts.`,"sys");fitBoard();break}
 case"sops":if(m.to===ME&&G){ops.push(...(m.ops||[]));redraw()}break;
 case"choose":{G.phase="choose";G.drawerId=m.drawer;G.round=m.round;G.turn=G.ps.findIndex(p=>p.id===m.drawer);G.myWord=null;G.len=0;G.hint={};G.left=G.total;
  ops=[];redraw();merge(m.sc);setClock();renderHint();setTools();$("#rd").textContent=`Round ${G.round}/${G.rounds}`;
  say("",`${nameOf(m.drawer)} is choosing a word…`,"sys");
  overlay(h("h2",null,m.drawer===ME?"Getting your words…":`${nameOf(m.drawer)} is picking a word`));break}
 case"opts":if(m.to===ME){const c=h("div","choices");const tl=h("div",null,""),end=Date.now()+(G.pt||20)*1000;m.ch.forEach(w=>{const b=h("button","btn",w);b.onclick=()=>{overlay(null);if(G.isHost)hPick(w);else send("pick",{w})};c.append(b)});overlay([h("h2",null,"Pick a word to draw"),c,tl]);clearInterval(G.pc);const upd=()=>{const t=Math.max(0,Math.ceil((end-Date.now())/1000));tl.textContent=`A random word is picked in ${t}s`;if(!G||G.phase!=="choose"||t<=0)clearInterval(G.pc)};upd();G.pc=setInterval(upd,250)}break;
 case"draw":G.phase="draw";G.len=m.len;G.fx=m.fx||{};G.left=G.total;clearInterval(G.pc);overlay(null);setClock();renderHint();setTools();renderPlayers();
  say("",G.drawerId===ME?"You're drawing!":`${nameOf(G.drawerId)} is drawing. Guess the word!`,"sys");break;
 case"word":if(m.to===ME){G.myWord=m.w;renderHint()}break;
 case"t":G.left=m.left;setClock();break;
 case"hint":Object.assign(G.hint,m.h);renderHint();break;
 case"ok":merge(m.sc);say("",`${nameOf(m.id)} guessed the word! +${P(m.id).delta}${m.first?" ⚡ first!":""}`,"ok");
  if(m.id===ME){MY.correct++;if(m.first)MY.first++;MY.bestFirst=Math.max(MY.bestFirst,m.fs||0);MY.fastest=MY.fastest==null?m.ms:Math.min(MY.fastest,m.ms)}break;
 case"end":{G.phase="end";G.endWord=m.w;seenWords.add(m.w);merge(m.sc);if(G.drawerId===ME){MY.drawn++;if(m.perfect)MY.perfect++}if(m.perfect)say("","🎨 Perfect artist! Everyone guessed before any hint.","ok");renderHint();setTools();
  const n=[h("div",null,"The word was"),h("div","word",m.w),table()];
  if(G.isHost){const b=h("button","btn g","Next turn");b.onclick=hNext;n.push(b)}else n.push(h("div",null,"Next turn starts soon…"));overlay(n);break}
 case"over":{G.phase="over";merge(m.sc);setTools();const r=[...G.ps].sort((a,b)=>b.score-a.score),top=[r[1],r[0],r[2]].filter(Boolean),pod=h("div","pod");
  if(AA.user&&!G.recorded){G.recorded=true;const me=P(ME);AA.recordGame({won:!m.stopped&&r[0].id===ME,score:me?me.score:0,correct:MY.correct,first:MY.first,bestFirst:MY.bestFirst,fastest:MY.fastest,perfect:MY.perfect,drawn:MY.drawn})}
  top.forEach(p=>{const k=r.indexOf(p),d=h("div","pb rank"+(k+1));d.style.background=p.c;d.append(h("span","pe",p.e),h("span","pm",["🥇","🥈","🥉"][k]),h("b","pn",p.n),h("span","ps",p.score+" pts"));pod.append(d)});
  const rest=h("ol","rest");rest.start=4;r.slice(3).forEach(p=>{const li=h("li");li.append(h("span","pn",p.e+" "+p.n),h("b",null,p.score+" pts"));rest.append(li)});
  const b=h("button","btn g","Back to lobby");b.onclick=toLobby;
  overlay([h("h2",null,m.stopped?"Game stopped by the host":r[0].id===ME?"You win! 🏆":r[0].n+" wins!"),pod,b,...(r.length>3?[rest]:[])]);break}
 }
}
function showClose(m){if(!m.to.includes(ME))return;say("",m.who===ME?`"${m.t}" is really close!`:`${nameOf(m.who)}'s guess "${m.t}" is really close!`,"near")}
function showChat(m){const me=P(ME);if(m.g&&!(me&&(me.guessed||G.drawerId===ME)))return;say(nameOf(m.id),m.t,m.g?"priv":"")}
// ---------- host logic ----------
const st=m=>{send("st",m);apply(m)};
const pub=()=>G.ps.map(p=>({id:p.id,score:p.score,streak:p.streak,fs:p.fs||0,first:!!p.first,guessed:p.guessed,delta:p.delta,parts:p.parts}));
// Words already played stay out until the whole pool has been used (every client records them, so a new host keeps the memory).
const seenWords=new Set();
function drawWords(n){let a=G.pool.filter(w=>!seenWords.has(w));if(a.length<n){seenWords.clear();a=[...G.pool]}
 const out=[];for(let k=Math.min(n,a.length);k>0;k--){const i=rint(a.length);out.push(a[i]);a[i]=a[a.length-1];a.pop()}return out}
function hTurn(){
 if(G.phase==="over")return;while(G.ps[G.turn].gone){G.turn++;if(G.turn>=G.ps.length){G.turn=0;G.round++}}
 if(G.round>G.rounds)return st({k:"over",sc:pub()});
 const d=G.ps[G.turn];G.ps.forEach(p=>{p.guessed=false;p.first=false;p.delta=0;p.parts=[]});G.phase="choose";G.drawerId=d.id;
 const ch=drawWords(G.pn);G.ch=ch;clearTimeout(G.pickTm);G.pickTm=setTimeout(()=>{if(G.phase==="choose"&&G.drawerId===d.id)hPick(pick(ch))},(G.pt+1)*1000);
 st({k:"choose",drawer:d.id,round:G.round,sc:pub()});st({k:"opts",to:d.id,ch});
 G.phase="choose";
}
function hPick(w){
 if(G.phase!=="choose")return;clearTimeout(G.pickTm);G.word=w;G.t0=Date.now();G.order=0;G.gains=[];G.hs=new Set();G.tc=0;
 const fx={};[...w].forEach((c,i)=>{if(!/[\p{L}\p{N}]/u.test(c))fx[i]=c});st({k:"draw",len:w.length,fx});send("st",{k:"word",to:G.drawerId,w});if(G.drawerId===ME)apply({k:"word",to:ME,w});
 G.phase="draw";clearInterval(G.tm);G.tm=setInterval(hTick,500);
}
function hTick(){
 if(G.phase!=="draw")return;const el=(Date.now()-G.t0)/1000;G.left=Math.max(0,G.total-el);
 if(++G.tc%2===0)st({k:"t",left:G.left});
 const f=el/G.total,n=f>.85?3:f>.7?2:f>.5?1:0;
 const cand=[...(G.word||"")].map((_,i)=>i).filter(i=>!G.hs.has(i)&&/[\p{L}\p{N}]/u.test(G.word[i]));if(cand.length&&G.hs.size<Math.min(n,Math.floor(G.word.length/2))){const i=pick(cand);G.hs.add(i);st({k:"hint",h:{[i]:G.word[i]}})}
 
 if(G.left<=0||(!G.test&&G.ps.filter(p=>p.id!==G.drawerId&&!p.gone).every(p=>p.guessed)))hEnd();
}
// Guesser: speed (max 400) + order (+100/+60/+30, then +10) + streak (+25 per turn, max +100) + no-hint bonus (+20).
// Drawer: average guess speed + 40 per correct guesser + 60 if everyone guessed. Nothing if nobody guessed.
function award(p){
 if(p.guessed)return;p.guessed=true;
 const first=G.order===0,speed=Math.round(400*Math.pow(G.left/G.total,.8)),order=[100,60,30][G.order]||10,streak=Math.min(100,p.streak*25),hf=G.hs.size===0?20:0;
 if(first){p.fs=(p.fs||0)+1;p.first=true}
 const fb=first&&p.fs>1?Math.min(200,(p.fs-1)*50):0;
 p.streak++;G.order++;p.parts=[["Speed",speed],["Order #"+G.order,order]];if(streak)p.parts.push(["Streak",streak]);if(fb)p.parts.push(["First-guess streak ×"+p.fs,fb]);if(hf)p.parts.push(["No hints",hf]);
 p.delta=p.parts.reduce((x,y)=>x+y[1],0);p.score+=p.delta;G.gains.push(speed);st({k:"ok",id:p.id,sc:pub(),ms:Date.now()-G.t0,fs:p.fs||0,first});
}
function hGuess(id,t){
 const p=P(id);if(!p||p.gone)return;
 if(G.test&&G.phase==="draw"&&id===G.drawerId&&t.trim().toLowerCase()===G.word){say("","Test mode: that is the word ✓","ok");return}
 if(G.phase!=="draw"||id===G.drawerId||p.guessed){const m={id,t,g:G.phase==="draw"?1:0};send("chat",m);showChat(m);return}
 const a=t.trim().toLowerCase();
 if(a===G.word)return award(p);
 if(G.word&&a.length>=3&&lev(a,G.word)===1){const m={to:[id,G.drawerId],who:id,t};send("close",m);showClose(m);return}
 const m={id,t,g:0};send("chat",m);showChat(m);
}
function hEnd(){
 if(G.phase!=="draw")return;clearInterval(G.tm);G.phase="end";
 let perfect=false;const d=P(G.drawerId),g=G.ps.filter(p=>p.id!==d.id&&!p.gone),n=g.filter(p=>p.guessed).length;
 g.forEach(p=>{if(!p.guessed)p.streak=0;if(!p.first)p.fs=0});
 if(n){const avg=G.gains.reduce((a,b)=>a+b,0)/n;d.parts=[["Avg guess speed",Math.round(avg)],[`Guessers ${n}/${g.length}`,n*40]];if(n===g.length&&g.length){d.parts.push(["Everyone guessed",60]);if(G.hs.size===0){perfect=true;d.parts.push(["Perfect artist",120])}}d.delta=d.parts.reduce((a,b)=>a+b[1],0);d.score+=d.delta}
 else d.parts=[["Nobody guessed",0]];
 st({k:"end",w:G.word||"",sc:pub(),perfect});G.auto=setTimeout(hNext,9000);
}
function hNext(){clearTimeout(G.auto);clearTimeout(G.pickTm);if(G.phase!=="end")return;G.turn++;if(G.turn>=G.ps.length){G.turn=0;G.round++}hTurn()}
function hStop(){if(!G||!G.isHost||G.phase==="over")return;clearInterval(G.tm);clearTimeout(G.auto);clearTimeout(G.pickTm);st({k:"over",sc:pub(),stopped:true})}
$("#skip").onclick=()=>{if(G&&G.isHost&&G.phase==="draw")hEnd()};
$("#stop").onclick=()=>{const b=$("#stop");if(b.dataset.arm){delete b.dataset.arm;hStop();return}b.dataset.arm=1;b.textContent="Sure? Click again";setTimeout(()=>{delete b.dataset.arm;b.textContent="Stop game"},3000)};
// ---------- chat input ----------
$("#f").onsubmit=e=>{e.preventDefault();const t=$("#gi").value.trim();$("#gi").value="";if(!t||!G)return;if(G.isHost||!R)hGuess(ME,t);else send("guess",{t})};
// ---------- lobby / room ----------
// The host is whoever joined the room first (earliest presence time). Everyone computes the same answer.
let MYT=Date.now();let bt=null,ready=false;
const OUT={rds:["rdsO",v=>v],dt:["dtO",v=>v+"s"],pn:["pnO",v=>v],pt:["ptO",v=>v+"s"]};
// --p (0–1) is the knob position; the value label sits on top of the knob.
function syncOut(){for(const id in OUT){const e=$("#"+id);$("#"+OUT[id][0]).textContent=OUT[id][1](e.value);e.parentNode.style.setProperty("--p",(e.value-e.min)/(e.max-e.min))}}
const readSettings=()=>[+$("#rds").value,+$("#dt").value,+$("#pn").value,+$("#pt").value,$("#co").checked?1:0,$("#tm").checked?1:0];
const isHostNow=()=>{const l=roster();return !!l[0].sameTab};
const parseWords=t=>[...new Set(String(t||"").split(/[\n\r,;\t]+/).map(w=>w.toLowerCase().replace(/[^\p{L}\p{N} \-]/gu,"").replace(/\s+/g," ").trim()).filter(w=>w&&w.length<=24))].slice(0,2000);
function buildPool(){const hp=roster()[0],cw=parseWords(hp.sameTab?$("#cw").value:hp.presence&&hp.presence.w);return $("#co").checked?cw:[...new Set([...WORDS,...cw])]}
function roster(){
 let l=R?R.peers().filter(p=>p.kind==="viewer"):[];
 if(!l.some(p=>p.sameTab))l=[{peer:ME,sameTab:true,presence:{n:$("#nm").value||"Player",t:MYT,c:AA.creator?1:0}},...l];
 return l.sort((a,b)=>((b.presence&&b.presence.c)?1:0)-((a.presence&&a.presence.c)?1:0)||((a.presence&&a.presence.t)||1e15)-((b.presence&&b.presence.t)||1e15)||(a.peer<b.peer?-1:1));
}
const hostPeer=()=>roster()[0].peer;
function renderLobby(){
 const l=roster(),me=l.find(p=>p.sameTab);if(me)ME=me.peer;
 const host=l[0],isH=!!host.sameTab;const live=l.some(p=>!p.sameTab&&p.presence&&p.presence.g);$("#joingame").hidden=!live||!!G;const hn=(host.presence&&host.presence.n)||"the host";
 $("#roster").replaceChildren(...l.map((p,i)=>{const c=h("span","chip"),pa=p.presence&&p.presence.a,a=h("i",null,pa?"":EM[i%8]);if(pa)a.append(avImg(pa));c.append(a,((p.presence&&p.presence.n)||"Player")+(i===0?" 👑":""));return c}));
 ["rds","dt","pn","pt"].forEach((id,i)=>{const e=$("#"+id);e.disabled=!isH;if(!isH&&host.presence&&host.presence.s)e.value=String(host.presence.s[i])});
 const cwe=$("#cw");cwe.disabled=$("#cwFile").disabled=!isH;if(!isH)cwe.value=(host.presence&&host.presence.w)||"";
 const tm=$("#tm");tm.disabled=!isH;if(!isH&&host.presence&&host.presence.s)tm.checked=!!host.presence.s[5];
 const co=$("#co");co.disabled=!isH;if(!isH&&host.presence&&host.presence.s)co.checked=!!host.presence.s[4];
 const test=tm.checked,why=!ready?"":live?"A game is already running in this room. Use “Join game in progress”.":(!R&&!test)?"Live rooms aren't available here. Turn on test mode to play solo, or open this page with friends.":(l.length<2&&!test)?"Waiting for at least one more player to join… (or turn on test mode)":!buildPool().length?"Custom-only is on, but nobody has added any custom words yet.":"";
 $("#why").textContent=why;
 $("#go").disabled=!ready||!isH||!!why||!!$("#go").dataset.busy;syncOut();
 $("#hostnote").textContent=isH?"You're the host. Only you can change settings and start the game.":`${hn} is the host. Only they can change settings and start.`;
}
function busy(on){clearTimeout(bt);if(on){bt=setTimeout(()=>busy(false),15000);$("#go").dataset.busy="1"}else delete $("#go").dataset.busy;
 $("#note").textContent=on?"A game is in progress. Join it (your points are kept if you were playing) or wait for the next one.":"Friends who join this room code appear here live.";renderLobby()}
function toLobby(){G=null;pushP();ops=[];redraw();overlay(null);$("#game").style.display="none";$("#lobby").style.display="";document.body.dataset.screen="lobby";busy(false)}
function pushP(){renderLobby();if(R)R.presence({n:(nameOk()?$("#nm").value.replace(/\s+/g," ").trim().slice(0,14):AA.gname()),t:MYT,c:AA.creator?1:0,a:AA.avatar()||"",u:(AA.user&&AA.user.id)||"",g:(G&&G.isHost&&G.phase!=="over")?1:0,s:readSettings(),w:isHostNow()?$("#cw").value.slice(0,20000):""}).catch(()=>{})}
let nmT=null;const nameOk=()=>$("#nm").value.replace(/\s+/g," ").trim().length>=2;
$("#nm").oninput=()=>{clearTimeout(nmT);nmT=setTimeout(()=>{if(!nameOk())return;AA.setGameName($("#nm").value);$("#acctNote").textContent=AA.name()&&AA.name()!==AA.gname()?"Your account name is "+AA.name()+".":"";pushP()},450)};
$("#nm").onblur=()=>{if(!nameOk())$("#nm").value=AA.gname();else{AA.setGameName($("#nm").value);$("#nm").value=AA.gname();pushP()}};
$("#nm").onkeydown=e=>{if(e.key==="Enter")$("#nm").blur()};["rds","dt","pn","pt","co","tm"].forEach(id=>$("#"+id).onchange=pushP);["rds","dt","pn","pt"].forEach(id=>$("#"+id).oninput=syncOut);// words from an uploaded or dropped file are added to whatever is already in the box
async function addWordFile(f){const box=$("#cw");if(!f||box.disabled)return;
 if(f.size>1e6||!/\.(csv|txt)$/i.test(f.name))return AA.toast("Choose a .csv or .txt file under 1 MB");
 const all=parseWords(box.value+"\n"+(await f.text()).replace(/^\uFEFF/,""));
 let text="",n=0;for(const w of all){const next=text?text+", "+w:w;if(next.length>20000)break;text=next;n++}
 box.value=text;pushP();AA.toast(n<all.length||all.length===2000?`Word list is full: kept ${n} words`:`${n} custom words ready`)}
$("#cwFile").onchange=e=>{addWordFile(e.target.files[0]);e.target.value=""};
$("#cw").ondragover=e=>e.preventDefault();$("#cw").ondrop=e=>{const f=e.dataTransfer.files[0];if(f){e.preventDefault();addWordFile(f)}};
{let wt;$("#cw").oninput=()=>{clearTimeout(wt);wt=setTimeout(pushP,400)}}
$("#go").onclick=()=>{
 if(hostPeer()!==ME)return;
 const l=roster(),ps=l.map((p,i)=>({id:p.peer,n:(p.sameTab?(nameOk()?$("#nm").value.replace(/\s+/g," ").trim():AA.gname()):p.presence&&p.presence.n)||"Player",e:EM[i%8],c:CO[i%8],img:(p.sameTab?AA.avatar():(p.presence&&p.presence.a))||"",u:(p.sameTab?(AA.user&&AA.user.id):(p.presence&&p.presence.u))||""}));
 const pool=buildPool();const test=$("#tm").checked;if((ps.length<2&&!test)||!pool.length)return;
 const m={k:"start",host:ME,ps,rounds:+$("#rds").value,total:+$("#dt").value,pn:+$("#pn").value,pt:+$("#pt").value,pool,test};send("st",m);apply(m);
};
const newCode=()=>{const L="ABCDEFGHJKMNPQRSTUVWXYZ";return Array.from({length:4},()=>L[rint(L.length)]).join("")};

// ---------- join / rejoin a game in progress (host side) ----------
// ---------- host takeover: if the host leaves, the next player who joined carries on ----------
const presentSet=()=>new Set(R?R.peers().map(p=>p.peer):[]);
function electHost(){
 if(!G||G.phase==="over"||!R)return;const pr=presentSet();if(pr.has(G.host))return;
 const old=P(G.host);if(old)old.gone=true;
 const nx=G.ps.find(p=>pr.has(p.id));if(nx&&nx.id===ME)takeOver();
}
function takeOver(){
 const pr=presentSet();G.ps.forEach(p=>{if(!pr.has(p.id))p.gone=true});
 G.isHost=true;G.host=ME;clearTimeout(G.pickTm);clearTimeout(G.auto);clearInterval(G.tm);clearInterval(G.wt);
 $("#stop").style.display="";$("#skip").style.display=G.test?"":"none";pushP();
 for(let i=0;i<6;i++)setTimeout(()=>{if(G&&G.isHost)send("st",{k:"host",host:ME})},i*1000);
 const msg=`${nameOf(ME)} is now the host.`;say("",msg,"sys");setTimeout(()=>{if(G&&G.isHost)send("st",{k:"ps",ps:G.ps,say:msg})},400);
 const ph=G.phase;
 if(ph==="choose"){const i=G.ps.findIndex(p=>p.id===G.drawerId);if(i>=0)G.turn=i;hTurn()}
 else if(ph==="draw")resumeDraw();
 else if(ph==="end")G.auto=setTimeout(hNext,5000);
 else if(ph==="wait")hTurn();
}
function resumeDraw(){
 const d=P(G.drawerId),gs=G.ps.filter(p=>p.guessed);
 G.t0=Date.now()-(G.total-G.left)*1000;G.order=gs.length;G.gains=gs.map(p=>{const s=(p.parts||[]).find(x=>x[0]==="Speed");return s?s[1]:0});
 G.hs=new Set(Object.keys(G.hint||{}).map(Number));G.tc=0;G.word=null;
 if(!d||d.gone){G.word="";G.phase="end";st({k:"end",w:"",sc:pub(),perfect:false});G.auto=setTimeout(hNext,5000);return}
 G.tm=setInterval(hTick,500);
 if(G.drawerId===ME){G.word=G.myWord;return}
 let tries=0;const ask=()=>{if(G.word||G.phase!=="draw"||++tries>12){clearInterval(G.wt);return}send("st",{k:"needword",to:G.drawerId})};
 G.wt=setInterval(ask,800);ask();
}
function hJoin(peer,d){
 if(!G||G.phase==="over")return;
 const pr=((R&&R.peers().find(x=>x.peer===peer))||{}).presence||{};
 const u=String(pr.u||d.u||"").slice(0,64),n=String(pr.n||d.n||"Player").slice(0,14),img=String(pr.a||d.a||"").slice(0,300);
 let p=u&&G.ps.find(x=>x.u===u);const back=!!p;
 if(p){p.id=peer;p.gone=false;p.n=n;if(img)p.img=img}
 else{const i=G.ps.length;p={id:peer,u,n,e:EM[i%8],c:CO[i%8],img,score:0,streak:0,fs:0,first:false,guessed:false,delta:0,parts:[],gone:false};G.ps.push(p)}
 st({k:"ps",ps:G.ps,say:`${n} ${back?"rejoined with "+p.score+" pts":"joined the game"}.`});
 send("st",{k:"sync",to:peer,ps:G.ps,rounds:G.rounds,total:G.total,pn:G.pn,pt:G.pt,test:G.test,pool:G.pool,host:ME,round:G.round,phase:G.phase,drawer:G.drawerId,len:G.len||0,fx:G.fx||{},hint:G.hint||{},left:G.left,endWord:G.phase==="end"?G.endWord:null});
 let chunk=[],size=0;const fl=()=>{if(chunk.length){send("st",{k:"sops",to:peer,ops:chunk});chunk=[];size=0}};
 ops.forEach(o=>{const c=o.t==="fill"?o:{...o,p:o.p.map(rd)},sz=JSON.stringify(c).length;if(size+sz>40000)fl();chunk.push(c);size+=sz});fl();
}
let jt=null;
$("#joingame").onclick=()=>{if(!R)return;send("join",{u:(AA.user&&AA.user.id)||"",n:$("#nm").value,a:AA.avatar()||""});AA.toast("Asking to join…");clearTimeout(jt);jt=setTimeout(()=>{if(!G)AA.toast("No response from the host. Try again.")},5000)};
$("#gcode").onclick=()=>$("#copycode").click();
// ---------- keep the whole game screen inside the window ----------
// Panel sizes the player dragged (saved per browser). pw/cw = side panel widths, cv = board width; null cv = fit the window.
let LAY={};try{LAY=JSON.parse(localStorage.getItem("aa-layout")||"{}")||{}}catch(e){}
const saveLay=()=>{try{localStorage.setItem("aa-layout",JSON.stringify(LAY))}catch(e){}};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function applyLay(){const g=$("#game");if(innerWidth<=900){g.style.removeProperty("--players-w");g.style.removeProperty("--chat-w");return}
 const room=g.clientWidth-24-360; // always leave the board at least 360px
 let pw=LAY.pw,cw=LAY.cw;if(pw&&cw&&pw+cw>room){const k=room/(pw+cw);pw=Math.round(pw*k);cw=Math.round(cw*k)}
 pw?g.style.setProperty("--players-w",clamp(pw,140,500)+"px"):g.style.removeProperty("--players-w");
 cw?g.style.setProperty("--chat-w",clamp(cw,200,700)+"px"):g.style.removeProperty("--chat-w")}
function drag(el,start,move,end,reset){
 el.addEventListener("pointerdown",e=>{if(e.button)return;e.preventDefault();el.setPointerCapture(e.pointerId);const s=start(e);el.classList.add("on");
  const mv=ev=>{move(s,ev);fitBoard()},up=()=>{el.removeEventListener("pointermove",mv);el.removeEventListener("pointerup",up);el.removeEventListener("pointercancel",up);el.classList.remove("on");saveLay();end&&end()};
  el.addEventListener("pointermove",mv);el.addEventListener("pointerup",up);el.addEventListener("pointercancel",up)});
 el.addEventListener("dblclick",()=>{reset();saveLay();fitBoard()});
 el.addEventListener("keydown",e=>{const k={ArrowLeft:-16,ArrowRight:16}[e.key];if(!k)return;e.preventDefault();const s=start(e);move(s,{clientX:s.x+k});saveLay();fitBoard()})}
drag($("#splL"),e=>({x:e.clientX||0,w:$("#players").offsetWidth}),(s,e)=>{LAY.pw=clamp(s.w+e.clientX-s.x,140,500);applyLay()},null,()=>{delete LAY.pw;applyLay()});
drag($("#splR"),e=>({x:e.clientX||0,w:$("#chat").offsetWidth}),(s,e)=>{LAY.cw=clamp(s.w-(e.clientX-s.x),200,700);applyLay()},null,()=>{delete LAY.cw;applyLay()});
drag($("#grip"),e=>({x:e.clientX||0,w:$("#wrap").offsetWidth}),(s,e)=>{LAY.cv=clamp(s.w+2*(e.clientX-s.x),320,4000)},null,()=>{delete LAY.cv});
function fitBoard(){
 const g=$("#game");if(!g||getComputedStyle(g).display==="none")return;
 const w=$("#wrap"),main=$("#main"),ch=$("#chat"),pl=$("#players");applyLay();
 if(innerWidth<=900){ // phones and portrait tablets: one column; in landscape the board is also limited by the window height
  const short=innerHeight<520,cw=short?clamp((innerHeight-main.getBoundingClientRect().top-scrollY-$("#bar").offsetHeight-24)*800/540,260,main.clientWidth):main.clientWidth;
  w.style.width=short?cw+"px":"";w.style.marginInline=short?"auto":"";ch.style.height="";pl.style.maxHeight="";pl.style.overflow="";return}
 const top=main.getBoundingClientRect().top+scrollY,used=$("#bar").offsetHeight+$("#tools").offsetHeight+24,avail=innerHeight-top-used-20;
 let cw=Math.min(main.clientWidth,Math.max(320,Math.floor((avail-6)*800/540)+6));if(LAY.cv)cw=Math.min(main.clientWidth,LAY.cv);
 w.style.width=cw+"px";w.style.marginInline="auto";
 const mh=main.offsetHeight,sh=Math.min(mh,Math.max(260,innerHeight-top-20));ch.style.height=sh+"px";pl.style.maxHeight=sh+"px";pl.style.overflow="auto";
}
addEventListener("resize",fitBoard);
if(window.ResizeObserver){const ro=new ResizeObserver(fitBoard);["#bar","#tools"].forEach(q=>ro.observe($(q)))}
function leaveRoom(){try{R&&R.leave&&R.leave()}catch(e){}R=null;G=null;ready=false;overlay(null);ops=[];redraw();$("#game").style.display="none";AA.show("home")}
async function enterRoom(code,creator){AA.creator=!!creator;
 try{R&&R.leave&&R.leave()}catch(e){}
 R=null;G=null;ready=false;AA.roomCode=code;$("#nm").value=AA.gname();$("#acctNote").textContent=AA.name()&&AA.name()!==AA.gname()?"Your account name is "+AA.name()+".":"";$("#roomcode").textContent=code||"solo";AA.show("lobby");renderLobby();
 try{R=code?await AA.room(code):null}catch(e){R=null;AA.toast("Couldn't join the room: "+(e.message||e))}
 ready=true;
 if(!R){$("#note").textContent=code?"Couldn't connect to the room.":"Offline practice: turn on test mode to start.";renderLobby();return}
 {const mo=Math.max(0,...R.peers().filter(p=>!p.sameTab).map(p=>(p.presence&&p.presence.t)||0));MYT=Math.max(Date.now(),mo+1)}
 bindRoom();pushP();renderLobby();
}
function bindRoom(){
 R.onPeers(ch=>{renderLobby();
  if(!G)return;
  electHost();
  if(G.isHost){
   ch.left.forEach(l=>{const p=P(l.peer);if(p){p.gone=true;renderPlayers();
    if(G.drawerId===p.id){if(G.phase==="draw")hEnd();else if(G.phase==="choose"){G.phase="end";hNext()}}}});
   ch.joined.forEach(l=>{const p=P(l.peer);if(p&&p.gone){p.gone=false;st({k:"ps",ps:G.ps,say:`${p.n} reconnected.`})}})}});
 R.on("st",m=>{if(m.sameTab)return;const d=m.data||{};const ok=d.k==="start"?(m.peer===d.host&&d.host===hostPeer()):d.k==="sync"?(m.peer===d.host&&d.to===ME):d.k==="host"?(!!G&&m.peer===d.host&&!!P(m.peer)&&m.peer!==ME&&(G.isHost||G.host===m.peer||!presentSet().has(G.host))):(!G||m.peer===G.host);if(ok)apply(d)});
 R.on("ops",m=>{if(m.sameTab||!G)return;const ok=m.peer===G.drawerId;if(ok&&m.data)remoteOp(m.data)});
 R.on("chat",m=>{if(!m.sameTab&&G&&m.peer===G.host)showChat(m.data)});
 R.on("close",m=>{if(!m.sameTab&&G&&m.peer===G.host)showClose(m.data)});
 R.on("join",m=>{if(!m.sameTab&&G&&G.isHost)hJoin(m.peer,m.data||{})});
 R.on("guess",m=>{if(!m.sameTab&&G&&G.isHost&&m.data&&typeof m.data.t==="string")hGuess(m.peer,m.data.t.slice(0,40))});
 R.on("pick",m=>{if(m.sameTab||!G||!G.isHost||m.peer!==G.drawerId||!m.data)return;if(m.data.resync){if(G.phase==="draw"&&!G.word&&typeof m.data.w==="string"&&m.data.w.length<=24){G.word=m.data.w;clearInterval(G.wt)}}else if(G.ch&&G.ch.includes(m.data.w))hPick(m.data.w)});
}
$("#mkroom").onclick=()=>enterRoom(newCode(),true);
$("#joinroom").onclick=()=>{const c=($("#rcode").value||"").toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,8);if(c.length<3)return AA.toast("Enter a room code first");enterRoom(c)};
$("#solo").onclick=()=>{$("#tm").checked=true;enterRoom(null)};
$("#leave").onclick=leaveRoom;
$("#copycode").onclick=()=>{const u=location.origin+location.pathname+"?room="+AA.roomCode;if(navigator.clipboard)navigator.clipboard.writeText(u).then(()=>AA.toast("Invite link copied")).catch(()=>AA.toast(u));else AA.toast(u)};
AA.autoJoin=()=>{const q=(new URLSearchParams(location.search).get("room")||"").toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,8);if(q.length>=3)enterRoom(q)};
