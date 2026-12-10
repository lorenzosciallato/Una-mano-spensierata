/* Da eseguire nella pagina dei RISULTATI di https://sis.unimc.it/ListaAppelliOfferta.do
   Non invia nulla: sostituisce a schermo la tabella con un testo compatto da ricopiare in un file.
   Una riga per gruppo:  MATERIA|TIPO|DOCENTE|gg/mm/aa hh:mm[ A-L],...   e in fondo il codice di controllo. */
(() => {
  const pul = s => s.replace(/\s+/g, ' ').trim();
  const righe = FooTable.get('#tabellaAppelli').rows.all
    .map(r => r.cells.map(c => pul(c.$el ? c.$el.text() : String(c.value))));
  const g = {};
  let strane = 0;
  righe.forEach(r => {
    const m = r[2].match(/^(\d\d\/\d\d)\/\d\d(\d\d) - (\d\d:\d\d) ?(?:\((.+?)\))?$/);
    if (!m) { strane++; return; }
    const nome = pul(r[0].replace(/^\[[^\]]*\]/, '')).toUpperCase().replace(/\|/g, '/');
    const k = nome + '|' + r[3] + '|' + r[4].replace(/\|/g, '/');
    (g[k] = g[k] || new Set()).add(m[1] + '/' + m[2] + ' ' + m[3] + (m[4] ? ' ' + m[4].replace(/\s/g, '') : ''));
  });
  const linee = Object.keys(g).sort().map(k => k + '|' + [...g[k]].join(','));
  let h = 5381;
  for (const c of linee.join('\n')) h = (h * 33 + c.codePointAt(0)) % 4294967296;
  const testo = linee.join('\n') + '\nCONTROLLO|' + linee.length + '|' + h + '|' + righe.length + '|' + strane;
  const main = document.querySelector('main');
  main.innerHTML = '';
  const pre = document.createElement('pre');
  pre.textContent = testo;
  main.appendChild(pre);
  return 'righe lette: ' + righe.length + ', non capite: ' + strane;
})()
