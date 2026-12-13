/* ══════════════════════════════════════════════════════════════════════
   A/B de landings: cuenta cuánta gente llega a cada paso, por variante y
   por anuncio, para compararlas en el portal (pestaña «A/B»).

   Cada página declara su experimento y su variante:
     <meta name="ab-exp" content="agencia-2026">
     <meta name="ab-variant" content="v1">
   Si falta ab-variant, se deduce de la carpeta (/v1/, /v2/, /a/, /b/).

   Cada paso se cuenta UNA vez por visitante (localStorage), así una
   recarga no infla los números. El anuncio sale de utm_content.
   ══════════════════════════════════════════════════════════════════════ */
(function () {
  function meta(n) { var m = document.querySelector('meta[name="' + n + '"]'); return m ? m.content : ''; }
  var exp = meta('ab-exp') || 'agencia-2026';
  var variant = meta('ab-variant') || ((location.pathname.match(/\/(v\d+|[ab])(\/|$)/i) || [])[1] || 'v1').toLowerCase();

  function ad() {
    var u = (window.CamelionUTM && window.CamelionUTM.get && window.CamelionUTM.get()) || {};
    var c = u.utm_content || new URLSearchParams(location.search).get('utm_content') || '';
    return String(c).slice(0, 60);
  }

  function track(step) {
    var key = 'cam_ab:' + exp + ':' + variant + ':' + step;
    try { if (localStorage.getItem(key)) return; localStorage.setItem(key, '1'); } catch (e) {}
    var body = JSON.stringify({ exp: exp, v: variant, step: step, ad: ad() });
    try {
      if (navigator.sendBeacon) { navigator.sendBeacon('/api/ab-event', new Blob([body], { type: 'application/json' })); return; }
    } catch (e) {}
    fetch('/api/ab-event', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body, keepalive: true }).catch(function () {});
  }

  window.CamelionAB = { track: track, exp: exp, variant: variant };
  track('visita');
})();
