/* Moovic Panel (web): sustituye google.script.run por llamadas al servidor y añade el acceso con usuario,
   contraseña y huella. Se carga antes que el panel; el panel espera a que entres para pedir datos. */
(function () {
  'use strict';
  var API = window.MOOVIC_API, LS = window.localStorage, SS = window.sessionStorage;
  var session = null, authWaiters = [], authBusy = false, overlay = null;

  function g(k) { try { return LS.getItem(k) || ''; } catch (e) { return ''; } }
  function s(k, v) { try { v ? LS.setItem(k, v) : LS.removeItem(k); } catch (e) {} }
  function gs(k) { try { return SS.getItem(k) || ''; } catch (e) { return ''; } }
  function ss_(k, v) { try { v ? SS.setItem(k, v) : SS.removeItem(k); } catch (e) {} }

  function post(body) {
    return fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json(); });
  }
  function ready() {
    if (session) return Promise.resolve();
    return new Promise(function (ok) { authWaiters.push(ok); startAuth(); });
  }
  function granted(r) {
    session = r.session; ss_('mv_s', session); s('mv_user', r.user);
    var w = authWaiters; authWaiters = []; w.forEach(function (f) { f(); });
    closeOverlay();
  }
  function rpc(fn, args) {
    return ready().then(function () {
      return post({ t: session, fn: fn, args: args }).then(function (r) {
        if (r && r.auth) { session = null; ss_('mv_s', ''); return rpc(fn, args); }   // sesión caducada: vuelve a pedir acceso y repite
        if (!r || !r.ok) throw new Error((r && r.error) || 'No se pudo conectar con el servidor.');
        return r.r;
      });
    });
  }
  function proxy(ok, ko) {
    return new Proxy({}, { get: function (_, n) {
      if (n === 'withSuccessHandler') return function (f) { return proxy(f, ko); };
      if (n === 'withFailureHandler') return function (f) { return proxy(ok, f); };
      if (n === 'withUserObject') return function () { return proxy(ok, ko); };
      return function () {
        var a = Array.prototype.slice.call(arguments);
        if (n === 'lockPanel') { logout(); }
        var p = (n === 'lockPanel' || n === 'unlockPanel') ? Promise.resolve({ ok: true }) : rpc(n, a);
        p.then(function (r) { if (ok) ok(r); }, function (e) { if (ko) ko(e); else if (window.console) console.error(n, e); });
      };
    } });
  }
  window.google = { script: { run: proxy(null, null) } };

  function logout() {
    var t = session; session = null; ss_('mv_s', '');
    if (t && API) { try { post({ t: t, fn: 'apiLogout', args: [] }); } catch (e) {} }
    location.reload();
  }
  window.moovicLogout = logout;

  // ---------- Huella (WebAuthn, solo para desbloquear en este móvil) ----------
  function b64u(buf) { return btoa(String.fromCharCode.apply(null, new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function unb64u(t) { t = t.replace(/-/g, '+').replace(/_/g, '/'); var b = atob(t), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  // Dentro de la app de Android se usa la huella nativa (el WebView no trae la del navegador).
  function nat() { try { return !!(window.MoovicApp && typeof MoovicApp.bioOk === 'function'); } catch (e) { return false; } }
  function natBio() { return new Promise(function (ok, ko) { window.__mvBio = function (v) { if (v) ok(); else ko(new Error('bio')); }; try { MoovicApp.bio(); } catch (e) { ko(e); } }); }
  function bioOK() {
    if (nat()) { try { return Promise.resolve(!!MoovicApp.bioOk()); } catch (e) { return Promise.resolve(false); } }
    if (!window.PublicKeyCredential || !PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable) return Promise.resolve(false);
    return PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().catch(function () { return false; });
  }
  function bioCreate(user) {
    if (nat()) return natBio().then(function () { return 'native'; });
    var ch = crypto.getRandomValues(new Uint8Array(32));
    return navigator.credentials.create({ publicKey: {
      challenge: ch, rp: { name: 'Moovic Panel' },
      user: { id: crypto.getRandomValues(new Uint8Array(16)), name: user, displayName: user },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' },
      timeout: 60000 } }).then(function (c) { return b64u(c.rawId); });
  }
  function bioAsk(id) {
    if (nat()) return natBio();
    return navigator.credentials.get({ publicKey: {
      challenge: crypto.getRandomValues(new Uint8Array(32)), timeout: 60000, userVerification: 'required',
      allowCredentials: [{ type: 'public-key', id: unb64u(id) }] } });
  }

  // ---------- Pantalla de acceso ----------
  var CSS = '#mvA{position:fixed;inset:0;z-index:2147483647;background:#05040d;color:#f3eeff;font-family:-apple-system,system-ui,Segoe UI,sans-serif;display:flex;align-items:center;justify-content:center;padding:20px;overflow:auto}' +
    '#mvA .c{width:100%;max-width:380px;text-align:center}#mvA img{width:88px;height:88px;border-radius:20px;margin-bottom:10px}' +
    '#mvA h1{font-size:22px;margin:0 0 4px}#mvA p{color:#b9aedb;font-size:14px;margin:0 0 16px}' +
    '#mvA input,#mvA select{width:100%;padding:14px;margin:6px 0;border-radius:12px;border:1px solid #3a3266;background:#120e2b;color:#f3eeff;font-size:16px}' +
    '#mvA button{width:100%;padding:15px;margin:8px 0;border:0;border-radius:12px;font-size:17px;font-weight:600;color:#fff;background:linear-gradient(135deg,#a855f7,#22d3ee)}' +
    '#mvA button.g{background:#1b1735;border:1px solid #3a3266}#mvA .e{color:#ffb4b4;font-size:14px;min-height:20px;margin:6px 0}#mvA a{color:#22d3ee;font-size:14px}';
  function ojos() {
    if (!overlay) return;
    [].forEach.call(overlay.querySelectorAll('input[type=password]'), function (inp) {
      if (inp.dataset.ojo) return; inp.dataset.ojo = '1';
      var w = document.createElement('div'); w.style.cssText = 'position:relative';
      inp.parentNode.insertBefore(w, inp); w.appendChild(inp); inp.style.paddingRight = '52px';
      var b = document.createElement('button'); b.type = 'button'; b.textContent = '👁'; b.setAttribute('aria-label', 'Ver contraseña');
      b.style.cssText = 'position:absolute;right:6px;top:10px;width:40px;height:34px;margin:0;padding:0;border:0;border-radius:8px;background:#1b1735;font-size:18px;line-height:1';
      b.onclick = function (e) { e.preventDefault(); var ver = inp.type === 'password'; inp.type = ver ? 'text' : 'password'; b.style.opacity = ver ? .6 : 1; inp.focus(); };
      w.appendChild(b);
    });
  }
  function closeOverlay() { if (overlay) { overlay.remove(); overlay = null; } authBusy = false; }
  function ui(html) {
    if (!overlay) {
      var st = document.createElement('style'); st.textContent = CSS; (document.head || document.documentElement).appendChild(st);
      overlay = document.createElement('div'); overlay.id = 'mvA'; (document.body || document.documentElement).appendChild(overlay);
    }
    overlay.innerHTML = '<div class="c"><img src="icon-192.png" alt="Moovic"><h1>Moovic Panel</h1>' + html + '</div>';
    ojos();
  }
  function $(id) { return document.getElementById(id); }
  function err(m) { var e = $('mvE'); if (e) e.textContent = m || ''; }
  function busy(on) { var b = $('mvB'); if (b) { b.disabled = on; b.style.opacity = on ? .6 : 1; } }
  function userOpts(sel) { return ['ramon', 'anabel'].map(function (u) { return '<option value="' + u + '"' + (u === sel ? ' selected' : '') + '>' + u[0].toUpperCase() + u.slice(1) + '</option>'; }).join(''); }

  function startAuth() {
    if (authBusy) return; authBusy = true;
    var tok = gs('mv_s');
    if (tok && API && API.indexOf('http') === 0) {
      post({ t: tok, fn: 'apiPing', args: [] }).then(function (r) {
        if (r && r.ok) { var uu = g('mv_user'); if (nat() && uu && !g('mv_dev') && !gs('mv_nobio')) offerBio({ session: tok, user: uu }); else granted({ session: tok, user: uu }); } else { ss_('mv_s', ''); showEntry(); }
      }).catch(function () { showEntry(); });
    } else showEntry();
  }
  function showEntry() {
    if (!API || API.indexOf('http') !== 0) { ui('<p>Falta configurar la dirección del servidor.</p>'); return; }
    var u = g('mv_user') || 'ramon', dev = g('mv_dev'), cred = g('mv_cred');
    bioOK().then(function (bio) {
      var hasBio = bio && dev && cred && g('mv_devuser') === u;
      ui('<p>Entra con tu usuario y contraseña</p>' +
        (hasBio ? '<button id="mvH">Entrar con huella</button>' : '') +
        '<select id="mvU">' + userOpts(u) + '</select><input id="mvP" type="password" autocomplete="current-password" placeholder="Contraseña">' +
        '<div class="e" id="mvE"></div><button id="mvB">Entrar</button><a href="#" id="mvF">Es mi primera vez</a>');
      $('mvB').onclick = doLogin; $('mvP').onkeydown = function (e) { if (e.key === 'Enter') doLogin(); };
      $('mvF').onclick = function (e) { e.preventDefault(); showFirst(); };
      if (hasBio) { $('mvH').onclick = doBio; setTimeout(doBio, 250); }
    });
  }
  function doBio() {
    var u = $('mvU') ? $('mvU').value : g('mv_devuser');
    bioAsk(g('mv_cred')).then(function () { return post({ fn: 'apiDeviceLogin', args: [g('mv_devuser'), g('mv_dev')] }); })
      .then(function (r) {
        if (r && r.ok) granted(r.r);
        else { s('mv_dev', ''); s('mv_cred', ''); err('La huella de este móvil ha caducado. Entra con la contraseña.'); }
      }).catch(function () { err('No se pudo leer la huella. Usa la contraseña.'); });
  }
  function doLogin() {
    var u = $('mvU').value, p = $('mvP').value; if (!p) return err('Escribe la contraseña.');
    err(''); busy(true);
    post({ fn: 'apiLogin', args: [u, p] }).then(function (r) {
      busy(false);
      if (r.ok) return offerBio(r.r);
      if (r.error === 'SIN_CONTRASENA') return showFirst('Todavía no tienes contraseña: usa «Es mi primera vez».');
      err(r.error || 'No se pudo entrar.');
    }).catch(function () { busy(false); err('No se pudo conectar con el servidor.'); });
  }
  function showFirst(note) {
    ui('<p>' + (note || 'Primera vez: pon el código de primer uso y elige tu contraseña (12 caracteres o más).') + '</p>' +
      '<select id="mvU">' + userOpts(g('mv_user') || 'ramon') + '</select><input id="mvC" placeholder="Código de primer uso" autocomplete="off">' +
      '<input id="mvP" type="password" autocomplete="new-password" placeholder="Contraseña nueva"><input id="mvP2" type="password" autocomplete="new-password" placeholder="Repite la contraseña">' +
      '<div class="e" id="mvE"></div><button id="mvB">Crear contraseña y entrar</button><a href="#" id="mvF">Volver</a>');
    $('mvF').onclick = function (e) { e.preventDefault(); showEntry(); };
    $('mvB').onclick = function () {
      if ($('mvP').value !== $('mvP2').value) return err('Las contraseñas no coinciden.');
      err(''); busy(true);
      post({ fn: 'apiSetup', args: [$('mvU').value, $('mvC').value, $('mvP').value] }).then(function (r) {
        busy(false); if (r.ok) offerBio(r.r); else err(r.error || 'No se pudo crear.');
      }).catch(function () { busy(false); err('No se pudo conectar con el servidor.'); });
    };
  }
  function offerBio(r) {
    if (g('mv_dev') && g('mv_devuser') === r.user) return granted(r);
    bioOK().then(function (bio) {
      if (!bio) return granted(r);
      ui('<p>¿Quieres entrar con la huella (o la cara) de este móvil la próxima vez?</p><div class="e" id="mvE"></div>' +
        '<button id="mvY">Activar huella</button><button class="g" id="mvN">Ahora no</button>');
      $('mvN').onclick = function () { ss_('mv_nobio', '1'); granted(r); };
      $('mvY').onclick = function () {
        bioCreate(r.user).then(function (cid) {
          return post({ t: r.session, fn: 'apiDeviceRegister', args: [navigator.userAgent.slice(0, 50)] }).then(function (d) {
            if (!d.ok) throw new Error(d.error);
            s('mv_cred', cid); s('mv_dev', d.r.device); s('mv_devuser', r.user); granted(r);
          });
        }).catch(function () { err('No se pudo activar la huella. Puedes seguir con la contraseña.'); setTimeout(function () { granted(r); }, 1800); });
      };
    });
  }
  // La pantalla de acceso aparece en cuanto carga la página, sin esperar a que el panel pida datos.
  function boot() { startAuth(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

  // Cámara de la página: se pide el acceso antes de abrir el lector y, si falla, se muestra el motivo real.
  function aviso(t) {
    var d = document.createElement('div');
    d.style.cssText = 'position:fixed;left:12px;right:12px;bottom:18px;z-index:2147483646;background:#3a1020;color:#ffd6dd;border:1px solid #ff7a93;border-radius:12px;padding:12px 14px;font:14px system-ui,sans-serif';
    d.textContent = t; d.onclick = function () { d.remove(); }; document.body.appendChild(d); setTimeout(function () { d.remove(); }, 20000);
  }
  var camTimer = setInterval(function () {
    try {
      if (typeof window.scanLive !== 'function' || window.scanLive.__cam) return;
      var orig = window.scanLive;
      var f = function () {
        var self = this, args = arguments;
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { aviso('Cámara: este navegador no permite usar la cámara aquí (sin mediaDevices).'); return orig.apply(self, args); }
        navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false }).then(function (st) {
          st.getTracks().forEach(function (t) { t.stop(); });
          setTimeout(function () { orig.apply(self, args); }, 300);
        }).catch(function (e) {
          aviso('Cámara: ' + (e && e.name || 'error') + (e && e.message ? ' — ' + e.message : '') + '. Si dice NotAllowed, revisa Ajustes > Apps > Moovic Panel Web > Permisos > Cámara.');
          orig.apply(self, args);
        });
      };
      f.__cam = 1; window.scanLive = f; clearInterval(camTimer);
    } catch (e) {}
  }, 500);
})();

