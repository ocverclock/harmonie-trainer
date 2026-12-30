// Panneau « pédale de gauche » commun aux écrans jouables au piano.
import {linkText} from "./midi-session.js?v=2";
const HTML='<h2>Pédale de gauche = valider</h2>'+
 '<svg class="pedals" viewBox="0 0 300 150" role="img" aria-label="Les trois pédales du piano, celle de gauche est mise en avant">'+
 '<rect width="300" height="44" rx="6" fill="#0a272d"/>'+
 '<g class="pedalLeft"><path d="M46 34h28l8 78q0 18-22 18t-22-18z" fill="#f2c14e"/><path d="M46 34h10l-4 92q-14-3-14-14z" fill="#ffe19a"/></g>'+
 '<g opacity=".45"><path d="M136 34h28l8 78q0 18-22 18t-22-18z" fill="#b9a77a"/><path d="M226 34h28l8 78q0 18-22 18t-22-18z" fill="#b9a77a"/></g></svg>'+
 '<p class="now" role="status"></p><button type="button" class="pedalAction"></button><button type="button" class="pedalConnect"></button><p class="pedalState"></p><button type="button" class="pedalLearn"></button>';

export function createPedalPanel(host,session,{onAction,showConnect=true,offlineHint=""}){
 host.classList.add("pedal-panel");host.setAttribute("aria-label","Pédale de validation");host.innerHTML=HTML;
 const $=name=>host.querySelector("."+name);
 $("pedalAction").onclick=onAction;$("pedalConnect").onclick=()=>session.connect();$("pedalLearn").onclick=()=>session.toggleLearn();
 return {show({now,action,disabled=false,warn=false}){
  const on=session.link==="connected",text=session.learning?"Appuie sur la pédale à utiliser…":now;
  host.dataset.pedal=session.pedalDown?"down":"up";host.dataset.warn=warn&&!session.learning;
  if($("now").textContent!==text)$("now").textContent=text;
  $("pedalAction").textContent=action||"";$("pedalAction").hidden=!action;$("pedalAction").disabled=disabled;
  $("pedalConnect").hidden=on||!showConnect;$("pedalConnect").textContent=linkText(session);
  $("pedalLearn").hidden=!on;$("pedalLearn").textContent=session.learning?"Annuler":"Utiliser une autre pédale";
  $("pedalState").textContent=!on?offlineHint:session.pedalSeen?"Pédale reçue"+(session.customPedal?" (réglage personnel).":"."):"Pédale pas encore reçue : appuie une fois pour tester.";
 }};
}
