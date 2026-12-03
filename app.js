/* Moovic 3000 – lógica de la app (v1) */
(function () {
  'use strict';
  var TIENDA = 'https://moovicaccesorios.com';
  var $ = function (s) { return document.querySelector(s); };
  var guardar = function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  var leer = function (k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  /* ---------- Temas ---------- */
  var TEMAS = [
    { id: 'neon', nombre: 'Neón Moovic', desc: 'El estilo original: violeta y cian sobre negro espacial.', bolas: ['#05040D', '#A855F7', '#22D3EE'], color: '#120E2B' },
    { id: 'aurora', nombre: 'Aurora', desc: 'Verde y turquesa, como una aurora boreal de noche.', bolas: ['#02110E', '#10B981', '#22D3EE'], color: '#02110E' },
    { id: 'fuego', nombre: 'Fuego', desc: 'Rojo y naranja intensos para los más atrevidos.', bolas: ['#12040A', '#F43F5E', '#F59E0B'], color: '#12040A' },
    { id: 'claro', nombre: 'Cristal claro', desc: 'Versión luminosa y limpia, ideal para el día.', bolas: ['#EEF0FB', '#7C3AED', '#0284C7'], color: '#EEF0FB' }
  ];
  function aplicarTema(id, avisar) {
    var t = TEMAS.filter(function (x) { return x.id === id; })[0] || TEMAS[0];
    document.body.setAttribute('data-tema', t.id);
    var m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute('content', t.color);
    $('#tema-nombre').textContent = t.nombre; $('#tema-desc').textContent = t.desc;
    guardar('moovic.tema', t.id);
    pintarTemas();
    if (avisar) aviso('Estilo «' + t.nombre + '» aplicado');
  }
  function pintarTemas() {
    var act = document.body.getAttribute('data-tema') || 'neon';
    $('#temas').innerHTML = TEMAS.map(function (t) {
      return '<button class="glass press tema' + (t.id === act ? ' on' : '') + '" data-tema="' + t.id + '" aria-pressed="' + (t.id === act) + '">' +
        '<span class="bolas">' + t.bolas.map(function (c) { return '<i style="background:' + c + ';box-shadow:0 0 10px ' + c + '"></i>'; }).join('') + '</span>' +
        '<span style="display:flex;justify-content:space-between;width:100%"><b style="font-size:14px">' + t.nombre + '</b><small style="color:var(--a2)">' + (t.id === act ? 'Activo' : '') + '</small></span></button>';
    }).join('');
  }
  $('#temas').addEventListener('click', function (e) { var b = e.target.closest('[data-tema]'); if (b) aplicarTema(b.getAttribute('data-tema'), true); });

  /* ---------- Categorías ---------- */
  var IC = {
    audio: '<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/>',
    reloj: '<rect x="7" y="6" width="10" height="12" rx="3"/><path d="M9 6V3h6v3M9 18v3h6v-3M12 10v2l1.5 1"/>',
    energia: '<rect x="5" y="4" width="14" height="17" rx="3"/><path d="M12 8l-2 4h4l-2 4"/>',
    casa: '<path d="M3 11l9-7 9 7"/><path d="M6 10v9h12v-9"/><path d="M10 15a2 2 0 0 1 4 0"/>',
    gafas: '<path d="M2 10h20"/><rect x="3" y="10" width="7" height="5" rx="2"/><rect x="14" y="10" width="7" height="5" rx="2"/><path d="M10 12h4"/>',
    altavoz: '<rect x="6" y="3" width="12" height="18" rx="3"/><circle cx="12" cy="14" r="3"/><circle cx="12" cy="7" r="1"/>',
    movil: '<rect x="7" y="2" width="10" height="20" rx="2.5"/><path d="M11 18h2"/>',
    cable: '<path d="M7 3v5M11 3v5M5 8h8v3a4 4 0 0 1-8 0zM9 15v2a4 4 0 0 0 8 0V9"/>',
    anillo: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="4"/>',
    teclado: '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>'
  };
  var CATS = [
    ['Auriculares', 'auriculares', 'audio', 'var(--a1)'],
    ['Smartwatch', 'smartwatches', 'reloj', 'var(--a2)'],
    ['Energía', 'baterias-externas', 'energia', 'var(--a3)'],
    ['Smart Home', 'smart-home', 'casa', '#818CF8'],
    ['Gafas IA', 'smart-glasses-cool-ia-gafas-de-sol-inteligentes-unisex-negro-llamadas-musica-traduccion', 'gafas', 'var(--a2)'],
    ['Altavoces', 'altavoces-musica', 'altavoz', 'var(--a1)'],
    ['Móvil', 'protectores-pantalla', 'movil', 'var(--a3)'],
    ['Cables', 'cables', 'cable', '#818CF8'],
    ['Smart Ring', 'smart-ring', 'anillo', 'var(--a2)'],
    ['Periféricos', 'perifericos-y-tecnologia', 'teclado', 'var(--a1)']
  ];
  $('#cats').innerHTML = CATS.map(function (c) {
    return '<a class="cat press" href="' + TIENDA + '/collections/' + c[1] + '"><span class="orbe" style="--c:' + c[3] + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + IC[c[2]] + '</svg></span>' + c[0] + '</a>';
  }).join('');

  /* ---------- Productos ---------- */
  var favs = leer('moovic.favs', {});
  var todos = {};
  function euros(n) { return Number(n).toFixed(2).replace('.', ',') + ' €'; }
  function tarjeta(p) {
    todos[p.handle] = p;
    var esFav = !!favs[p.handle];
    var antes = p.antes && Number(p.antes) > Number(p.precio) ? '<span class="tachado">' + euros(p.antes) + '</span>' : '';
    return '<div class="glass prod">' +
      '<a class="img press" href="' + TIENDA + '/products/' + encodeURIComponent(p.handle) + '">' + (p.img ? '<img loading="lazy" src="' + esc(p.img) + '" alt="' + esc(p.titulo) + '">' : '') + '</a>' +
      '<button class="fav press' + (esFav ? ' on' : '') + '" data-fav="' + esc(p.handle) + '" aria-label="Guardar en favoritos" aria-pressed="' + esFav + '"><svg viewBox="0 0 24 24"><path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/></svg></button>' +
      '<a class="nom" href="' + TIENDA + '/products/' + encodeURIComponent(p.handle) + '">' + esc(p.titulo) + '</a>' +
      '<span class="fila"><span><span class="precio">' + euros(p.precio) + '</span>' + antes + '</span>' +
      (p.variante ? '<a class="mas press grad" href="' + TIENDA + '/cart/add?id=' + p.variante + '&quantity=1" aria-label="Añadir ' + esc(p.titulo) + ' al carrito"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx=\"9\" cy=\"20\" r=\"1.5\"/><circle cx=\"17\" cy=\"20\" r=\"1.5\"/><path d=\"M2.5 4h2.3l2.4 11.2h10.4L20 8H6\"/></svg></a>' : '') + '</span></div>';
  }
  function pintar(id, lista) {
    var el = $(id);
    el.innerHTML = lista && lista.length ? lista.map(tarjeta).join('') : '<p class="vacio">' + (lista ? 'Muy pronto' : 'Cargando productos…') + '</p>';
  }
  function pintarFavs() {
    var l = Object.keys(favs).map(function (h) { return favs[h]; });
    $('#lista-fav').innerHTML = l.length ? l.map(tarjeta).join('') : '<p class="vacio">Aún no tienes favoritos.</p>';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-fav]'); if (!b) return;
    e.preventDefault();
    var h = b.getAttribute('data-fav');
    if (favs[h]) { delete favs[h]; aviso('Quitado de favoritos'); } else if (todos[h]) { favs[h] = todos[h]; aviso('Guardado en favoritos'); }
    guardar('moovic.favs', favs);
    document.querySelectorAll('[data-fav="' + CSS.escape(h) + '"]').forEach(function (x) { x.classList.toggle('on', !!favs[h]); x.setAttribute('aria-pressed', !!favs[h]); });
    if (location.hash === '#favoritos') pintarFavs();
  });
  pintar('#lista-nov', null); pintar('#lista-top', null);
  fetch('productos.json?t=' + Date.now()).then(function (r) { return r.json(); }).then(function (d) {
    pintar('#lista-nov', (d.novedades || []).slice(0, 8));
    pintar('#lista-top', (d.top || []).slice(0, 8));
    guardar('moovic.cache', d);
  }).catch(function () {
    var d = leer('moovic.cache', null);
    if (d) { pintar('#lista-nov', d.novedades); pintar('#lista-top', d.top); }
    else { $('#lista-nov').innerHTML = '<p class="vacio">Sin conexión. <a href="' + TIENDA + '/collections/novedades" style="color:var(--a2)">Ver en la tienda</a></p>'; $('#lista-top').innerHTML = ''; }
  });

  /* ---------- Navegación ---------- */
  var VISTAS = ['bienvenida', 'inicio', 'favoritos', 'cuenta', 'personalizar'];
  function ir() {
    var v = (location.hash || '#bienvenida').slice(1);
    if (VISTAS.indexOf(v) < 0) v = 'inicio';
    VISTAS.forEach(function (x) { var el = document.getElementById(x); el.classList.toggle('activa', x === v); });
    document.body.classList.toggle('sin-dock', v === 'bienvenida');
    document.querySelectorAll('.dock [data-v]').forEach(function (a) { a.classList.toggle('on', a.getAttribute('data-v') === v || (v === 'personalizar' && a.getAttribute('data-v') === 'cuenta')); });
    if (v === 'favoritos') pintarFavs();
    var el = document.getElementById(v); if (el) el.scrollTop = 0;
  }
  window.addEventListener('hashchange', ir);

  /* ---------- Efecto de luz al pulsar ---------- */
  document.addEventListener('pointerdown', function (e) {
    var p = e.target.closest('.press'); if (!p) return;
    p.classList.remove('luz'); void p.offsetWidth; p.classList.add('luz');
    if (navigator.vibrate) { try { navigator.vibrate(8); } catch (x) {} }
    setTimeout(function () { p.classList.remove('luz'); }, 450);
  }, { passive: true });

  /* ---------- Partículas de la bienvenida ---------- */
  (function () {
    var cols = ['var(--a1)', 'var(--a2)', 'var(--a3)'], h = '';
    for (var i = 0; i < 16; i++) {
      var s = [2, 3, 3, 4][i % 4], c = cols[i % 3];
      h += '<span class="pt" style="left:' + (5 + Math.random() * 90) + 'vw;width:' + s + 'px;height:' + s + 'px;box-shadow:0 0 6px ' + c + ',0 0 12px ' + c + ';animation-duration:' + (6 + Math.random() * 6).toFixed(1) + 's;animation-delay:-' + (Math.random() * 10).toFixed(1) + 's"></span>';
    }
    $('#particulas').innerHTML = h;
  })();
  function particulas() { $('#particulas').style.display = (location.hash || '#bienvenida') === '#bienvenida' ? '' : 'none'; }
  window.addEventListener('hashchange', particulas);

  /* ---------- Saludo ---------- */
  var hr = new Date().getHours();
  $('#saludo').textContent = hr < 13 ? 'Buenos días' : hr < 20 ? 'Buenas tardes' : 'Buenas noches';

  /* ---------- Aviso ---------- */
  var tAviso;
  function aviso(t) { var a = $('#aviso'); a.textContent = t; a.classList.add('ver'); clearTimeout(tAviso); tAviso = setTimeout(function () { a.classList.remove('ver'); }, 1800); }

  /* ---------- Contacto y ayuda (solo WhatsApp, teléfono y correo) ---------- */
  var hojaC = $('#hojaContacto');
  $('#ctWa').href = 'https://wa.me/34672518746?text=' + encodeURIComponent('Hola Moovic 👋, os escribo desde la app: ');
  $('#abrirContacto').addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); hojaC.hidden = false; });
  $('#ctCerrar').addEventListener('click', function () { hojaC.hidden = true; });
  hojaC.addEventListener('click', function (e) { if (e.target === hojaC) hojaC.hidden = true; });
  $('#ctWa').addEventListener('click', function () { setTimeout(function () { hojaC.hidden = true; }, 300); });

  /* ---------- Compartir la app ---------- */
  var ENLACE_APP = 'https://moovicaccesorios.com/app';
  var TEXTO_APP = '¡Mira la app de Moovic Accesorios! 📱 Accesorios y tecnología al mejor precio. Descárgala gratis (Android y iPhone): ';
  var hoja = $('#hojaCompartir');
  function cerrarHoja() { hoja.hidden = true; }
  function copiarEnlace() {
    var t = TEXTO_APP + ENLACE_APP;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(t).then(function () { aviso('Enlace copiado ✓'); }, function () { copiaVieja(t); });
    } else copiaVieja(t);
  }
  function copiaVieja(t) {
    var a = document.createElement('textarea'); a.value = t; a.style.position = 'fixed'; a.style.opacity = '0';
    document.body.appendChild(a); a.select();
    try { document.execCommand('copy'); aviso('Enlace copiado ✓'); } catch (e) { aviso(ENLACE_APP); }
    a.remove();
  }
  $('#shWa').href = 'https://wa.me/?text=' + encodeURIComponent(TEXTO_APP + ENLACE_APP);
  $('#shTg').href = 'https://t.me/share/url?url=' + encodeURIComponent(ENLACE_APP) + '&text=' + encodeURIComponent(TEXTO_APP);
  $('#shFb').href = 'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(ENLACE_APP);
  $('#shCopiar').addEventListener('click', copiarEnlace);
  $('#shCerrar').addEventListener('click', cerrarHoja);
  hoja.addEventListener('click', function (e) { if (e.target === hoja) cerrarHoja(); });
  ['#shWa', '#shTg', '#shFb'].forEach(function (s) { $(s).addEventListener('click', function () { setTimeout(cerrarHoja, 300); }); });
  if (navigator.share) {
    $('#shMas').hidden = false;
    $('#shMas').addEventListener('click', function () {
      navigator.share({ title: 'Moovic Accesorios', text: TEXTO_APP, url: ENLACE_APP }).then(cerrarHoja).catch(function () {});
    });
  }
  $('#compartirApp').addEventListener('click', function () { hoja.hidden = false; });

  /* ---------- Instalar (navegador) ---------- */
  var enApp = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches || /MoovicApp/.test(navigator.userAgent);
  var ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (!enApp) {
    var box = $('#instalar'); box.hidden = false;
    box.innerHTML = ios
      ? '<b>Instala la app en tu iPhone:</b> pulsa <b>Compartir</b> ⬆️ → <b>«Añadir a pantalla de inicio»</b> → <b>Añadir</b>.'
      : '<b>Instala la app en tu Android:</b> <a class="press grad" style="display:inline-flex;margin-top:8px;padding:10px 14px;border-radius:12px;font-weight:600" href="Moovic.apk" download>Descargar app para Android</a>';
    // Mensaje emergente con los pasos (una vez por visita), igual que en TuPocket
    var vista = false; try { vista = sessionStorage.getItem('moovic.guia') === '1'; } catch (e) {}
    if (!vista) {
      var ua = navigator.userAgent || '';
      var iconoComp = '<svg class="comp" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M5 11v9h14v-9"/></svg>';
      var noSafari = /CriOS|FxiOS|EdgiOS|Instagram|FBAN|FBAV|WhatsApp/.test(ua);
      $('#pasos').innerHTML = ios
        ? (noSafari ? '<li>Abre este enlace en <b>Safari</b>.</li>' : '') +
          '<li>Pulsa el botón <b>Compartir</b> ' + iconoComp + ' (abajo, o en «⋯»).</li>' +
          '<li>Elige <b>«Añadir a pantalla de inicio»</b>.</li>' +
          '<li>Pulsa <b>Añadir</b>. ¡Ya tienes el icono de Moovic!</li>'
        : '<li>Pulsa <a class="dl" href="Moovic.apk" download>Descargar app para Android</a>.</li>' +
          '<li>Abre el archivo <b>Moovic.apk</b> y pulsa <b>Instalar</b> (si te lo pide, permite «instalar de esta fuente»).</li>' +
          '<li>¡Listo! Tendrás el icono de Moovic en tu móvil.</li>';
      var guia = $('#guia');
      var cerrarGuia = function () { guia.hidden = true; try { sessionStorage.setItem('moovic.guia', '1'); } catch (e) {} };
      $('#guiaCerrar').addEventListener('click', cerrarGuia);
      // Aparece cuando termina la bienvenida
      setTimeout(function () { guia.hidden = false; }, 3800);
    }
  }

  /* ---------- Inicio ---------- */
  aplicarTema(leer('moovic.tema', 'neon'), false);
  if (!location.hash) { location.replace('#bienvenida'); }
  ir(); particulas();
  if ((location.hash || '#bienvenida') === '#bienvenida') {
    setTimeout(function () { if (location.hash === '#bienvenida') location.hash = '#inicio'; }, 3500);
  }
  if ('serviceWorker' in navigator) {
    // Cuando publicamos una versión nueva, la app se recarga sola una vez para enseñarla.
    var habiaSW = !!navigator.serviceWorker.controller, recargada = false;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (habiaSW && !recargada) { recargada = true; location.reload(); }
    });
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(function (r) { r.update(); }).catch(function () {});
  }
})();
