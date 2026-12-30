// Calage du retard, commun à tous les écrans en rythme : 4 clics de décompte, 8 clics joués.
import {countInTimeline} from "./backing.js?v=3";
import {measureOffset} from "./timing.js?v=2";
export function createCalibration({session,player,store,sink,output,onChange}){
 const box=document.createElement("dialog"),$=id=>box.querySelector("#"+id);let cal=null;
 box.id="calibration";box.setAttribute("aria-labelledby","calTitle");
 box.innerHTML='<h2 id="calTitle">Caler le retard</h2><p>Tu vas entendre 4 clics de décompte, puis 8 clics. <b>Joue une seule note, n’importe laquelle, sur chacun de ces 8 clics</b>, avec ce que tu entends.</p>'+
  '<div id="calDots" aria-hidden="true"></div><p id="calResult" role="status"></p><div class="line"><button id="calStart" type="button" class="main">Lancer les clics</button><button id="calClose" type="button">Fermer</button></div>';
 document.body.append(box);
 const dots=()=>{$("calDots").innerHTML=Array.from({length:12},(_,i)=>"<i"+(i<4?' style="opacity:.5"':"")+"></i>").join("")};
 async function start(){
  const line=countInTimeline(80);cal={hits:[],line,start:Infinity};dots();$("calStart").disabled=true;$("calResult").textContent="Écoute les 4 premiers clics…";
  try{
   cal.start=await player.play(sink(),line,{tail:700,onEnd:end,onTick(now){
    const n=Math.floor(now/line.beat);$("calDots").children[n]?.classList.add("on");if(n===4&&cal&&!cal.hits.length)$("calResult").textContent="À toi : une note par clic."}});
  }catch{player.stop();$("calResult").textContent="Cette sortie ne répond pas.";$("calStart").disabled=false}
 }
 function end(){
  if(!cal?.line)return;
  const r=measureOffset(cal.line.clicks,cal.hits,cal.line.beat);cal.line=null;
  $("calStart").disabled=false;$("calStart").textContent="Refaire";
  if(!r.ok){$("calResult").textContent="Seulement "+r.count+" notes reconnues sur 8. Refais un essai, une note par clic.";return}
  const word={steady:"très régulier",fair:"assez régulier",unstable:"irrégulier"}[r.quality];
  $("calResult").textContent="Retard : "+r.offset+" ms, "+word+" (± "+r.spread+" ms)."+(r.quality==="unstable"?" Refais un essai : s’il reste irrégulier, change de sortie.":" C’est enregistré.");
  if(r.quality!=="unstable")store.set("timing",{[output()]:{offset:r.offset,spread:r.spread}});
  onChange();
 }
 // L'événement « close » arrive en différé : ne rien arrêter si le jeu a déjà repris.
 function close(){if(!cal)return;cal=null;player.stop();onChange()}
 $("calStart").onclick=start;$("calClose").onclick=()=>{box.close();close()};box.addEventListener("close",close);
 return {
  get active(){return !!cal},
  hit(time){if(cal?.line)cal.hits.push(time-cal.start)},
  open(){cal={hits:[],line:null,start:Infinity};const on=session.link==="connected";$("calResult").textContent=on?"":"Connecte d’abord le piano.";$("calStart").disabled=!on;$("calStart").textContent="Lancer les clics";dots();box.showModal()}
 };
}
