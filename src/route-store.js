// Suivi de la route II–V–I : une tonalité est acquise après deux réussites à des jours différents.
const STORE="harmonie-route-v1";
export function localDay(date=new Date()){return date.getFullYear()+"-"+String(date.getMonth()+1).padStart(2,"0")+"-"+String(date.getDate()).padStart(2,"0")}
const clean=data=>data&&typeof data==="object"&&!Array.isArray(data)?data:{};
export function createRouteStore(storage){
 let data={};
 try{data=clean(JSON.parse(storage.getItem(STORE)||"{}"))}catch{}
 const cells=clean(data.cells),save=()=>{try{storage.setItem(STORE,JSON.stringify({...data,cells}))}catch{}};
 const cell=(level,key)=>clean(cells[level+"|"+key]);
 return {
  settings:clean(data.settings),timing:clean(data.timing),streak:Number(data.streak)||0,
  record(level,key,ok,{day=localDay(),tempo=0}={}){
   const old=cell(level,key),days=Array.isArray(old.days)?old.days:[];
   cells[level+"|"+key]={...old,last:ok?"ok":"fail",days:ok&&!days.includes(day)?[...days,day].slice(-5):days,tempo:ok?Math.max(old.tempo||0,tempo):old.tempo||0};
   save();
  },
  status(level,key){
   const c=cell(level,key),n=Array.isArray(c.days)?c.days.length:0;
   return {state:!c.last?"new":c.last==="fail"?"weak":n>=2?"done":"once",tempo:c.tempo||0};
  },
  weakness(level,key){return {weak:3,new:2,once:1,done:0}[this.status(level,key).state]},
  best(n){if(n>this.streak){this.streak=data.streak=n;save()}},
  set(part,values){Object.assign(this[part],values);data[part]=this[part];save()}
 };
}
