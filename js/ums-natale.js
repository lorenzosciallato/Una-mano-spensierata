/* ============================================================
   UNA MANO SPENSIERATA — SKIN DI NATALE (comportamento)
   Insieme a css/ums-natale.css. Va caricato nel <head>, senza
   defer, così la classe arriva prima che la pagina si disegni.
   - Accesa da sola dall'8 dicembre al 6 gennaio di ogni anno.
   - Un pulsante permette di spegnerla/riaccenderla; la scelta
     resta su questo dispositivo.
   - La neve cade solo sulla schermata iniziale, solo la prima
     volta che si entra nel sito, e si ferma con «Inizia».
   - Prova fuori stagione: ?natale=1 nell'indirizzo (?natale=0
     per vedere il sito normale).
============================================================ */
(function () {
  'use strict';
  var root = document.documentElement;
  var q = null;
  try { q = new URLSearchParams(location.search).get('natale'); } catch (e) {}
  var d = new Date(), m = d.getMonth() + 1, g = d.getDate();
  var stagione = (m === 12 && g >= 8) || (m === 1 && g <= 6);
  if (q === '1') stagione = true;
  if (q === '0' || !stagione) return;

  var CHIAVE = 'ums-natale';
  function scelta() { try { return localStorage.getItem(CHIAVE); } catch (e) { return null; } }
  function salva(v) { try { localStorage.setItem(CHIAVE, v); } catch (e) {} }
  root.classList.add('natale');
  // pagine «semplici» (calendario, bacheca…): restano chiare, solo decori
  var pagina = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  if (pagina !== 'index.html' && pagina.indexOf('lezione-template') !== 0) root.classList.add('xn-semplice');

  var RIDUCI = false;
  try { RIDUCI = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  /* ---------------- disegni (oro, bordeaux, abete) ---------------- */
  var AGRIFOGLIO =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 90">' +
    '<defs><linearGradient id="f" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2B6A4E"/><stop offset="1" stop-color="#173B2C"/></linearGradient>' +
    '<radialGradient id="b" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#C8384E"/><stop offset="1" stop-color="#6E1322"/></radialGradient></defs>' +
    '<path d="M62 52 C52 30 34 22 14 24 C20 30 16 36 22 40 C14 44 20 52 12 58 C30 64 50 62 62 52Z" fill="url(#f)" stroke="#D8BC85" stroke-width="1.4"/>' +
    '<path d="M62 52 C44 44 30 40 16 34" stroke="#D8BC85" stroke-width="1" fill="none" opacity=".8"/>' +
    '<path d="M66 50 C70 28 86 14 108 10 C104 18 110 22 104 28 C112 30 108 38 114 44 C96 54 78 56 66 50Z" fill="url(#f)" stroke="#D8BC85" stroke-width="1.4"/>' +
    '<path d="M66 50 C80 38 94 28 106 18" stroke="#D8BC85" stroke-width="1" fill="none" opacity=".8"/>' +
    '<circle cx="58" cy="60" r="8" fill="url(#b)" stroke="#D8BC85" stroke-width="1"/>' +
    '<circle cx="72" cy="61" r="7.4" fill="url(#b)" stroke="#D8BC85" stroke-width="1"/>' +
    '<circle cx="65" cy="49" r="7" fill="url(#b)" stroke="#D8BC85" stroke-width="1"/>' +
    '<circle cx="55.5" cy="57.5" r="2" fill="#fff" opacity=".55"/><circle cx="62.5" cy="46.5" r="1.8" fill="#fff" opacity=".55"/></svg>';
  root.style.setProperty('--xn-agrifoglio', 'url("data:image/svg+xml,' + encodeURIComponent(AGRIFOGLIO) + '")');

  function stella(cls) {
    return '<svg class="' + (cls || '') + '" id="xn-stella" viewBox="0 0 100 100" aria-hidden="true">' +
      '<defs><linearGradient id="xs" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F6E7C2"/><stop offset=".5" stop-color="#D8BC85"/><stop offset="1" stop-color="#A8874B"/></linearGradient></defs>' +
      '<path d="M50 4 L57 40 L94 50 L57 60 L50 96 L43 60 L6 50 L43 40 Z" fill="url(#xs)"/>' +
      '<path d="M50 22 L54 46 L78 50 L54 54 L50 78 L46 54 L22 50 L46 46 Z" fill="#FFF8E6" opacity=".55" transform="rotate(45 50 50)"/></svg>';
  }
  // pallina appesa: x in %, filo lungo l, raggio r, colori
  var n = 0;
  function pallina(x, l, r, c1, c2, fascia) {
    n++;
    var w = r * 2 + 8, h = l + r * 2 + 12, cx = w / 2, cy = l + 10 + r;
    return '<svg class="xn-p" style="left:calc(' + x + '% - ' + cx + 'px); animation-delay:-' + (n * 1.3) + 's; animation-duration:' + (5.5 + (n % 3)) + 's" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" aria-hidden="true">' +
      '<defs><radialGradient id="xp' + n + '" cx=".34" cy=".3" r=".85"><stop offset="0" stop-color="' + c1 + '"/><stop offset="1" stop-color="' + c2 + '"/></radialGradient>' +
      '<linearGradient id="xo' + n + '" x1="0" x2="1"><stop offset="0" stop-color="#A8874B"/><stop offset=".5" stop-color="#F1E2BE"/><stop offset="1" stop-color="#A8874B"/></linearGradient></defs>' +
      '<line x1="' + cx + '" y1="0" x2="' + cx + '" y2="' + (l + 2) + '" stroke="#D8BC85" stroke-width="1" opacity=".8"/>' +
      '<path d="M' + (cx - 3) + ' ' + (l + 2) + ' q3 -6 6 0" stroke="#D8BC85" stroke-width="1.2" fill="none"/>' +
      '<rect x="' + (cx - r * .28) + '" y="' + (l + 2) + '" width="' + (r * .56) + '" height="' + (r * .32 + 3) + '" rx="1.5" fill="url(#xo' + n + ')"/>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="url(#xp' + n + ')"/>' +
      (fascia ? '<path d="M' + (cx - r * .97) + ' ' + (cy - r * .22) + ' Q' + cx + ' ' + (cy + r * .12) + ' ' + (cx + r * .97) + ' ' + (cy - r * .22) + '" stroke="url(#xo' + n + ')" stroke-width="' + (r * .14) + '" fill="none"/>' +
        '<path d="M' + (cx - r * .9) + ' ' + (cy + r * .2) + ' Q' + cx + ' ' + (cy + r * .55) + ' ' + (cx + r * .9) + ' ' + (cy + r * .2) + '" stroke="url(#xo' + n + ')" stroke-width="' + (r * .06) + '" fill="none" opacity=".9"/>' : '') +
      '<ellipse cx="' + (cx - r * .36) + '" cy="' + (cy - r * .4) + '" rx="' + (r * .2) + '" ry="' + (r * .3) + '" fill="#fff" opacity=".35" transform="rotate(-30 ' + (cx - r * .36) + ' ' + (cy - r * .4) + ')"/></svg>';
  }
  function stellaAppesa(x, l, s) {
    n++;
    var w = s + 4, cx = w / 2;
    return '<svg class="xn-p" style="left:calc(' + x + '% - ' + cx + 'px); animation-delay:-' + (n * 1.1) + 's" width="' + w + '" height="' + (l + s + 4) + '" viewBox="0 0 ' + w + ' ' + (l + s + 4) + '" aria-hidden="true">' +
      '<line x1="' + cx + '" y1="0" x2="' + cx + '" y2="' + (l + 4) + '" stroke="#D8BC85" stroke-width="1" opacity=".8"/>' +
      '<g transform="translate(' + (cx - s / 2) + ',' + l + ') scale(' + (s / 100) + ')"><path d="M50 4 L61 37 L96 38 L68 59 L78 93 L50 73 L22 93 L32 59 L4 38 L39 37 Z" fill="none" stroke="#E9D3A1" stroke-width="5" stroke-linejoin="round"/></g></svg>';
  }
  function firma() {
    // rametto d'abete orizzontale con due palline e scritta
    return '<svg viewBox="0 0 340 92" aria-hidden="true">' +
      '<defs><linearGradient id="xfo" x1="0" x2="1"><stop offset="0" stop-color="#A8874B"/><stop offset=".5" stop-color="#F1E2BE"/><stop offset="1" stop-color="#A8874B"/></linearGradient></defs>' +
      '<path d="M40 24 C110 8 230 8 300 24" stroke="url(#xfo)" stroke-width="1.4" fill="none"/>' +
      (function () { var s = ''; for (var i = 0; i < 26; i++) { var t = i / 25, x = 40 + 260 * t, y = 24 - Math.sin(Math.PI * t) * 12; s += '<path d="M' + x + ' ' + y + ' l-7 -8 M' + x + ' ' + y + ' l-7 7" stroke="#2E6B50" stroke-width="2" stroke-linecap="round"/>'; } return s; })() +
      '<line x1="132" y1="15" x2="132" y2="30" stroke="#D8BC85" stroke-width="1"/><circle cx="132" cy="37" r="7" fill="#7A1A2A" stroke="#D8BC85" stroke-width="1"/>' +
      '<line x1="208" y1="15" x2="208" y2="34" stroke="#D8BC85" stroke-width="1"/><circle cx="208" cy="41" r="6" fill="#D8BC85"/>' +
      '<text x="170" y="84" text-anchor="middle" font-family="Great Vibes, cursive" font-size="36" fill="url(#xfo)">Buone feste!</text></svg>';
  }

  /* ---------------- neve all'ingresso ---------------- */
  function neve() {
    // la neve cade sempre sulla home: schermata iniziale ed elenco delle materie
    if (RIDUCI || !document.getElementById('brandStage')) return;
    var cv = null, ctx, dpr = Math.min(window.devicePixelRatio || 1, 2), W, H, f = [], vivo = false, raf;
    function misura() { if (!cv) return; W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px'; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    var prima = 0;
    function passo(t) {
      if (!vivo) return;
      // velocità legata al tempo, non ai fotogrammi: uguale anche se la pagina è più pesante
      var k = prima ? Math.min(4, (t - prima) / 16.67) : 1; prima = t || 0;
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < f.length; i++) {
        var p = f[i]; p.y += p.v * k; p.o += .01 * k; p.x += Math.sin(p.o) * .35 * k;
        if (p.y > H + 5) { p.y = -5; p.x = Math.random() * W; }
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.2832); ctx.fillStyle = 'rgba(255,255,255,' + p.a + ')'; ctx.fill();
      }
      raf = requestAnimationFrame(passo);
    }
    function parti() {
      if (vivo || !root.classList.contains('natale')) return;
      if (cv) { cv.remove(); cv = null; }
      cv = document.createElement('canvas'); cv.id = 'xn-neve'; cv.className = 'xn-deco'; cv.setAttribute('aria-hidden', 'true');
      document.body.appendChild(cv); ctx = cv.getContext('2d'); misura();
      f = []; var N = Math.round(Math.min(160, W * H / 8000));
      for (var i = 0; i < N; i++) { var z = Math.random(); f.push({ x: Math.random() * W, y: Math.random() * H - H, r: .8 + z * 2.6, v: .25 + z * .9, o: Math.random() * 6.28, a: .35 + z * .55 }); }
      vivo = true; prima = 0; raf = requestAnimationFrame(passo);
    }
    function ferma() {
      if (!vivo) return; vivo = false;
      var c = cv; cv = null; c.classList.add('via');
      setTimeout(function () { cancelAnimationFrame(raf); c.remove(); }, 1500);
    }
    function controlla() { parti(); }
    new MutationObserver(controlla).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    window.addEventListener('resize', misura);
    window.addEventListener('pageshow', function () { setTimeout(controlla, 50); });
    controlla();
  }

  /* ---------------- interruttore ---------------- */
  var ICONA_ON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M12 2.5l2 7.2 7.5.3-6 4.5 2.2 7.2L12 17.4l-5.7 4.3 2.2-7.2-6-4.5 7.5-.3z"/></svg>';
  function interruttore() {
    var b = document.createElement('button'); b.id = 'xn-interruttore'; b.type = 'button';
    var av = document.createElement('div'); av.id = 'xn-avviso'; av.setAttribute('role', 'status');
    function etichetta() {
      var on = root.classList.contains('natale');
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.setAttribute('aria-label', on ? 'Grafica di Natale accesa: tocca per la grafica normale' : 'Grafica normale: tocca per la grafica di Natale');
      b.title = on ? 'Torna alla grafica normale' : 'Grafica di Natale';
      b.innerHTML = ICONA_ON;
    }
    etichetta();
    var t;
    b.addEventListener('click', function () {
      var on = !root.classList.contains('natale');
      root.classList.toggle('natale', on);
      salva(on ? 'si' : 'no');
      etichetta();
      av.textContent = on ? 'Grafica di Natale accesa' : 'Grafica normale';
      av.classList.add('on'); clearTimeout(t); t = setTimeout(function () { av.classList.remove('on'); }, 1800);
    });
    document.body.appendChild(b); document.body.appendChild(av);
    // si mette sopra gli altri pulsanti tondi in basso a destra (luna, «Aa»)
    function posto() {
      var alto = 0, destra = null;
      ['night-toggle', 'ums-rd-btn'].forEach(function (id) {
        var e = document.getElementById(id); if (!e) return;
        var r = e.getBoundingClientRect(); if (!r.width) return;
        var h = window.innerHeight - r.top; if (h > alto) { alto = h; destra = window.innerWidth - r.right; }
      });
      if (alto) { b.style.bottom = (alto + 12) + 'px'; b.style.right = (destra + 3) + 'px'; av.style.bottom = (alto + 20) + 'px'; av.style.right = (destra + 62) + 'px'; }
    }
    posto(); setTimeout(posto, 600); setTimeout(posto, 2000);
    window.addEventListener('resize', function () { setTimeout(posto, 100); });
  }

  /* ---------------- montaggio ---------------- */
  function monta() {
    var st = document.createElement('style');
    st.textContent = 'html:not(.natale) .xn-deco{display:none !important}';
    document.head.appendChild(st);

    var cielo = document.createElement('div'); cielo.id = 'xn-cielo'; cielo.className = 'xn-deco';
    document.body.insertBefore(cielo, document.body.firstChild);

    var bs = document.getElementById('brandStage');
    var lez = !bs && document.getElementById('dyn-title');
    var semplice = root.classList.contains('xn-semplice');
    if (bs || lez) {
      // decori appesi in alto, solo nella schermata iniziale
      var ap = document.createElement('div'); ap.id = 'xn-appesi'; ap.className = 'xn-deco'; ap.setAttribute('aria-hidden', 'true');
      var stretto = innerWidth < 700;
      ap.innerHTML = stretto
        ? pallina(10, 40, 15, '#B23A4E', '#5E1020', true) + stellaAppesa(23, 18, 22) + pallina(77, 70, 13, '#F6E7C2', '#A8874B', false) + pallina(90, 28, 17, '#2F6E55', '#123527', true)
        : pallina(13, 70, 24, '#B23A4E', '#5E1020', true) + pallina(20, 150, 17, '#F6E7C2', '#A8874B', false) + stellaAppesa(26, 40, 30) +
          pallina(32, 96, 14, '#2F6E55', '#123527', true) + pallina(71, 120, 15, '#B23A4E', '#5E1020', false) + stellaAppesa(78, 64, 26) +
          pallina(85, 46, 22, '#2F6E55', '#123527', true) + pallina(93, 128, 19, '#F6E7C2', '#A8874B', true);
      document.body.appendChild(ap);
      // stella sopra il nome e auguri sotto il motto
      var br = document.getElementById('brand');
      if (br) { br.insertAdjacentHTML('beforebegin', stella('xn-deco')); }
      var eb = lez && document.querySelector('header .header-eyebrow');
      if (eb) { eb.insertAdjacentHTML('beforebegin', stella('xn-deco')); }
      var he = bs && document.getElementById('hero-extras');
      if (he) { var au = document.createElement('span'); au.id = 'xn-auguri'; au.className = 'xn-deco'; au.textContent = 'Buone feste!'; he.appendChild(au); }
    }
    var piede = document.querySelector('footer.site-footer');
    if (piede) { var fi = document.createElement('div'); fi.id = 'xn-firma'; fi.className = 'xn-deco'; fi.innerHTML = firma(); piede.insertBefore(fi, piede.firstChild); }

    // decori della schermata iniziale: spariscono appena si entra o si scorre
    function giu() {
      var b = document.body;
      root.classList.toggle('xn-giu', b.classList.contains('app-mode') || b.classList.contains('ums-master-open') || (window.scrollY || 0) > 40);
    }
    giu();
    window.addEventListener('scroll', giu, { passive: true });
    new MutationObserver(giu).observe(document.body, { attributes: true, attributeFilter: ['class'] });

    if (root.classList.contains('natale')) neve();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', monta); else monta();
})();

/* ============================================================
   POP-UP DI NATALE (solo lezioni, solo in stagione)
   Sostituisce l'invito al sostegno di sempre (ums.js, SEZIONE 20,
   che in stagione si fa da parte): 1 lezione aperta su 7,
   2 secondi dopo che compare il titolo arriva il gatto e poi la
   scheda natalizia con le tre fasce (stesso contatore di ums.js).
============================================================ */
(function () {
  'use strict';
  var root = document.documentElement;
  if (!root.classList.contains('natale') || root.classList.contains('xn-semplice')) return;
  var DOPO_TITOLO_MS = 2000;
  var UNA_SU = 7;                          // come UNA_SU in ums.js, SEZIONE 20
  var CONT_KEY = 'ums_aiuto_contatore';    // stesso contatore dell'invito di sempre

  function tocca() {
    var n = 0;
    try { n = parseInt(localStorage.getItem(CONT_KEY) || '0', 10) || 0; } catch (e) {}
    n++;
    try { localStorage.setItem(CONT_KEY, String(n)); } catch (e) {}
    return n % UNA_SU === 0;
  }

  var TESTA =
    '<div class="xn-pop-testa">' +
      '<div class="xn-pop-agrifoglio" aria-hidden="true"></div>' +
      '<div class="xn-pop-kicker notranslate" translate="no">Una Mano Spensierata</div>' +
      '<h2 class="xn-pop-titolo">Questo sito &egrave; completamente gratuito</h2>' +
      '<p class="xn-pop-testo">Quest&rsquo;anno, sotto l&rsquo;albero, fai un regalo a chi si batte perch&eacute; un&rsquo;istruzione di qualit&agrave; sia davvero di tutti: di chi ha pochi mezzi, di chi lavora, di chi ha una famiglia a cui pensare.</p>' +
      '<p class="xn-pop-grazie">Grazie! Buone Feste 🎄🎁✨</p>' +
      '<div class="xn-pop-da"><span>Anche solo 1&nbsp;&euro; al mese</span></div>' +
    '</div>';

  function veste(ov) {
    var card = ov.querySelector('.ums-bmc-card');
    if (!card || card.querySelector('.xn-pop-testa')) return;
    var x = card.querySelector('.ums-bmc-close');
    if (x) x.insertAdjacentHTML('afterend', TESTA); else card.insertAdjacentHTML('afterbegin', TESTA);
    ov.setAttribute('aria-label', 'Questo sito è completamente gratuito');
  }

  function titoloPronto() {
    var t = document.getElementById('dyn-title');
    return !!(t && !t.querySelector('.ums-skel') && (t.textContent || '').trim());
  }

  function avvia() {
    var giri = 0, fatto = false, turno = tocca();
    var iv = setInterval(function () {
      giri++;
      var ov = document.getElementById('ums-bmc-overlay');
      if (ov) veste(ov);
      if (!fatto && ov && titoloPronto() && typeof window.umsApriSostegno === 'function') {
        fatto = true; clearInterval(iv);
        if (!turno) return;                                // non è la volta buona
        setTimeout(function () {
          var o = document.getElementById('ums-bmc-overlay');
          if (o && o.classList.contains('show')) return;   // già aperto a mano
          window.umsApriSostegno();
        }, DOPO_TITOLO_MS);
      }
      if (giri > 300) clearInterval(iv);                  // 60 s: lascio perdere
    }, 200);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', avvia); else avvia();
})();
