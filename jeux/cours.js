/* Panneau de cours commun aux jeux.
   Chaque jeu appelle Cours({lessons, level, go, open, close, view, play}).
   Une leçon : {id, n, parts:[{h, p, ol, ul, table, tip, ex}]} ; ex = {t, c:[...]} est dessiné et joué par le jeu. */
window.Cours = function (o) {
  const css = document.createElement('style');
  css.textContent = `
.whyrow{display:flex;gap:12px;align-items:flex-start;margin-bottom:10px}.whyrow #why{flex:1;margin:0}
.whyrow button{flex:none;background:var(--ink);color:#1a0c12;font-weight:800;padding:6px 16px}
#cours{width:100%;max-width:760px;height:100dvh;max-height:100dvh;margin:0 auto;padding:0;border:0;background:var(--bg);color:var(--ink);overflow-y:auto;overscroll-behavior:contain}
#cours::backdrop{background:#000a}
#cours header{position:sticky;top:0;z-index:1;background:var(--deep);padding:10px 16px;display:block}
#cours .top{display:flex;justify-content:space-between;align-items:center;gap:12px}
#cours h2{font-size:24px;margin:0}#cours h3{font:800 18px/1.25 Figtree,system-ui,sans-serif;margin:26px 0 6px}
#cours nav{display:flex;gap:6px;overflow-x:auto;margin:10px -16px 0;padding:3px 16px}
#cours nav button{flex:none;background:var(--bg);padding:6px 12px;font-size:15px}
#cours button[aria-pressed=true]{background:var(--ink);color:#1a0c12}
#cours .body{padding:4px 16px 40px}#cours p{margin:6px 0;max-width:64ch}#cours ol,#cours ul{margin:6px 0;padding-left:22px;max-width:62ch}#cours li{margin:5px 0}
#cours table{border-collapse:collapse;width:100%;max-width:440px;margin:8px 0}#cours th,#cours td{text-align:left;padding:8px 6px;border-bottom:1px solid var(--soft)}
#cours .ex{background:var(--deep);margin:14px -16px;padding:14px 16px}#cours .ex p{margin:0 0 10px;font-weight:600}
#cours .chips{display:flex;flex-wrap:wrap;gap:6px}#cours .chips button{background:var(--bg);padding:6px 12px;line-height:1.2}#cours .chips small{display:block;font-size:13px;font-weight:600;opacity:.85}
#cours .chips button[aria-pressed=true]{background:var(--ink)}#cours .chips .play{background:var(--up);color:#101820;font-weight:800}
#cours .pic{margin:12px 0 6px}#cours .pic svg{display:block;width:100%}#cours .cap{font-size:15px;min-height:1.5em}
#cours .tip{border-top:2px solid var(--down);border-bottom:2px solid var(--down);padding:10px 0;margin:22px 0 0}
#cours .go{width:100%;margin-top:26px;background:var(--ink);color:#1a0c12;font-weight:800;min-height:50px}`;
  document.head.append(css);
  const why = document.getElementById('why'), row = document.createElement('div');
  row.className = 'whyrow'; why.before(row); row.append(why);
  const b = document.createElement('button'); b.id = 'coursB'; b.textContent = 'Cours'; b.setAttribute('aria-haspopup', 'dialog'); row.append(b);
  const d = document.createElement('dialog'); d.id = 'cours'; d.setAttribute('aria-labelledby', 'coursT'); document.body.append(d);
  let L, playing = null;
  const li = a => a.map(x => `<li>${x}</li>`).join('');
  function part(p, i) {
    return (p.h ? `<h3>${p.h}</h3>` : '') + (p.p || []).map(x => `<p>${x}</p>`).join('') + (p.ol ? `<ol>${li(p.ol)}</ol>` : '') + (p.ul ? `<ul>${li(p.ul)}</ul>` : '')
      + (p.table ? '<table>' + p.table.map((r, k) => '<tr>' + r.map(c => k ? `<td>${c}</td>` : `<th>${c}</th>`).join('') + '</tr>').join('') + '</table>' : '')
      + (p.tip ? `<p class="tip"><b>Le piège.</b> ${p.tip}</p>` : '')
      + (p.ex ? `<div class="ex" data-x="${i}"><p>${p.ex.t}</p><div class="chips"></div><div class="pic"></div><div class="cap" aria-live="polite"></div></div>` : '');
  }
  function show(id) {
    halt(); L = o.lessons.find(x => x.id === id) || o.lessons[0];
    d.innerHTML = `<header><div class="top"><h2 id="coursT">Cours</h2><button data-close>Fermer</button></div><nav aria-label="Leçons">${o.lessons.map(x => `<button data-les="${x.id}" aria-pressed="${x === L}">${x.n}</button>`).join('')}</nav></header>
<div class="body">${L.parts.map(part).join('')}<button class="go" data-go="${L.id}">${L.id ? `À toi : ${L.n}` : 'Retour au jeu'}</button></div>`;
    d.scrollTop = 0; const on = d.querySelector('nav [aria-pressed=true]'), nav = on.parentNode; nav.scrollLeft = on.offsetLeft - nav.clientWidth / 2 + on.offsetWidth / 2;
    L.parts.forEach((p, i) => p.ex && step(i, 0, true));
  }
  function step(i, k, first) {
    const box = d.querySelector(`[data-x="${i}"]`); if (!box) return;
    const ex = L.parts[i].ex, v = o.view(ex, k, box.querySelector('.pic').clientWidth || 330);
    box.querySelector('.chips').innerHTML = `<button class="play" data-play="${i}">${playing === i ? '■ Arrêter' : '▶ Écouter'}</button>` + ex.c.map((c, j) => `<button data-ex="${i}" data-k="${j}" aria-pressed="${j === k}">${o.name(c)}${c.s ? `<small>${c.s}</small>` : ''}</button>`).join('');
    box.querySelector('.pic').innerHTML = v.svg; box.querySelector('.cap').textContent = v.cap; box.dataset.k = k;
  }
  function halt() { const i = playing; playing = null; o.stop(); if (i != null && d.open && L && L.parts[i]) step(i, +(d.querySelector(`[data-x="${i}"]`)?.dataset.k || 0)); }
  b.onclick = () => { o.stop(); d.innerHTML = ''; d.showModal(); document.documentElement.style.overflow = 'hidden'; show(o.level()); };
  const free = () => { playing = null; o.stop(); document.documentElement.style.overflow = ''; };
  const shut = () => { d.close(); free(); };
  d.addEventListener('close', free); // touche Échap ou geste retour
  d.onclick = e => {
    const t = e.target.closest('button'); if (!t) return; const x = t.dataset;
    if ('close' in x) shut();
    else if (x.les != null) show(+x.les);
    else if (x.go != null) { shut(); if (+x.go && +x.go !== o.level()) o.go(+x.go); }
    else if (x.play != null) {
      const i = +x.play; if (playing === i) return halt(); halt(); playing = i;
      o.play(L.parts[i].ex, k => playing === i && step(i, k), () => { if (playing === i) halt(); }); step(i, 0);
    } else if (x.k != null) { halt(); step(+x.ex, +x.k); o.play({ c: [L.parts[+x.ex].ex.c[+x.k]], all: L.parts[+x.ex].ex, at: +x.k }, () => {}, () => {}); }
  };
};
