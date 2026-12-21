let MY={correct:0,first:0,bestFirst:0,fastest:null,perfect:0,drawn:0};

const $=s=>document.querySelector(s);
(()=>{const r=document.documentElement,b=document.querySelector("#theme");let t=null;try{t=localStorage.getItem("aa-theme")}catch(e){}
if(t!=="dark")t="light";
const set=(x,save)=>{r.dataset.theme=x;b.textContent=x==="dark"?"☀️ Light mode":"🌙 Dark mode";if(save)try{localStorage.setItem("aa-theme",x)}catch(e){}};
set(t);b.onclick=()=>set(r.dataset.theme==="dark"?"light":"dark",1)})();
const h=(t,c,x,css)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;if(css)e.style.cssText=css;return e};
const WORDS=(window.AA_WORDS&&window.AA_WORDS.length>50)?window.AA_WORDS:"apple,bicycle,volcano,penguin,guitar,rainbow,castle,pizza,rocket,octopus,lighthouse,umbrella,snowman,dragon,camera,cactus,robot,bridge,pyramid,butterfly,telescope,sandwich,tornado,mermaid,skateboard,jellyfish,windmill,scarecrow,teapot,hammock,anchor,balloon,campfire,dinosaur,elephant,fireworks,giraffe,helicopter,igloo,kangaroo,ladder,mountain,notebook,owl,parachute,quilt,sailboat,treasure,unicorn,vampire,waterfall,zebra,popcorn,spider,toothbrush,submarine,crown,pirate,cupcake,compass".split(",");