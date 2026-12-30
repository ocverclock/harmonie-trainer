// Grilles personnelles. Une mesure = [] (répète la précédente), [accord] ou [accord, accord|null]. Accord = {p: hauteur 0-11, s: type}.
import {SUFFIXES,nameChord,pitchOf} from "./chord-name.js?v=3";
import {familyChord,isMinor,keysOf} from "./voicing-families.js?v=4";
const STORE="harmonie-grids-v1",MAX_BARS=64,mod=n=>((n%12)+12)%12;
export const parseBars=text=>text.split("|").map(bar=>bar.trim()==="%"?[]:bar.trim().split(" ").map(c=>{const [,r,s]=/^([A-G][♭♯]?)(.*)$/.exec(c);return {p:pitchOf(r),s}}));
export const EXAMPLES=()=>[
 {name:"II–V–I majeur et mineur",key:"C",tempo:90,bars:parseBars("Dm7|G7|Cmaj7|%|Bm7♭5|E7♭9|Am6|A7♭9")},
 {name:"Blues en fa",key:"F",tempo:100,bars:parseBars("F7|B♭7|F7|Cm7 F7|B♭7|B°7|F7|Am7♭5 D7♭9|Gm7|C7|F7 D7♭9|Gm7 C7")},
 {name:"Blues mineur",key:"Cm",tempo:100,bars:parseBars("Cm7|Fm7|Cm7|C7♭9|Fm7|%|Cm7|%|A♭7|G7♭9|Cm7|Dm7♭5 G7♭9")},
 {name:"Anatole",key:"B♭",tempo:100,bars:parseBars("B♭maj7 G7♭9|Cm7 F7|Dm7 G7♭9|Cm7 F7|Fm7 B♭7|E♭maj7 E°7|B♭maj7 G7♭9|Cm7 F7")}
].map(g=>({...g,best:0}));
export function cleanGrid(raw){
 if(!raw||typeof raw!=="object"||!Array.isArray(raw.bars))return null;
 const chord=c=>c&&Number.isInteger(c.p)&&c.p>=0&&c.p<12&&SUFFIXES.includes(c.s)?{p:c.p,s:c.s}:null;
 const bars=raw.bars.slice(0,MAX_BARS).map(bar=>{const [a,b]=Array.isArray(bar)?bar.map(chord):[];return !a?(b?[b]:[]):bar.length>1?[a,b]:[a]});
 while(bars.length&&!bars[0].length)bars.shift();
 const key=typeof raw.key==="string"&&keysOf(isMinor(raw.key)).includes(raw.key)?raw.key:"C",number=(v,min,max,d)=>Number.isFinite(v)?Math.min(max,Math.max(min,Math.round(v))):d;
 return {name:String(raw.name||"Sans nom").slice(0,40),key,tempo:number(raw.tempo,50,220,100),best:number(raw.best,0,220,0),bars,...(typeof raw.from==="string"&&/^[a-z-]{1,30}$/.test(raw.from)?{from:raw.from}:{}),...(raw.clean===true?{clean:true}:{})};
}
export function createGridStore(storage){
 let data=null;try{data=JSON.parse(storage.getItem(STORE))}catch{}
 const read=Array.isArray(data?.grids)?data.grids.map(cleanGrid).filter(Boolean):[];
 const store={
  grids:read.length?read:EXAMPLES(),at:0,settings:data?.settings&&typeof data.settings==="object"?data.settings:{},
  get grid(){return store.grids[store.at]},
  save(){try{storage.setItem(STORE,JSON.stringify({grids:store.grids,at:store.at,settings:store.settings}));return true}catch{return false}},
  pick(i){store.at=Math.max(0,Math.min(store.grids.length-1,i));store.save()},
  add(grid){store.grids.push(cleanGrid(grid));store.pick(store.grids.length-1)},
  open(entry){const i=store.grids.findIndex(g=>g.from===entry.id);if(i<0)store.add(entry.grid);else store.pick(i)}, // progression de la bibliothèque
  touch(){store.grid.best=0;delete store.grid.from;delete store.grid.clean}, // grille modifiée : ce n'est plus celle de la leçon
  remove(){store.grids.splice(store.at,1);if(!store.grids.length)store.grids=EXAMPLES();store.pick(store.at)},
  export:()=>JSON.stringify({format:STORE,grids:store.grids},null,1),
  import(text){
   let list=[];try{list=JSON.parse(text).grids.map(cleanGrid).filter(g=>g?.bars.length)}catch{}
   const known=new Set(store.grids.map(g=>JSON.stringify([g.name,g.key,g.bars]))),fresh=list.filter(g=>!known.has(JSON.stringify([g.name,g.key,g.bars])));
   store.grids.push(...fresh);if(fresh.length)store.pick(store.grids.length-fresh.length);
   return {found:list.length,added:fresh.length};
  }
 };
 store.pick(Number.isInteger(data?.at)?data.at:0);
 return store;
}
// Écrit au curseur et renvoie le curseur suivant. half : l'accord dure deux temps.
export function writeChord(grid,{bar,slot},chord,half){
 if(bar>=MAX_BARS)return {bar,slot};
 if(slot===1&&grid.bars[bar]?.length){grid.bars[bar]=[grid.bars[bar][0],chord];return {bar:bar+1,slot:0}}
 grid.bars[bar]=half?[chord,grid.bars[bar]?.[1]||null]:[chord];
 return half?{bar,slot:1}:{bar:bar+1,slot:0};
}
export const keyFrom=(key,step)=>keysOf(isMinor(key)).find(k=>pitchOf(k)===mod(pitchOf(key)+step));
// Accords à jouer, dans la tonalité voulue. Un même accord qui continue ne compte qu'une fois.
export function expandGrid(grid,{key=grid.key,rootless=false}={}){
 const shift=pitchOf(key)-pitchOf(grid.key),items=[],all=grid.bars.flat().filter(Boolean);let last=null;
 grid.bars.forEach((bar,b)=>{
  const parts=bar.length>1?[[bar[0],2],[bar[1],2]]:[[bar[0]||null,4]];
  parts.forEach(([c,beats],slot)=>{
   const chord=c||last;if(!chord)return;
   const before=items.at(-1),cell=b+"."+slot;
   if(before&&last&&last.p===chord.p&&last.s===chord.s){before.beats+=beats;before.cells.push(cell)}
   else items.push({chord:familyChord(chord.p+shift,chord.s,key,{rootless,rising:!!c&&mod(all[all.indexOf(c)+1]?.p-chord.p)===1}),beats,cells:[cell],bar:b});
   last=chord;
  });
 });
 return items;
}
// Lectures possibles de ce qui est joué : avec la basse jouée d'abord, puis sans fondamentale.
const ROOTLESS=["m7","7","maj7","m9","9","13","maj9","7♭9","7♭9♭13","m7♭5"];
export function readings(midis,key){
 const pcs=new Set(midis.map(mod)),found=[];
 const add=(c,rootless)=>{const p=pitchOf(c.root);if(!found.some(f=>f.p===p&&f.s===c.suffix))found.push({p,s:c.suffix,rootless})};
 if(pcs.size<2)return found;
 nameChord(midis,key).forEach(c=>add(c,false));
 const low=Math.min(...midis);
 for(const step of [2,7,0,9,5,4,11,10,8,3,1,6]){
  const p=mod(pitchOf(key)+step);if(pcs.has(p))continue;
  const best=nameChord([low-1-mod(low-1-p),...midis],key).find(c=>pitchOf(c.root)===p&&ROOTLESS.includes(c.suffix));
  if(best)add(best,true);
 }
 return found.slice(0,6);
}
