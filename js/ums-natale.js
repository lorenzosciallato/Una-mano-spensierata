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
      '<text x="170" y="80" text-anchor="middle" font-family="Playfair Display, Georgia, serif" font-style="italic" font-weight="600" font-size="22" fill="#E9D3A1">Buone feste</text></svg>';
  }

  function paesaggio() {
    // Macerata d'inverno, di notte: la città sul colle con la Torre civica,
    // il campanile del Duomo, la cupola, lo Sferisterio sulle mura e il
    // tempietto dei Caduti; neve sui tetti, finestre accese, abeti con lucine
    var W = 1600, H = 240, o = '';
    var r = 11; function R() { r = (r * 16807) % 2147483647; return r / 2147483647; }
    var CITTA = '#13234A', MURA = '#0F1C3C', NEVE = '#DDE6F3', LUCE = '#F3D28A';
    function finestre(x, y, w, h, n) {
      var s = '';
      for (var i = 0; i < n; i++) {
        var fx = x + 4 + R() * (w - 10), fy = y + 4 + R() * (h - 10);
        s += '<rect x="' + fx.toFixed(1) + '" y="' + fy.toFixed(1) + '" width="2.6" height="3.6" fill="' + LUCE + '" opacity="' + (.45 + R() * .5).toFixed(2) + '"/>';
      }
      return s;
    }
    function casa(x, base, w, h, tetto) {
      var top = base - h;
      var s = '<rect x="' + x + '" y="' + top + '" width="' + w + '" height="' + h + '" fill="' + CITTA + '"/>';
      if (tetto) s += '<path d="M' + (x - 2) + ' ' + top + ' L' + (x + w / 2) + ' ' + (top - w * .22) + ' L' + (x + w + 2) + ' ' + top + ' Z" fill="' + CITTA + '"/>' +
        '<path d="M' + (x - 2) + ' ' + top + ' L' + (x + w / 2) + ' ' + (top - w * .22) + ' L' + (x + w + 2) + ' ' + top + '" stroke="' + NEVE + '" stroke-width="2" fill="none" stroke-linejoin="round" opacity=".85"/>';
      else s += '<rect x="' + (x - 1) + '" y="' + (top - 2) + '" width="' + (w + 2) + '" height="2.4" fill="' + NEVE + '" opacity=".8"/>';
      return s + finestre(x, top, w, h, Math.max(1, Math.round(w * h / 420)));
    }
    function abete(x, b, k, c, lucine) {
      var s = '<rect x="' + (x - k * .04) + '" y="' + (b - k * .14) + '" width="' + k * .08 + '" height="' + k * .14 + '" fill="' + c + '"/>';
      var P = [[.48, .1, .40], [.74, .34, .31], [1, .58, .22]];
      for (var i = 0; i < 3; i++) {
        var t = b - k * P[i][0], bs = b - k * P[i][1], w = k * P[i][2];
        s += '<path d="M' + x + ' ' + t + ' L' + (x - w) + ' ' + bs + ' L' + (x + w) + ' ' + bs + ' Z" fill="' + c + '"/>';
        s += '<path d="M' + x + ' ' + t + ' L' + (x - w * .34) + ' ' + (t + (bs - t) * .34) + ' L' + x + ' ' + (t + (bs - t) * .4) + ' L' + (x + w * .34) + ' ' + (t + (bs - t) * .34) + ' Z" fill="' + NEVE + '" opacity=".7"/>';
      }
      if (lucine) for (var j = 0; j < 7; j++) {
        var yy = b - k * (.16 + R() * .72), half = k * .36 * (1 - (b - yy) / k), xx = x + (R() * 2 - 1) * half * .85;
        s += '<circle cx="' + xx.toFixed(1) + '" cy="' + yy.toFixed(1) + '" r="' + (k * .022 + .6).toFixed(1) + '" fill="' + LUCE + '"/>';
      }
      s += '<path d="M' + x + ' ' + (b - k * 1.07) + ' l1.6 3.4 3.6.4-2.7 2.4.8 3.6-3.3-1.9-3.3 1.9.8-3.6-2.7-2.4 3.6-.4z" fill="' + LUCE + '" transform="translate(0,-2)"/>';
      return s;
    }

    // colline lontane
    o += '<path d="M0 150 C220 120 420 136 640 126 C900 112 1120 140 1360 124 C1480 116 1560 126 1600 122 V240 H0Z" fill="#172B52"/>';
    // il colle della città
    o += '<path d="M240 200 C300 160 380 132 470 120 L1150 116 C1240 122 1320 150 1380 200 Z" fill="' + MURA + '"/>';
    // case in fila sul crinale
    var x = 470;
    while (x < 1140) {
      var w = 22 + R() * 30, h = 18 + R() * 26;
      o += casa(Math.round(x), 122, Math.round(w), Math.round(h), R() > .45);
      x += w - 2;
    }
    // Sferisterio: lungo muro con colonne, sulle mura a sinistra
    o += '<rect x="500" y="122" width="170" height="40" fill="' + MURA + '"/>' +
      '<rect x="500" y="118" width="170" height="4" fill="' + NEVE + '" opacity=".85"/>';
    for (var c = 0; c < 15; c++) o += '<rect x="' + (506 + c * 11) + '" y="126" width="4" height="32" fill="#1C315D"/>';
    o += finestre(500, 126, 170, 30, 6);
    // tempietto dei Caduti (tondo, con cupoletta), a sinistra della città
    o += '<rect x="420" y="130" width="40" height="26" fill="' + CITTA + '"/>' +
      '<path d="M416 130 Q440 104 464 130 Z" fill="' + CITTA + '"/><path d="M416 130 Q440 104 464 130" stroke="' + NEVE + '" stroke-width="2" fill="none" opacity=".85"/>' +
      '<rect x="438" y="106" width="4" height="8" fill="' + CITTA + '"/>';
    for (var k = 0; k < 5; k++) o += '<rect x="' + (424 + k * 7.5) + '" y="133" width="2.6" height="20" fill="#1C315D"/>';
    // cupola con lanterna
    o += '<rect x="742" y="78" width="66" height="44" fill="' + CITTA + '"/>' +
      '<path d="M742 78 Q775 30 808 78 Z" fill="' + CITTA + '"/>' +
      '<path d="M744 76 Q775 32 806 76" stroke="' + NEVE + '" stroke-width="2.2" fill="none" opacity=".9"/>' +
      '<rect x="769" y="36" width="12" height="14" fill="' + CITTA + '"/><path d="M767 36 L775 26 L783 36Z" fill="' + CITTA + '"/>' +
      '<rect x="773" y="16" width="4" height="12" fill="' + CITTA + '"/><rect x="769.5" y="20" width="11" height="3" fill="' + CITTA + '"/>';
    o += finestre(742, 84, 66, 34, 4);
    // campanile del Duomo, con cuspide
    o += '<rect x="868" y="46" width="26" height="76" fill="' + CITTA + '"/>' +
      '<path d="M866 46 L881 14 L896 46 Z" fill="' + CITTA + '"/><path d="M866 46 L881 14 L896 46" stroke="' + NEVE + '" stroke-width="1.8" fill="none" opacity=".8"/>' +
      '<rect x="873" y="52" width="6" height="10" rx="3" fill="' + LUCE + '" opacity=".75"/><rect x="883" y="52" width="6" height="10" rx="3" fill="' + LUCE + '" opacity=".75"/>';
    // Torre civica: alta, quadrata, orologio, cella campanaria e coronamento
    o += '<rect x="960" y="22" width="34" height="100" fill="' + CITTA + '"/>' +
      '<rect x="956" y="18" width="42" height="6" fill="' + CITTA + '"/>' +
      '<rect x="964" y="2" width="26" height="17" fill="' + CITTA + '"/>' +
      '<path d="M962 2 L977 -10 L992 2 Z" fill="' + CITTA + '"/><path d="M962 2 L977 -10 L992 2" stroke="' + NEVE + '" stroke-width="1.6" fill="none" opacity=".85"/>' +
      '<rect x="970" y="6" width="5" height="9" rx="2.5" fill="' + LUCE + '" opacity=".8"/><rect x="979" y="6" width="5" height="9" rx="2.5" fill="' + LUCE + '" opacity=".8"/>' +
      '<circle cx="977" cy="40" r="7" fill="#F1E2BE" opacity=".95"/><path d="M977 40 v-4.5 M977 40 l3 2" stroke="#13234A" stroke-width="1.3" stroke-linecap="round"/>' +
      '<rect x="956" y="17" width="42" height="2" fill="' + NEVE + '" opacity=".85"/>';
    o += finestre(962, 56, 30, 60, 3);
    // mura sotto la città
    o += '<path d="M300 200 C340 176 400 162 470 160 L1150 158 C1230 162 1300 178 1340 200 Z" fill="' + MURA + '"/>';
    o += '<path d="M470 160 L1150 158" stroke="' + NEVE + '" stroke-width="1.4" opacity=".35"/>';
    // neve in primo piano e abeti con le lucine
    o += '<path d="M0 206 C260 186 520 204 800 196 C1080 188 1340 206 1600 194 V240 H0Z" fill="#0C1730"/>';
    var alberi = [[90, 214, 70], [150, 216, 50], [215, 214, 84], [275, 218, 56], [340, 220, 66], [400, 222, 46], [1200, 222, 48], [1262, 220, 70], [1330, 218, 54], [1395, 214, 86], [1460, 216, 58], [1525, 214, 74]];
    for (var a = 0; a < alberi.length; a++) o += abete(alberi[a][0], alberi[a][1], alberi[a][2], '#0E2A2A', true);
    o += '<path d="M0 222 C300 208 600 222 900 214 C1200 206 1420 220 1600 212 V240 H0Z" fill="' + NEVE + '" opacity=".16"/>';
    o += '<path d="M0 232 C300 222 620 232 920 226 C1220 220 1440 230 1600 224 V240 H0Z" fill="#0A1426"/>';
    return '<svg viewBox="0 -14 ' + W + ' ' + (H + 14) + '" preserveAspectRatio="xMidYMax slice" width="100%" height="100%">' + o + '</svg>';
  }

  /* ---------------- neve all'ingresso ---------------- */
  function neve() {
    var gia = false;
    try { gia = sessionStorage.getItem('ums-natale-neve') === '1'; sessionStorage.setItem('ums-natale-neve', '1'); } catch (e) {}
    if (gia || RIDUCI || !document.getElementById('brandStage') || document.body.classList.contains('app-mode')) return;
    var cv = document.createElement('canvas'); cv.id = 'xn-neve'; cv.className = 'xn-deco'; cv.setAttribute('aria-hidden', 'true');
    document.body.appendChild(cv);
    var ctx = cv.getContext('2d'), dpr = Math.min(window.devicePixelRatio || 1, 2), W, H, f = [], vivo = true, raf;
    function misura() { W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px'; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    misura();
    var N = Math.round(Math.min(160, W * H / 8000));
    for (var i = 0; i < N; i++) { var z = Math.random(); f.push({ x: Math.random() * W, y: Math.random() * H - H, r: .8 + z * 2.6, v: .25 + z * .9, o: Math.random() * 6.28, a: .35 + z * .55 }); }
    function passo() {
      if (!vivo) return;
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < f.length; i++) {
        var p = f[i]; p.y += p.v; p.o += .01; p.x += Math.sin(p.o) * .35;
        if (p.y > H + 5) { p.y = -5; p.x = Math.random() * W; }
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.2832); ctx.fillStyle = 'rgba(255,255,255,' + p.a + ')'; ctx.fill();
      }
      raf = requestAnimationFrame(passo);
    }
    passo();
    function ferma() { if (!vivo) return; vivo = false; cv.classList.add('via'); setTimeout(function () { cancelAnimationFrame(raf); cv.remove(); }, 1500); }
    new MutationObserver(function () { if (document.body.classList.contains('app-mode') || !root.classList.contains('natale')) ferma(); })
      .observe(document.body, { attributes: true, attributeFilter: ['class'] });
    new MutationObserver(function () { if (!root.classList.contains('natale')) ferma(); }).observe(root, { attributes: true, attributeFilter: ['class'] });
    window.addEventListener('resize', misura);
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
      if (he) { var au = document.createElement('span'); au.id = 'xn-auguri'; au.className = 'xn-deco'; au.textContent = 'Buone feste'; he.appendChild(au); }
      // paesaggio d'inverno in basso
      { var pa = document.createElement('div'); pa.id = 'xn-paesaggio'; pa.className = 'xn-deco'; pa.setAttribute('aria-hidden', 'true'); pa.innerHTML = paesaggio(); document.body.appendChild(pa); }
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
