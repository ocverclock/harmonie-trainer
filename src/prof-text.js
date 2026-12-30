// Prof en direct, version sans serveur : ce que l'élève a joué, mis en texte pour une conversation avec Claude.
// Les faits (noms, degrés, justesse, mouvements) sont calculés ici : Claude n'a plus qu'à juger et à conseiller.
import {nameOn} from "./voicing-families.js?v=4";
const mod=n=>((n%12)+12)%12,LETTER={C:0,D:2,E:4,F:5,G:7,A:9,B:11},SHIFT={"♭":-1,"♯":1};
// Octave de la note écrite : C♭4 est la même touche que B3.
export const withOctave=(name,midi)=>name+((midi-LETTER[name[0]]-[...name.slice(1)].reduce((s,c)=>s+(SHIFT[c]||0),0))/12-1);
export const spokenKey=key=>/m$/.test(key)?key.slice(0,-1)+" mineur":key+" majeur";

// chord : {symbol,roman,key,root,rootPc,tones}. ok : true, false, ou null quand rien n'est corrigé (jeu libre).
export function entryOf(chord,midis,{ok=null,message="",late=null,where=""}={}){
 const degrees=new Map(chord.tones.map(t=>[t.pc,t]));
 const notes=[...new Set(midis)].sort((a,b)=>a-b).map(midi=>{const t=degrees.get(mod(midi));return {midi,name:withOctave(t?t.name:nameOn(chord,midi),midi),degree:t?t.degree:"hors accord"}});
 return {symbol:chord.symbol,roman:chord.roman,key:chord.key,rootPc:chord.rootPc,notes,ok,message:ok===false?message:"",late,where};
}
export function createJournal(limit=200){
 let list=[],sent=0;
 return {
  add(e){
   const last=list.at(-1),same=last&&e.late===null&&last.symbol===e.symbol&&last.where===e.where&&!e.ok&&last.notes.map(n=>n.midi).join()===e.notes.map(n=>n.midi).join();
   if(same)return; // pédale appuyée deux fois sur la même faute
   list.push(e);if(list.length>limit){list=list.slice(-limit);sent=Math.max(0,sent-1)}
  },
  fresh:()=>list.slice(sent),
  sent(){sent=list.length}
 };
}
const upper=e=>e.notes.length>2&&mod(e.notes[0].midi)===e.rootPc?e.notes.slice(1):e.notes;
export function movement(a,b){
 const from=upper(a),to=upper(b),has=(l,n)=>l.some(x=>x.midi===n.midi),kept=from.filter(n=>has(to,n)),out=from.filter(n=>!has(to,n)),into=to.filter(n=>!has(from,n)),names=l=>l.map(n=>n.name).join(", ");
 const moved=out.length===into.length?out.map((n,i)=>{const d=into[i].midi-n.midi;return n.name+" → "+into[i].name+" ("+(d>0?"+":"−")+Math.abs(d)+")"}).join(", "):[out.length?"quittées "+names(out):"",into.length?"nouvelles "+names(into):""].filter(Boolean).join(", ");
 return [kept.length?"gardées "+names(kept):"aucune note gardée",moved].filter(Boolean).join(" ; ");
}
const line=e=>{
 const bass=upper(e).length<e.notes.length?e.notes[0]:null,say=n=>n.name+" ("+n.degree+")";
 return e.symbol+" ("+e.roman+" en "+spokenKey(e.key)+") : "+(e.notes.length?(bass?say(bass)+" | ":"")+upper(e).map(say).join(", "):"pas joué")+"."+
  (e.ok===true?" Juste.":e.ok===false&&e.notes.length?" Faux. "+e.message:"")+(e.late===null?"":Math.abs(e.late)<=40?" Sur le temps.":" "+Math.abs(Math.round(e.late))+" ms "+(e.late>0?"derrière":"devant")+" le temps.");
};
export function playedText(entries,span=12){
 const shown=entries.slice(-span),rows=[],checked=entries.filter(e=>e.ok!==null);let where=null,last=null,tries=0;
 if(entries.length>shown.length){
  const missed=new Map();for(const e of checked)if(!e.ok)missed.set(e.symbol,(missed.get(e.symbol)||0)+1);
  rows.push("En tout : "+entries.length+" accords"+(checked.length?", "+checked.filter(e=>e.ok).length+" justes"+(missed.size?". Ratés : "+[...missed].sort((a,b)=>b[1]-a[1]).slice(0,5).map(([s,n])=>s+" ×"+n).join(", "):""):"")+". Voici les "+shown.length+" derniers.");
 }
 shown.forEach((e,i)=>{
  if(e.where!==where){if(e.where)rows.push("["+e.where+"]");where=e.where;last=null;tries=0}
  const before=shown[i-1];tries=before&&before.ok===false&&before.where===e.where&&before.symbol===e.symbol&&before.key===e.key?tries+1:0;
  rows.push((i+1)+". "+(tries?"Essai "+(tries+1)+", ":"")+line(e));
  if(e.ok===false||!e.notes.length)return;
  if(last)rows.push("   Depuis "+last.symbol+" : "+movement(last,e)+".");
  last=e;
 });
 return rows.join("\n");
}

export const QUESTIONS=[
 ["better","Que dois-je améliorer ?","Qu’est-ce que je dois améliorer en premier dans ce que je viens de jouer, et pourquoi ?"],
 ["other","Une autre disposition","Propose-moi une autre disposition de ces accords, jouable avec mes mains, et dis-moi ce qu’elle change à l’oreille."],
 ["why","Explique-moi ces accords","Explique-moi pourquoi ces accords s’enchaînent bien : le rôle de chacun, et les notes qui font le travail."],
 ["dare","Donne-moi un défi","Donne-moi un petit défi à jouer, adapté à mon niveau. Je te renverrai ma réponse avec l’application."]
];
// context : {title, about:[lignes]} ; progress : lignes ; topics : titres des progressions ; follow : suite d'une conversation.
export function buildMessage({context,entries=[],question="better",own="",follow=false,progress=[],topics=[],span=12}){
 const asked=own.trim()||(QUESTIONS.find(q=>q[0]===question)||QUESTIONS[0])[2],part=(title,...rows)=>"## "+title+"\n"+rows.filter(Boolean).join("\n");
 const work=part("Ce que je travaille",context.title,...(context.about||[]));
 const played=entries.length?part(follow?"Ce que je viens de jouer":"Ce que j’ai joué",playedText(entries,span)):part("Ce que j’ai joué","Rien pour l’instant.");
 if(follow)return ["Voici la suite, avec les mêmes consignes que mon premier message.",work,played,part("Ma question",asked)].join("\n\n");
 return ["Tu es mon professeur de piano jazz. Je travaille l’harmonie avec Harmonie Trainer, une application reliée à mon piano. Tu ne m’entends pas : tu lis seulement les notes qu’elle a relevées.",
  part("Ma question",asked),work,played,
  ...(progress.length?[part("Où j’en suis",...progress.map(p=>"- "+p))]:[]),
  part("Comment lire les notes","De la plus grave à la plus aiguë, avec le degré dans l’accord. C4 est le do central. « | » sépare la fondamentale à la basse du reste. Les mouvements sont en demi-tons.","L’application a déjà vérifié la justesse : elle exige la tierce et la septième, le reste est libre. Ne la recalcule pas."),
  part("Comment me répondre",
   "- En français, directement, sans me flatter, en 200 mots environ.",
   "- Un seul point à la fois : le plus utile pour moi maintenant. Si ce que j’ai joué est bon, dis-le en une phrase et passe à la suite.",
   "- Appuie-toi sur mes notes : disposition, conduite des voix, couleur. Si elles ne suffisent pas pour conclure, dis-le.",
   "- Si tu proposes une disposition, écris-la comme les miennes, avec octaves et degrés, et vérifie chaque note. Elle doit tenir dans deux mains, sans dépasser une neuvième par main.",
   "- Explique en une phrase tout terme que je pourrais ne pas connaître.",
   "- Termine par un exercice de deux minutes à faire dans l’application, et dis-moi quoi te renvoyer."),
  part("Ce que l’application propose",
   "- II–V–I dans les 12 tonalités, majeur ou mineur. Onglets : Comprendre (écoute seule), Poser (avec modèle), Enchaîner (une tonalité, de mémoire), Voyager (en changeant de tonalité), Jouer en rythme.",
   "- Mes grilles. Onglets : Découvrir (écoute seule), Écrire (n’importe quelle grille), À ton rythme, En boucle avec basse et batterie."+(topics.length?" Progressions de Découvrir : "+topics.join(", ")+".":""),
   "- Piano en direct : jeu libre, l’écran nomme mes accords.",
   "- Dans les onglets d’écoute, rien n’est relevé : pour que je puisse te renvoyer mes notes, choisis un onglet où je joue.")
 ].join("\n\n");
}
