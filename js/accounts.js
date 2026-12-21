// Accounts (Supabase Auth), profile (display name, avatar, password), stats + achievements, site themes.
(function(){
 const A=window.AA=window.AA||{},$=s=>document.querySelector(s),cfg=window.AA_CONFIG||{};
 A.user=null;A.profile=null;A.stats=null;A.ach=new Set();
 A.isGuest=false;A.name=()=>A.profile&&A.profile.display_name; // account name
 const GK=()=>"aa-gn:"+(A.user?A.user.id:"");
 A.gname=()=>{let v=A.profile&&A.profile.game_name;if(!v){try{v=localStorage.getItem(GK())}catch(e){}}return v||A.name()||"Player"}; // in-game display name
 A.setGameName=v=>{v=String(v||"").replace(/\s+/g," ").trim().slice(0,14);if(v.length<2||!A.user)return false;
  if(A.profile)A.profile.game_name=v;try{localStorage.setItem(GK(),v)}catch(e){}
  if(A.sb)A.sb.from("profiles").update({game_name:v}).eq("id",A.user.id).then(()=>{},()=>{}); // ignored if the column doesn't exist yet
  return v};A.avatar=()=>A.profile&&A.profile.avatar_url;
 // ---------- toast queue ----------
 const q=[];let busyT=false;
 A.toast=m=>{q.push(m);if(!busyT)next()};
 function next(){const m=q.shift();if(!m){busyT=false;return}busyT=true;const t=$("#toast");t.textContent=m;t.classList.add("on");setTimeout(()=>{t.classList.remove("on");setTimeout(next,300)},3200)}
 // ---------- screens ----------
 A.show=s=>{document.body.dataset.screen=s;$("#auth").hidden=s!=="auth";$("#home").hidden=s!=="home";$("#lobby").style.display=s==="lobby"?"":"none";if(s!=="game")$("#game").style.display="none";$("#meBtn").hidden=s==="auth"};
 // ---------- achievements ----------
const TN=["Bronze","Silver","Gold","Platinum","Diamond"],TE=["🥉","🥈","🥇","💠","💎"];
 // Tiered achievements: each family has 5 levels. Levels are worked out from the cumulative stats, so they can never be lost.
 const FAM=[
  {k:"hunter",i:"🎯",u:"correct guesses",v:s=>s.correct_guesses,lv:[[1,"Rookie Hunter"],[10,"Tracker"],[50,"Hunter"],[150,"Master Hunter"],[500,"Legendary Hunter"]]},
  {k:"first",i:"🥇",u:"first-to-guess turns",v:s=>s.first_guesses,lv:[[1,"First Blood"],[10,"Early Bird"],[30,"Quick Eye"],[100,"Eagle Eye"],[300,"Sharpshooter"]]},
  {k:"streak",i:"🔥",u:"best first-guess streak",v:s=>s.best_first_streak,lv:[[2,"Warm-up"],[3,"Hot Streak"],[5,"On Fire"],[8,"Unstoppable"],[12,"Inferno"]]},
  {k:"speed",i:"⚡",u:"fastest guess",low:true,v:s=>s.fastest_guess_ms,lv:[[10000,"Quick Draw"],[6000,"Speedy"],[4000,"Speed Demon"],[2500,"Lightning"],[1500,"Flash"]]},
  {k:"artist",i:"🎨",u:"perfect rounds as artist",v:s=>s.perfect_rounds,lv:[[1,"Clear Hand"],[5,"Crowd Pleaser"],[15,"Perfect Artist"],[40,"Masterpiece"],[100,"Picasso"]]},
  {k:"sketchy",i:"✏️",u:"turns drawn",v:s=>s.turns_drawn,lv:[[5,"Doodler"],[25,"Sketchy Pro"],[75,"Illustrator"],[200,"Artisan"],[500,"Grand Master"]]},
  {k:"champion",i:"🏆",u:"games won",v:s=>s.games_won,lv:[[1,"Winner"],[5,"Champion"],[15,"Dominator"],[40,"Legend"],[100,"Hall of Famer"]]},
  {k:"regular",i:"🎲",u:"games played",v:s=>s.games_played,lv:[[3,"Newcomer"],[10,"Regular"],[40,"Veteran"],[100,"Devotee"],[250,"Lifer"]]},
  {k:"roller",i:"💰",u:"best game score",v:s=>s.best_game_score,lv:[[1000,"Big Spender"],[2000,"High Roller"],[3500,"Whale"],[5500,"Tycoon"],[8500,"Mogul"]]},
  {k:"points",i:"⭐",u:"total points",v:s=>s.total_score,lv:[[2000,"Point Collector"],[10000,"Scorer"],[30000,"Score Machine"],[100000,"Point Hoarder"],[300000,"Point Titan"]]}];
 const reach=(f,v,t)=>f.low?(v>0&&v<t):v>=t,level=(f,s)=>{const v=+f.v(s)||0;let n=0;f.lv.forEach(([t])=>{if(reach(f,v,t))n++});return n};
 const fmt=(f,v)=>f.low?(v>0?(v/1000).toFixed(1)+"s":"none yet"):String(v);
 const ZERO={games_played:0,games_won:0,correct_guesses:0,first_guesses:0,best_first_streak:0,perfect_rounds:0,fastest_guess_ms:0,best_game_score:0,turns_drawn:0,total_score:0};
 A.recordGame=async g=>{
  if(!A.user||!A.sb)return;const old=Object.assign({},ZERO,A.stats||{}),s=Object.assign({},old);
  s.games_played++;if(g.won)s.games_won++;s.correct_guesses+=g.correct;s.first_guesses+=g.first;
  s.best_first_streak=Math.max(s.best_first_streak,g.bestFirst);s.perfect_rounds+=g.perfect;
  if(g.fastest!=null&&(!s.fastest_guess_ms||g.fastest<s.fastest_guess_ms))s.fastest_guess_ms=g.fastest;
  s.best_game_score=Math.max(s.best_game_score,g.score);s.turns_drawn+=g.drawn;s.total_score+=g.score;s.user_id=A.user.id;A.stats=s;
  try{await A.sb.from("player_stats").upsert(s)}catch(e){}
  const keys=[];
  FAM.forEach(f=>{const a=level(f,old),b=level(f,s);for(let n=a+1;n<=b;n++){keys.push({user_id:A.user.id,key:f.k+":"+n});A.toast(f.i+" "+f.lv[n-1][1]+" ("+TN[n-1]+") unlocked!")}});
  if(keys.length){try{await A.sb.from("achievements").upsert(keys,{onConflict:"user_id,key",ignoreDuplicates:true})}catch(e){}}
  renderHome();
 };
 // ---------- render ----------
 const avatarInto=(el,url,fb)=>{el.replaceChildren();if(url){const i=document.createElement("img");i.src=url;i.alt="";i.referrerPolicy="no-referrer";el.append(i)}else el.textContent=fb||"🦉"};
 function renderHome(){
  if(!A.user)return;const s=A.stats||ZERO;
  avatarInto($("#homeAv"),A.avatar());$("#homeName").textContent=(A.name()||"Player")+(A.isGuest?" (guest)":"");
  $("#homeStats").textContent=`${s.games_played} games · ${s.games_won} wins · ${s.total_score} pts`;
  const me=$("#meImg");if(A.avatar())me.src=A.avatar();else me.removeAttribute("src");$("#meName").textContent=A.name()||"";
  $("#ach").replaceChildren(...FAM.map(f=>{const v=+f.v(s)||0,n=level(f,s),max=n===f.lv.length,d=document.createElement("div");
   d.className="achv"+(n?" t"+n:" lock");
   const top=document.createElement("div");top.className="at";const ic=document.createElement("span");ic.className="ic";ic.textContent=f.i;
   const b=document.createElement("b");b.textContent=n?f.lv[n-1][1]:f.lv[0][1];const tb=document.createElement("em");tb.textContent=n?TE[n-1]+" "+TN[n-1]:"Locked";top.append(ic,b,tb);
   const bar=document.createElement("div");bar.className="bar";const fill=document.createElement("i");
   const sm=document.createElement("small");
   if(max){fill.style.width="100%";sm.textContent="Max tier · "+fmt(f,v)+" "+(f.low?"":f.u)}
   else{const nt=f.lv[n][0],pt=n?f.lv[n-1][0]:(f.low?Math.max(nt*3,nt+10000):0);
    const pr=f.low?(v>0?Math.max(0,Math.min(1,(pt-v)/(pt-nt))):0):Math.max(0,Math.min(1,(v-pt)/(nt-pt)));
    fill.style.width=Math.round(pr*100)+"%";
    sm.textContent=f.low?`${f.u}: ${fmt(f,v)} · next: under ${(nt/1000).toFixed(1)}s`:`${v} / ${nt} ${f.u} → ${TN[n]}`}
   bar.append(fill);d.append(top,bar,sm);d.title=f.lv.map(([t,nm],i)=>TN[i]+": "+nm+" ("+(f.low?"under "+(t/1000).toFixed(1)+"s":t+" "+f.u)+")").join("\n");return d}));
 }
 // ---------- session ----------
 async function loadAccount(){
  const id=A.user.id,sb=A.sb;
  let {data:p}=await sb.from("profiles").select("*").eq("id",id).maybeSingle();
  if(!p){const dn=(A.user.user_metadata&&A.user.user_metadata.display_name)||"Player";await sb.from("profiles").insert({id,display_name:dn});p={id,display_name:dn}}
  A.profile=p;
  const {data:s}=await sb.from("player_stats").select("*").eq("user_id",id).maybeSingle();A.stats=s;
  const {data:ac}=await sb.from("achievements").select("key").eq("user_id",id);A.ach=new Set((ac||[]).map(r=>r.key));
  if(p.theme_css)A.setTheme(p.theme_css,false);
 }
 async function moveProgress(c){
  const id=A.user.id,keep={};["display_name","game_name","avatar_url","theme_css"].forEach(k=>{if(c.profile[k])keep[k]=c.profile[k]});
  const r=await A.sb.from("profiles").update(keep).eq("id",id);if(r.error)throw r.error;
  if(c.stats){const s=await A.sb.from("player_stats").upsert(Object.assign({},c.stats,{user_id:id}));if(s.error)throw s.error}
 }
 let loadedFor=null;
 async function onSession(ev,session){
  if(ev==="TOKEN_REFRESHED")return;
  if(!session){A.user=null;A.profile=null;loadedFor=null;A.show("auth");return}
  if(loadedFor===session.user.id&&ev!=="USER_UPDATED")return;
  loadedFor=session.user.id;A.user=session.user;A.isGuest=!!session.user.is_anonymous;
  try{await loadAccount();if(carry&&carry.from!==A.user.id){const c=carry;carry=null;await moveProgress(c);await loadAccount()}}catch(e){A.toast("Couldn't load your profile: "+(e.message||e))}
  renderHome();A.show("home");if(A.autoJoin)A.autoJoin();
 }
 // ---------- auth form ----------
 // Supabase password accounts are keyed by email, so a username becomes a placeholder address nobody sees.
 // Needs "Confirm email" OFF (no mail can be delivered to it).
 const DOMAIN=cfg.LOGIN_DOMAIN||"players.artattack.invalid";
 const userOk=u=>/^(?=.{2,14}$)[a-z0-9_-]+(\.[a-z0-9_-]+)*$/i.test(u),toEmail=u=>u.toLowerCase()+"@"+DOMAIN;
 const USER_RULE="Usernames are 2–14 letters, numbers, _ - or single dots (no spaces).";
 const authMsg=m=>/already registered|already been registered/i.test(m)?"That username is taken.":/invalid login/i.test(m)?"Wrong username or password.":/email/i.test(m)?"Sign-up was refused: turn off “Confirm email” in Supabase. ("+m+")":m;
 let carry=null; // a guest's progress, moved to the new account when they upgrade
 let mode="login";const netMsg=()=>`Can't reach Supabase (${cfg.SUPABASE_URL}). Check the Project URL in config.js, that the project isn't paused in the Supabase dashboard, and that no ad/tracker blocker, VPN or firewall is blocking supabase.co.`;
 const err=m=>{$("#authErr").textContent=/NetworkError|Failed to fetch|Load failed|fetch resource/i.test(m||"")?netMsg():(m||"")};
 function setMode(m){mode=m;$("#tabLogin").classList.toggle("on",m==="login");$("#tabSignup").classList.toggle("on",m==="signup");$("#authGo").textContent=m==="login"?"Log in":"Create account";err("")}
 $("#tabLogin").onclick=()=>setMode("login");$("#tabSignup").onclick=()=>setMode("signup");
 $("#authGo").onclick=async()=>{
  err("");const u=$("#authUser").value.trim(),pw=$("#authPw").value;
  if(!u||!pw)return err("Enter your username and password.");
  // older accounts were made with an email address: typing it here still logs them in
  if(mode==="login"){const {error}=await A.sb.auth.signInWithPassword({email:u.includes("@")?u:toEmail(u),password:pw});if(error)err(authMsg(error.message))}
  else{if(!userOk(u))return err(USER_RULE);if(pw.length<6)return err("Password must be at least 6 characters.");
   const {data,error}=await A.sb.auth.signUp({email:toEmail(u),password:pw,options:{data:{display_name:u}}});
   if(error)return err(authMsg(error.message));if(!data.session)err("Account not activated: turn off “Confirm email” in Supabase, then pick another username.")}
 };
 $("#guestGo").onclick=async()=>{
  err("");let name=$("#guestName").value.trim();if(!name)name="Guest"+(100+Math.random()*900|0);
  if(name.length<2||name.length>14)return err("Guest name must be 2–14 characters.");
  const {error}=await A.sb.auth.signInAnonymously({options:{data:{display_name:name}}});
  if(error)err(/anonymous/i.test(error.message)?"Guest play isn't enabled yet: turn on Anonymous sign-ins in Supabase (Authentication settings).":error.message);
 };
 $("#authPw").onkeydown=e=>{if(e.key==="Enter")$("#authGo").click()};
 // ---------- profile modal ----------
 let newAvatar=null;const msg=m=>{$("#pfMsg").textContent=m||""};
 $("#meBtn").onclick=$("#editProfile").onclick=()=>{if(!A.user)return;newAvatar=null;msg("");$("#pfName").value=A.name()||"";$("#pfPw").value="";$("#pfFile").value="";$("#pfUserL").hidden=!A.isGuest;$("#pfUser").value="";{const e=A.user.email||"";$("#pfLogin").textContent=A.isGuest||!e?"":"You log in as: "+(e.endsWith("@"+DOMAIN)?e.split("@")[0]:e)}$("#pfPw").placeholder=A.isGuest?"Choose a password to keep this account":"";avatarInto($("#pfAv"),A.avatar());$("#profileModal").hidden=false};
 $("#pfClose").onclick=()=>{$("#profileModal").hidden=true};
 $("#pfFile").onchange=async e=>{
  const f=e.target.files[0];if(!f)return;if(!f.type.startsWith("image/"))return msg("Please choose an image file.");
  const bmp=await createImageBitmap(f),c=document.createElement("canvas");c.width=c.height=160;const x=c.getContext("2d"),m=Math.min(bmp.width,bmp.height);
  x.drawImage(bmp,(bmp.width-m)/2,(bmp.height-m)/2,m,m,0,0,160,160);
  newAvatar=await new Promise(r=>c.toBlob(r,"image/png"));avatarInto($("#pfAv"),URL.createObjectURL(newAvatar));msg("");
 };
 $("#pfSave").onclick=async()=>{
  const name=$("#pfName").value.trim(),pw=$("#pfPw").value;msg("");
  if(name.length<2||name.length>14)return msg("Account name must be 2–14 characters.");
  if(pw&&pw.length<6)return msg("Password must be at least 6 characters.");
  const patch={display_name:name};
  try{
   if(newAvatar){const path=A.user.id+"/avatar.png",up=await A.sb.storage.from("avatars").upload(path,newAvatar,{upsert:true,contentType:"image/png"});if(up.error)throw up.error;
    patch.avatar_url=A.sb.storage.from("avatars").getPublicUrl(path).data.publicUrl+"?v="+Date.now()}
   const {error}=await A.sb.from("profiles").update(patch).eq("id",A.user.id);if(error)throw error;
   const u=$("#pfUser").value.trim();
   if(A.isGuest&&(u||pw)){
    if(!u||!pw)throw new Error("To keep this account, add both a username and a password.");if(!userOk(u))throw new Error(USER_RULE);
    const old=await A.sb.from("player_stats").select("*").eq("user_id",A.user.id).maybeSingle();if(old.error)throw old.error;
    carry={from:A.user.id,profile:Object.assign({},A.profile,patch),stats:old.data&&Object.assign({},old.data)};
    const r=await A.sb.auth.signUp({email:toEmail(u),password:pw,options:{data:{display_name:name}}});
    if(r.error||!r.data.session){carry=null;throw new Error(r.error?authMsg(r.error.message):"Turn off “Confirm email” in Supabase to create accounts.")}
    $("#profileModal").hidden=true;A.toast("Account saved. Log in as "+u.toLowerCase()+" from now on.");return;
   }
   else if(pw){const r=await A.sb.auth.updateUser({password:pw});if(r.error)throw r.error}
   Object.assign(A.profile,patch);renderHome();$("#profileModal").hidden=true;A.toast("Profile saved");
  }catch(e){msg(e.message||String(e))}
 };
 $("#signout").onclick=async()=>{const b=$("#signout");
  if(A.isGuest&&!b.dataset.arm){b.dataset.arm=1;b.textContent="Guests lose this account. Click again";setTimeout(()=>{delete b.dataset.arm;b.textContent="Sign out"},4000);return}
  delete b.dataset.arm;b.textContent="Sign out";$("#profileModal").hidden=true;await A.sb.auth.signOut()};
 // ---------- themes ----------
 const TK="aa-style";
 // Each url/@import target is read as a whole (quoted or not): Google Fonts URLs contain ";" and data: URLs can contain ")".
 const STR=`"((?:\\\\.|[^"\\\\])*)"|'((?:\\\\.|[^'\\\\])*)'`;
 const IMPORT=new RegExp(`@import\\s+(?:url\\(\\s*)?(?:${STR}|([^\\s;)'"]+))[^;"']*;`,"gi"),URLF=new RegExp(`url\\(\\s*(?:${STR}|([^)'"]*?))\\s*\\)`,"gi");
 const okFont=u=>/^https:\/\/fonts\.(googleapis|gstatic)\.com\//i.test(u),okUrl=u=>/^data:(image|font)\//i.test(u)||okFont(u);
 A.sanitizeCss=t=>String(t||"").slice(0,500000).replace(/<\/?style[^>]*>/gi,"")
  .replace(IMPORT,(m,a,b,c)=>okFont(a||b||c||"")?m:"")
  .replace(URLF,(m,a,b,c)=>okUrl(a||b||c||"")?m:"none")
  .replace(/expression\s*\(|behavior\s*:|-moz-binding|javascript:/gi,"");
 const tname=c=>{const m=/\/\*\s*theme:\s*([^*\n]+)/i.exec(c);return m?m[1].trim():"Custom theme"};
 A.setTheme=(css,save=true)=>{
  const c=A.sanitizeCss(css);$("#user-theme").textContent=c;
  if(save){try{c?localStorage.setItem(TK,c):localStorage.removeItem(TK)}catch(e){}
   if(A.user&&A.sb&&A.profile){const put=v=>A.sb.from("profiles").update({theme_css:v}).eq("id",A.user.id);
    // if the database refuses it, clear the old saved theme so it can't override this one at next login
    put(c||null).then(r=>{if(r.error)put(null).then(()=>{})})}}
  return c;
 };
 const TPL=`/* theme: My Theme */
/* Every setting, at its default. Change what you like and delete the rest. Any CSS rule also works: see THEMING.md. */
:root{
/* colours */--bg:#eadfb4;--paper:#fff;--bk:#111;--on:#111;--hl:#ffe66d;--ovl:#eadfb4f2;--dis:#eee;--priv:#e5e7eb;--err:#b3261e;
--pk:#ff6bb5;--mt:#5eead4;--bl:#6ea8ff;--or:#ff9f43;--lv:#c4b5fd;--lm:#b6f23a;--rd:#ff5252;--tile:none;
/* shape */--bw:3px;--bw-s:calc(var(--bw)*2/3);--bs:solid;--bc:var(--bk);
--rad:12px;--rad-s:10px;--rad-xs:calc(var(--rad-s)*.8);--rad-thumb:calc(var(--rad-s)*.7);--rad-xxs:calc(var(--rad-s)*.6);--rad-pill:99px;--rad-round:50%;
/* shadow */--sh-x:1px;--sh-y:1px;--sh-blur:0px;--sh-c:var(--bk);--tilt:1;
--sh-board:calc(7*var(--sh-x)) calc(7*var(--sh-y)) var(--sh-blur) var(--sh-c);--sh-lg:calc(6*var(--sh-x)) calc(6*var(--sh-y)) var(--sh-blur) var(--sh-c);--sh:calc(5*var(--sh-x)) calc(5*var(--sh-y)) var(--sh-blur) var(--sh-c);--sh-s:calc(4*var(--sh-x)) calc(4*var(--sh-y)) var(--sh-blur) var(--sh-c);--sh-xs:calc(3*var(--sh-x)) calc(3*var(--sh-y)) var(--sh-blur) var(--sh-c);--sh-xxs:calc(2*var(--sh-x)) calc(2*var(--sh-y)) var(--sh-blur) var(--sh-c);
/* type */--font-body:'Patrick Hand','Comic Sans MS',cursive,system-ui,sans-serif;--font-display:'Caveat Brush','Patrick Hand',cursive,system-ui,sans-serif;--font-logo:'Bricolage Grotesque',system-ui,sans-serif;--text-scale:1;--lh:1.3;--fw:400;--fw-strong:700;--fw-logo:800;
/* background */--tile-size:120px 120px;--tile-pos:0 0;--tile-repeat:repeat;--tile-attach:scroll;
/* surfaces */--panel-bg:var(--paper);--input-bg:var(--paper);--tool-bg:var(--paper);--tool-on-bg:var(--lv);--btn-bg:var(--pk);--btn-ok-bg:var(--mt);--btn-alt-bg:var(--bl);--logo-bg:var(--pk);--word-bg:var(--mt);--chip-bg:var(--lm);--bar-bg:var(--or);--chat-bg:var(--lv);--board-border:var(--bc);--thumb-bg:#fff;
/* player colours */--p1:#ffe66d;--p2:#ff6bb5;--p3:#5eead4;--p4:#6ea8ff;--p5:#ff9f43;--p6:#c4b5fd;--p7:#b6f23a;--p8:#ff8a8a;
/* layout */--page-w:980px;--col-gap:22px;--game-w:1760px;--players-w:210px;--chat-w:300px}
:root[data-theme=dark]{--bg:#1b1a22;--paper:#2b2a35;--bk:#efece2;--ovl:#1b1a22f2;--dis:#3a3946;--priv:#3a3946;--err:#ff8a80}
`;
 $("#styleBtn").onclick=()=>{$("#stMsg").textContent="";$("#styleModal").hidden=false};
 $("#stClose").onclick=()=>{$("#styleModal").hidden=true};
 $("#stReset").onclick=()=>{A.setTheme("");$("#stMsg").textContent="Back to the default Neo-brutalism style."};
 $("#stTpl").onclick=()=>{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([TPL],{type:"text/css"}));a.download="my-theme.css";a.click()};
 $("#stFile").onchange=async e=>{
  const f=e.target.files[0];if(!f)return;const t=await f.text();e.target.value=""; // lets the same file be picked again after editing
  if(!/[{]/.test(t))return $("#stMsg").textContent="That doesn't look like a CSS file.";
  A.setTheme(t);const n=$("#user-theme").sheet.cssRules.length;
  $("#stMsg").textContent=n?`Applied: ${tname(t)} (${Math.round(t.length/1024)} KB)`:"No usable CSS rules in that file, so nothing changed.";
 };
 // ---------- boot ----------
 try{const t=localStorage.getItem(TK);if(t)A.setTheme(t,false)}catch(e){}
 if(!cfg.SUPABASE_URL||/YOUR-PROJECT/.test(cfg.SUPABASE_URL)){
  A.show("auth");$("#authGo").disabled=true;err("Supabase isn't configured yet: copy config.example.js to config.js and fill it in (see README.md).");return;
 }
 try{cfg.SUPABASE_URL=new URL(String(cfg.SUPABASE_URL).trim()).origin}catch(e){} // drop any stray path like /rest/v1/ or a trailing slash
 A.sb=supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY,{realtime:{params:{eventsPerSecond:30}}});
 A.show("auth");
 (async()=>{ // startup check: is the configured project reachable?
  const u=String(cfg.SUPABASE_URL).replace(/\/+$/,"");
  if(!/^https:\/\/[a-z0-9-]+\.supabase\.(co|in)$/i.test(u)){err(`The Supabase URL in config.js looks wrong (${u}). It should look like https://abcdxyz.supabase.co (Project Settings > API > Project URL).`);return}
  try{const r=await fetch(u+"/auth/v1/health",{headers:{apikey:cfg.SUPABASE_ANON_KEY}});if(r.status===401||r.status===403)err("Supabase rejected the anon key in config.js. Copy the anon public key again (Project Settings > API).")}
  catch(e){err("NetworkError")}
 })();
 A.sb.auth.onAuthStateChange((ev,s)=>{setTimeout(()=>onSession(ev,s),0)});
})();
