// Calage du retard et lecture d'un accord dans sa mesure. Temps en millisecondes, aucune interface.
const median=list=>{const a=[...list].sort((x,y)=>x-y),m=a.length>>1;return a.length%2?a[m]:(a[m-1]+a[m])/2};
export function measureOffset(clicks,hits,beat){
 const gaps=[];
 for(const click of clicks){
  const near=hits.map(h=>h-click).filter(d=>d>-.2*beat&&d<.7*beat); // le retard Bluetooth va toujours vers l'arrière
  if(near.length)gaps.push(near.reduce((a,b)=>Math.abs(a)<Math.abs(b)?a:b));
 }
 if(gaps.length<5)return {ok:false,count:gaps.length};
 const offset=median(gaps),spread=median(gaps.map(g=>Math.abs(g-offset)));
 return {ok:true,count:gaps.length,offset:Math.round(offset),spread:Math.round(spread),quality:spread<=20?"steady":spread<=40?"fair":"unstable"};
}
// history : [{t, notes, added}] avec t déjà corrigé du retard. On retient le meilleur moment de la fenêtre.
export function judgeWindow(history,from,to,grade){
 const inside=history.filter(h=>h.t>=from&&h.t<to),attacks=inside.filter(h=>h.added.length);
 if(!attacks.length)return {ok:false,played:false,message:"Pas joué."};
 const low=Math.min(...attacks.flatMap(h=>h.added)); // basse jouée puis lâchée : elle compte
 const start=inside.indexOf(attacks[0]);let best=null;
 inside.slice(start).forEach((h,i,list)=>{
  if(!h.notes.length)return;
  const length=(list[i+1]?.t??to)-h.t;
  for(const notes of [h.notes,low<h.notes[0]?[low,...h.notes]:null]){
   if(!notes)continue;
   const g=grade(notes),score=(g.ok?1e9:0)-1e6*(g.missing.length+g.extra.length+(g.bassWrong?1:0))+length;
   if(!best||score>best.score)best={...g,score,notes};
  }
 });
 return {...best,played:true,at:attacks[0].t};
}
