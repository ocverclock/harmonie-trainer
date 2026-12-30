// « Demander au prof » : choisir une question, vérifier le texte, le copier vers Claude. Rien n'est envoyé tout seul.
import {QUESTIONS,buildMessage,createJournal} from "./prof-text.js";
import {homeData} from "./home-data.js";
import {PROGRESSIONS} from "./progressions.js?v=2";
const STORE="harmonie-prof-v1",SAME_TALK=3*36e5; // au-delà de trois heures, on repart d'un message complet
const el=(tag,text="",props={},...children)=>{const e=Object.assign(document.createElement(tag),{textContent:text,...props});e.append(...children);return e};
const read=()=>{try{return JSON.parse(localStorage.getItem(STORE)||"{}")||{}}catch{return {}}};
function progressLines(){
 try{
  const data=homeData({getItem:k=>localStorage.getItem(k),setItem(){}}),weak=data.review?.weak||[];
  return [...data.steps.filter(s=>s.id!=="grids"&&(s.started||s.done)).map(s=>s.title+" : "+s.done+" "+(s.unit==="tonalités"?(s.done>1?"tonalités acquises":"tonalité acquise"):(s.done>1?"réussies":"réussie"))+" sur "+s.total+(s.started>s.done?", "+(s.started-s.done)+" en cours":"")),
   ...(weak.length?["Tonalités à revoir : "+weak.join(", ")]:[])];
 }catch{return []}
}
// context() → {title, about, entries?, span?} : entries remplace le journal (jeu libre).
export function createProf({button,context,onOpen=()=>{}}){
 const journal=createJournal(),box=el("dialog","",{id:"profBox"});box.setAttribute("aria-labelledby","profTitle");
 let view=null,question="better",timer=0;
 const text=el("textarea","",{id:"profText",readOnly:true,rows:9}),own=el("input","",{id:"profOwn",type:"text",maxLength:300,placeholder:"Ou écris ta question",oninput:()=>paint()}),follow=el("input","",{id:"profFollow",type:"checkbox",onchange:()=>paint()});
 own.setAttribute("aria-label","Ta question");text.setAttribute("aria-label","Texte à copier");
 const summary=el("p","",{id:"profPlayed"}),choices=el("div","",{id:"profQuestions"}),status=el("p","",{id:"profStatus",role:"status"}),details=el("details","",{},el("summary","Voir le texte"),text);
 const copy=el("button","Copier ma réponse",{type:"button",id:"profCopy",className:"main",onclick:doCopy}),share=el("button","Partager…",{type:"button",id:"profShare",onclick:doShare,hidden:!navigator.share});
 const open=el("a","Ouvrir Claude ↗",{id:"profOpen",href:"https://claude.ai/",target:"_blank",rel:"noopener noreferrer",hidden:true});
 box.append(el("h2","Demander au prof",{id:"profTitle"}),el("p","Copie ce que tu viens de jouer, puis colle-le dans une conversation avec Claude."),summary,choices,own,el("label","",{},follow,"Suite de la même conversation"),details,
  el("div","",{className:"line"},copy,share,el("button","Fermer",{type:"button",id:"profClose",onclick:()=>box.close()})),status,open);
 document.body.append(box);
 function paint(){
  choices.replaceChildren(...QUESTIONS.map(([id,title])=>{const b=el("button",title,{type:"button",onclick(){question=id;own.value="";paint()}});b.dataset.question=id;b.setAttribute("aria-pressed",!own.value.trim()&&question===id);return b}));
  text.value=buildMessage({...view,question,own:own.value,follow:follow.checked});status.textContent="";open.hidden=true;copy.textContent="Copier ma réponse";clearTimeout(timer);
 }
 function sent(message){journal.sent();try{localStorage.setItem(STORE,JSON.stringify({at:Date.now()}))}catch{}status.textContent=message;open.hidden=false}
 async function doCopy(){
  let ok=false;try{await navigator.clipboard.writeText(text.value);ok=true}catch{details.open=true;text.focus();text.select();try{ok=document.execCommand("copy")}catch{}}
  if(!ok){status.textContent="La tablette refuse la copie. Le texte est sélectionné : maintiens le doigt dessus, puis « Copier ».";return}
  copy.textContent="Copié ✓";timer=setTimeout(()=>copy.textContent="Copier ma réponse",2500);sent("Copié. Colle-le dans ta conversation avec Claude, puis reviens jouer.");
 }
 async function doShare(){
  try{await navigator.share({text:text.value});sent("Partagé. Reviens jouer quand tu as la réponse.")}catch(e){if(e.name!=="AbortError")status.textContent="Le partage n’a pas marché. Utilise « Copier ma réponse »."}
 }
 function show(){
  onOpen();const ctx=context(),entries=ctx.entries||journal.fresh(),span=Math.min(24,Math.max(12,ctx.span||0)),shown=entries.slice(-span);
  view={context:ctx,entries,span,progress:progressLines(),topics:PROGRESSIONS.map(p=>p.title)};
  question=entries.length?"better":"why";own.value="";follow.checked=Date.now()-(Number(read().at)||0)<SAME_TALK;details.open=false;
  summary.replaceChildren(...(shown.length?[(entries.length>shown.length?"Tes "+shown.length+" derniers accords, sur "+entries.length+" : ":"Tes accords : "),...shown.map(e=>{const s=el("span",e.symbol+(e.ok===false?" ×":""));if(e.ok===false)s.className="bad";return s})]:["Tu n’as rien joué de nouveau : le prof recevra seulement ce que tu travailles."]));
  paint();box.showModal();box.scrollTop=0;
 }
 button.onclick=show;
 return {add:e=>journal.add(e),closed(){if(!box.open)return false;box.close();return true}};
}
