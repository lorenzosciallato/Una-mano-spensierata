/* ============================================================
   UNA MANO SPENSIERATA — LA STANZA DI PODCAST E VIDEO SINTESI
   Prende il posto del vecchio karaoke del podcast (ums-karaoke.js).
   Quando il podcast o la video sintesi sono file nostri (mp3 / mp4),
   la sezione diventa una stanza di studio con tre riquadri:
     - il lettore (podcast) o il video;
     - la trascrizione: la parola detta si illumina, il testo segue la
       voce, toccando una parola si riparte da lì, si sottolinea con
       lo stesso «Sottolinea» del riassunto;
     - la lavagna: le sottolineature ci arrivano con una freccia per
       l'appunto, e si scrive liberamente come su un quaderno.
   Podcast: trascrizione a sinistra, lettore a destra, lavagna sotto.
   Video:   video grande a sinistra, trascrizione e lavagna a destra.
   I riquadri si scambiano trascinandoli dalla barra, si allargano e
   stringono con le maniglie dorate, si nascondono con gli occhi.
   Ogni riquadro si apre in grande col pulsante a due frecce: gli altri
   restano accanto e quello che sta suonando non si ferma.
   Disposizione, sottolineature e lavagna restano su questo dispositivo.
   Trascrizioni: campi "podcast_sottotitoli" e "video_sottotitoli" del
   JSON della lezione (file preparati dal server, parola per parola).
   Con i link YouTube non fa nulla: la sezione resta com'era.
============================================================ */
(function () {
  'use strict';

  var file = null;
  try { file = new URLSearchParams(location.search).get('file'); } catch (e) {}
  if (!file) return;

  var AUDIO = /\.(mp3|m4a|wav|ogg|aac)(\?.*)?$/i;
  var VIDEO = /\.(mp4|webm|mov|m4v)(\?.*)?$/i;
  var RIDUCI = false;
  try { RIDUCI = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var ls = {
    get: function (k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  // le lavagne partono dopo che sono arrivati gli appunti salvati online (al massimo 6 secondi)
  function dopoCloud(fn) {
    var fatto = false; function vai() { if (!fatto) { fatto = true; fn(); } }
    var p = window.umsCloudPronto;
    if (!p || typeof p.then !== 'function') return vai();
    p.then(vai, vai); setTimeout(vai, 6000);
  }
  // salva la lavagna sul dispositivo e, con la chiave, anche online.
  // Online va solo quando qualcosa è cambiato davvero (o la prima volta).
  function salvaStanza(K, id, stato, ultimo) {
    var ora = JSON.stringify(stato, function (k, v) { return k === '_t' ? undefined : v; });
    var pieno = (Array.isArray(stato.lavagna) && stato.lavagna.length) || (Array.isArray(stato.segni) && stato.segni.length);
    if (ora !== ultimo.v || (!stato._t && pieno)) {
      stato._t = Date.now(); ultimo.v = ora;
      ls.set(K, stato);
      if (typeof window.umsCloudQueue === 'function') window.umsCloudQueue('stanza', id, stato);
    } else ls.set(K, stato);
  }
  function impronta(stato) { return JSON.stringify(stato, function (k, v) { return k === '_t' ? undefined : v; }); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function mmss(t) { t = Math.max(0, Math.floor(t || 0)); return Math.floor(t / 60) + ':' + ('0' + t % 60).slice(-2); }
  function stretto() { return matchMedia('(max-width: 900px)').matches; }

  var IC = {
    occhio: '<svg viewBox="0 0 24 24"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3.2"/></svg>',
    occhio0: '<svg viewBox="0 0 24 24"><path d="M4 4l16 16"/><path d="M9.9 5.9A9.4 9.4 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17.6 17.6 0 0 1-3.2 3.9M6 8.3A16.6 16.6 0 0 0 2.5 12S6 18.5 12 18.5c1 0 2-.2 2.9-.5"/></svg>',
    play: '<svg viewBox="0 0 24 24"><path class="i-play" d="M8 5.5v13l10.5-6.5z"/><path class="i-pausa" d="M7.5 5h3.2v14H7.5zM13.3 5h3.2v14h-3.2z"/></svg>',
    indietro: '<svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4.5h4.5"/><text x="12" y="15.2" text-anchor="middle" font-size="7.2" font-weight="700" stroke="none" fill="currentColor">10</text></svg>',
    avanti: '<svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20 4v4.5h-4.5"/><text x="12" y="15.2" text-anchor="middle" font-size="7.2" font-weight="700" stroke="none" fill="currentColor">10</text></svg>',
    volume: '<svg viewBox="0 0 24 24"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path class="i-onda" d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/><path class="i-muto" d="M16 9.5l5 5M21 9.5l-5 5"/></svg>',
    schermo: '<svg viewBox="0 0 24 24"><path class="i-full" d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/><path class="i-esci" d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5"/></svg>',
    x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    apri: '<svg viewBox="0 0 24 24"><path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7"/></svg>'
  };
  var MIC = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
  var PRESA = '<span class="ust-presa" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span>';

  fetch(file, { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (d) {
    var p = (d.podcast_url || '').trim(), v = (d.video_sintesi_url || '').trim();
    if (AUDIO.test(p) || VIDEO.test(p)) prepara('podcast', 'dyn-podcast-player', p, d.podcast_sottotitoli, d.podcast_sottotitoli_per, d);
    if (VIDEO.test(v) || AUDIO.test(v)) prepara('video', 'dyn-video-player', v, d.video_sottotitoli, d.video_sottotitoli_per, d);
  }).catch(function (err) { try { console.error('Stanza:', err); } catch (e) {} });

  function prepara(tipo, idIframe, url, rif, per, d) {
    // se il file è stato rifatto, la vecchia trascrizione non vale più (il server la rifà)
    var tr = (rif && (!per || per === url))
      ? fetch(rif, { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; })
      : Promise.resolve(null);
    // il lettore lo crea il blocco media della pagina: lo aspetto
    var inizio = Date.now();
    (function prova() {
      var iframe = document.getElementById(idIframe);
      var box = iframe && (iframe.closest('.video-container') || iframe.parentElement);
      var wrap = box && box.parentElement && box.parentElement.querySelector('.ums-media-player');
      var media = wrap && wrap.querySelector('audio, video');
      if (media) { stile(); tr.then(function (s) { dopoCloud(function () { monta(tipo, media, wrap, s && Array.isArray(s.paragrafi) && s.paragrafi.length ? s : null, d); }); }); return; }
      if (Date.now() - inizio < 30000) setTimeout(prova, 250);
    })();
  }

  /* =================================================================
     LA LAVAGNA (una sola, uguale per podcast, video e riassunto)
     Un foglio a righe su cui si scrive: le sottolineature ci arrivano
     con una freccia per l'appunto e tutto resta nell'ordine in cui lo
     scrivi, sottolineature e appunti mescolati come su un quaderno.
  ================================================================= */
  /* Le sottolineature fatte sui propri appunti si salvano dentro il testo così:
     ⟦#FFF176|parole sottolineate⟧. Qui le si trasformano in evidenziatore e ritorno. */
  var SEGNO = /\u27E6(#[0-9a-fA-F]{3,8}|rgba?\([^|\u27E7]*\))\|([^\u27E7]*)\u27E7/g;
  function senzaSegni(t) { return String(t || '').replace(SEGNO, '$2'); }
  function riempi(el, testo) {
    var t = String(testo || ''), ult = 0, m; SEGNO.lastIndex = 0;
    while ((m = SEGNO.exec(t))) {
      if (m.index > ult) el.appendChild(document.createTextNode(t.slice(ult, m.index)));
      var mk = document.createElement('mark'); mk.className = 'zn-hl'; mk.style.backgroundColor = m[1]; mk.textContent = m[2]; el.appendChild(mk);
      ult = m.index + m[0].length;
    }
    if (ult < t.length) el.appendChild(document.createTextNode(t.slice(ult)));
  }
  function segniHTML(t) { return esc(t).replace(/\u27E6(#[0-9a-fA-F]{3,8}|rgba?\([^|\u27E7]*\))\|([^\u27E7]*)\u27E7/g, function (_, c, x) { return '<mark style="background:' + c + ';padding:0 2px;border-radius:2px">' + x + '</mark>'; }); }

  function creaLavagna(foglio, o) {
    var lavagna = (o.iniziale || []).slice();
  function riga(seg) {
    var r = document.createElement('div'); r.className = 'zn-riga'; r.dataset.id = seg.id || '';
    var q = document.createElement('span'); q.className = 'zn-q'; q.contentEditable = 'false'; q.style.setProperty('--c', seg.c || '#FFF176');
    var f = document.createElement('span'); f.className = 'zn-f'; f.textContent = seg.q; q.appendChild(f);
    var x = document.createElement('button'); x.type = 'button'; x.className = 'zn-x'; x.setAttribute('aria-label', 'Togli dalla lavagna'); x.innerHTML = IC.x; q.appendChild(x);
    var a = document.createElement('span'); a.className = 'zn-a'; a.contentEditable = 'false'; a.textContent = '↳';
    r.appendChild(q); r.appendChild(a); if (seg.n) riempi(r, seg.n); else r.appendChild(document.createTextNode(' '));
    return r;
  }
  function disegnaLavagna() {
    foglio.innerHTML = '';
    lavagna.forEach(function (c) {
      if (c.t === 'q') { foglio.appendChild(riga(c)); return; }
      String(c.x || '').split('\n').forEach(function (l) { var d = document.createElement('div'); if (l) riempi(d, l); else d.appendChild(document.createElement('br')); foglio.appendChild(d); });
    });
    conta();
  }
  function righeDi(nodo) {
    var out = [''], BLOCCO = /^(DIV|P|LI|UL|OL|H\d|BLOCKQUOTE)$/;
    (function giu(n) {
      if (n.nodeType === 3) { out[out.length - 1] += n.textContent.replace(/ /g, ' '); return; }
      if (n.nodeType === 1 && n.tagName === 'MARK' && n.classList.contains('zn-hl')) { out[out.length - 1] += '\u27E6' + (n.style.backgroundColor || '#FFF176') + '|' + n.textContent.replace(/\u00a0/g, ' ').replace(/[\u27E6\u27E7|]/g, '') + '\u27E7'; return; }
      if (n.nodeType !== 1 || (n.classList && (n.classList.contains('zn-q') || n.classList.contains('zn-a')))) return;
      if (n.tagName === 'BR') { out.push(''); return; }
      var bl = BLOCCO.test(n.tagName); if (bl && out[out.length - 1] !== '') out.push('');
      n.childNodes.forEach(giu);
      if (bl && out[out.length - 1] !== '') out.push('');
    })(nodo);
    return out;
  }
  // quello che scrivi accanto alla freccia appartiene a quella sottolineatura; sotto, a capo, è un appunto libero
  function serializza() {
    var out = [], buf = null;
    function metti(l2) { l2.forEach(function (l) { (buf = buf || []).push(l); }); }
    function svuota() { if (buf) { while (buf.length && !buf[buf.length - 1].trim()) buf.pop(); while (buf.length && !buf[0].trim()) buf.shift(); if (buf.length) out.push({ t: 'x', x: buf.join('\n') }); buf = null; } }
    // i pezzi «in riga» (testo, sottolineature) stanno sulla stessa riga finché non arriva un a capo
    var aperta = false;
    function inRiga(t) { if (aperta && buf && buf.length) buf[buf.length - 1] += t; else metti([t]); aperta = true; }
    foglio.childNodes.forEach(function (n) {
      if (n.nodeType === 3) { inRiga(n.textContent.replace(/\u00a0/g, ' ')); return; }
      if (n.nodeType !== 1) return;
      if (/^(MARK|SPAN|B|I|FONT)$/.test(n.tagName) && !n.classList.contains('zn-q') && !$('.zn-q', n)) { inRiga(righeDi(n).join(' ')); return; }
      aperta = false;
      var q = n.classList.contains('zn-q') ? n : n.querySelector && n.querySelector('.zn-q');
      if (q) {
        svuota();
        var l2 = q !== n ? righeDi(n) : [''], r = q.closest('.zn-riga');
        out.push({ t: 'q', id: r ? r.dataset.id : '', q: $('.zn-f', q).textContent, c: q.style.getPropertyValue('--c') || '', n: (l2[0] || '').trim() });
        if (l2.length > 1) metti(l2.slice(1));
      } else {
        var ln = righeDi(n); if (n.tagName === 'BR') ln = ['']; metti(ln.length > 1 && ln[ln.length - 1] === '' ? ln.slice(0, -1) : ln);
      }
    });
    svuota();
    lavagna = out.filter(function (c) { return c.t === 'q' || (c.x && c.x.trim()); });
    if (o.salva) o.salva(lavagna); conta();
  }
  function conta() {
    var n = lavagna.filter(function (c) { return c.t === 'q'; }).length;
    if (o.conta) o.conta.textContent = n ? n + (n === 1 ? ' sottolineatura' : ' sottolineature') : 'Scrivi o sottolinea';
    foglio.classList.toggle('vuota', !foglio.textContent.trim() && !$('.zn-q', foglio));
  }
  function aggiungiSegno(testo, c, id, nota, silenzioso) {
    if (foglio.classList.contains('vuota')) foglio.innerHTML = '';
    var r = riga({ q: testo, c: c, id: id, n: nota || '' }); foglio.appendChild(r); serializza();
    if (silenzioso) return;
    if (o.mostra) o.mostra();
    try { foglio.focus({ preventScroll: true }); var t = r.lastChild, rg = document.createRange(); rg.setStart(t, t.textContent.length); rg.collapse(true); var s = getSelection(); s.removeAllRanges(); s.addRange(rg); r.scrollIntoView({ block: 'nearest' }); } catch (x) {}
    r.classList.add('entra');
  }
  var attesa = 0;
  foglio.addEventListener('input', function () { clearTimeout(attesa); attesa = setTimeout(serializza, 300); conta(); });
  foglio.addEventListener('blur', serializza);
  foglio.addEventListener('paste', function (e) { e.preventDefault(); var t = (e.clipboardData || window.clipboardData).getData('text'); if (t) document.execCommand('insertText', false, t); });
  // Invio in fondo all'appunto di una sottolineatura apre una riga libera sotto
  foglio.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' || e.shiftKey) return;
    var sel = getSelection(); if (!sel.rangeCount || !sel.isCollapsed) return;
    var r = sel.anchorNode && (sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentNode).closest('.zn-riga'); if (!r || !foglio.contains(r)) return;
    var resto = document.createRange(); resto.setStart(sel.anchorNode, sel.anchorOffset); resto.setEndAfter(r.lastChild);
    if (resto.toString().trim()) return;
    e.preventDefault();
    var d = document.createElement('div'); d.appendChild(document.createElement('br')); r.parentNode.insertBefore(d, r.nextSibling);
    var r2 = document.createRange(); r2.setStart(d, 0); r2.collapse(true); sel.removeAllRanges(); sel.addRange(r2); serializza();
  });
  // toccando il foglio vuoto il cursore può finire dentro la freccia, dove non si scrive: lo metto subito dopo
  foglio.addEventListener('click', function () {
    var s = getSelection(), n = s && s.isCollapsed && s.anchorNode, a = n && (n.nodeType === 1 ? n : n.parentNode).closest('.zn-a'); if (!a || !foglio.contains(a)) return;
    var t = a.nextSibling; if (!t || t.nodeType !== 3) { t = document.createTextNode(' '); a.parentNode.insertBefore(t, a.nextSibling); }
    var rg = document.createRange(); rg.setStart(t, Math.min(1, t.length)); rg.collapse(true); s.removeAllRanges(); s.addRange(rg);
  });
  foglio.addEventListener('click', function (e) {
    var x = e.target.closest('.zn-x'); if (!x) return;
    var r = x.closest('.zn-riga'), id = r && r.dataset.id;
    var q = x.closest('.zn-q'), a = r && $('.zn-a', r); if (q) q.remove(); if (a) a.remove(); if (r && !r.textContent.trim()) r.remove();
    if (id && o.cancella) o.cancella(id);
    serializza();
  });
  /* selezioni del testo scritto da te: compaiono «Copia» e «Sottolinea» (e «Togli» se è già sottolineato) */
  var barra = document.createElement('div'); barra.className = 'zn-barra'; barra.setAttribute('role', 'toolbar');
  barra.innerHTML = '<button type="button" data-z="copia">Copia</button><button type="button" data-z="sotto" class="oro">Sottolinea</button><button type="button" data-z="togli">Togli</button>';
  document.body.appendChild(barra);
  function selDentro() { var sl = getSelection(); if (!sl || !sl.rangeCount || sl.isCollapsed || !sl.toString().trim()) return null; var r = sl.getRangeAt(0); return foglio.contains(r.commonAncestorContainer) ? r : null; }
  function markDi(n) { var e = n && (n.nodeType === 3 ? n.parentNode : n); return e && e.closest ? e.closest('mark.zn-hl') : null; }
  function mostraBarra() {
    var r = selDentro();
    // il vecchio «Sottolinea» sparisce finché la selezione è dentro una qualsiasi lavagna
    var sg = getSelection(), an = sg && sg.rangeCount ? sg.anchorNode : null, el = an && (an.nodeType === 3 ? an.parentNode : an);
    document.body.classList.toggle('zn-sel', !!(el && el.closest && el.closest('.ust-sheet')) && !sg.isCollapsed);
    if (!r) { barra.classList.remove('on'); return; }
    var rr = r.getBoundingClientRect(); if (!rr.width && !rr.height) return;
    barra.classList.toggle('con-togli', !!(markDi(r.startContainer) || markDi(r.endContainer)));
    barra.classList.add('on');
    var w = barra.offsetWidth || 220;
    barra.style.left = Math.max(8, Math.min(innerWidth - w - 8, rr.left + rr.width / 2 - w / 2)) + 'px';
    // sul telefono sotto la selezione (sopra c'è il menu del telefono), lasciando spazio ai cursori
    var tocco = matchMedia('(pointer:coarse)').matches, giu = rr.bottom + 34;
    if (tocco && giu + 50 < innerHeight - 90) barra.style.top = giu + 'px';
    else barra.style.top = (rr.top > 60 ? rr.top - 48 : rr.bottom + 8) + 'px';
    var f = document.getElementById('floating-highlighter'); if (f) f.style.display = 'none';
  }
  var tSel = 0;
  document.addEventListener('selectionchange', function () { var sl = getSelection(); if (sl && sl.rangeCount && foglio.contains(sl.anchorNode)) document.body.classList.add('zn-sel'); clearTimeout(tSel); tSel = setTimeout(mostraBarra, 160); });
  foglio.addEventListener('scroll', function () { barra.classList.remove('on'); }, { passive: true });
  (foglio.closest('.ust-b') || foglio).addEventListener('scroll', function () { barra.classList.remove('on'); }, { passive: true });
  barra.addEventListener('mousedown', function (e) { e.preventDefault(); });
  barra.addEventListener('click', function (e) {
    var b = e.target.closest('[data-z]'); if (!b) return; var r = selDentro(); if (!r) { barra.classList.remove('on'); return; }
    var z = b.dataset.z, sl = getSelection();
    if (z === 'copia') { var t = r.toString(); try { navigator.clipboard.writeText(t); } catch (x) {} b.textContent = 'Copiato'; setTimeout(function () { b.textContent = 'Copia'; barra.classList.remove('on'); }, 900); return; }
    if (z === 'togli') {
      $$('mark.zn-hl', foglio).forEach(function (m) { if (r.intersectsNode(m)) { var p = m.parentNode; while (m.firstChild) p.insertBefore(m.firstChild, m); p.removeChild(m); p.normalize(); } });
    } else {
      var col = '#FFF176'; try { if (typeof hlActiveColor !== 'undefined' && hlActiveColor) col = hlActiveColor; } catch (x) {}   // eslint-disable-line no-undef
      // si sottolinea un pezzo di testo per volta: niente sottolineature dentro le frasi del riassunto
      var testi = []; var w = document.createTreeWalker(foglio, NodeFilter.SHOW_TEXT, { acceptNode: function (n) { if (!n.nodeValue.trim() || !r.intersectsNode(n)) return NodeFilter.FILTER_REJECT; var pe = n.parentNode; if (pe.closest('.zn-q, .zn-a, mark.zn-hl')) return NodeFilter.FILTER_REJECT; return NodeFilter.FILTER_ACCEPT; } });
      var n; while ((n = w.nextNode())) testi.push(n);
      testi.forEach(function (tn) {
        var da = tn === r.startContainer ? r.startOffset : 0, a = tn === r.endContainer ? r.endOffset : tn.nodeValue.length;
        if (a <= da) return;
        var mezzo = tn; if (da > 0) mezzo = tn.splitText(da); if (a - da < mezzo.nodeValue.length) mezzo.splitText(a - da);
        var mk = document.createElement('mark'); mk.className = 'zn-hl'; mk.style.backgroundColor = col;
        mezzo.parentNode.insertBefore(mk, mezzo); mk.appendChild(mezzo);
      });
    }
    sl.removeAllRanges(); barra.classList.remove('on'); serializza();
  });
  disegnaLavagna();
  function togli(id) {
    var r = $('.zn-riga[data-id="' + id + '"]', foglio); if (!r) return;
    var q = $('.zn-q', r), a = $('.zn-a', r); if (q) q.remove(); if (a) a.remove(); if (!r.textContent.trim()) r.remove();
    serializza();
  }
  return { aggiungi: aggiungiSegno, serializza: serializza, togli: togli, disegna: disegnaLavagna, righe: function () { serializza(); return lavagna; },
    ha: function (id) { return !!$('.zn-riga[data-id="' + id + '"] .zn-q', foglio); }, ids: function () { return $$('.zn-riga .zn-q', foglio).map(function (q) { return q.closest('.zn-riga').dataset.id; }); } };
  }

  /* ---------- stampa della lavagna, nell'ordine in cui è scritta ---------- */
  function stampaLavagna(titolo, cosa, lavagna) {
      titolo = titolo || 'Lezione';
      var corpo = '', k = 0;
      lavagna.forEach(function (c) {
        if (c.t === 'q') { k++; corpo += '<div class="ust-pi"><b class="ust-pn">' + String(k).padStart(2, '0') + '</b><div style="border-left-color:' + esc(c.c || '#C8A96E') + '"><p class="ust-pq">“' + esc(c.q) + '”</p>' + (c.n ? '<p class="ust-pnota">↳ ' + segniHTML(c.n) + '</p>' : '') + '</div></div>'; }
        else corpo += '<p class="ust-pf">' + segniHTML(c.x) + '</p>';
      });
      if (!corpo) corpo = '<p class="ust-pf">La lavagna è vuota.</p>';
      var css = '@page{margin:18mm 16mm}body{margin:0;font-family:"DM Sans",Arial,sans-serif;color:#1C1C22;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
        '.testa{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:3px solid #1A2F4F;padding-bottom:12px}' +
        '.wm{font-family:"Playfair Display",Georgia,serif;font-weight:900;font-size:18px;color:#1C1C22}.wm em{color:#1A2F4F}.k{font-size:9px;font-weight:700;letter-spacing:.2em;text-transform:uppercase;color:#9A7A3F;text-align:right}' +
        'h1{font-family:"Playfair Display",Georgia,serif;font-size:24px;line-height:1.15;margin:20px 0 4px;color:#1A2F4F}.sb{width:56px;height:4px;background:#C8A96E;margin:12px 0 22px}' +
        '.ust-pi{display:flex;gap:14px;margin:0 0 14px;break-inside:avoid}.ust-pn{font-family:"Playfair Display",Georgia,serif;font-size:17px;color:#9A7A3F;min-width:26px;text-align:right}' +
        '.ust-pi>div{flex:1;border-left:4px solid #C8A96E;padding:0 0 10px 14px;border-bottom:1px solid #EFE8DB}.ust-pq{font-weight:700;font-size:14px;line-height:1.5;margin:0 0 5px;color:#1A2F4F}.ust-pnota{font-size:12.5px;line-height:1.6;margin:0;white-space:pre-wrap}' +
        '.ust-pf{white-space:pre-wrap;font-size:13px;line-height:1.75;margin:0 0 14px}.pie{margin-top:30px;border-top:2px solid #1A2F4F;padding-top:10px;font-size:9.5px;color:#7A7770;text-align:center}' +
        ((window.umsStampa && window.umsStampa.css()) || '');
      var html = '<!doctype html><html lang="it"><head><meta charset="utf-8"><title>' + esc(titolo) + ' — Lavagna · Una Mano Spensierata</title>' +
        '<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,700;0,900;1,700&family=DM+Sans:wght@400;700&display=swap" rel="stylesheet"><style>' + css + '</style></head><body>' +
        '<div class="testa"><div class="wm">Una Mano <em>Spensierata</em></div><div class="k">' + cosa + ' · Lavagna</div></div><h1>' + esc(titolo) + '</h1><div class="sb"></div>' + corpo +
        '<scr' + 'ipt>window.onload=function(){setTimeout(function(){window.print();},500);};</scr' + 'ipt></body></html>';
      var f = document.createElement('iframe'); f.setAttribute('aria-hidden', 'true'); f.title = 'Stampa'; f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
      document.body.appendChild(f); var dd = f.contentWindow.document; dd.open(); dd.write(html); dd.close();
      setTimeout(function () { try { f.remove(); } catch (x) {} }, 20000);
    }

  /* ---------- dettatura: si parla e gli appunti si scrivono da soli ---------- */
  function dettatura(btns, foglio, avviso) {
    btns = [].concat(btns).filter(Boolean);   // più pulsanti (in alto e in basso) comandano la stessa dettatura
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition, rec = null, attivo = false, provv = null;
    if (!SR) { btns.forEach(function (btn) { btn.addEventListener('click', function () { avviso('La dettatura funziona con Chrome, Edge e Safari: con questo browser scrivi a mano.'); }); }); return; }
    function stato(on) { attivo = on; btns.forEach(function (btn) { btn.classList.toggle('in-ascolto', on); btn.setAttribute('aria-pressed', on ? 'true' : 'false'); var sp = btn.querySelector('span'); if (sp) sp.textContent = on ? (btn.dataset.on || 'Ti ascolto… tocca per fermare') : (btn.dataset.off || 'Detta'); }); if (!on && provv) { provv.remove(); provv = null; } }
    // il testo dettato va dove c'è il cursore nella lavagna; se il cursore è altrove, in fondo
    function punto() {
      var sel = getSelection();
      if (sel && sel.rangeCount && foglio.contains(sel.anchorNode)) return sel.getRangeAt(0);
      if (foglio.classList.contains('vuota')) foglio.innerHTML = '';
      var d = document.createElement('div'); foglio.appendChild(d);
      var r = document.createRange(); r.setStart(d, 0); r.collapse(true); return r;
    }
    function scrivi(t) {
      if (!t) return;
      var r = punto(), pr = document.createRange(); pr.setStart(foglio, 0); pr.setEnd(r.startContainer, r.startOffset); var prima = pr.toString();
      var nodo = document.createTextNode((prima && !/\s$/.test(prima) ? ' ' : '') + t.trim());
      r.insertNode(nodo); r.setStartAfter(nodo); r.collapse(true);
      var sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
      foglio.dispatchEvent(new Event('input', { bubbles: true }));
      segui(nodo);
    }
    // la lavagna segue la dettatura: l'ultima parola scritta resta sempre in vista
    // (sopra il riquadro grigio con le parole che stai ancora dicendo)
    function segui(nodo) {
      var sc = foglio.closest('.ust-b') || foglio; if (!nodo || !sc) return;
      var rg = document.createRange(); rg.selectNodeContents(nodo);
      var rr = rg.getBoundingClientRect(), sr = sc.getBoundingClientRect(), margine = 96;
      if (!rr.height) return;
      if (rr.bottom > sr.bottom - margine) sc.scrollTo({ top: sc.scrollTop + rr.bottom - sr.bottom + margine, behavior: RIDUCI ? 'auto' : 'smooth' });
      else if (rr.top < sr.top + 8) sc.scrollTo({ top: sc.scrollTop + rr.top - sr.top - 8, behavior: RIDUCI ? 'auto' : 'smooth' });
    }
    btns.forEach(function (btn) {
    btn.addEventListener('mousedown', function (e) { e.preventDefault(); });   // il cursore resta dov'era nella lavagna
    btn.addEventListener('click', function () {
      if (attivo && rec) { rec.stop(); return; }
      try {
        rec = new SR(); rec.lang = 'it-IT'; rec.continuous = true; rec.interimResults = true;
        rec.onresult = function (ev) {
          var parz = '';
          for (var i = ev.resultIndex; i < ev.results.length; i++) { if (ev.results[i].isFinal) scrivi(ev.results[i][0].transcript); else parz += ev.results[i][0].transcript; }
          if (!provv) { provv = document.createElement('div'); provv.className = 'ust-provv'; provv.setAttribute('aria-live', 'polite'); (foglio.closest('.ust-p') || foglio.parentNode).appendChild(provv); }
          provv.textContent = parz; provv.hidden = !parz;
          if (parz) { var sl = getSelection(); if (sl && sl.rangeCount && foglio.contains(sl.anchorNode)) { var nn = sl.anchorNode.nodeType === 3 ? sl.anchorNode : (sl.anchorNode.childNodes[sl.anchorOffset - 1] || sl.anchorNode); segui(nn); } }
        };
        rec.onend = function () { stato(false); };
        rec.onerror = function (ev) { stato(false); if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') avviso('Il microfono è bloccato: consentilo dal lucchetto accanto all’indirizzo del sito.'); };
        rec.start(); stato(true);
        if (foglio.classList.contains('vuota')) { foglio.focus({ preventScroll: true }); }
      } catch (x) { stato(false); avviso('La dettatura non è partita: riprova.'); }
    });
    });
  }

  /* sul telefono la lavagna resta chiusa: si apre (e si richiude) toccando la sua barra */
  function lavagnaATocco(st) {
    var p = $('.ust-p[data-p="board"]', st), h = p && $('.ust-h', p); if (!h) return;
    var tit = $('b', h), giu = document.createElement('span'); giu.className = 'ust-apri'; giu.setAttribute('aria-hidden', 'true'); h.appendChild(giu);
    function segna() { var on = p.classList.contains('aperta'); h.setAttribute('aria-expanded', on ? 'true' : 'false'); giu.textContent = on ? 'Chiudi' : 'Tocca per aprire'; }
    h.setAttribute('role', 'button'); h.tabIndex = 0; segna();
    function alterna(e) {
      if (!matchMedia('(max-width:900px)').matches) return;
      if (e.target.closest('button') || e.target.closest('.ust-banco.in-grande')) return;
      p.classList.toggle('aperta'); segna();
      if (p.classList.contains('aperta')) setTimeout(function () { p.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60);
    }
    h.addEventListener('click', alterna);
    h.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); alterna(e); } });
  }

  /* =================================================================
     UN RIQUADRO IN GRANDE
     È il banco intero che viene avanti sopra la pagina: il riquadro
     scelto prende quasi tutto lo schermo, gli altri restano accanto,
     vivi. Niente viene spostato nella pagina: così video e podcast
     continuano a suonare senza ripartire.
  ================================================================= */
  var inGrande = null;
  var PRIMA = { media: 0, tr: 1, testo: 1, board: 2 };
  function riquadri(banco) { return $$('.ust-p', banco); }
  function volo(banco, cambia) {
    var prima = {}; riquadri(banco).forEach(function (p) { if (!p.classList.contains('spento')) prima[p.dataset.p] = p.getBoundingClientRect(); });
    cambia();
    if (RIDUCI) return;
    riquadri(banco).forEach(function (p) {
      var a = prima[p.dataset.p]; if (!a || !a.width || !p.animate) return;
      var b = p.getBoundingClientRect(); if (!b.width) return;
      p.style.transformOrigin = 'top left';
      p.animate([{ transform: 'translate(' + (a.left - b.left) + 'px,' + (a.top - b.top) + 'px) scale(' + (a.width / b.width) + ',' + (a.height / b.height) + ')' }, { transform: 'none' }], { duration: 440, easing: 'cubic-bezier(.2,.7,.2,1)' });
    });
  }
  function tastiGrande(banco) {
    riquadri(banco).forEach(function (p) {
      var b = $('.ust-grande', p); if (!b) return;
      var on = banco.classList.contains('in-grande') && p.classList.contains('g0'), t = on ? 'Chiudi' : 'Ingrandisci';
      b.innerHTML = on ? IC.x : IC.apri; b.title = t; b.setAttribute('aria-label', t + ': ' + $('.ust-h b', p).textContent);
    });
  }
  function postiGrande(banco, p) {
    var altri = riquadri(banco).filter(function (x) { return x !== p && !x.classList.contains('spento'); });
    altri.sort(function (a, b) { return PRIMA[a.dataset.p] - PRIMA[b.dataset.p]; });
    riquadri(banco).forEach(function (x) { x.classList.remove('g0', 'g1', 'g2'); });
    p.classList.add('g0');
    if (p.dataset.p === 'board' && !p.classList.contains('aperta')) { p.classList.add('aperta'); banco._socchiusa = p; }   // sul telefono parte chiusa
    altri.forEach(function (x, i) { x.classList.add('g' + (i + 1)); });
    banco.dataset.accanto = altri.length;
    tastiGrande(banco);
  }
  function apriGrande(banco, p) {
    volo(banco, function () {
      if (!banco.classList.contains('in-grande')) {
        // la pagina dietro resta ferma dov'è
        banco._y = scrollY;
        var posto = document.createElement('div'); posto.style.height = banco.offsetHeight + 'px'; banco.parentNode.insertBefore(posto, banco); banco._posto = posto;
        // le sezioni tengono addosso l'animazione d'ingresso, ormai finita, che imprigionerebbe il riquadro: la tolgo
        for (var c = banco.parentElement; c && c !== document.body; c = c.parentElement) { var cs = getComputedStyle(c); if (cs.animationName !== 'none' || cs.contentVisibility === 'auto') c.classList.add('ust-arrivata'); }
      }
      banco.classList.add('in-grande'); document.body.classList.add('ust-grande-on'); inGrande = banco;
      postiGrande(banco, p); scrollTo({ top: banco._y, behavior: 'instant' });
    });
    banco.dispatchEvent(new Event('ust-grande'));
  }
  function chiudiGrande() {
    var banco = inGrande; if (!banco) return; inGrande = null;
    volo(banco, function () {
      banco.classList.remove('in-grande'); document.body.classList.remove('ust-grande-on'); delete banco.dataset.accanto;
      riquadri(banco).forEach(function (p) { p.classList.remove('g0', 'g1', 'g2'); });
      if (banco._socchiusa) { banco._socchiusa.classList.remove('aperta'); banco._socchiusa = null; }
      if (banco._posto) { banco._posto.remove(); banco._posto = null; }
      scrollTo({ top: banco._y, behavior: 'instant' });
    });
    tastiGrande(banco); banco.dispatchEvent(new Event('ust-grande'));
  }
  // un riquadro è comparso o sparito mentre si sta in grande: gli altri si rimettono a posto
  function aggiornaGrande(banco) { var p = banco.classList.contains('in-grande') && $('.ust-p.g0', banco); if (p) postiGrande(banco, p); }
  function ingranditore(banco) {
    riquadri(banco).forEach(function (p) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'ust-grande'; $('.ust-h', p).appendChild(b);
      b.addEventListener('click', function (e) { e.stopPropagation(); if (banco.classList.contains('in-grande') && p.classList.contains('g0')) chiudiGrande(); else apriGrande(banco, p); });
    });
    banco.addEventListener('click', function (e) { if (e.target === banco) chiudiGrande(); });   // un tocco fuori dai riquadri
    tastiGrande(banco);
  }
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || !inGrande) return;
    // se sopra c'è un'altra finestra (tutorial, stampa, video a tutto schermo) Esc chiude prima quella
    var r = inGrande.getBoundingClientRect(), sopra = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    if (document.body.classList.contains('ust-gigante-on') || (sopra && !inGrande.contains(sopra))) return;
    e.preventDefault(); e.stopImmediatePropagation(); chiudiGrande();
  }, true);

  /* =================================================================
     LA STANZA
  ================================================================= */
  function monta(tipo, media, wrap, trascr, dati) {
    var griglia = wrap.closest('.media-notes-grid');
    if (!griglia || griglia.parentNode.querySelector('.ust[data-tipo="' + tipo + '"]')) return;
    var isVideo = media.tagName === 'VIDEO';
    var K = 'ums_stanza::' + file + '::' + tipo;
    var KL = 'ums_stanza_disposizione2::' + tipo;
    var stato = ls.get(K) || {};
    var NOMI = { media: isVideo ? 'Video' : 'Lettore', tr: 'Trascrizione', board: 'Lavagna' };
    var TITOLO = tipo === 'video' ? 'La video sintesi' : 'Il podcast della lezione';

    /* ---------- struttura ---------- */
    var st = document.createElement('div');
    st.className = 'ust notranslate-no'; st.dataset.tipo = tipo;
    st.innerHTML =
      '<div class="ust-barra">' +
        '<div class="ust-occhi" role="group" aria-label="Mostra o nascondi i riquadri"></div>' +
        '<div class="ust-azioni">' +
          '<button type="button" class="ust-pill" data-a="segui" aria-pressed="true">Segui la voce</button>' +
          '<button type="button" class="ust-pill ust-pill-vuota" data-a="ordine">Rimetti in ordine</button>' +
          '<button type="button" class="ust-aiuto" data-a="aiuto" aria-label="Come funziona la stanza">?</button>' +
        '</div>' +
      '</div>' +
      '<div class="ust-banco">' +
        '<section class="ust-p" data-p="media" aria-label="' + NOMI.media + '"><div class="ust-h">' + PRESA + '<b>' + NOMI.media + '</b><span class="ust-sub">' + esc(TITOLO) + '</span></div><div class="ust-b ust-media"></div></section>' +
        '<section class="ust-p" data-p="tr" aria-label="Trascrizione"><div class="ust-h">' + PRESA + '<b>Trascrizione</b><span class="ust-sub">' + (trascr ? 'Seleziona un pezzo per sottolinearlo' : 'Non ancora pronta') + '</span></div><div class="ust-b ust-tr" tabindex="0"></div><button type="button" class="ust-torna">Torna al punto della voce</button></section>' +
        '<section class="ust-p" data-p="board" aria-label="Lavagna"><div class="ust-h">' + PRESA + '<b>Lavagna</b><span class="ust-sub" data-conta></span><button type="button" class="ust-hbtn ust-mic" data-a="detta" aria-pressed="false" title="Detta gli appunti">' + MIC + '<span>Detta</span></button><button type="button" class="ust-hbtn" data-a="copia">Copia</button><button type="button" class="ust-hbtn ust-hbtn-oro" data-a="stampa">Stampa / PDF</button></div>' +
          '<div class="ust-b ust-sheet" contenteditable="true" spellcheck="true" data-vuota="Scrivi qui liberamente, come su un quaderno. Sottolinea un pezzo della trascrizione e arriva qui, con una freccia per il tuo appunto."></div></section>' +
        '<div class="ust-maniglia ust-mv" data-m="col" role="separator" aria-orientation="vertical" aria-label="Allarga o stringi le colonne" tabindex="0"><i></i></div>' +
        '<div class="ust-maniglia ust-mh" data-m="row" role="separator" aria-orientation="horizontal" aria-label="Allarga o stringi le righe" tabindex="0"><i></i></div>' +
      '</div>';
    griglia.parentNode.insertBefore(st, griglia); lavagnaATocco(st); ingranditore($('.ust-banco', st));
    griglia.style.display = 'none'; griglia.setAttribute('aria-hidden', 'true');

    var banco = $('.ust-banco', st), corpoMedia = $('.ust-media', st), trBox = $('.ust-tr', st), foglio = $('.ust-sheet', st), torna = $('.ust-torna', st);

    // l'indice «un argomento alla volta» della video sintesi sta nella griglia nascosta: lo porto sotto la stanza
    function portaIndice() { var ix = document.getElementById('ums-va-indice'); if (ix && griglia.contains(ix)) st.insertAdjacentElement('afterend', ix); }
    if (tipo === 'video') { portaIndice(); if (window.MutationObserver) new MutationObserver(portaIndice).observe(griglia, { childList: true, subtree: true }); }

    /* ---------- il lettore ---------- */
    media.removeAttribute('controls'); media.controls = false;
    media.setAttribute('preload', 'metadata');
    if (isVideo) {
      corpoMedia.innerHTML =
        '<div class="ust-schermo" tabindex="-1"><div class="ust-vc" role="group" aria-label="Comandi del video">' + comandi(true) + '</div></div>';
      $('.ust-schermo', corpoMedia).insertBefore(media, $('.ust-vc', corpoMedia));
    } else {
      var barre = ''; for (var i = 0; i < 26; i++) barre += '<i style="--h:' + (24 + Math.round(Math.abs(Math.sin(i * 1.27) * Math.cos(i * .41)) * 68)) + '%;--d:' + (i * .055).toFixed(2) + 's"></i>';
      corpoMedia.innerHTML =
        '<div class="ust-radio">' +
          '<p class="ust-occhiello">Il podcast</p>' +
          '<div class="ust-onde" aria-hidden="true">' + barre + '</div>' +
          '<div class="ust-ac" role="group" aria-label="Comandi del podcast">' + comandi(false) + '</div>' +
        '</div>';
      $('.ust-radio', corpoMedia).appendChild(media);
    }
    lettore();

    function comandi(video) {
      var vel = '<span class="ust-vel"><button type="button" class="ust-c ust-c-txt" data-v="vel" aria-haspopup="true" aria-label="Velocità">1×</button><span class="ust-menu" hidden>' +
        [0.75, 1, 1.25, 1.5, 1.75, 2].map(function (r) { return '<button type="button" data-r="' + r + '"' + (r === 1 ? ' class="on"' : '') + '>' + String(r).replace('.', ',') + '×</button>'; }).join('') + '</span></span>';
      var vol = '<span class="ust-vol"><button type="button" class="ust-c" data-v="muto" aria-label="Volume">' + IC.volume + '</button><input type="range" class="ust-volr" data-v="vol" min="0" max="1" step="0.05" value="1" aria-label="Volume"></span>';
      var tempo = '<span class="ust-t" data-v="ora">0:00</span><input type="range" class="ust-seek" data-v="seek" min="0" max="1000" value="0" step="1" aria-label="Posizione"><span class="ust-t" data-v="dur">0:00</span>';
      if (video) return '<button type="button" class="ust-c" data-v="play" aria-label="Riproduci">' + IC.play + '</button>' +
        '<button type="button" class="ust-c" data-v="-10" aria-label="Indietro di 10 secondi">' + IC.indietro + '</button>' +
        '<button type="button" class="ust-c" data-v="+10" aria-label="Avanti di 10 secondi">' + IC.avanti + '</button>' +
        tempo + vel + vol +
        '<button type="button" class="ust-c" data-v="full" aria-label="Schermo intero">' + IC.schermo + '</button>';
      return '<div class="ust-ac-tempo">' + tempo + '</div>' +
        '<div class="ust-ac-tasti">' + vol +
          '<button type="button" class="ust-c" data-v="-10" aria-label="Indietro di 10 secondi">' + IC.indietro + '</button>' +
          '<button type="button" class="ust-c ust-c-grande" data-v="play" aria-label="Riproduci">' + IC.play + '</button>' +
          '<button type="button" class="ust-c" data-v="+10" aria-label="Avanti di 10 secondi">' + IC.avanti + '</button>' +
          vel + '</div>';
    }
    function lettore() {
      var q = function (k) { return $('[data-v="' + k + '"]', corpoMedia); };
      var radice = isVideo ? $('.ust-schermo', corpoMedia) : $('.ust-radio', corpoMedia);
      var cercando = false, nascondi = 0;
      function suona() { var p = media.play(); if (p && p.catch) p.catch(function () {}); }
      function sync() { radice.classList.toggle('in-corso', !media.paused); q('play').setAttribute('aria-label', media.paused ? 'Riproduci' : 'Pausa'); }
      function tempo() {
        q('ora').textContent = mmss(media.currentTime); q('dur').textContent = isFinite(media.duration) ? mmss(media.duration) : '0:00';
        if (!cercando && media.duration) q('seek').value = Math.round(media.currentTime / media.duration * 1000);
        q('seek').style.setProperty('--p', (q('seek').value / 10) + '%');
      }
      function volume() { radice.classList.toggle('muto', media.muted || media.volume === 0); q('vol').value = media.muted ? 0 : media.volume; q('vol').style.setProperty('--p', (q('vol').value * 100) + '%'); }
      ['play', 'pause', 'ended'].forEach(function (e) { media.addEventListener(e, sync); });
      ['timeupdate', 'loadedmetadata', 'durationchange', 'seeked'].forEach(function (e) { media.addEventListener(e, tempo); });
      media.addEventListener('volumechange', volume);
      function alterna() { if (media.paused) suona(); else media.pause(); }
      q('play').addEventListener('click', alterna);
      if (isVideo) media.addEventListener('click', alterna);
      q('-10').addEventListener('click', function () { media.currentTime = Math.max(0, media.currentTime - 10); });
      q('+10').addEventListener('click', function () { media.currentTime = Math.min(media.duration || Infinity, media.currentTime + 10); });
      q('seek').addEventListener('input', function () { cercando = true; if (media.duration) { q('ora').textContent = mmss(this.value / 1000 * media.duration); this.style.setProperty('--p', (this.value / 10) + '%'); } });
      q('seek').addEventListener('change', function () { cercando = false; if (media.duration) media.currentTime = this.value / 1000 * media.duration; });
      q('muto').addEventListener('click', function () { if (media.muted || media.volume === 0) { media.muted = false; if (!media.volume) media.volume = .8; } else media.muted = true; });
      q('vol').addEventListener('input', function () { media.volume = +this.value; media.muted = +this.value === 0; });
      var menu = $('.ust-menu', corpoMedia);
      q('vel').addEventListener('click', function (e) { e.stopPropagation(); menu.hidden = !menu.hidden; });
      menu.addEventListener('click', function (e) { var b = e.target.closest('[data-r]'); if (!b) return; media.playbackRate = +b.dataset.r; menu.hidden = true; });
      media.addEventListener('ratechange', function () { q('vel').textContent = String(media.playbackRate).replace('.', ',') + '×'; $$('[data-r]', menu).forEach(function (x) { x.classList.toggle('on', +x.dataset.r === media.playbackRate); }); });
      document.addEventListener('click', function (e) { if (!e.target.closest || !e.target.closest('.ust-vel')) menu.hidden = true; });
      if (isVideo) {
        // schermo intero dove il browser lo permette; altrimenti il video riempie la finestra
        var casa = null;
        function grande(on) { if (on && !casa) { casa = radice.parentNode; document.body.appendChild(radice); } else if (!on && casa) { casa.appendChild(radice); casa = null; } radice.classList.toggle('ust-gigante', on); document.body.classList.toggle('ust-gigante-on', on); radice.classList.toggle('pieno', on); }
        q('full').addEventListener('click', function () {
          if (document.fullscreenElement === radice || radice.classList.contains('ust-gigante')) { if (document.fullscreenElement) document.exitFullscreen().catch(function () {}); grande(false); return; }
          var r = radice.requestFullscreen ? radice.requestFullscreen() : null;
          if (r && r.then) r.then(function () { radice.classList.add('pieno'); }, function () { grande(true); }); else grande(true);
        });
        document.addEventListener('fullscreenchange', function () { if (!document.fullscreenElement) radice.classList.remove('pieno'); });
        document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && radice.classList.contains('ust-gigante')) grande(false); });
        function sveglia() { radice.classList.add('sveglio'); clearTimeout(nascondi); nascondi = setTimeout(function () { if (!media.paused) radice.classList.remove('sveglio'); }, 2600); }
        radice.addEventListener('pointermove', sveglia); radice.addEventListener('pointerdown', sveglia); $('.ust-vc', radice).addEventListener('focusin', sveglia);
        sveglia();
      }
      radice.addEventListener('keydown', function (e) {
        if (e.target.tagName === 'INPUT') return;
        if (e.key === ' ' || e.key === 'k') { e.preventDefault(); alterna(); }
        if (e.key === 'ArrowRight') media.currentTime += 5;
        if (e.key === 'ArrowLeft') media.currentTime -= 5;
      });
      sync(); tempo(); volume();
    }

    /* ---------- la trascrizione, parola per parola ---------- */
    var parole = [], paragrafi = [];
    if (trascr) {
      var frammento = document.createDocumentFragment();
      trascr.paragrafi.forEach(function (par, ip) {
        var p = document.createElement('p'); p.dataset.p = ip;
        par.forEach(function (w, k) {
          if (k) p.appendChild(document.createTextNode(' '));
          var s = document.createElement('span'); s.className = 'ust-w'; s.dataset.i = parole.length; s.textContent = w[0];
          p.appendChild(s); parole.push({ n: s, t0: +w[1], t1: +w[2], p: ip });
        });
        frammento.appendChild(p); paragrafi.push(p);
      });
      var nota = document.createElement('p'); nota.className = 'ust-nota';
      nota.textContent = 'Trascrizione automatica: qualche parola, soprattutto i nomi propri, può essere imprecisa.';
      frammento.appendChild(nota);
      trBox.appendChild(frammento);
    } else {
      trBox.innerHTML = '<div class="ust-vuoto"><span aria-hidden="true">✎</span><p><b>La trascrizione di ' + (tipo === 'video' ? 'questo video' : 'questo podcast') + ' non è ancora pronta.</b> Arriva da sola appena il server la prepara. Intanto la lavagna funziona: scrivi i tuoi appunti mentre ' + (isVideo ? 'guardi' : 'ascolti') + '.</p></div>';
    }

    var segui = stato.segui !== false, aMano = 0, cur = -1, curP = -1, giro = 0, daSolo = false;
    var bSegui = $('[data-a="segui"]', st);
    bSegui.setAttribute('aria-pressed', segui ? 'true' : 'false');
    if (!trascr) bSegui.hidden = true;
    function indice(t) { var lo = 0, hi = parole.length - 1, r = -1; while (lo <= hi) { var m = (lo + hi) >> 1; if (parole[m].t0 <= t + .05) { r = m; lo = m + 1; } else hi = m - 1; } return r; }
    function aggiorna(forza) {
      if (!parole.length) return;
      var i = indice(media.currentTime || 0);
      if (i === cur && !forza) return;
      if (cur >= 0 && parole[cur]) parole[cur].n.classList.remove('ust-voce');
      var np = i >= 0 ? parole[i].p : -1;
      if (np !== curP) {
        if (curP >= 0) { paragrafi[curP].classList.remove('ust-ora'); $$('.ust-detta', paragrafi[curP]).forEach(function (n) { n.classList.remove('ust-detta'); }); }
        if (np >= 0) paragrafi[np].classList.add('ust-ora');
        curP = np;
      }
      if (i >= 0) {
        $$('.ust-w', paragrafi[np]).forEach(function (n) { n.classList.toggle('ust-detta', +n.dataset.i < i); });
        parole[i].n.classList.add('ust-voce');
      }
      cur = i; centra(forza);
    }
    function centra(forza) {
      if (cur < 0) { torna.classList.remove('su'); return; }
      var n = parole[cur].n, br = trBox.getBoundingClientRect(), nr = n.getBoundingClientRect(), y = nr.top - br.top, h = trBox.clientHeight;
      var vista = y > h * .08 && y < h * .7, mano = Date.now() - aMano < 5000;
      if (segui && (!mano || forza) && (!vista || forza)) {
        daSolo = true; var dove = Math.max(0, trBox.scrollTop + y - h * .32);
        if (RIDUCI) trBox.scrollTop = dove; else trBox.scrollTo({ top: dove, behavior: 'smooth' });
        setTimeout(function () { daSolo = false; }, 700);
        torna.classList.remove('su');
      } else torna.classList.toggle('su', segui && !vista && !media.paused);
    }
    ['wheel', 'touchmove', 'keydown'].forEach(function (ev) { trBox.addEventListener(ev, function () { aMano = Date.now(); }, { passive: true }); });
    trBox.addEventListener('scroll', function () { if (!daSolo) { aMano = Date.now(); centra(false); } }, { passive: true });
    torna.addEventListener('click', function () { aMano = 0; centra(true); });
    function ciclo() { aggiorna(false); giro = media.paused ? 0 : requestAnimationFrame(ciclo); }
    media.addEventListener('play', function () { if (!giro) giro = requestAnimationFrame(ciclo); });
    media.addEventListener('pause', function () { aggiorna(false); });
    media.addEventListener('seeking', function () { aMano = 0; aggiorna(true); });
    media.addEventListener('seeked', function () { aggiorna(true); });
    media.addEventListener('timeupdate', function () { if (media.paused) aggiorna(false); });
    bSegui.addEventListener('click', function () { segui = !segui; bSegui.setAttribute('aria-pressed', segui ? 'true' : 'false'); stato.segui = segui; salva(); if (segui) { aMano = 0; centra(true); } });
    // tocca una parola: la voce riparte da lì (ma non se si sta selezionando)
    trBox.addEventListener('click', function (e) {
      var w = e.target.closest && e.target.closest('.ust-w'); if (!w) return;
      var sel = getSelection(); if (sel && !sel.isCollapsed && sel.toString().trim()) return;
      var p = parole[+w.dataset.i]; if (!p) return;
      aMano = 0; media.currentTime = Math.max(0, p.t0 - .05); aggiorna(true);
    });

    /* ---------- sottolineature: lo stesso «Sottolinea» del riassunto ---------- */
    var segni = Array.isArray(stato.segni) ? stato.segni : [];
    // la prima volta riprendo le sottolineature fatte col vecchio karaoke del podcast
    if (tipo === 'podcast' && !stato.importato) {
      var vecchio = ls.get('ums_karaoke::' + file);
      if (vecchio && Array.isArray(vecchio.hl) && (!vecchio.audio || !trascr || !trascr.audio || vecchio.audio === trascr.audio)) {
        vecchio.hl.forEach(function (h) { if (segni.every(function (s) { return s.id !== h.id; })) segni.push({ id: h.id, da: h.da, a: h.a, c: h.c }); });
      }
      stato.importato = true;
    }
    function colore() {
      try { if (typeof hlActiveColor !== 'undefined' && hlActiveColor) return hlActiveColor; } catch (e) {}   // eslint-disable-line no-undef
      var sw = $('.hl-swatch.active, .hl-swatch.selected'); return (sw && sw.dataset.color) || '#FFF176';
    }
    function avviso(t) { try { if (typeof showToast === 'function') showToast(t, 'retry'); } catch (e) {} }   // eslint-disable-line no-undef
    // avvolge le parole da..a (anche su più paragrafi: un <mark> per paragrafo, stesso id)
    function disegna(s) {
      if (!parole[s.da] || !parole[s.a]) return false;
      for (var k = s.da; k <= s.a; k++) if (parole[k].n.parentNode !== paragrafi[parole[k].p]) return false;   // già dentro un'altra sottolineatura
      var gruppi = {};
      for (k = s.da; k <= s.a; k++) { var pp = parole[k].p; (gruppi[pp] = gruppi[pp] || []).push(k); }
      Object.keys(gruppi).forEach(function (pp) {
        var g = gruppi[pp], primo = parole[g[0]].n, ultimo = parole[g[g.length - 1]].n;
        var m = document.createElement('mark'); m.className = 'highlighted-text ust-mark'; m.dataset.hlId = s.id; m.style.backgroundColor = s.c;
        primo.parentNode.insertBefore(m, primo);
        var n = primo; while (n) { var dopo = n.nextSibling; m.appendChild(n); if (n === ultimo) break; n = dopo; }
      });
      return true;
    }
    function cancella(id) {
      $$('mark.ust-mark[data-hl-id="' + id + '"]', trBox).forEach(function (m) { var p = m.parentNode; while (m.firstChild) p.insertBefore(m.firstChild, m); p.removeChild(m); });
      segni = segni.filter(function (s) { return s.id !== id; }); stato.segni = segni; salva();
    }
    segni = segni.filter(function (s) { return disegna(s); });
    stato.segni = segni;
    function paroleSelezionate(r) { return parole.filter(function (p) { return r.intersectsNode(p.n); }); }
    document.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('#floating-highlighter .hl-add, #floating-highlighter .hl-remove');
      if (!b) return;
      var sel = getSelection(); if (!sel || !sel.rangeCount) return;
      var r = sel.getRangeAt(0);
      if (foglio.contains(r.commonAncestorContainer)) { e.stopPropagation(); e.preventDefault(); nascondiPenna(); return; }
      if (!trBox.contains(r.commonAncestorContainer) && !(trBox.contains(r.startContainer) && trBox.contains(r.endContainer))) return;   // fuori dalla stanza: ci pensa il sito
      e.stopPropagation(); e.preventDefault(); nascondiPenna();
      if (b.classList.contains('hl-remove')) {
        var a = r.startContainer.nodeType === 3 ? r.startContainer.parentNode : r.startContainer;
        var m = a.closest && a.closest('mark.ust-mark');
        if (m) { var id = m.dataset.hlId; cancella(id); L.togli(id); }
        sel.removeAllRanges(); return;
      }
      var ws = paroleSelezionate(r); if (!ws.length) { sel.removeAllRanges(); return; }
      var s = { id: 'ust_' + Date.now(), da: +ws[0].n.dataset.i, a: +ws[ws.length - 1].n.dataset.i, c: colore() };
      sel.removeAllRanges();
      if (!disegna(s)) { avviso('Questo pezzo è già in parte sottolineato: rimuovi prima l’altra sottolineatura.'); return; }
      segni.push(s); stato.segni = segni; salva();
      var testo = ws.map(function (p) { return p.n.textContent; }).join(' ');
      aggiungiSegno(testo, s.c, s.id);
      $$('mark.ust-mark[data-hl-id="' + s.id + '"]', trBox).forEach(function (m) { m.classList.add('ust-pulsa'); setTimeout(function () { m.classList.remove('ust-pulsa'); }, 900); });
    }, true);
    function nascondiPenna() { var f = document.getElementById('floating-highlighter'); if (f) f.style.display = 'none'; }
    // nella lavagna si scrive: il pulsante «Sottolinea» lì non serve
    document.addEventListener('selectionchange', function () {
      var sel = getSelection(); if (!sel || !sel.rangeCount) return;
      if (foglio.contains(sel.anchorNode)) setTimeout(nascondiPenna, 300);
    });

    /* ---------- la lavagna ---------- */
    var lavagna = Array.isArray(stato.lavagna) ? stato.lavagna : null;
    if (!lavagna) {
      // gli appunti scritti prima nel vecchio box restano: diventano la prima pagina della lavagna
      var vecchiaArea = $('.notes-area', griglia);
      lavagna = vecchiaArea && vecchiaArea.value.trim() ? [{ t: 'x', x: vecchiaArea.value.trim() }] : [];
    }
    var L = creaLavagna(foglio, {
      iniziale: lavagna, conta: $('[data-conta]', st), cancella: function (id) { cancella(id); },
      salva: function (a) { stato.lavagna = a; salva(); },
      mostra: function () { if (D.off.indexOf('board') >= 0) { D.off.splice(D.off.indexOf('board'), 1); applica(true); } }
    });
    var aggiungiSegno = L.aggiungi, serializza = L.serializza;
    // il microfono anche in fondo alla lavagna, come nel riassunto
    var piede = document.createElement('div'); piede.className = 'ust-piede';
    piede.innerHTML = '<button type="button" class="ust-mic ust-mic-giu" data-on="Ti ascolto… tocca per fermare" data-off="Detta i tuoi appunti" aria-pressed="false">' + MIC + '<span>Detta i tuoi appunti</span></button>';
    $('.ust-p[data-p="board"]', st).appendChild(piede);
    dettatura([$('[data-a="detta"]', st), $('.ust-mic-giu', st)], foglio, avviso);

    /* ---------- copia e stampa della lavagna ---------- */
    function testoLavagna() { return L.righe().map(function (c) { return c.t === 'q' ? '“' + c.q + '”' + (c.n ? '\n→ ' + senzaSegni(c.n) : '') : senzaSegni(c.x); }).join('\n\n'); }
    function stampa() { stampaLavagna(dati.titolo_lezione, tipo === 'video' ? 'Video sintesi' : 'Podcast', L.righe()); }

    /* ---------- i riquadri: scambia, allarga, nascondi ---------- */
    var TUTTI = ['media', 'tr', 'board'];
    var BASE = tipo === 'video' ? { order: ['media', 'tr', 'board'], off: [], cf: .6, rf: .52 } : { order: ['tr', 'board', 'media'], off: [], cf: .6, rf: .76 };
    var D = (function () {
      var s = ls.get(KL);
      if (s && Array.isArray(s.order) && s.order.length === 3 && TUTTI.every(function (x) { return s.order.indexOf(x) >= 0; }))
        return { order: s.order, off: (s.off || []).filter(function (x) { return TUTTI.indexOf(x) >= 0; }).slice(0, 2), cf: +s.cf || BASE.cf, rf: +s.rf || BASE.rf };
      return JSON.parse(JSON.stringify(BASE));
    })();
    var AREE = { 3: ['a', 'b', 'c'], 2: ['a', 'b'], 1: ['a'] };
    function salvaD() { ls.set(KL, D); }
    function foto() { var f = {}; $$('.ust-p', banco).forEach(function (p) { if (!p.classList.contains('spento')) f[p.dataset.p] = p.getBoundingClientRect(); }); return f; }
    // senza trascrizione il suo riquadro non esiste proprio: restano video (o lettore) e lavagna
    function spenti() { return trascr ? D.off : D.off.concat(['tr']); }
    function applica(anima) {
      var vis = D.order.filter(function (id) { return spenti().indexOf(id) < 0; }), prima = anima ? foto() : null;
      banco.dataset.posti = vis.length;
      banco.style.setProperty('--cf', D.cf + 'fr'); banco.style.setProperty('--cf2', (1 - D.cf) + 'fr');
      banco.style.setProperty('--rf', D.rf + 'fr'); banco.style.setProperty('--rf2', (1 - D.rf) + 'fr');
      $$('.ust-p', banco).forEach(function (p) {
        var id = p.dataset.p, on = vis.indexOf(id) >= 0;
        p.classList.toggle('spento', !on); p.style.gridArea = on ? AREE[vis.length][vis.indexOf(id)] : '';
      });
      $('.ust-occhi', st).innerHTML = D.order.filter(function (id) { return trascr || id !== 'tr'; }).map(function (id) {
        var off = D.off.indexOf(id) >= 0;
        return '<button type="button" data-occhio="' + id + '" aria-pressed="' + !off + '" class="' + (off ? 'spento' : '') + '">' + (off ? IC.occhio0 : IC.occhio) + '<span>' + NOMI[id] + '</span></button>';
      }).join('');
      requestAnimationFrame(maniglie); aggiornaGrande(banco);
      if (prima && !RIDUCI) $$('.ust-p', banco).forEach(function (p) {
        var a = prima[p.dataset.p]; if (!a || p.classList.contains('spento') || !p.animate) return;
        var b = p.getBoundingClientRect(); if (!b.width) return;
        var dx = a.left - b.left, dy = a.top - b.top, sx = a.width / b.width, sy = a.height / b.height;
        if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(sx - 1) < .01 && Math.abs(sy - 1) < .01) return;
        p.style.transformOrigin = 'top left';
        p.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + sx + ',' + sy + ')' }, { transform: 'none' }], { duration: 440, easing: 'cubic-bezier(.2,.7,.2,1)' });
      });
      setTimeout(function () { maniglie(); aMano = 0; if (cur >= 0) centra(true); }, anima ? 480 : 60);
    }
    // le maniglie si mettono sul confine fra i riquadri visibili
    function maniglie() {
      var mv = $('.ust-mv', banco), mh = $('.ust-mh', banco);
      var vis = D.order.filter(function (id) { return spenti().indexOf(id) < 0; });
      mv.hidden = mh.hidden = true;
      if (stretto() || vis.length < 2) return;
      var B = banco.getBoundingClientRect();
      var R = vis.map(function (id) { return $('.ust-p[data-p="' + id + '"]', banco).getBoundingClientRect(); });
      var A = R[0], Bb = R[1];
      mv.hidden = false;
      mv.style.left = ((A.right + Bb.left) / 2 - B.left) + 'px'; mv.style.top = (A.top - B.top) + 'px'; mv.style.height = A.height + 'px';
      if (vis.length === 3) {
        var C = R[2]; mh.hidden = false;
        if (tipo === 'video') { mh.style.top = ((Bb.bottom + C.top) / 2 - B.top) + 'px'; mh.style.left = (Bb.left - B.left) + 'px'; mh.style.width = Bb.width + 'px'; }
        else { mh.style.top = ((A.bottom + C.top) / 2 - B.top) + 'px'; mh.style.left = (C.left - B.left) + 'px'; mh.style.width = C.width + 'px'; }
      }
    }
    if (window.ResizeObserver) new ResizeObserver(function () { maniglie(); }).observe(banco);
    addEventListener('resize', maniglie);
    // aprendo o chiudendo in grande la trascrizione resta sul punto della voce
    banco.addEventListener('ust-grande', function () { setTimeout(function () { maniglie(); aMano = 0; if (cur >= 0) centra(true); }, 480); });
    function limita(v, a, b) { return Math.max(a, Math.min(b, v)); }
    $$('.ust-maniglia', banco).forEach(function (m) {
      m.addEventListener('pointerdown', function (e) {
        e.preventDefault(); m.setPointerCapture(e.pointerId); m.classList.add('presa'); banco.classList.add('ridimensiona', m.dataset.m === 'col' ? 'r-col' : 'r-row');
        function sposta(ev) {
          var B = banco.getBoundingClientRect();
          if (m.dataset.m === 'col') D.cf = limita((ev.clientX - B.left) / B.width, .26, .76);
          else D.rf = limita((ev.clientY - B.top) / B.height, .25, .78);
          banco.style.setProperty('--cf', D.cf + 'fr'); banco.style.setProperty('--cf2', (1 - D.cf) + 'fr');
          banco.style.setProperty('--rf', D.rf + 'fr'); banco.style.setProperty('--rf2', (1 - D.rf) + 'fr');
          maniglie();
        }
        function molla() { m.removeEventListener('pointermove', sposta); m.classList.remove('presa'); banco.classList.remove('ridimensiona', 'r-col', 'r-row'); salvaD(); aMano = 0; if (cur >= 0) centra(true); }
        m.addEventListener('pointermove', sposta); m.addEventListener('pointerup', molla, { once: true }); m.addEventListener('pointercancel', molla, { once: true });
      });
      m.addEventListener('dblclick', function () { if (m.dataset.m === 'col') D.cf = BASE.cf; else D.rf = BASE.rf; salvaD(); applica(true); });
      m.addEventListener('keydown', function (e) {
        var d = { ArrowLeft: -.03, ArrowUp: -.03, ArrowRight: .03, ArrowDown: .03 }[e.key]; if (!d) return; e.preventDefault();
        if (m.dataset.m === 'col') D.cf = limita(D.cf + d, .26, .76); else D.rf = limita(D.rf + d, .25, .78);
        salvaD(); applica(false);
      });
    });
    $('.ust-occhi', st).addEventListener('click', function (e) {
      var b = e.target.closest('[data-occhio]'); if (!b) return;
      var id = b.dataset.occhio, i = D.off.indexOf(id);
      if (i >= 0) D.off.splice(i, 1);
      else { if (D.order.filter(function (x) { return spenti().indexOf(x) < 0; }).length <= 1) { avviso('Almeno un riquadro resta acceso.'); return; } D.off.push(id); }
      salvaD(); applica(true);
    });
    // scambio: si prende un riquadro dalla sua barra e lo si lascia su un altro
    banco.addEventListener('pointerdown', function (e) {
      if (stretto() || banco.classList.contains('in-grande')) return;
      var h = e.target.closest('.ust-h'); if (!h || e.target.closest('button')) return;
      var p = h.closest('.ust-p'), fant = document.createElement('div'), dest = null;
      fant.className = 'ust-fantasma'; fant.textContent = NOMI[p.dataset.p]; document.body.appendChild(fant);
      p.classList.add('preso'); banco.classList.add('trascina');
      function mv(ev) {
        fant.style.left = ev.clientX + 'px'; fant.style.top = ev.clientY + 'px'; fant.style.opacity = 1;
        var u = document.elementFromPoint(ev.clientX, ev.clientY), d = u && u.closest('.ust-banco .ust-p:not(.spento)');
        if (dest && dest !== d) dest.classList.remove('meta'); dest = d && d !== p && banco.contains(d) ? d : null; if (dest) dest.classList.add('meta');
      }
      function su() {
        removeEventListener('pointermove', mv); banco.classList.remove('trascina'); p.classList.remove('preso'); fant.remove();
        if (dest) { dest.classList.remove('meta'); var a = D.order.indexOf(p.dataset.p), b = D.order.indexOf(dest.dataset.p), t = D.order[a]; D.order[a] = D.order[b]; D.order[b] = t; salvaD(); applica(true); }
      }
      addEventListener('pointermove', mv); addEventListener('pointerup', su, { once: true }); e.preventDefault();
    });

    /* ---------- barra ---------- */
    st.addEventListener('click', function (e) {
      var b = e.target.closest('[data-a]'); if (!b) return;
      var a = b.dataset.a;
      if (a === 'ordine') { D = JSON.parse(JSON.stringify(BASE)); salvaD(); applica(true); }
      if (a === 'aiuto') tutorial();
      if (a === 'stampa') stampa();
      if (a === 'copia') { var t = testoLavagna(); try { navigator.clipboard.writeText(t).then(function () { b.textContent = 'Copiato'; setTimeout(function () { b.textContent = 'Copia'; }, 1600); }, function () {}); } catch (x) {} }
    });

    /* ---------- il tutorial ---------- */
    function arte() {
      // tre riquadri che si scambiano, si allargano, si nascondono: la stessa geometria della stanza
      var W = 320, H = 240, P = 8, G = 8;
      function geo(cf, rf, ord, off) {
        var vis = ord.filter(function (id) { return off.indexOf(id) < 0; }), r = {}, iw = W - 2 * P - G, ih = H - 2 * P - G;
        var c1 = iw * cf, c2 = iw - c1, r1 = ih * rf, r2 = ih - r1;
        var slot = vis.length === 3
          ? (tipo === 'video'
            ? [[P, P, c1, H - 2 * P], [P + c1 + G, P, c2, r1], [P + c1 + G, P + r1 + G, c2, r2]]
            : [[P, P, c1, r1], [P + c1 + G, P, c2, r1], [P, P + r1 + G, W - 2 * P, r2]])
          : vis.length === 2 ? [[P, P, c1, H - 2 * P], [P + c1 + G, P, c2, H - 2 * P]] : [[P, P, W - 2 * P, H - 2 * P]];
        ord.forEach(function (id) { var k = vis.indexOf(id); r[id] = k >= 0 ? slot[k].concat(1) : null; });
        return r;
      }
      var o = BASE.order, sw = [o[1], o[0], o[2]], senza = ['board'];
      var STATI = [geo(BASE.cf, BASE.rf, o, []), geo(BASE.cf, BASE.rf, sw, []), geo(BASE.cf, BASE.rf, sw, []), geo(BASE.cf, BASE.rf, o, []),
        geo(.4, BASE.rf, o, []), geo(.74, BASE.rf, o, []), geo(BASE.cf, BASE.rf, o, []), geo(BASE.cf, BASE.rf, o, senza), geo(BASE.cf, BASE.rf, o, senza), geo(BASE.cf, BASE.rf, o, [])];
      // un riquadro spento resta dov'era ma svanisce
      STATI.forEach(function (s, i) { TUTTI.forEach(function (id) { if (!s[id]) { var prev = STATI[i - 1] ? STATI[i - 1][id] : STATI[0][id]; s[id] = prev.slice(0, 4).concat(0); } }); });
      var KT = '0;.1;.2;.3;.4;.52;.64;.74;.86;1', DUR = 11, SPL = new Array(9).fill('.2 .7 .2 1').join(';');
      function an(at, v) { return '<animate attributeName="' + at + '" dur="' + DUR + 's" repeatCount="indefinite" calcMode="spline" keyTimes="' + KT + '" keySplines="' + SPL + '" values="' + v + '"/>'; }
      function vals(id, k) { return STATI.map(function (s) { return +s[id][k].toFixed(1); }).join(';'); }
      var COL = { media: '#1A2F4F', tr: '#2A4A72', board: '#C8A96E' };
      var out = '';
      TUTTI.forEach(function (id) {
        out += '<g>' + an('opacity', vals(id, 4)) +
          '<rect rx="12" fill="#F7F4EF" stroke="#E8E4DC">' + an('x', vals(id, 0)) + an('y', vals(id, 1)) + an('width', vals(id, 2)) + an('height', vals(id, 3)) + '</rect>' +
          '<rect rx="7" height="14" fill="' + COL[id] + '">' + an('x', vals(id, 0)) + an('y', vals(id, 1)) + an('width', vals(id, 2)) + '</rect>' +
          '<rect rx="3" height="5" fill="' + (id === 'board' ? '#1A2F4F' : '#C8A96E') + '" opacity=".55">' + an('x', STATI.map(function (s) { return +(s[id][0] + 12).toFixed(1); }).join(';')) + an('y', STATI.map(function (s) { return +(s[id][1] + s[id][3] / 2).toFixed(1); }).join(';')) + an('width', STATI.map(function (s) { return +Math.max(10, s[id][2] - 24).toFixed(1); }).join(';')) + '</rect></g>';
      });
      // la maniglia dorata che si sposta quando le colonne cambiano misura
      out += '<rect width="4" rx="2" fill="#E8D5AA">' + an('x', STATI.map(function (s) { return +(s[o[0]][0] + s[o[0]][2] + 2).toFixed(1); }).join(';')) + an('y', vals(o[0], 1)) + an('height', vals(o[0], 3)) + an('opacity', '0;0;0;0;1;1;1;0;0;0') + '</rect>';
      return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="I riquadri si scambiano, si allargano e si nascondono">' + out + '</svg>';
    }
    function tutorial() {
      var passi = [];
      if (!stretto()) passi.push(
        ['Scambia.', 'Trascina un riquadro dalla sua barra sopra un altro.'],
        ['Allarga o stringi.', 'Trascina le maniglie dorate; doppio clic per tornare com’era.'],
        ['Mostra o nascondi.', 'Con gli occhi in alto; «Rimetti in ordine» riporta tutto all’inizio.']);
      passi.push(['Ingrandisci.', 'Con le due frecce un riquadro si apre in grande e ' + (isVideo ? 'il video' : 'la voce') + ' non si ferma. X o Esc per chiudere.']);
      if (trascr) passi.push(
        ['Sottolinea.', 'Seleziona nella trascrizione e premi «Sottolinea»: finisce nella lavagna.'],
        ['Riparti da una parola.', 'Toccala e ' + (isVideo ? 'il video riparte' : 'la voce riparte') + ' da lì.']);
      else passi.push(['Scrivi mentre ' + (isVideo ? 'guardi.' : 'ascolti.'), 'La lavagna è il tuo quaderno.']);
      passi.push(
        ['Si salva da solo.', 'Su questo dispositivo.']);
      if (window.umsTutorial) window.umsTutorial({ k: tipo === 'video' ? 'Video sintesi' : 'Il podcast', titolo: 'La tua stanza di studio', arte: arte(), passi: passi, dove: function () { return $('[data-a="aiuto"]', st); }, fine: function () { ls.set('ums_stanza_tutorial', 1); } });
    }
    // la prima volta che la stanza si vede davvero, il tutorial parte da solo
    if (!ls.get('ums_stanza_tutorial') && window.IntersectionObserver) {
      var io = new IntersectionObserver(function (en) {
        if (en.some(function (x) { return x.isIntersecting && x.intersectionRatio > .35; }) && !ls.get('ums_stanza_tutorial') && !document.getElementById('ums-tut')) {
          io.disconnect(); setTimeout(tutorial, 500);
        }
      }, { threshold: [.35] });
      io.observe(banco);
    }

    // quando si apre la sezione, la stanza si sistema sotto la barra in alto: tutta in vista, senza scorrere
    var sezione = st.closest('.accordion-content');
    if (sezione && window.MutationObserver) {
      var aperta = sezione.classList.contains('active');
      new MutationObserver(function () {
        var ora = sezione.classList.contains('active');
        if (ora && !aperta && !stretto()) setTimeout(function () { st.scrollIntoView({ behavior: RIDUCI ? 'auto' : 'smooth', block: 'start' }); }, 420);
        aperta = ora;
      }).observe(sezione, { attributes: true, attributeFilter: ['class'] });
    }

    var ultimoS = { v: impronta(stato) };
    function salva() { salvaStanza(K, file + '::' + tipo, stato, ultimoS); }
    salva();
    applica(false);
  }

  /* =================================================================
     IL RIASSUNTO NELLA STESSA STANZA
     Testo del riassunto a sinistra, lavagna a destra (al posto del
     vecchio blocco appunti). La lavagna è la stessa di sempre: le frasi
     sottolineate ci arrivano con la freccia per l'appunto, sotto si
     scrive liberamente. Salvataggi, sincronizzazione e stampa restano
     quelli del sito: qui cambiano solo il posto e l'aspetto.
     I due riquadri si scambiano, si allargano e si nascondono.
  ================================================================= */
  (function aspettaRiassunto(n) {
    var griglia = document.getElementById('riass-grid'), cont = document.getElementById('dyn-riassuntone-container');
    var wb = document.getElementById('smart-whiteboard'), note = document.getElementById('riassuntone-notes-widget');
    if (griglia && cont && wb && note && cont.parentElement && cont.parentElement.parentElement === griglia) { stile(); dopoCloud(function () { montaRiassunto(griglia, cont, wb, note); }); return; }
    if (n < 150) setTimeout(function () { aspettaRiassunto(n + 1); }, 200);
  })(0);

  function montaRiassunto(griglia, cont, wb, noteBox) {
    if (document.querySelector('.ust[data-tipo="riassunto"]')) return;
    var KL = 'ums_stanza_disposizione2::riassunto';
    var NOMI = { testo: 'Riassunto', board: 'Lavagna' };
    var colonna = cont.parentElement, suggerimento = griglia.querySelector('.wb-hint');
    var area = noteBox.querySelector('.notes-area');

    var st = document.createElement('div');
    st.className = 'ust'; st.dataset.tipo = 'riassunto';
    st.innerHTML =
      '<div class="ust-barra"><div class="ust-occhi" role="group" aria-label="Mostra o nascondi i riquadri"></div>' +
        '<div class="ust-azioni"><button type="button" class="ust-pill ust-pill-vuota" data-a="ordine">Rimetti in ordine</button><button type="button" class="ust-aiuto" data-a="aiuto" aria-label="Come funziona">?</button></div></div>' +
      '<div class="ust-banco">' +
        '<section class="ust-p" data-p="testo" aria-label="Riassunto"><div class="ust-h">' + PRESA + '<b>Riassunto</b><span class="ust-sub">Seleziona una frase per sottolinearla</span></div><div class="ust-b ust-testo"></div></section>' +
        '<section class="ust-p" data-p="board" aria-label="Lavagna"><div class="ust-h">' + PRESA + '<b>Lavagna</b><span class="ust-sub" data-conta></span><button type="button" class="ust-hbtn ust-mic" data-a="detta" aria-pressed="false" title="Detta gli appunti">' + MIC + '<span>Detta</span></button><button type="button" class="ust-hbtn" data-a="copia">Copia</button><button type="button" class="ust-hbtn ust-hbtn-oro" data-a="stampa">Stampa / PDF</button></div><div class="ust-b ust-lav"></div></section>' +
        '<div class="ust-maniglia ust-mv" data-m="col" role="separator" aria-orientation="vertical" aria-label="Allarga o stringi le colonne" tabindex="0"><i></i></div>' +
        '<div class="ust-maniglia ust-mh" data-m="row" hidden><i></i></div>' +
      '</div>';
    griglia.parentNode.insertBefore(st, griglia); lavagnaATocco(st); ingranditore($('.ust-banco', st));
    var banco = $('.ust-banco', st), corpoT = $('.ust-testo', st), lav = $('.ust-lav', st);

    // il testo vero si sposta nel riquadro di sinistra: tutto quello che già funziona continua a funzionare
    corpoT.appendChild(colonna);
    if (suggerimento) lav.appendChild(suggerimento);
    var foglio = document.createElement('div');
    foglio.className = 'ust-sheet'; foglio.contentEditable = 'true'; foglio.spellcheck = true;
    foglio.dataset.vuota = 'Scrivi qui liberamente, come su un quaderno. Sottolinea una frase del riassunto e arriva qui, con una freccia per il tuo appunto.';
    lav.appendChild(foglio);
    // il microfono anche in basso, sempre a portata, accanto a quello che stai scrivendo
    var piede = document.createElement('div'); piede.className = 'ust-piede';
    piede.innerHTML = '<button type="button" class="ust-mic ust-mic-giu" data-on="Ti ascolto… tocca per fermare" data-off="Detta i tuoi appunti" aria-pressed="false">' + MIC + '<span>Detta i tuoi appunti</span></button>';
    $('.ust-p[data-p="board"]', st).appendChild(piede);
    griglia.style.display = 'none'; griglia.setAttribute('aria-hidden', 'true');
    // la vecchia finestra «Studia con la lavagna» non serve più: questa è la stessa cosa, sempre aperta
    (function nascondiStudia(k) { var b = document.getElementById('ums-studio-btn'); if (b) b.style.display = 'none'; else if (k < 60) setTimeout(function () { nascondiStudia(k + 1); }, 300); })(0);

    /* La lavagna è quella del podcast. Dietro le quinte il sito continua a
       tenere le sue righe (salvataggio, sincronizzazione, «Rimuovi»): qui le
       sottolineature e gli appunti si tengono allineati in tutte e due le direzioni. */
    var K = 'ums_stanza::' + file + '::riassunto', stato = ls.get(K) || {};
    var ultimoR = { v: impronta(stato) };
    var wbBody = document.getElementById('wb-body');
    function righeSito() { return $$('.wb-row', wbBody); }
    function dallaRiga(r) { return { t: 'q', id: r.dataset.hlId, q: ($('.wb-hl-text', r) || {}).textContent || '', c: r.dataset.hlColor || '#FFF176', n: (($('.wb-note-input', r) || {}).value || '').trim() }; }
    var iniziale = Array.isArray(stato.lavagna) ? stato.lavagna : null;
    if (!iniziale) {
      // la prima volta: le sottolineature di prima con i loro appunti, poi gli appunti del vecchio blocco
      iniziale = righeSito().map(dallaRiga);
      if (area && area.value.trim()) iniziale.push({ t: 'x', x: area.value.trim() });
    }
    var scrivendoNoi = false;
    var L = creaLavagna(foglio, {
      iniziale: iniziale, conta: $('[data-conta]', st),
      cancella: function (id) { try { if (typeof wbDeleteEntry === 'function') wbDeleteEntry(id); } catch (x) {} },   // eslint-disable-line no-undef
      mostra: function () { if (D.off.indexOf('board') >= 0) { D.off = []; salvaD(); applica(true); } },
      salva: function (a) {
        stato.lavagna = a; salvaStanza(K, file + '::riassunto', stato, ultimoR);
        // gli appunti tornano anche nelle righe del sito e nel vecchio blocco, così salvataggio e sincronizzazione li hanno
        scrivendoNoi = true;
        a.forEach(function (c) {
          if (c.t !== 'q') return;
          var inp = $('.wb-row[data-hl-id="' + c.id + '"] .wb-note-input', wbBody);
          if (inp && inp.value !== senzaSegni(c.n)) { inp.value = senzaSegni(c.n); inp.dispatchEvent(new Event('input', { bubbles: true })); }
        });
        if (area) { var lib = a.filter(function (c) { return c.t === 'x'; }).map(function (c) { return senzaSegni(c.x); }).join('\n\n'); if (area.value !== lib) { area.value = lib; area.dispatchEvent(new Event('input', { bubbles: true })); } }
        scrivendoNoi = false;
      }
    });
    if (Array.isArray(stato.lavagna) && !stato._t) salvaStanza(K, file + '::riassunto', stato, ultimoR);   // appunti di prima: vanno anche online
    dettatura([$('[data-a="detta"]', st), $('.ust-mic-giu', st)], foglio, avviso);
    function avviso(t) { try { if (typeof showToast === 'function') showToast(t, 'retry'); } catch (e) {} }   // eslint-disable-line no-undef
    // il sito aggiunge o toglie righe (nuova sottolineatura, «Rimuovi», ripristino all'apertura): la lavagna segue
    var pronti = false, attesaR = 0; setTimeout(function () { pronti = true; allinea(); }, 3500);
    function allinea(nuove) {
      var ids = righeSito().map(function (r) { return r.dataset.hlId; }), qui = L.ids();
      righeSito().forEach(function (r) {
        if (qui.indexOf(r.dataset.hlId) >= 0) return;
        var c = dallaRiga(r), viva = pronti && nuove && nuove.indexOf(r) >= 0;
        L.aggiungi(c.q, c.c, c.id, c.n, !viva);
      });
      if (pronti) qui.forEach(function (id) { if (id && ids.indexOf(id) < 0) L.togli(id); });
    }
    if (window.MutationObserver) new MutationObserver(function (ms) {
      if (scrivendoNoi) return;
      var nuove = []; ms.forEach(function (x) { Array.prototype.forEach.call(x.addedNodes, function (n) { if (n.classList && n.classList.contains('wb-row')) nuove.push(n); }); });
      clearTimeout(attesaR); attesaR = setTimeout(function () { allinea(nuove); }, nuove.length && pronti ? 30 : 500);
    }).observe(wbBody, { childList: true });
    allinea();
    /* «Un paragrafo alla volta»: come prima, ogni freccia mostra il paragrafo intero, fino
       al punto. Il riquadro del testo cresce quanto serve (niente pagine, niente scorrimento
       dentro il riquadro) e si allarga; la lavagna accanto resta ferma in vista. */
    function paraOn() { return document.body.classList.contains('ums-para-on'); }
    if (window.MutationObserver) {
      var eraOn = paraOn();
      new MutationObserver(function () {
        var on = paraOn(); if (on === eraOn) return; eraOn = on;
        if (on) { var cf = Math.max(D.cf, .72); banco.style.setProperty('--cf', cf + 'fr'); banco.style.setProperty('--cf2', (1 - cf) + 'fr'); setTimeout(maniglia, 60); }
        else applica(false);
      }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    }

    // nella lavagna si scrive: il pulsante «Sottolinea» lì non serve
    document.addEventListener('selectionchange', function () {
      var sel = getSelection(); if (!sel || !sel.rangeCount) return;
      if (foglio.contains(sel.anchorNode)) setTimeout(function () { var f = document.getElementById('floating-highlighter'); if (f) f.style.display = 'none'; }, 300);
    });

    st.addEventListener('click', function (e) {
      var b = e.target.closest('[data-a]'); if (!b) return;
      var a = b.dataset.a;
      if (a === 'stampa') stampaLavagna(($('#dyn-title') || {}).textContent ? ($('#dyn-title').textContent || '').replace(/\s+/g, ' ').trim() : 'Lezione', 'Riassuntone', L.righe());
      if (a === 'copia') {
        var t = L.righe().map(function (c) { return c.t === 'q' ? '“' + c.q + '”' + (c.n ? '\n→ ' + senzaSegni(c.n) : '') : senzaSegni(c.x); }).join('\n\n');
        try { navigator.clipboard.writeText(t).then(function () { b.textContent = 'Copiato'; setTimeout(function () { b.textContent = 'Copia'; }, 1600); }, function () {}); } catch (x) {}
      }
      if (a === 'ordine') { D = { order: ['testo', 'board'], off: [], cf: .62 }; salvaD(); applica(true); }
      if (a === 'aiuto') tutorial();
    });

    /* ---------- disposizione: scambia, allarga, nascondi ---------- */
    var D = ls.get(KL);
    if (!D || !Array.isArray(D.order) || D.order.length !== 2) D = { order: ['testo', 'board'], off: [], cf: .62 };
    function salvaD() { ls.set(KL, D); }
    function applica(anima) {
      var vis = D.order.filter(function (id) { return D.off.indexOf(id) < 0; });
      var prima = {}; if (anima) $$('.ust-p', banco).forEach(function (p) { prima[p.dataset.p] = p.getBoundingClientRect(); });
      banco.dataset.posti = vis.length;
      banco.style.setProperty('--cf', D.cf + 'fr'); banco.style.setProperty('--cf2', (1 - D.cf) + 'fr');
      $$('.ust-p', banco).forEach(function (p) { var on = vis.indexOf(p.dataset.p) >= 0; p.classList.toggle('spento', !on); p.style.gridArea = on ? ['a', 'b'][vis.indexOf(p.dataset.p)] : ''; });
      $('.ust-occhi', st).innerHTML = D.order.map(function (id) { var off = D.off.indexOf(id) >= 0; return '<button type="button" data-occhio="' + id + '" aria-pressed="' + !off + '" class="' + (off ? 'spento' : '') + '">' + (off ? IC.occhio0 : IC.occhio) + '<span>' + NOMI[id] + '</span></button>'; }).join('');
      aggiornaGrande(banco);
      if (anima && !RIDUCI) $$('.ust-p', banco).forEach(function (p) {
        var a = prima[p.dataset.p]; if (!a || !a.width || p.classList.contains('spento') || !p.animate) return;
        var b = p.getBoundingClientRect(); if (!b.width) return;
        p.style.transformOrigin = 'top left';
        p.animate([{ transform: 'translate(' + (a.left - b.left) + 'px,' + (a.top - b.top) + 'px) scale(' + (a.width / b.width) + ',' + (a.height / b.height) + ')' }, { transform: 'none' }], { duration: 440, easing: 'cubic-bezier(.2,.7,.2,1)' });
      });
      setTimeout(maniglia, anima ? 480 : 40);
    }
    function maniglia() {
      var mv = $('.ust-mv', banco), vis = D.order.filter(function (id) { return D.off.indexOf(id) < 0; });
      mv.hidden = stretto() || vis.length < 2; if (mv.hidden) return;
      var B = banco.getBoundingClientRect(), A = $('.ust-p[data-p="' + vis[0] + '"]', banco).getBoundingClientRect(), C = $('.ust-p[data-p="' + vis[1] + '"]', banco).getBoundingClientRect();
      mv.style.left = ((A.right + C.left) / 2 - B.left) + 'px'; mv.style.top = (A.top - B.top) + 'px'; mv.style.height = A.height + 'px';
    }
    if (window.ResizeObserver) new ResizeObserver(maniglia).observe(banco);
    addEventListener('resize', maniglia);
    banco.addEventListener('ust-grande', function () { setTimeout(maniglia, 480); });
    var mv = $('.ust-mv', banco);
    mv.addEventListener('pointerdown', function (e) {
      e.preventDefault(); mv.setPointerCapture(e.pointerId); mv.classList.add('presa'); banco.classList.add('ridimensiona', 'r-col');
      function sposta(ev) { var B = banco.getBoundingClientRect(); D.cf = Math.max(.3, Math.min(.78, (ev.clientX - B.left) / B.width)); banco.style.setProperty('--cf', D.cf + 'fr'); banco.style.setProperty('--cf2', (1 - D.cf) + 'fr'); maniglia(); }
      function molla() { mv.removeEventListener('pointermove', sposta); mv.classList.remove('presa'); banco.classList.remove('ridimensiona', 'r-col'); salvaD(); }
      mv.addEventListener('pointermove', sposta); mv.addEventListener('pointerup', molla, { once: true }); mv.addEventListener('pointercancel', molla, { once: true });
    });
    mv.addEventListener('dblclick', function () { D.cf = .62; salvaD(); applica(true); });
    mv.addEventListener('keydown', function (e) { var d = { ArrowLeft: -.03, ArrowRight: .03 }[e.key]; if (!d) return; e.preventDefault(); D.cf = Math.max(.3, Math.min(.78, D.cf + d)); salvaD(); applica(false); });
    $('.ust-occhi', st).addEventListener('click', function (e) {
      var b = e.target.closest('[data-occhio]'); if (!b) return;
      var id = b.dataset.occhio, i = D.off.indexOf(id);
      if (i >= 0) D.off.splice(i, 1); else { if (D.off.length >= 1) return; D.off.push(id); }
      salvaD(); applica(true);
    });
    banco.addEventListener('pointerdown', function (e) {
      if (stretto() || banco.classList.contains('in-grande')) return;
      var h = e.target.closest('.ust-h'); if (!h || e.target.closest('button')) return;
      var p = h.closest('.ust-p'), fant = document.createElement('div'), dest = null;
      fant.className = 'ust-fantasma'; fant.textContent = NOMI[p.dataset.p]; document.body.appendChild(fant);
      p.classList.add('preso'); banco.classList.add('trascina');
      function m(ev) { fant.style.left = ev.clientX + 'px'; fant.style.top = ev.clientY + 'px'; fant.style.opacity = 1; var u = document.elementFromPoint(ev.clientX, ev.clientY), d = u && u.closest('.ust-p:not(.spento)'); if (dest && dest !== d) dest.classList.remove('meta'); dest = d && d !== p && banco.contains(d) ? d : null; if (dest) dest.classList.add('meta'); }
      function su() { removeEventListener('pointermove', m); banco.classList.remove('trascina'); p.classList.remove('preso'); fant.remove(); if (dest) { dest.classList.remove('meta'); D.order.reverse(); salvaD(); applica(true); } }
      addEventListener('pointermove', m); addEventListener('pointerup', su, { once: true }); e.preventDefault();
    });

    function tutorial() {
      var passi = [];
      passi.push(['Ingrandisci.', 'Con le due frecce il riquadro si apre in grande, l’altro resta accanto. X o Esc per chiudere.']);
      if (!stretto()) passi.push(['Allarga o stringi.', 'Trascina la maniglia dorata; doppio clic per tornare com’era.'], ['Scambia.', 'Trascina un riquadro dalla sua barra sopra l’altro.'], ['Mostra o nascondi.', 'Con gli occhi in alto.']);
      passi.push(['Sottolinea.', 'Seleziona una frase del riassunto e premi «Sottolinea»: finisce nella lavagna.'], ['Scrivi o detta.', 'Accanto alla freccia, sotto, dove vuoi: è il tuo quaderno. Col microfono detti invece di scrivere.'], ['Stampa.', 'La lavagna diventa un foglio di ripasso.']);
      var arte = '<svg viewBox="0 0 320 240" role="img" aria-label="Riassunto e lavagna affiancati"><g><rect x="8" y="8" rx="12" height="224" fill="#F7F4EF" stroke="#E8E4DC"><animate attributeName="width" dur="6s" repeatCount="indefinite" values="180;120;220;180" keyTimes="0;.33;.66;1"/></rect><rect x="8" y="8" rx="7" height="14" fill="#1A2F4F"><animate attributeName="width" dur="6s" repeatCount="indefinite" values="180;120;220;180" keyTimes="0;.33;.66;1"/></rect></g>' +
        '<g><rect y="8" rx="12" height="224" fill="#F7F4EF" stroke="#E8E4DC"><animate attributeName="x" dur="6s" repeatCount="indefinite" values="196;136;236;196" keyTimes="0;.33;.66;1"/><animate attributeName="width" dur="6s" repeatCount="indefinite" values="116;176;76;116" keyTimes="0;.33;.66;1"/></rect><rect y="8" rx="7" height="14" fill="#C8A96E"><animate attributeName="x" dur="6s" repeatCount="indefinite" values="196;136;236;196" keyTimes="0;.33;.66;1"/><animate attributeName="width" dur="6s" repeatCount="indefinite" values="116;176;76;116" keyTimes="0;.33;.66;1"/></rect></g>' +
        '<rect y="90" width="4" height="60" rx="2" fill="#E8D5AA"><animate attributeName="x" dur="6s" repeatCount="indefinite" values="190;130;230;190" keyTimes="0;.33;.66;1"/></rect></svg>';
      if (window.umsTutorial) window.umsTutorial({ k: 'Il Riassuntone', titolo: 'Riassunto e lavagna, fianco a fianco', arte: arte, passi: passi, dove: function () { return $('[data-a="aiuto"]', st); }, fine: function () { ls.set('ums_stanza_tutorial_riass', 1); } });
    }
    if (!ls.get('ums_stanza_tutorial_riass') && window.IntersectionObserver) {
      var io = new IntersectionObserver(function (en) { if (en.some(function (x) { return x.isIntersecting && x.intersectionRatio > .35; }) && !document.getElementById('ums-tut')) { io.disconnect(); setTimeout(tutorial, 500); } }, { threshold: [.35] });
      io.observe(banco);
    }
    var sezione = st.closest('.accordion-content');
    if (sezione && window.MutationObserver) {
      var aperta = sezione.classList.contains('active');
      new MutationObserver(function () { var ora = sezione.classList.contains('active'); if (ora && !aperta && !stretto()) setTimeout(function () { st.scrollIntoView({ behavior: RIDUCI ? 'auto' : 'smooth', block: 'start' }); }, 420); aperta = ora; }).observe(sezione, { attributes: true, attributeFilter: ['class'] });
    }
    applica(false);
  }

  /* =================================================================
     LO STILE (tutto qui, come faceva il vecchio karaoke)
  ================================================================= */
  function stile() {
    if (document.getElementById('ust-stile')) return;
    var css = [
      '.ust{margin:0 0 6px;font-family:var(--font-body);color:var(--body);--ust-h:max(440px,calc(100vh - var(--topbar-h,62px) - 92px));scroll-margin-top:calc(var(--topbar-h,62px) + 14px)}',
      '@supports (height:100dvh){.ust{--ust-h:max(440px,calc(100dvh - var(--topbar-h,62px) - 92px))}}',
      '.ust-barra{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin:0 0 14px}',
      '.ust-occhi,.ust-azioni{display:flex;gap:6px;flex-wrap:wrap;align-items:center}',
      '.ust-occhi button{display:inline-flex;align-items:center;gap:7px;height:38px;padding:0 15px 0 11px;border-radius:999px;border:1px solid var(--navy);background:var(--navy);color:#fff;font:700 .8rem var(--font-body);cursor:pointer;transition:background .2s,color .2s,border-color .2s}',
      '.ust-occhi button svg{width:18px;height:18px;fill:none;stroke:var(--gold-lt);stroke-width:1.9;stroke-linecap:round}',
      '.ust-occhi button.spento{background:transparent;color:var(--sub);border-color:var(--dust)}.ust-occhi button.spento svg{stroke:currentColor}',
      '.ust-pill{height:38px;padding:0 15px;border-radius:999px;border:1px solid var(--gold);background:#fff;color:var(--navy);font:700 .8rem var(--font-body);cursor:pointer;transition:background .2s,color .2s}',
      '.ust-pill[aria-pressed="true"]{background:var(--gold);color:var(--night);border-color:var(--gold)}',
      '.ust-pill-vuota{border-color:var(--dust);color:var(--sub)}.ust-pill:hover{border-color:var(--navy)}',
      '.ust-aiuto{width:38px;height:38px;border-radius:50%;border:1px solid var(--gold);background:transparent;color:var(--gold-dk);font:700 1.05rem var(--font-display);cursor:pointer}',
      '.ust-aiuto:hover{background:var(--gold);color:var(--night)}',
      /* il banco */
      '.ust-banco{position:relative;display:grid;gap:14px;height:var(--ust-h);grid-template-columns:minmax(0,var(--cf,1.5fr)) minmax(0,var(--cf2,1fr));grid-template-rows:minmax(0,var(--rf,1fr)) minmax(0,var(--rf2,1fr))}',
      '.ust[data-tipo="video"] .ust-banco[data-posti="3"]{grid-template-areas:"a b" "a c"}',
      '.ust[data-tipo="podcast"] .ust-banco[data-posti="3"]{grid-template-areas:"a b" "c c"}',
      '.ust-banco[data-posti="2"]{grid-template-rows:minmax(0,1fr);grid-template-areas:"a b"}',
      '.ust-banco[data-posti="1"]{grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,1fr);grid-template-areas:"a"}',
      '.ust-p{position:relative;display:flex;flex-direction:column;min-width:0;min-height:0;background:#fff;border:1px solid var(--dust);border-radius:var(--r-lg);overflow:hidden;box-shadow:var(--shadow-card);outline:3px solid transparent;outline-offset:2px;transition:outline-color .2s,opacity .2s}',
      '.ust-p.spento{display:none}.ust-p.preso{opacity:.45}.ust-p.meta{outline-color:var(--gold)}',
      '.ust-h{flex:none;display:flex;align-items:center;gap:10px;height:46px;padding:0 10px 0 14px;color:#fff;cursor:grab;user-select:none;-webkit-user-select:none;touch-action:none}',
      '.ust-p[data-p="media"] .ust-h{background:var(--navy)}',
      '.ust-p[data-p="tr"] .ust-h{background:var(--navy-lt)}',
      '.ust-p[data-p="testo"] .ust-h{background:var(--navy-lt)}',
      '.ust-p[data-p="board"] .ust-h{background:var(--gold);color:var(--night)}',
      '.ust-h b{font:700 1rem var(--font-display);white-space:nowrap}',
      '.ust-sub{flex:1;min-width:0;font-size:.74rem;font-weight:600;opacity:.78;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.ust-presa{display:grid;grid-template-columns:repeat(2,4px);gap:3px;opacity:.7}.ust-presa i{width:4px;height:4px;border-radius:50%;background:currentColor}',
      '.ust-hbtn{flex:none;height:30px;padding:0 12px;border-radius:999px;border:0;background:rgba(26,47,79,.12);color:var(--night);font:700 .74rem var(--font-body);cursor:pointer}',
      '.ust-hbtn-oro{background:var(--navy);color:#fff}',
      '.ust-mic{display:inline-flex;align-items:center;gap:5px;padding:0 11px 0 9px}',
      '.ust-mic svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round}',
      '.ust-mic.in-ascolto{background:#C0392B;color:#fff;animation:ustMic 1.4s ease-in-out infinite}',
      '@keyframes ustMic{0%,100%{box-shadow:0 0 0 0 rgba(192,57,43,.5)}50%{box-shadow:0 0 0 6px rgba(192,57,43,0)}}',
      '.ust-p{container-type:inline-size}',
      '@container (max-width:470px){.ust-h .ust-sub{display:none}.ust-h .ust-mic span{display:none}.ust-h .ust-mic{padding:0 8px}}',
      '@container (max-width:330px){.ust-h [data-a="copia"]{display:none}}',
      '.ust-apri{display:none}',
      '.ust-provv{position:absolute;left:14px;right:14px;bottom:14px;z-index:3;padding:10px 14px;border-radius:12px;background:var(--navy);color:#fff;font-size:.9rem;line-height:1.5;box-shadow:var(--shadow-lift);font-style:italic}',
      '.ust-provv[hidden]{display:none}',
      '.ust-piede{flex:none;display:flex;justify-content:center;padding:10px 14px;border-top:1px solid var(--dust);background:#fff}',
      '.ust-mic-giu{height:44px;padding:0 20px 0 16px;border-radius:999px;border:1px solid var(--gold);background:var(--ivory);color:var(--navy);font:700 .86rem var(--font-body);cursor:pointer;transition:background .2s,color .2s}',
      '.ust-mic-giu:hover{background:var(--navy);color:#fff;border-color:var(--navy)}',
      '.ust-mic-giu svg{width:18px;height:18px}',
      '.night-mode .ust-piede{background:#1C1F27;border-color:#2C3140}.night-mode .ust-mic-giu{background:#20232B;color:#E8E4DC}',
      '.ust-p[data-p="board"] .ust-provv{bottom:76px}',
      '.ust-lav{position:relative}.ust-lav .ust-sheet{flex:1 0 auto;min-height:60%;overflow:visible;background-color:transparent}',
      '.ust-b{flex:1;min-height:0;overflow:auto}',
      '.ust-p[data-p="board"]{position:relative}',
      '.ust-banco.trascina,.ust-banco.trascina *{cursor:grabbing!important}',
      '.ust-banco.ridimensiona{user-select:none;-webkit-user-select:none}.ust-banco.r-col,.ust-banco.r-col *{cursor:col-resize!important}.ust-banco.r-row,.ust-banco.r-row *{cursor:row-resize!important}',
      '.ust-fantasma{position:fixed;z-index:100000004;transform:translate(-50%,-50%) rotate(-2deg);padding:10px 18px;border-radius:999px;background:var(--navy);color:#fff;font:700 .9rem var(--font-display);pointer-events:none;opacity:0;box-shadow:var(--shadow-lift)}',
      /* maniglie */
      '.ust-maniglia{position:absolute;z-index:3;display:grid;place-items:center;touch-action:none}',
      '.ust-mv{width:14px;margin-left:-7px;cursor:col-resize}.ust-mh{height:14px;margin-top:-7px;cursor:row-resize}',
      '.ust-maniglia i{display:block;border-radius:3px;background:var(--gold-lt);transition:background .2s,transform .25s cubic-bezier(.34,1.56,.64,1)}',
      '.ust-mv i{width:5px;height:54px}.ust-mh i{width:54px;height:5px}',
      '.ust-maniglia:hover i,.ust-maniglia.presa i,.ust-maniglia:focus-visible i{background:var(--gold)}.ust-mv:hover i,.ust-mv.presa i{transform:scaleY(1.4)}.ust-mh:hover i,.ust-mh.presa i{transform:scaleX(1.4)}',
      '.ust-maniglia:focus-visible{outline:none}.ust-maniglia[hidden]{display:none}',
      /* video */
      '.ust-media{display:flex;flex-direction:column;background:#0F1117}',
      '.ust-schermo{position:relative;flex:1;min-height:0;display:grid;place-items:center;background:#000;outline:none;container-type:inline-size}',
      '@container (max-width:560px){.ust-vc .ust-volr{display:none}.ust-vc [data-v="dur"]{display:none}}',
      '@container (max-width:400px){.ust-vc [data-v="-10"],.ust-vc [data-v="+10"]{display:none}}',
      '.ust-schermo video{width:100%;height:100%;object-fit:contain;display:block;background:#000}',
      '.ust-vc{position:absolute;left:10px;right:10px;bottom:10px;display:flex;align-items:center;gap:6px;padding:7px 10px;border-radius:14px;background:rgba(15,17,23,.72);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);color:#fff;opacity:0;transform:translateY(6px);transition:opacity .25s,transform .25s}',
      '.ust-schermo.sveglio .ust-vc,.ust-schermo:not(.in-corso) .ust-vc,.ust-vc:focus-within{opacity:1;transform:none}',
      '.ust-c{flex:none;width:36px;height:36px;border:0;border-radius:50%;background:transparent;color:inherit;display:grid;place-items:center;cursor:pointer;transition:background .15s}',
      '.ust-c:hover{background:rgba(255,255,255,.14)}',
      '.ust-c svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}',
      '.ust-c[data-v="play"] svg path{fill:currentColor;stroke:none}',
      '.ust-c .i-pausa,.in-corso .ust-c .i-play{display:none}.in-corso .ust-c .i-pausa{display:block}',
      '.ust-c .i-muto,.muto .ust-c .i-onda{display:none}.muto .ust-c .i-muto{display:block}',
      '.ust-c .i-esci,.pieno .ust-c .i-full{display:none}.pieno .ust-c .i-esci{display:block}',
      '.ust-c-txt{width:auto;min-width:40px;padding:0 8px;border-radius:999px;font:700 .78rem var(--font-body)}',
      '.ust-t{flex:none;font:600 .74rem var(--font-body);font-variant-numeric:tabular-nums;opacity:.85}',
      '.ust-seek,.ust-volr{-webkit-appearance:none;appearance:none;height:5px;border-radius:3px;background:linear-gradient(to right,var(--gold) var(--p,0%),rgba(255,255,255,.25) var(--p,0%));cursor:pointer}',
      '.ust-seek{flex:1;min-width:60px}.ust-volr{width:70px}',
      '.ust-seek::-webkit-slider-thumb,.ust-volr::-webkit-slider-thumb{-webkit-appearance:none;width:14px;height:14px;border-radius:50%;background:#fff;box-shadow:0 0 0 3px rgba(200,169,110,.5)}',
      '.ust-seek::-moz-range-thumb,.ust-volr::-moz-range-thumb{width:14px;height:14px;border:0;border-radius:50%;background:#fff}',
      '.ust-vol{display:inline-flex;align-items:center;gap:2px}',
      '.ust-vel{position:relative}',
      '.ust-menu{position:absolute;bottom:calc(100% + 8px);right:0;z-index:5;display:flex;flex-direction:column;padding:5px;border-radius:12px;background:#1C1F27;box-shadow:var(--shadow-lift)}',
      '.ust-menu[hidden]{display:none}',
      '.ust-menu button{border:0;background:none;color:#E8E4DC;font:600 .8rem var(--font-body);padding:7px 14px;border-radius:8px;cursor:pointer;text-align:left}',
      '.ust-menu button:hover{background:rgba(255,255,255,.1)}.ust-menu button.on{color:var(--gold)}',
      '.ust-schermo.ust-gigante{position:fixed;inset:0;z-index:100000003}',
      'body.ust-gigante-on{overflow:hidden}',
      /* podcast */
      '.ust-radio{position:relative;flex:1;min-height:0;display:flex;flex-direction:column;justify-content:center;gap:14px;padding:24px 26px;color:#fff;background:radial-gradient(120% 90% at 85% 0%,rgba(200,169,110,.28),transparent 60%),linear-gradient(160deg,#22395E,#14213A);overflow:hidden}',
      '.ust-radio audio{display:none}',
      '.ust-radio .ust-occhiello{color:var(--gold-lt)!important;font-family:var(--font-body)!important;font-size:.68rem!important;letter-spacing:.22em!important;word-spacing:normal!important;line-height:1.4!important;background:none!important}',
      '.ust-occhiello{margin:0;font-size:.68rem;font-weight:700;letter-spacing:.22em;text-transform:uppercase;color:var(--gold-lt)}',
      '.ust-titolo{margin:0;font:700 clamp(1.05rem,1.6vw,1.45rem)/1.2 var(--font-display);color:#fff;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}',
      '.ust-onde{display:flex;align-items:center;gap:4px;height:64px}',
      '.ust-onde i{flex:1;max-width:7px;height:var(--h);border-radius:3px;background:rgba(232,213,170,.55);transform:scaleY(.35);transition:transform .4s ease}',
      '.ust-onde i:nth-child(4n){background:var(--gold)}',
      '.in-corso .ust-onde i{animation:ustOnda 1.3s var(--d) ease-in-out infinite alternate}',
      '@keyframes ustOnda{from{transform:scaleY(.3)}to{transform:scaleY(1)}}',
      '.ust-ac{display:flex;flex-direction:column;gap:10px}',
      '.ust-ac-tempo{display:flex;align-items:center;gap:10px}',
      '.ust-ac-tasti{display:flex;align-items:center;justify-content:space-between;gap:4px}',
      '.ust-c-grande{width:60px;height:60px;background:var(--gold);color:var(--night);box-shadow:0 10px 26px -8px rgba(200,169,110,.8);transition:transform .3s cubic-bezier(.34,1.56,.64,1)}',
      '.ust-c-grande:hover{background:var(--gold-lt);transform:scale(1.06)}.ust-c-grande svg{width:26px;height:26px}',
      '.ust-radio .ust-volr{width:56px}',
      /* lettore basso e largo (in fondo alla stanza): tutto su una riga */
      '.ust[data-tipo="podcast"] .ust-media{container-type:size}',
      '@container (max-height:300px){',
      '.ust-radio{flex-direction:row;align-items:center;gap:26px;padding:12px 26px}',
      '.ust-occhiello,.ust-onde{display:none}',
      '.ust-titolo{flex:0 1 280px;font-size:1.05rem;-webkit-line-clamp:2}',
      '.ust-ac{flex:1;flex-direction:row;align-items:center;gap:22px}',
      '.ust-ac-tempo{flex:1;order:2}.ust-ac-tasti{order:1;gap:6px;justify-content:flex-start}',
      '.ust-c-grande{width:52px;height:52px}',
      '}',
      '@container (max-height:300px) and (max-width:720px){.ust-titolo{display:none}}',
      /* trascrizione */
      '.ust-tr{padding:10px 22px 60px;font-size:1.02rem;line-height:1.85;color:var(--body);background:#fff}',
      '.ust-tr p{margin:0 0 12px;padding:6px 10px;border-radius:10px;transition:background-color .4s,box-shadow .4s}',
      '.ust-tr p.ust-ora{background:var(--ivory);box-shadow:inset 3px 0 0 var(--gold);color:var(--ink)}',
      '.ust-w{border-radius:4px;cursor:pointer;transition:background-color .12s,color .12s}',
      '.ust-w:hover{text-decoration:underline;text-decoration-color:var(--gold-lt);text-underline-offset:4px}',
      '.ust-w.ust-detta{color:var(--ink)}',
      '.ust-w.ust-voce{background:var(--gold-lt);color:var(--ink);box-shadow:0 0 0 2px var(--gold-lt)}',
      '.ust-tr mark.ust-mark{padding:0 1px;border-radius:3px;color:inherit}',
      '.ust-tr mark.ust-mark .ust-w.ust-voce{box-shadow:0 0 0 2px var(--navy)}',
      '.ust-tr mark.ust-pulsa{animation:ustPulsa .9s ease}@keyframes ustPulsa{0%{filter:brightness(.82)}100%{filter:none}}',
      '.ust-nota{font-size:.76rem!important;color:var(--sub);line-height:1.5!important;padding:8px 10px 0!important;border-top:1px solid var(--dust);border-radius:0!important}',
      '.ust-vuoto{display:flex;gap:14px;align-items:flex-start;margin:22px 4px;padding:18px 20px;border-radius:16px;background:var(--ivory);color:var(--body);font-size:.95rem;line-height:1.6}',
      '.ust-vuoto span{font-size:1.4rem;color:var(--gold-dk)}.ust-vuoto p{margin:0}',
      '.ust-torna{position:absolute;left:50%;bottom:16px;transform:translate(-50%,10px);z-index:2;padding:9px 16px;border-radius:999px;border:0;background:var(--navy);color:#fff;font:600 .8rem var(--font-body);cursor:pointer;box-shadow:var(--shadow-lift);opacity:0;pointer-events:none;transition:opacity .25s,transform .25s}',
      '.ust-torna.su{opacity:1;pointer-events:auto;transform:translate(-50%,0)}',
      /* lavagna */
      '.ust-sheet{padding:16px 22px 40px;font-size:1rem;line-height:1.8;outline:none;color:var(--ink);background-color:#FFFDF8;background-image:linear-gradient(transparent calc(1.8em - 1px),var(--dust) 1px);background-size:100% 1.8em;background-position:0 16px;background-attachment:local}',
      '.ust-sheet.vuota::before{content:attr(data-vuota);display:block;max-width:34em;color:var(--sub);pointer-events:none}',
      '.zn-riga{margin:6px 0 8px}.zn-riga.entra .zn-q{animation:znEntra .5s cubic-bezier(.16,1,.3,1)}',
      '@keyframes znEntra{from{transform:translateY(8px);opacity:0}}',
      '.zn-q{display:inline-flex;align-items:flex-start;gap:6px;max-width:100%;padding:4px 6px 4px 12px;border-radius:10px;background:color-mix(in srgb,var(--c,#FFF176) 45%,#fff);box-shadow:inset 4px 0 0 var(--c,#FFF176);color:var(--ink);font-weight:600;vertical-align:top}',
      '.zn-f::before{content:"\\201C"}.zn-f::after{content:"\\201D"}',
      '.zn-x{flex:none;width:22px;height:22px;margin-top:2px;border:0;border-radius:50%;background:transparent;color:var(--sub);cursor:pointer;display:grid;place-items:center}',
      '.zn-x svg{width:12px;height:12px;stroke:currentColor;stroke-width:2.4;fill:none}.zn-x:hover{background:rgba(26,47,79,.1)}',
      '.zn-a{display:inline-block;margin:0 6px 0 10px;color:var(--gold-dk);font-weight:800}',
      'mark.zn-hl{color:inherit;padding:0 2px;border-radius:3px}',
      '.night-mode mark.zn-hl{color:#1C1C22}',
      '.zn-barra{position:fixed;z-index:100000006;display:flex;gap:4px;padding:5px;border-radius:999px;background:var(--navy);box-shadow:var(--shadow-lift);opacity:0;pointer-events:none;transform:translateY(6px);transition:opacity .15s,transform .2s}',
      '.zn-barra.on{opacity:1;pointer-events:auto;transform:none}',
      'body.zn-sel #floating-highlighter{display:none!important}',
      '.zn-barra button{height:34px;padding:0 14px;border:0;border-radius:999px;background:transparent;color:#fff;font:700 .8rem var(--font-body);cursor:pointer}',
      '.zn-barra button:hover{background:rgba(255,255,255,.14)}',
      '.zn-barra button.oro{background:var(--gold);color:var(--night)}',
      '.zn-barra [data-z="togli"]{display:none}.zn-barra.con-togli [data-z="togli"]{display:block}',
      /* riassunto nella stanza */
      '.ust-testo{display:flex;flex-direction:column;overflow:hidden;padding:0}',
      '.ust-testo > div{flex:1;min-height:0;display:flex;flex-direction:column;padding:16px 24px 0}',
      '.ust-testo #ums-slide-toggle-box{flex:none}',
      '.ust-testo #dyn-riassuntone-container{flex:1;min-height:0;max-height:none!important;max-width:none;overflow:auto!important;padding:0 14px 40px 0;border-bottom:0!important}',
      '.ust-testo #dyn-riassuntone-container > *{max-width:68ch}',
      /* un paragrafo alla volta: il riquadro cresce col paragrafo, la lavagna resta in vista accanto */
      'body.ums-para-on .ust[data-tipo="riassunto"] .ust-banco{height:auto;min-height:var(--ust-h);align-items:start}',
      'body.ums-para-on .ust[data-tipo="riassunto"] .ust-p[data-p="testo"]{overflow:visible}',
      'body.ums-para-on .ust-testo,body.ums-para-on .ust-testo > div{overflow:visible;min-height:0}',
      'body.ums-para-on .ust-testo #dyn-riassuntone-container{overflow:visible!important;max-height:none!important;flex:none}',
      'body.ums-para-on .ust[data-tipo="riassunto"] .ust-p[data-p="board"]{position:sticky;top:calc(var(--topbar-h,62px) + 14px);height:calc(100vh - var(--topbar-h,62px) - 80px);height:calc(100dvh - var(--topbar-h,62px) - 80px)}',
      '.ust-lav{display:flex;flex-direction:column;background-color:#FFFDF8}',
      '.ust-lav .wb-hint{flex:none;margin:0!important;padding:8px 16px!important;border:0!important;border-bottom:1px solid var(--dust)!important;border-radius:0!important;background:#fff!important;text-align:left!important;box-shadow:none!important}',
      '.ust-lav .wb-hint > span{display:none!important}',
      '.ust-lav .hl-palette-row{margin:0!important;display:flex;align-items:center;gap:10px;flex-wrap:wrap}',
      '.ust-lav .hl-palette-micro{font-size:.68rem;color:var(--sub);letter-spacing:.06em}','.ust-lav .hl-palette-row{justify-content:flex-start!important}','.ust-lav .hl-palette-swatches{display:flex;gap:8px}',
      '.ust-lav #smart-whiteboard{flex:none;height:auto!important;max-height:none!important;margin:0!important;border:0!important;box-shadow:none!important;background:transparent!important;border-radius:0!important;padding:0!important;display:block!important;position:static!important}',
      '.ust-lav .wb-header,.ust-lav .wb-footer,.ust-lav .wb-scroll-btns{display:none!important}',
      '.ust-lav .wb-body-wrap{border:0!important;position:static!important;height:auto!important;max-height:none!important;overflow:visible!important;padding:0!important;background:transparent!important}',
      '.ust-lav .wb-body{border:0!important;position:static!important;inset:auto!important;max-height:none!important;height:auto!important;overflow:visible!important;padding:12px 18px 0!important;background:transparent!important}',
      '.ust-lav .wb-vuota{display:none!important}',
      '.ust-lav .wb-row{display:flex!important;flex-wrap:wrap;align-items:flex-start;gap:6px 8px;margin:4px 0 10px!important;padding:0!important;border:0!important;background:transparent!important;position:relative}',
      '.ust-lav .wb-hl-swatch{display:none!important}',
      '.ust-lav .wb-hl-text{flex:0 1 auto;max-width:100%;padding:5px 12px!important;border-radius:10px!important;font-weight:600;color:var(--ink)!important;line-height:1.5!important;font-size:.95rem!important;margin:0!important;box-shadow:inset 4px 0 0 rgba(0,0,0,.12)}',
      '.ust-lav .wb-note-container{flex:1 1 220px;display:flex!important;align-items:flex-start;gap:8px;margin:0!important;padding:0!important}',
      '.ust-lav .wb-note-arrow{color:var(--gold-dk)!important;font-weight:800;font-size:1.05rem;line-height:1.7}',
      '.ust-lav .wb-note-input{flex:1;border:0!important;background:transparent!important;font:inherit;font-size:.98rem!important;line-height:1.7!important;color:var(--ink)!important;padding:2px 0!important;min-height:0;resize:none;outline:none;box-shadow:none!important}',
      '.ust-lav .wb-del-btn{position:static!important;flex:none;order:5;margin-left:auto;width:22px;height:22px;border-radius:50%;border:0;background:transparent;color:var(--sub);cursor:pointer;line-height:1;font-size:1.1rem;padding:0}',
      '.ust-lav textarea.ust-liberi{flex:1 0 auto;display:block;width:100%;min-height:160px;margin:0;border:0;outline:none;resize:none;padding:8px 18px 30px;font:inherit;font-size:1rem;line-height:1.8;color:var(--ink);background-color:transparent;background-image:linear-gradient(transparent calc(1.8em - 1px),var(--dust) 1px);background-size:100% 1.8em;background-position:0 8px;background-attachment:local;box-shadow:none;border-radius:0}',
      '.ust-lav textarea.ust-liberi::placeholder{color:var(--sub)}',
      '.ust-lav .wb-row.entra .wb-hl-text{animation:znEntra .5s cubic-bezier(.16,1,.3,1)}',
      '@media (min-width:901px){body:has(.ust[data-tipo="riassunto"]) #ums-wb-chip{display:none!important}}',
      '.night-mode .ust-lav{background-color:#181B22}',
      '.night-mode .ust-lav .wb-hint{background:#1C1F27;border-color:#2C3140}',
      '.night-mode .ust-lav .wb-note-input,.night-mode .ust-lav textarea.ust-liberi{color:#E8E4DC!important}',
      '.night-mode .ust-lav textarea.ust-liberi{background-image:linear-gradient(transparent calc(1.8em - 1px),#2C3140 1px)}',
      '.night-mode .ust-testo{background:#1C1F27}',
      '@media (max-width:900px){.ust-testo > div{padding:14px 14px 0}.ust-testo #dyn-riassuntone-container{max-height:none!important;overflow:visible!important}.ust-p[data-p="testo"] .ust-b{height:auto;flex:none;overflow:visible}.ust-p[data-p="board"] .ust-b{height:auto;min-height:46vh}}',
      /* barre di scorrimento sempre visibili, con le frecce su e giù da cliccare */
      '.ust :is(.ust-b:not(.ust-media):not(.ust-testo), .ust-testo #dyn-riassuntone-container){overflow-y:scroll;scrollbar-gutter:stable}',
      '@supports not selector(::-webkit-scrollbar){.ust :is(.ust-b:not(.ust-media):not(.ust-testo), .ust-testo #dyn-riassuntone-container){scrollbar-width:auto;scrollbar-color:var(--gold) var(--ivory-dk)}}',
      '.ust :is(.ust-b:not(.ust-media):not(.ust-testo), .ust-testo #dyn-riassuntone-container)::-webkit-scrollbar{width:16px;display:block}',
      '.ust :is(.ust-b:not(.ust-media):not(.ust-testo), .ust-testo #dyn-riassuntone-container)::-webkit-scrollbar-track{background:var(--ivory-dk);border-left:1px solid var(--dust)}',
      '.ust :is(.ust-b:not(.ust-media):not(.ust-testo), .ust-testo #dyn-riassuntone-container)::-webkit-scrollbar-thumb{background:var(--gold);border-radius:8px;border:3px solid var(--ivory-dk);min-height:44px}',
      '.ust :is(.ust-b:not(.ust-media):not(.ust-testo), .ust-testo #dyn-riassuntone-container)::-webkit-scrollbar-thumb:hover{background:var(--gold-dk)}',
      '.ust :is(.ust-b:not(.ust-media):not(.ust-testo), .ust-testo #dyn-riassuntone-container)::-webkit-scrollbar-button:single-button{display:block;height:18px;background-color:var(--ivory-dk);background-repeat:no-repeat;background-position:center;background-size:11px;border-left:1px solid var(--dust)}',
      '.ust :is(.ust-b:not(.ust-media):not(.ust-testo), .ust-testo #dyn-riassuntone-container)::-webkit-scrollbar-button:single-button:vertical:decrement{background-image:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 12 12%27%3E%3Cpath d=%27M2.5 8 6 4.2 9.5 8%27 fill=%27none%27 stroke=%27%231A2F4F%27 stroke-width=%271.8%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27/%3E%3C/svg%3E")}',
      '.ust :is(.ust-b:not(.ust-media):not(.ust-testo), .ust-testo #dyn-riassuntone-container)::-webkit-scrollbar-button:single-button:vertical:increment{background-image:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 12 12%27%3E%3Cpath d=%27M2.5 4 6 7.8 9.5 4%27 fill=%27none%27 stroke=%27%231A2F4F%27 stroke-width=%271.8%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27/%3E%3C/svg%3E")}',
      '.ust :is(.ust-b:not(.ust-media):not(.ust-testo), .ust-testo #dyn-riassuntone-container)::-webkit-scrollbar-button:single-button:hover{background-color:var(--gold-lt)}',
      '.night-mode .ust :is(.ust-b:not(.ust-media):not(.ust-testo), .ust-testo #dyn-riassuntone-container)::-webkit-scrollbar-track,.night-mode .ust :is(.ust-b:not(.ust-media):not(.ust-testo), .ust-testo #dyn-riassuntone-container)::-webkit-scrollbar-button:single-button{background-color:#252935;border-color:#2C3140}',
      '.night-mode .ust :is(.ust-b:not(.ust-media):not(.ust-testo), .ust-testo #dyn-riassuntone-container)::-webkit-scrollbar-thumb{border-color:#252935}',
      '.ust :is(.ust-b:not(.ust-media):not(.ust-testo), .ust-testo #dyn-riassuntone-container)::-webkit-scrollbar-button:vertical:start:increment,.ust :is(.ust-b:not(.ust-media):not(.ust-testo), .ust-testo #dyn-riassuntone-container)::-webkit-scrollbar-button:vertical:end:decrement{display:none}',
      'body.ums-para-on .ust-testo #dyn-riassuntone-container{overflow-y:visible!important}',
      /* un riquadro in grande: il banco intero sopra la pagina */
      '.ust-grande{flex:none;margin-left:auto;display:grid;place-items:center;width:30px;height:30px;padding:0;border:0;border-radius:50%;background:rgba(255,255,255,.16);color:inherit;cursor:pointer;transition:background .2s,transform .25s cubic-bezier(.34,1.56,.64,1)}',
      '.ust-grande svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;pointer-events:none}',
      '.ust-grande:hover{background:rgba(255,255,255,.32);transform:scale(1.08)}.ust-grande:focus-visible{outline:2px solid currentColor;outline-offset:2px}',
      '.ust-p[data-p="board"] .ust-grande{background:rgba(26,47,79,.14)}.ust-p[data-p="board"] .ust-grande:hover{background:rgba(26,47,79,.26)}',
      '.ust .ust-banco.in-grande{position:fixed!important;inset:20px;z-index:99999980;width:auto;max-width:none;height:auto!important;min-height:0!important;margin:0;gap:14px;align-items:stretch!important;grid-template-areas:none!important;grid-template-columns:minmax(0,1.75fr) minmax(0,1fr)!important;grid-template-rows:minmax(0,42%) minmax(0,1fr)!important}',
      '.ust .ust-banco.in-grande[data-accanto="1"]{grid-template-rows:minmax(0,1fr)!important}.ust .ust-banco.in-grande[data-accanto="0"]{grid-template-columns:minmax(0,1fr)!important;grid-template-rows:minmax(0,1fr)!important}',
      '.ust .ust-banco.in-grande::before{content:"";position:fixed;inset:0;z-index:-1;background:rgba(13,20,36,.82);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);animation:ustVelo .3s ease}@keyframes ustVelo{from{opacity:0}}',
      '.ust .ust-banco.in-grande .ust-p{position:relative!important;top:auto!important;height:auto!important;overflow:hidden!important}',
      '.ust .ust-banco.in-grande .g0{grid-area:1/1/-1/2!important}.ust .ust-banco.in-grande .g1{grid-area:1/2/2/3!important}.ust .ust-banco.in-grande .g2{grid-area:2/2/3/3!important}',
      '.ust .ust-banco.in-grande .ust-maniglia,.ust .ust-banco.in-grande .ust-presa{display:none}.ust .ust-banco.in-grande .ust-h{cursor:default}',
      '.ust .ust-banco.in-grande .g0 .ust-h{height:56px;padding:0 12px 0 20px}.ust .ust-banco.in-grande .g0 .ust-h b{font-size:1.15rem}.ust .ust-banco.in-grande .g0 .ust-grande{width:40px;height:40px}.ust .ust-banco.in-grande .g0 .ust-grande svg{width:20px;height:20px}',
      '.ust .ust-banco.in-grande .g0 .ust-tr{font-size:1.14rem;padding-left:max(22px,calc(50% - 400px));padding-right:max(22px,calc(50% - 400px))}',
      '.ust .ust-banco.in-grande .g0 .ust-sheet{font-size:1.12rem}',
      '.ust .ust-banco.in-grande .g0 .ust-testo #dyn-riassuntone-container > *{max-width:76ch;margin-left:auto!important;margin-right:auto!important}',
      '.ust-arrivata{content-visibility:visible!important;animation:none!important;transform:none!important;opacity:1!important}body.ust-grande-on .content-card:has(.in-grande){z-index:99999980!important}',
      /* di lato c'è meno larghezza: i comandi del podcast vanno su due righe, i pulsanti del riassunto due per riga */
      '@media (min-width:901px){.ust[data-tipo="podcast"] .ust-banco.in-grande[data-accanto="2"]:has(.g1[data-p="media"]){grid-template-rows:minmax(0,186px) minmax(0,1fr)!important}',
      '.ust .ust-banco.in-grande .ust-p[data-p="media"]:not(.g0) .ust-radio{padding:12px 20px}.ust .ust-banco.in-grande .ust-p[data-p="media"]:not(.g0) .ust-ac{flex-direction:column;align-items:stretch;gap:8px}.ust .ust-banco.in-grande .ust-p[data-p="media"]:not(.g0) .ust-ac-tempo{flex:none;order:0}.ust .ust-banco.in-grande .ust-p[data-p="media"]:not(.g0) .ust-ac-tasti{justify-content:space-between}',
      '.ust .ust-banco.in-grande .ust-p[data-p="testo"]:not(.g0) #ums-slide-toggle-box .ums-slide-toggle{grid-template-columns:repeat(2,minmax(0,1fr))}}',
      'html:has(body.ust-grande-on),body.ust-grande-on{overflow:hidden!important}body.ust-grande-on #floating-highlighter{z-index:100000005!important}',
      'body.ums-para-on .ust .ust-banco.in-grande .ust-testo,body.ums-para-on .ust .ust-banco.in-grande .ust-testo > div{overflow:hidden;min-height:0}',
      'body.ums-para-on .ust .ust-banco.in-grande .ust-testo #dyn-riassuntone-container{flex:1;min-height:0;overflow-y:auto!important}',
      '@media (max-width:900px){',
      '.ust .ust-banco.in-grande{inset:0;display:flex!important;flex-direction:column;gap:0;background:#fff}.ust .ust-banco.in-grande::before{display:none}',
      '.ust .ust-banco.in-grande .ust-p{border:0;border-radius:0;box-shadow:none}.ust .ust-banco.in-grande .ust-p:not(.g0){display:none}',
      '.ust .ust-banco.in-grande .g0{order:2!important;flex:1 1 auto}.ust .ust-banco.in-grande .g0 > .ust-b{height:auto!important;min-height:0!important;max-height:none!important;flex:1 1 0!important}',
      '.ust .ust-banco.in-grande .g0 .ust-testo{overflow:hidden!important}.ust .ust-banco.in-grande .g0 .ust-testo > div{min-height:0}.ust .ust-banco.in-grande .g0 .ust-testo #dyn-riassuntone-container{flex:1;min-height:0;overflow-y:auto!important}',
      '.ust .ust-banco.in-grande .g0 .ust-apri{display:none}.ust .ust-banco.in-grande .g0 .ust-h{padding:0 12px 0 16px}',
      /* sul telefono, sopra la trascrizione o la lavagna grande resta il video (o i comandi del podcast) */
      '.ust .ust-banco.in-grande .ust-p[data-p="media"]:not(.g0):not(.spento){display:flex;order:1;flex:none}.ust .ust-banco.in-grande .ust-p[data-p="media"]:not(.g0) .ust-h,.ust .ust-banco.in-grande .ust-p[data-p="media"]:not(.g0) .ust-occhiello,.ust .ust-banco.in-grande .ust-p[data-p="media"]:not(.g0) .ust-onde{display:none}',
      '.ust .ust-banco.in-grande .ust-p[data-p="media"]:not(.g0) .ust-radio{padding:10px 14px;gap:4px}',
      '.ust .ust-banco.in-grande .g0 .ust-schermo{aspect-ratio:auto!important;flex:1!important}',
      '}',
      /* notte */
      '.night-mode .ust-p{background:#1C1F27;border-color:#2C3140}',
      '.night-mode .ust-tr{background:#1C1F27;color:#C9C9D2}',
      '.night-mode .ust-tr p.ust-ora{background:#252935;color:#F2EEE6}',
      '.night-mode .ust-w.ust-detta{color:#F2EEE6}',
      '.night-mode .ust-w.ust-voce{background:var(--gold);color:#1C1C22;box-shadow:0 0 0 2px var(--gold)}',
      '.night-mode .ust-tr mark.ust-mark{color:#1C1C22}',
      '.night-mode .ust-sheet{background-color:#181B22;color:#E8E4DC;background-image:linear-gradient(transparent calc(1.8em - 1px),#2C3140 1px)}',
      '.night-mode .zn-q{background:color-mix(in srgb,var(--c,#FFF176) 30%,#1C1F27);color:#F2EEE6}',
      '.night-mode .ust-vuoto{background:#252935;color:#C9C9D2}',
      '.night-mode .ust-pill{background:#20232B;color:#E8E4DC}.night-mode .ust-pill[aria-pressed="true"]{background:var(--gold);color:#1C1C22}',
      '.night-mode .ust-occhi button.spento{color:#A9A9B4;border-color:#3A3F4B}',
      /* telefono e tablet: un riquadro sotto l'altro, niente trascinamenti */
      '@media (max-width:900px){',
      '.ust-banco,.ust-banco[data-posti]{display:flex;flex-direction:column;height:auto}',
      '.ust-p[data-p="media"]{order:-1}',
      '.ust[data-tipo="video"] .ust-schermo{aspect-ratio:16/9;flex:none}',
      '.ust-p[data-p="tr"] .ust-b{height:58vh;flex:none}.ust-p[data-p="board"] .ust-b{height:46vh;flex:none}',
      '.ust[data-tipo="podcast"] .ust-media{container-type:normal;flex:none;height:auto;overflow:visible}',
      '.ust-p[data-p="board"]:not(.aperta) > :not(.ust-h){display:none!important}',
      '.ust-p[data-p="board"]:not(.aperta) .ust-h .ust-hbtn,.ust-p[data-p="board"]:not(.aperta) .ust-h .ust-sub{display:none}',
      '.ust-p[data-p="board"] .ust-h{cursor:pointer}',
      '.ust-banco:not(.in-grande) .ust-apri + .ust-grande{margin-left:0}',
      '.ust-apri{display:inline-flex;margin-left:auto;padding:0 12px;height:30px;align-items:center;border-radius:999px;background:var(--navy);color:#fff;font:700 .74rem var(--font-body);white-space:nowrap}',
      '.ust-p[data-p="board"].aperta .ust-apri{background:rgba(26,47,79,.12);color:var(--night)}',
      '.ust-aiuto,#ums-rd .rd-aiuto{display:none!important}',
      '.ust-radio{padding:20px}.ust-h{cursor:default}.ust-presa{display:none}.ust-pill-vuota{display:none}',
      '.ust-vc{opacity:1;transform:none;flex-wrap:wrap}.ust-volr,.ust-vol{display:none}',
      '}',
      '@media (prefers-reduced-motion:reduce){.ust-onde i,.in-corso .ust-onde i{animation:none}.ust-torna,.ust-vc{transition:none}}',
      '@media print{.ust{display:none!important}}'
    ].join('\n');
    var s = document.createElement('style'); s.id = 'ust-stile'; s.textContent = css; document.head.appendChild(s);
  }
})();

/* ============================================================
   IL SUPER QUIZ, UNA DOMANDA ALLA VOLTA
   Al posto della lunga lista: una domanda per volta, con le frecce
   (sullo schermo e sulla tastiera ← →) per andare avanti e indietro,
   una striscia di quadratini che mostra dove sei e come sta andando
   (toccandoli salti a quella domanda) e il risultato alla fine.
   Le domande restano quelle del sito: qui cambia solo come le vedi.
============================================================ */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var RIDUCI = false; try { RIDUCI = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var FR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

  function stile() {
    if (document.getElementById('uq-stile')) return;
    var css = [
      '#dyn-super-quiz.uq{display:block}',
      '#dyn-super-quiz.uq .quiz-card{display:none}',
      '#dyn-super-quiz.uq .quiz-card.uq-ora{display:block}',
      '#dyn-super-quiz.uq.uq-rivedi .quiz-card{display:block;margin-bottom:1.2rem}',
      '#dyn-super-quiz.uq .quiz-card.uq-entra{animation:uqEntra .45s cubic-bezier(.16,1,.3,1)}',
      '#dyn-super-quiz.uq .quiz-card.uq-entra-sx{animation:uqEntraSx .45s cubic-bezier(.16,1,.3,1)}',
      '@keyframes uqEntra{from{opacity:0;transform:translateX(34px)}}',
      '@keyframes uqEntraSx{from{opacity:0;transform:translateX(-34px)}}',
      '.uq-testa{display:flex;align-items:center;gap:16px;margin:0 0 14px;flex-wrap:wrap}',
      '.uq-n{font-family:var(--font-display);font-size:1.05rem;color:var(--navy);white-space:nowrap}',
      '.uq-n b{font-size:1.5rem}',
      '.uq-seg{flex:1;display:flex;gap:4px;min-width:200px}',
      '.uq-seg button{flex:1;height:10px;min-width:8px;border:0;border-radius:5px;background:var(--dust);cursor:pointer;padding:0;transition:transform .2s,background .2s}',
      '.uq-seg button:hover{transform:scaleY(1.5)}',
      '.uq-seg button.ok{background:#5B9A6B}.uq-seg button.no{background:#C0674F}',
      '.uq-seg button.qui{box-shadow:0 0 0 2px var(--ivory),0 0 0 4px var(--navy)}',
      '.uq-nav{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:16px 0 4px}',
      '.uq-nav button{display:inline-flex;align-items:center;gap:10px;height:50px;padding:0 22px;border-radius:999px;border:1px solid var(--gold);background:#fff;color:var(--navy);font:700 .95rem var(--font-body);cursor:pointer;transition:background .2s,color .2s,transform .3s cubic-bezier(.34,1.56,.64,1)}',
      '.uq-nav button svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}',
      '.uq-nav .uq-prec svg{transform:rotate(180deg)}',
      '.uq-nav .uq-succ{background:var(--navy);color:#fff;border-color:var(--navy)}',
      '.uq-nav button:hover:not(:disabled){transform:translateY(-2px)}',
      '.uq-nav button:disabled{opacity:.35;cursor:default}',
      '.uq-nav .uq-succ.uq-pronto{animation:uqPronto 1.6s ease-in-out 2}',
      '@keyframes uqPronto{0%,100%{box-shadow:0 0 0 0 rgba(200,169,110,0)}50%{box-shadow:0 0 0 8px rgba(200,169,110,.45)}}',
      '.uq-tasti{font-size:.74rem;color:var(--sub);text-align:center;flex:1}',
      '.uq-ris{display:none;text-align:center;padding:34px 20px 26px;border-radius:var(--r-lg);background:var(--ivory);border:1px solid var(--dust);border-top:4px solid var(--gold)}',
      '#dyn-super-quiz.uq-fine .uq-ris{display:block;animation:uqEntra .5s cubic-bezier(.16,1,.3,1)}',
      '#dyn-super-quiz.uq-fine .quiz-card,#dyn-super-quiz.uq-fine .uq-nav,#dyn-super-quiz.uq-fine .uq-testa{display:none!important}',
      '.uq-ris .k{margin:0;font-size:.72rem;font-weight:700;letter-spacing:.2em;text-transform:uppercase;color:var(--gold-dk)}',
      '.uq-ris .v{margin:6px 0 4px;font-family:var(--font-display);font-size:3.4rem;line-height:1;color:var(--navy)}',
      '.uq-ris .v span{font-size:1.4rem;color:var(--sub)}',
      '.uq-ris .m{margin:8px auto 20px;max-width:34em;color:var(--body)}',
      '.uq-ris .az{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}',
      '.uq-ris .az button{height:46px;padding:0 20px;border-radius:999px;border:1px solid var(--gold);background:#fff;color:var(--navy);font:700 .9rem var(--font-body);cursor:pointer}',
      '.uq-ris .az .pieno{background:var(--navy);color:#fff;border-color:var(--navy)}',
      '#dyn-super-quiz.uq-rivedi .uq-testa,#dyn-super-quiz.uq-rivedi .uq-nav{display:none}',
      '.uq-torna{display:none;margin:0 0 14px;height:42px;padding:0 18px;border-radius:999px;border:1px solid var(--gold);background:#fff;color:var(--navy);font:700 .86rem var(--font-body);cursor:pointer}',
      '#dyn-super-quiz.uq-rivedi .uq-torna{display:inline-flex;align-items:center}',
      '.night-mode .uq-nav button,.night-mode .uq-ris .az button,.night-mode .uq-torna{background:#20232B;color:#E8E4DC}',
      '.night-mode .uq-nav .uq-succ,.night-mode .uq-ris .az .pieno{background:var(--gold);color:#14161C;border-color:var(--gold)}',
      '.night-mode .uq-n{color:#E8E4DC}.night-mode .uq-ris{background:#1C1F27;border-color:#2C3140}.night-mode .uq-ris .v{color:#F2EEE6}',
      '@media (max-width:600px){.uq-nav button{height:46px;padding:0 16px}.uq-nav button span{display:none}.uq-tasti{display:none}}',
      '@media (prefers-reduced-motion:reduce){#dyn-super-quiz.uq .quiz-card.uq-entra,#dyn-super-quiz.uq .quiz-card.uq-entra-sx,.uq-nav .uq-succ.uq-pronto{animation:none}}',
      '@media print{#dyn-super-quiz.uq .quiz-card{display:block!important}.uq-testa,.uq-nav,.uq-ris,.uq-torna{display:none!important}}'
    ].join('\n');
    var s = document.createElement('style'); s.id = 'uq-stile'; s.textContent = css; document.head.appendChild(s);
  }

  function monta(box) {
    var carte = $$('.quiz-card', box); if (!carte.length) return;
    stile();
    box.classList.add('uq'); box.classList.remove('uq-fine', 'uq-rivedi');
    $$('.uq-testa, .uq-nav, .uq-ris, .uq-torna', box).forEach(function (x) { x.remove(); });
    var i = 0, n = carte.length;
    var testa = document.createElement('div'); testa.className = 'uq-testa';
    testa.innerHTML = '<span class="uq-n"></span><div class="uq-seg" role="group" aria-label="Domande">' + carte.map(function (c, k) { return '<button type="button" data-k="' + k + '" aria-label="Domanda ' + (k + 1) + '"></button>'; }).join('') + '</div>';
    var nav = document.createElement('div'); nav.className = 'uq-nav';
    nav.innerHTML = '<button type="button" class="uq-prec">' + FR + '<span>Precedente</span></button><span class="uq-tasti">Puoi usare anche le frecce ← → della tastiera</span><button type="button" class="uq-succ"><span>Successiva</span>' + FR + '</button>';
    var ris = document.createElement('div'); ris.className = 'uq-ris'; ris.setAttribute('aria-live', 'polite');
    var torna = document.createElement('button'); torna.type = 'button'; torna.className = 'uq-torna'; torna.textContent = '← Torna al risultato';
    box.insertBefore(testa, box.firstChild); box.insertBefore(torna, box.firstChild); box.appendChild(nav); box.appendChild(ris);
    carte.forEach(function (c) { var q = $('.quiz-question', c); if (q && !q.dataset.uq) { q.dataset.uq = '1'; q.textContent = q.textContent.replace(/^\d+\.\s*/, ''); } });

    function esito(c) { return $('.quiz-option-correct-pick', c) ? 'ok' : $('.quiz-option-incorrect-pick', c) ? 'no' : ''; }
    function vista(verso) {
      carte.forEach(function (c, k) { c.classList.toggle('uq-ora', k === i); c.classList.remove('uq-entra', 'uq-entra-sx'); });
      var c = carte[i]; if (verso) { void c.offsetWidth; c.classList.add(verso > 0 ? 'uq-entra' : 'uq-entra-sx'); }
      $('.uq-n', testa).innerHTML = 'Domanda <b>' + (i + 1) + '</b> di ' + n;
      $$('.uq-seg button', testa).forEach(function (b, k) { b.className = esito(carte[k]) + (k === i ? ' qui' : ''); });
      $('.uq-prec', nav).disabled = i === 0;
      var fatte = carte.filter(esito).length, succ = $('.uq-succ', nav);
      $('span', succ).textContent = i === n - 1 ? (fatte === n ? 'Vedi il risultato' : 'Successiva') : 'Successiva';
      succ.disabled = i === n - 1 && fatte < n;
      succ.classList.toggle('uq-pronto', !!esito(c));
    }
    function vai(k, verso) { if (k < 0 || k >= n) return; i = k; vista(verso); tieniInVista(); }
    function tieniInVista() { var r = testa.getBoundingClientRect(), top = (document.getElementById('ums-topbar') || {}).offsetHeight || 64; if (r.top < top + 6 || r.top > innerHeight * .4) scrollTo({ top: scrollY + r.top - top - 16, behavior: RIDUCI ? 'auto' : 'smooth' }); }
    function fine() {
      var ok = carte.filter(function (c) { return esito(c) === 'ok'; }).length;
      var m = ok === n ? 'Tutte giuste: questa lezione è tua.' : ok >= n * .7 ? 'Ottimo lavoro. Ripassa quelle sbagliate e ci sei.' : ok >= n * .4 ? 'Buona base. Riassunto e Dritti al Sodo ti aiutano a chiudere i buchi.' : 'È un primo giro: rileggi il riassunto e riprova, andrà meglio.';
      ris.innerHTML = '<p class="k">Il tuo risultato</p><p class="v">' + ok + '<span> / ' + n + '</span></p><p class="m">' + m + '</p><div class="az"><button type="button" data-r="rivedi">Rivedi le risposte</button><button type="button" class="pieno" data-r="rifai">Rifai il quiz</button></div>';
      box.classList.add('uq-fine'); tieniInVista();
    }
    function rifai() {
      carte.forEach(function (c) {
        c.dataset.answered = 'false';
        $$('.quiz-option', c).forEach(function (b) { b.disabled = false; b.classList.remove('quiz-option-correct-pick', 'quiz-option-incorrect-pick', 'quiz-option-reveal-correct'); });
        var e = $('.quiz-explanation', c); if (e) { e.style.display = 'none'; e.innerHTML = ''; e.className = 'quiz-explanation'; }
      });
      box.classList.remove('uq-fine', 'uq-rivedi'); vai(0, 1);
    }
    testa.addEventListener('click', function (e) { var b = e.target.closest('[data-k]'); if (b) vai(+b.dataset.k, +b.dataset.k > i ? 1 : -1); });
    $('.uq-prec', nav).addEventListener('click', function () { vai(i - 1, -1); });
    $('.uq-succ', nav).addEventListener('click', function () { if (i === n - 1) { if (carte.every(esito)) fine(); } else vai(i + 1, 1); });
    ris.addEventListener('click', function (e) { var b = e.target.closest('[data-r]'); if (!b) return; if (b.dataset.r === 'rifai') rifai(); else { box.classList.remove('uq-fine'); box.classList.add('uq-rivedi'); torna.scrollIntoView({ block: 'start', behavior: RIDUCI ? 'auto' : 'smooth' }); } });
    torna.addEventListener('click', function () { box.classList.remove('uq-rivedi'); box.classList.add('uq-fine'); tieniInVista(); });
    // dopo una risposta si aggiornano i quadratini e «Successiva» si illumina
    box.addEventListener('click', function (e) { if (e.target.closest('.quiz-option')) setTimeout(function () { vista(0); }, 40); });
    // le frecce della tastiera, solo quando il quiz è aperto e in vista
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      if (!box.isConnected || box.classList.contains('uq-fine') || box.classList.contains('uq-rivedi')) return;
      var sez = box.closest('.accordion-content'); if (sez && !sez.classList.contains('active')) return;
      var r = box.getBoundingClientRect(); if (r.bottom < 80 || r.top > innerHeight - 80) return;
      var t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      if (document.querySelector('#ums-tut, body.ums-rd-aperto, .ums-slide-lb.on, #factor-modal.open')) return;
      e.preventDefault(); e.stopImmediatePropagation();
      if (e.key === 'ArrowRight') $('.uq-succ', nav).click(); else vai(i - 1, -1);
    }, true);
    vista(0);
  }

  (function aspetta(k) {
    var box = document.getElementById('dyn-super-quiz');
    if (box && $('.quiz-card', box)) {
      monta(box);
      // se il quiz viene ridisegnato (per esempio cambiando lingua), si rimonta
      if (window.MutationObserver) new MutationObserver(function (ms) {
        if (ms.some(function (m) { return Array.prototype.some.call(m.addedNodes, function (x) { return x.classList && x.classList.contains('quiz-card'); }); })) monta(box);
      }).observe(box, { childList: true });
      return;
    }
    if (k < 150) setTimeout(function () { aspetta(k + 1); }, 200);
  })(0);
})();
