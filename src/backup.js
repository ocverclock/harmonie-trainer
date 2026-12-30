// Sauvegarde complète : tout ce que l'application garde dans le navigateur, dans un seul fichier.
// Restaurer ajoute et complète, sans jamais effacer ce qui est déjà sur l'appareil.
import {PROGRESS_KEY,LEGACY_KEY,FORMAT as COURSE_FORMAT,mergeArchives,validateArchive} from "./progress-store.js";
import {createGridStore} from "./grid-store.js?v=3";
export const BACKUP_FORMAT="harmonie-sauvegarde",SAVED="harmonie-saved-at",MAX_SIZE=6_000_000;
const ROUTE="harmonie-route-v1",GRIDS="harmonie-grids-v1",LISTS=["harmonie-sessions-v2","harmonie-voicing-results-v1"];
const OTHERS=["harmonie-midi-v1","harmonie-piano-live-v1","harmonie-construction-choice-v1","harmonie-last-v1","cinqcases","cinqcases-best","cinqcases-cartes","cinqcases-timbre","detours","detours-cartes","jeux-ecart"];
export const KEYS=[PROGRESS_KEY,LEGACY_KEY,ROUTE,GRIDS,...LISTS,...OTHERS];
const object=v=>v!==null&&typeof v==="object"&&!Array.isArray(v)?v:{};
const parse=raw=>{try{return JSON.parse(raw)}catch{return null}};
const safe=v=>!/[<>]/.test(typeof v==="string"?v:JSON.stringify(v)); // ces valeurs peuvent finir dans la page
const DAY=/^\d{4}-\d\d-\d\d$/;

export function exportAll(storage,at=new Date().toISOString()){
 const data={};for(const k of KEYS){const v=storage.getItem(k);if(typeof v==="string"&&v)data[k]=v}
 return JSON.stringify({format:BACKUP_FORMAT,version:1,at,data});
}
function mergeRoute(here,other){
 const a=object(here),b=object(other),cells={...object(a.cells)};let added=0;
 for(const [k,raw] of Object.entries(object(b.cells))){
  if(!/^(guide|four|nine|rootless)\|[A-G][♭♯]?m?$/.test(k))continue;
  const c=object(raw),old=object(cells[k]),days=x=>Array.isArray(x.days)?x.days.filter(d=>DAY.test(d)):[],tempo=x=>Number.isFinite(x.tempo)?x.tempo:0;
  if(!["ok","fail"].includes(c.last))continue;if(!old.last)added++;
  cells[k]={last:old.last||c.last,days:[...new Set([...days(old),...days(c)])].sort().slice(-5),tempo:Math.max(tempo(old),tempo(c))};
 }
 const pick=part=>a[part]||(safe(object(b[part]))?object(b[part]):{});
 return {added,value:{...a,settings:pick("settings"),timing:pick("timing"),streak:Math.max(Number(a.streak)||0,Number(b.streak)||0),cells}};
}
function mergeLegacy(here,other){
 const out={...object(here)};
 for(const [k,raw] of Object.entries(object(other))){const r=object(raw),old=object(out[k]);if(!safe(r))continue;
  out[k]={...r,...old,correct:old.correct===true||r.correct===true,attempts:Math.max(Number(old.attempts)||0,Number(r.attempts)||0)}}
 return out;
}
// Accepte aussi les anciens fichiers : progression du Parcours et « mes-grilles.json ».
export function readBackup(text){
 if(typeof text!=="string"||text.length>MAX_SIZE)throw Error("Fichier trop volumineux.");
 const file=object(parse(text));
 if(file.format===BACKUP_FORMAT&&file.version===1)return object(file.data);
 if(file.format===COURSE_FORMAT)return {[PROGRESS_KEY]:text};
 if(file.format===GRIDS)return {[GRIDS]:text};
 throw Error("Ce fichier n’est pas une sauvegarde de Harmonie Trainer.");
}
export function restoreAll(storage,text){
 const data=readBackup(text),next={},report={keys:0,grids:0,events:0},get=k=>typeof data[k]==="string"?parse(data[k]):null;
 const incoming=get(PROGRESS_KEY);
 if(incoming){validateArchive(incoming);const mine=parse(storage.getItem(PROGRESS_KEY));const merged=mine?mergeArchives(mine,incoming):incoming;report.events=merged.events.length-(mine?.events.length||0);next[PROGRESS_KEY]=JSON.stringify(merged)}
 if(get(LEGACY_KEY))next[LEGACY_KEY]=JSON.stringify(mergeLegacy(parse(storage.getItem(LEGACY_KEY)),get(LEGACY_KEY)));
 if(get(ROUTE)){const {value,added}=mergeRoute(parse(storage.getItem(ROUTE)),get(ROUTE));report.keys=added;next[ROUTE]=JSON.stringify(value)}
 if(get(GRIDS)){
  const box=new Map([[GRIDS,storage.getItem(GRIDS)]]),fake={getItem:k=>box.get(k)??null,setItem:(k,v)=>box.set(k,v)},store=createGridStore(fake),at=store.at;
  report.grids=store.import(data[GRIDS]).added;store.pick(at);next[GRIDS]=box.get(GRIDS);
 }
 for(const k of LISTS){const list=get(k),mine=parse(storage.getItem(k));if(!Array.isArray(list))continue;
  const all=new Map([...list.filter(safe),...(Array.isArray(mine)?mine:[])].map(x=>[JSON.stringify(x),x]));
  next[k]=JSON.stringify([...all.values()].sort((a,b)=>String(a?.at).localeCompare(String(b?.at))).slice(-100))}
 for(const k of OTHERS)if(typeof data[k]==="string"&&storage.getItem(k)===null&&safe(data[k]))next[k]=data[k];
 for(const [k,v] of Object.entries(next))storage.setItem(k,v);
 return report;
}
