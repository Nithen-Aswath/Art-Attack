// Realtime room adapter: exposes the small API the game expects (emit/on/presence/peers/onPeers/leave)
// on top of a Supabase Realtime channel (broadcast + presence). One channel per room code.
(function(){
 const A=window.AA=window.AA||{};
 const TOPICS=["st","guess","pick","ops","chat","close","join"];
 A.room=function(code){
  return new Promise((resolve,reject)=>{
   if(!A.sb)return reject(new Error("Supabase is not configured"));
   const me=((A.user&&A.user.id)||"guest")+":"+Math.random().toString(36).slice(2,8);
   const ch=A.sb.channel("art-attack:"+code,{config:{broadcast:{self:false},presence:{key:me,enabled:true}}}); // enabled: hosted Realtime sends the member list only when asked (this library version never asks)
   let syncRes;const syncP=new Promise(x=>{syncRes=x});const handlers={},peerCbs=[];let mine={},prev=[],done=false;
   const snap=()=>{const st=ch.presenceState(),out=[];
    for(const k in st){const m=st[k][st[k].length-1]||{};const pr=Object.assign({},m);delete pr.presence_ref;
     out.push({peer:k,kind:"viewer",sameTab:k===me,presence:pr,updatedAt:Date.now()})}return out};
   const emitPeers=()=>{syncRes();const now=snap(),pk=new Map(prev.map(p=>[p.peer,p])),nk=new Map(now.map(p=>[p.peer,p]));
    const joined=now.filter(p=>!pk.has(p.peer)),left=prev.filter(p=>!nk.has(p.peer));
    const updated=now.filter(p=>pk.has(p.peer)&&JSON.stringify(pk.get(p.peer).presence)!==JSON.stringify(p.presence));
    prev=now;peerCbs.forEach(f=>f({peers:now,joined,left,updated}))};
   ch.on("presence",{event:"sync"},emitPeers);
   TOPICS.forEach(t=>ch.on("broadcast",{event:t},({payload})=>{
    if(!payload||payload.p===me)return;
    (handlers[t]||[]).forEach(f=>f({data:payload.d,peer:payload.p,sameTab:false,topic:t}))}));
   const R={
    emit:(t,d)=>Promise.resolve(ch.send({type:"broadcast",event:t,payload:{p:me,d}})),
    on:(t,f)=>{(handlers[t]=handlers[t]||[]).push(f);return()=>{handlers[t]=handlers[t].filter(x=>x!==f)}},
    presence:patch=>{mine=Object.assign({},mine,patch);return Promise.resolve(ch.track(mine))},
    peers:()=>snap(),
    onPeers:f=>{peerCbs.push(f)},
    leave:()=>{try{A.sb.removeChannel(ch)}catch(e){}}
   };
   ch.subscribe(async status=>{
    if(status==="SUBSCRIBED"&&!done){done=true;try{await ch.track(mine)}catch(e){}await Promise.race([syncP,new Promise(x=>setTimeout(x,2000))]);resolve(R)}
    else if((status==="CHANNEL_ERROR"||status==="TIMED_OUT")&&!done){done=true;reject(new Error(status))}
   });
  });
 };
})();
