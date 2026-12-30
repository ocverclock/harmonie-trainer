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
 const states=inside.slice(inside.indexOf(attacks[0])).map((h,i,list)=>({notes:h.notes,length:(list[i+1]?.t??to)-h.t})).filter(h=>h.notes.length);
 // Les doigts n'arrivent pas ensemble : un état de passage trop bref n'est pas un accord joué.
 const steady=states.filter(h=>h.length>=50);let best=null;
 for(const h of steady.length?steady:states)for(const notes of [h.notes,low<h.notes[0]?[low,...h.notes]:null]){
  if(!notes)continue;
  const g=grade(notes),errors=g.missing.length+g.extra.length+(g.bassWrong?1:0);
  // Juste : la version la plus riche. Faux : ce qui a été tenu le plus longtemps.
  const score=(g.ok?1e9-1e5*(g.aim?.length||0):-errors)+h.length;
  if(!best||score>best.score)best={...g,score,notes};
 }
 return {...best,played:true,at:attacks[0].t};
}
