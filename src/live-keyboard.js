// Clavier d'affichage réutilisable : notes tenues et corrections. Occupe toute la largeur, sans défilement.
const BLACK=new Set([1,3,6,8,10]);
const SHIFT={1:-.1,3:.1,6:-.13,8:0,10:.13}; // les touches noires ne sont pas centrées sur un vrai piano
const isBlack=m=>BLACK.has(m%12);
export const BADGE={correct:"✓",extra:"×",missing:"+"};
const SPOKEN={held:"tenue",correct:"juste",extra:"en trop",missing:"manquante",voice:"juste"};

export function rangeFor(width,notes=[],base=null){
 let [low,high]=base||(width<700?[48,83]:[36,96]);
 for(const n of notes){while(n<low&&low>21)low=Math.max(21,low-12);while(n>high&&high<108)high=Math.min(108,high+12)}
 if(isBlack(low))low--;if(isBlack(high))high++;
 return [low,high];
}
export function createKeyboard(host,{onKey=()=>{},base=null}={}){
 host.classList.add("live-keyboard");
 const keys=new Map(),centers=new Map();let range=null,wide=null;
 function build(low,high){
  range=[low,high];keys.clear();centers.clear();host.replaceChildren();
  let whites=0;for(let m=low;m<=high;m++)if(!isBlack(m))whites++;
  const unit=100/whites;let index=0;
  for(let midi=low;midi<=high;midi++){
   const black=isBlack(midi),key=document.createElement("button");
   key.type="button";key.dataset.midi=midi;key.className="key "+(black?"black":"white");
   key.style.width=(black?unit*.6:unit)+"%";
   key.style.left=(black?(index+SHIFT[midi%12]-.3)*unit:index*unit)+"%";
   centers.set(midi,black?(index+SHIFT[midi%12])*unit:(index+.5)*unit);
   if(!black)index++;
   key.innerHTML='<span class="tag"><b></b><i></i></span>'+(midi%12===0?'<span class="octave">C'+(midi/12-1)+"</span>":"");
   key.onclick=()=>onKey(midi);
   host.append(key);keys.set(midi,key);
  }
 }
 // marks : Map midi -> {state, name, degree} ; facultatif : badge, color (état « voice »), ghost (accord précédent)
 function show(marks){
  // Le clavier s'agrandit pour une note hors champ, puis ne bouge plus.
  const isWide=host.clientWidth>=700,wanted=rangeFor(host.clientWidth,[...marks.keys()],base);
  if(range&&wide===isWide){wanted[0]=Math.min(wanted[0],range[0]);wanted[1]=Math.max(wanted[1],range[1])}
  wide=isWide;
  if(!range||wanted[0]!==range[0]||wanted[1]!==range[1])build(...wanted);
  for(const [midi,key] of keys){
   const mark=marks.get(midi);
   key.dataset.state=mark?.state||"";key.dataset.ghost=!!mark?.ghost;
   key.style.setProperty("--voice",mark?.color||"");
   const [name,degree]=key.firstChild.children;
   name.textContent=mark?.state?(mark.badge??BADGE[mark.state]??"")+mark.name:"";
   degree.textContent=mark?.degree||"";
   key.setAttribute("aria-label",(mark?.state?mark.name+" "+SPOKEN[mark.state]:"Note "+midi)+(mark?.ghost?", jouée dans l’accord précédent":""));
  }
 }
 return {show,reset(){range=null},x:midi=>centers.get(midi)/100*host.clientWidth,whites:()=>[...keys.keys()].filter(m=>!isBlack(m))};
}
