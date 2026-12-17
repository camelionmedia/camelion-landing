/* Reproductor del VSL con medición propia.
   Se prende poniendo la URL del .mp4 en data-src de <div id="vsl">. Sin URL no muestra nada.
   Mide qué tramos de 5 s se vieron DE VERDAD (no cuenta lo que se saltea) y los manda al worker. */
(function () {
  'use strict';
  var box = document.getElementById('vsl');
  if (!box || !box.dataset.src) return;
  var API = box.dataset.api || 'https://camelion-upload.adrianyvanoff14.workers.dev';
  var ver = box.dataset.ver || 'v1', B = 5;
  function rid() { return (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 12); }
  var vid;
  try { vid = localStorage.getItem('cam_vid'); if (!vid) { vid = rid(); localStorage.setItem('cam_vid', vid); } } catch (e) { vid = rid(); }
  var sid = rid(), pending = {}, seen = {}, started = false, max = 0;

  var st = document.createElement('style');
  st.textContent = '#vsl{position:relative;max-width:860px;margin:32px auto 0;aspect-ratio:16/9;border-radius:20px;overflow:hidden;background:#0F1412;border:1px solid #1F2A25;box-shadow:0 0 90px rgba(79,224,122,.12)}'
    + '#vsl video{width:100%;height:100%;display:block;object-fit:cover}'
    + '#vsl button{position:absolute;inset:0;margin:auto;width:84px;height:84px;border-radius:999px;border:0;background:#4FE07A;cursor:pointer}'
    + '#vsl button:after{content:"";display:block;margin-left:32px;width:0;border-left:26px solid #06140B;border-top:16px solid transparent;border-bottom:16px solid transparent}';
  document.head.appendChild(st);

  var v = document.createElement('video');
  v.preload = 'none'; v.playsInline = true; v.setAttribute('playsinline', ''); v.controlsList = 'nodownload';
  if (box.dataset.poster) v.poster = box.dataset.poster;
  v.src = box.dataset.src;
  var btn = document.createElement('button');
  btn.type = 'button'; btn.setAttribute('aria-label', 'Ver el video');
  btn.onclick = function () { v.play(); };
  box.appendChild(v); box.appendChild(btn);

  function ad() {
    var u = (window.CamelionUTM && window.CamelionUTM.get && window.CamelionUTM.get()) || {};
    return String(u.utm_content || '').slice(0, 60);
  }
  function flush() {
    if (!started) return;
    var list = Object.keys(pending).map(Number);
    pending = {};
    var body = JSON.stringify({ vid: vid, sid: sid, ver: ver, dur: Math.round(v.duration) || 0, max: Math.round(max), b: list, ad: ad() });
    var url = API + '?action=vsl-event';
    if (!(navigator.sendBeacon && navigator.sendBeacon(url, body))) fetch(url, { method: 'POST', body: body, keepalive: true }).catch(function () {});
  }
  v.addEventListener('play', function () {
    btn.style.display = 'none'; v.controls = true;
    if (!started) { started = true; flush(); if (window.CamelionAB) window.CamelionAB.track('vsl'); }
  });
  v.addEventListener('timeupdate', function () {
    if (v.paused || v.seeking) return;
    var t = v.currentTime, k = Math.floor(t / B);
    if (t > max) max = t;
    if (!seen[k]) { seen[k] = 1; pending[k] = 1; }
  });
  v.addEventListener('pause', flush);
  v.addEventListener('ended', flush);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') flush(); });
  window.addEventListener('pagehide', flush);
  setInterval(function () { if (Object.keys(pending).length) flush(); }, 10000);

  window.CamelionVSL = { info: function () { flush(); return { vid: vid, ver: ver, at: Math.round(v.currentTime) }; } };
})();
