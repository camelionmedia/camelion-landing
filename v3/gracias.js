/* Página de gracias: muestra la reunión y manda las 5 preguntas de después. */
(function () {
  var API = 'https://camelion-upload.adrianyvanoff14.workers.dev';
  if (window.CamelionAB) window.CamelionAB.track('gracias');
  var r = null; try { r = JSON.parse(sessionStorage.getItem('cam_reserva')); } catch (e) {}
  if (!r || !r.token) return;
  var $ = function (id) { return document.getElementById(id); };
  var s = new Intl.DateTimeFormat('es-AR', {weekday:'long',day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'}).format(new Date(r.start));
  $('cuando').textContent = s.charAt(0).toUpperCase() + s.slice(1);
  if (/^https:\/\//.test(r.link || '')) $('link').href = r.link;
  $('sum').hidden = false; $('mas').hidden = false;
  var Q = [
    {k:'embudo',t:'¿Cuál es tu embudo actual?',ph:'Pegá el link de tu página o contanos cómo te llega la gente hoy'},
    {k:'destino',t:'¿A dónde lo querés llevar en 6 meses?',ph:'Ej.: de 4 a 15 clientes por mes'},
    {k:'armado',t:'¿Qué tenés armado hoy?',o:['Nada todavía','Redes, pero sin anuncios','Anuncios, pero sin página ni agenda','Anuncios, página y agenda']},
    {k:'ventas',t:'¿Quién atiende tus ventas?',o:['Yo','Un closer o vendedor','Un equipo','Nadie, me gustaría tener']},
    {k:'camara',t:'¿Cuánto te animás a grabarte?',o:['Grabo sin problema','Me cuesta, pero lo hago','Prefiero no salir en cámara']}
  ];
  var A = {}, i = 0, busy = false;
  function draw() {
    var q = Q[i], h = '<div class="step"><h3>' + q.t + '</h3>';
    if (q.o) q.o.forEach(function (o, n) { h += '<button type="button" class="opt" data-n="' + n + '">' + o + '</button>'; });
    else h += '<textarea class="big" id="in" maxlength="500"></textarea><button type="button" class="btn go" id="next">Continuar</button>';
    $('q').innerHTML = h + '</div>';
    if (!q.o) { $('in').placeholder = q.ph; $('in').value = A[q.k] || ''; $('next').onclick = function () { var v = $('in').value.trim(); if (!v) return $('in').focus(); A[q.k] = v; go(); }; }
    document.querySelectorAll('#q .opt').forEach(function (b) { b.onclick = function () { A[q.k] = q.o[+b.dataset.n]; go(); }; });
    $('bar').style.width = (i / Q.length * 100) + '%';
    $('cnt').textContent = (i + 1) + ' de ' + Q.length;
    $('back').style.visibility = i ? 'visible' : 'hidden';
  }
  function go() {
    if (i < Q.length - 1) { i++; return draw(); }
    if (busy) return; busy = true;
    $('msg').style.display = 'none';
    fetch(API + '?action=lead-answers', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:r.token,answers:A})})
      .then(function (x) { return x.json().then(function (d) { if (!x.ok || !d.success) throw new Error(); }); })
      .then(function () {
        $('q').innerHTML = '<div class="step"><h3>Listo, gracias. Nos vemos en la reunión.</h3></div>';
        $('bar').style.width = '100%'; $('cnt').textContent = ''; $('back').style.visibility = 'hidden';
      })
      .catch(function () { busy = false; $('msg').style.display = 'block'; $('msg').textContent = 'No pudimos guardar tus respuestas. Tocá de nuevo la última opción.'; });
  }
  $('back').onclick = function () { if (i && !busy) { i--; draw(); } };
  draw();
})();
