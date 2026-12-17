/* Formulario + agenda de la landing /v3 (agencia de adquisición).
   1) contacto → se guarda enseguida (lead-partial-save)
   2) 7 preguntas → si no califica, se guarda el motivo y no ve la agenda
   3) agenda → book-create con funnel «sistema-2027» (el worker vuelve a validar)
   4) redirige a /v3/gracias/, donde están las 5 preguntas de después. */
(function () {
  'use strict';
  var API = 'https://camelion-upload.adrianyvanoff14.workers.dev';
  var Q = [
    {k:'contacto',t:'¿Dónde te contactamos?',type:'contact'},
    {k:'que',t:'¿Qué vende tu negocio?',type:'text',ph:'Ej.: clínica dental, implantes de USD 3.000',hint:'Cuanto más específico, mejor: qué vendés y a quién.'},
    {k:'cuello',t:'¿Dónde sentís que se traba hoy tu negocio?',type:'opt',hint:'Elegí la que más te pesa hoy.',o:[['Marketing: no me llegan suficientes clientes nuevos',1],['Ventas: me llega gente, pero no cierro los que debería',1],['Entrega: vendo, pero si entran más clientes no doy abasto',1],['No lo tengo claro',1]]},
    {k:'probado',t:'¿Qué probaste hasta ahora para resolverlo?',type:'text',ph:'Ej.: un trafficker, un lanzamiento, un setter, nada todavía',hint:'Así no te proponemos algo que ya no te funcionó.'},
    {k:'ticket',t:'¿Cuál es el precio de lo que vendés?',type:'opt',o:[['Menos de USD 1.000',0],['USD 1.000 a 3.000',1],['USD 3.000 a 10.000',1],['Más de USD 10.000',1]]},
    {k:'testi',t:'¿Tenés testimonios o casos de éxito de clientes?',type:'opt',o:[['Sí, en video',1],['Sí, escritos o capturas',1],['Todavía no',0]]},
    {k:'como',t:'¿Cómo cerrás hoy tus ventas?',type:'opt',o:[['Por llamada, Google Meet o Zoom',1],['Por WhatsApp o mensajes',1],['En persona, en mi local',0],['Todavía no vendo',0]]},
    {k:'pauta',t:'¿Cuánto podés invertir en pauta al mes?',type:'opt',o:[['Menos de USD 1.000',0],['USD 1.000 a 2.000',1],['USD 2.000 a 5.000',1],['Más de USD 5.000',1]]}
  ];
  var CC = [['+54','🇦🇷'],['+34','🇪🇸'],['+52','🇲🇽'],['+57','🇨🇴'],['+56','🇨🇱'],['+51','🇵🇪'],['+593','🇪🇨'],['+598','🇺🇾'],['+1','🇺🇸'],['+506','🇨🇷'],['+507','🇵🇦'],['+502','🇬🇹'],['+503','🇸🇻'],['+504','🇭🇳'],['+591','🇧🇴'],['+595','🇵🇾'],['+58','🇻🇪'],['','🌎']];
  var A = {}, S = {}, i = 0, leadId = null, savingLead = null;
  var cal = {days:null, day:null, slot:null, error:null, busy:false, dur:30};
  var $ = function (id) { return document.getElementById(id); };
  var tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  function esc(s){var d=document.createElement('div');d.textContent=s==null?'':String(s);return d.innerHTML.replace(/"/g,'&quot;');}
  function ab(step){ if (window.CamelionAB) window.CamelionAB.track(step); }
  function cookie(n){var m=document.cookie.match(new RegExp('(?:^|; )'+n+'=([^;]*)'));return m?decodeURIComponent(m[1]):null;}
  function attrib(){
    var u=(window.CamelionUTM&&window.CamelionUTM.get())||{}, fbc=cookie('_fbc'), id=new URLSearchParams(location.search).get('fbclid');
    if(!fbc&&id) fbc='fb.1.'+Date.now()+'.'+id;
    return {source:'Funnel landing v3',page_url:location.href,utm_source:u.utm_source,utm_medium:u.utm_medium,utm_campaign:u.utm_campaign,utm_content:u.utm_content,utm_term:u.utm_term,page_referrer:u.page_referrer,fbp:cookie('_fbp'),fbc:fbc,timezone:tz};
  }
  function answers(){var o={};Q.forEach(function(q){if(q.k!=='contacto'&&A[q.k])o[q.k]=A[q.k];});return o;}
  function contact(){return {name:A.nombre,email:A.mail,phone:A.phone};}
  function post(action, extra){
    return fetch(API+'?action='+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.assign(contact(),attrib(),{vsl:window.CamelionVSL?window.CamelionVSL.info():null},extra||{}))})
      .then(function(r){return r.json().then(function(d){if(!r.ok||!d.success)throw new Error(d.error||'Algo falló. Probá de nuevo.');return d;});});
  }
  function err(t){var m=$('msg');m.style.display=t?'block':'none';m.textContent=t||'';}
  function chrome(pct, label, back){$('bar').style.width=pct+'%';$('cnt').textContent=label;$('back').style.visibility=back?'visible':'hidden';}

  function draw(){
    err('');
    if (i >= Q.length) return drawCal();
    var q=Q[i], h='<div class="step"><h3>'+q.t+'</h3>';
    if(q.type==='opt'){
      q.o.forEach(function(o,n){h+='<button type="button" class="opt" data-n="'+n+'">'+o[0]+'</button>';});
      if(q.hint)h+='<p class="hint">'+q.hint+'</p>';
    } else if(q.type==='contact'){
      h+='<input class="big" id="c1" autocomplete="name" placeholder="Tu nombre" value="'+esc(A.nombre||'')+'">'+
         '<input class="big" id="c2" type="email" autocomplete="email" placeholder="Tu correo" style="margin-top:12px" value="'+esc(A.mail||'')+'">'+
         '<div class="tel"><select class="big" id="cc" aria-label="Código de país">'+CC.map(function(c){return '<option value="'+c[0]+'"'+(A.cc===c[0]?' selected':'')+'>'+c[1]+' '+(c[0]||'Otro')+'</option>';}).join('')+'</select>'+
         '<input class="big" id="c3" type="tel" placeholder="Tu WhatsApp" value="'+esc(A.wa||'')+'"></div>'+
         '<label class="chk" style="margin-top:16px"><input type="checkbox" id="cons"'+(A.cons?' checked':'')+'> Acepto recibir correos y WhatsApp sobre mi reunión. Puedo darme de baja cuando quiera.</label>'+
         '<p class="hint"><a href="/privacidad" target="_blank" style="color:inherit">Política de privacidad</a></p>'+
         '<button type="button" class="btn go" id="next">Continuar</button>';
    } else {
      h+='<input class="big" id="in" maxlength="400" placeholder="'+esc(q.ph||'')+'" value="'+esc(A[q.k]||'')+'">';
      if(q.hint)h+='<p class="hint">'+q.hint+'</p>';
      h+='<button type="button" class="btn go" id="next">Continuar</button>';
    }
    $('q').innerHTML=h+'</div>';
    chrome(i/(Q.length+1)*100, (i+1)+' de '+Q.length, i>0);
    var nb=$('next'); if(nb) nb.onclick=nxt;
    var inp=$('in')||$('c3'); if(inp) inp.onkeydown=function(e){if(e.key==='Enter')nxt();};
    document.querySelectorAll('#q .opt').forEach(function(b){b.onclick=function(){var o=q.o[+b.dataset.n];A[q.k]=o[0];S[q.k]=o[1];advance();};});
  }
  function nxt(){
    var q=Q[i];
    if(q.type==='contact'){
      var n=$('c1').value.trim(), m=$('c2').value.trim(), cc=$('cc').value, w=$('c3').value.trim();
      var phone=(cc+w).replace(/[\s().-]/g,'');
      if(n.length<2||!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m)) return err('Revisá tu nombre y tu correo.');
      if(!/^\+[1-9]\d{7,14}$/.test(phone)) return err('Revisá tu WhatsApp. Si tu país no está, elegí «Otro» y escribilo con el + adelante.');
      if(!$('cons').checked) return err('Necesitamos tu OK para mandarte la confirmación.');
      A.nombre=n;A.mail=m;A.cc=cc;A.wa=w;A.phone=phone;A.cons=true;
      savingLead=post('lead-partial-save').then(function(d){leadId=d.lead&&d.lead.id;}).catch(function(){});
      ab('contacto'); return advance();
    }
    var v=$('in').value.trim(); if(!v) return $('in').focus();
    A[q.k]=v; advance();
  }
  function advance(){
    if(i<Q.length-1){i++;return draw();}
    if(Object.keys(S).some(function(k){return !S[k];})){
      ab('descalificado');
      post('lead-partial-save',{answers:answers()}).catch(function(){});
      $('q').innerHTML='<div class="step"><h3>Gracias por responder.</h3><p class="lead" style="margin-top:0">Hoy tu negocio todavía no cumple con lo que necesitamos para que el sistema funcione. Guardamos tu contacto y te avisamos cuando abramos una versión que te sirva.</p></div>';
      return chrome(100,'',false);
    }
    ab('califico'); i=Q.length; draw();
  }

  function loadSlots(){
    cal.days=null; cal.error=null;
    fetch(API+'?action=book-slots&slug=camelion').then(function(r){return r.json();}).then(function(d){
      if(!d.success) throw new Error();
      cal.days=(d.days||[]).filter(function(x){return x.slots&&x.slots.length;});
      cal.dur=d.duration_min||30;
      if(!cal.days.some(function(x){return x.date===cal.day;})) cal.day=cal.days[0]&&cal.days[0].date;
      if(i>=Q.length) paintCal();
    }).catch(function(){cal.error='No pudimos abrir la agenda. Probá de nuevo en un minuto o escribinos por Instagram: @camelionmedia';if(i>=Q.length)paintCal();});
  }
  function drawCal(){ if(!cal.days) loadSlots(); paintCal(); }
  function paintCal(){
    chrome(Q.length/(Q.length+1)*100,'Último paso',!cal.busy);
    var h='<div class="step"><h3>Calificás. Elegí día y hora.</h3>';
    if(cal.error) h+='<p class="hint">'+cal.error+'</p>';
    else if(!cal.days) h+='<p class="hint">Cargando horarios...</p>';
    else if(!cal.days.length) h+='<p class="hint">No hay horarios libres por ahora. Ya tenemos tu contacto y te escribimos para coordinar.</p>';
    else {
      var D=['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'], M=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
      h+='<div class="dstrip">'+cal.days.map(function(x){var d=new Date(x.date+'T12:00:00');return '<button type="button" class="dp'+(x.date===cal.day?' on':'')+'" data-d="'+x.date+'">'+D[d.getDay()]+'<b>'+d.getDate()+'</b>'+M[d.getMonth()]+'</button>';}).join('')+'</div>';
      var cur=cal.days.filter(function(x){return x.date===cal.day;})[0];
      h+='<div class="slots">'+(cur?cur.slots:[]).map(function(s){return '<button type="button" class="slot'+(s===cal.slot?' on':'')+'" data-s="'+s+'">'+new Intl.DateTimeFormat('es-AR',{hour:'2-digit',minute:'2-digit'}).format(new Date(s))+'</button>';}).join('')+'</div>';
      h+='<p class="hint">Reunión de '+cal.dur+' minutos por videollamada. Horarios en tu zona ('+esc(tz.replace(/_/g,' '))+').</p>';
      h+='<button type="button" class="btn go" id="book"'+(cal.slot&&!cal.busy?'':' disabled')+'>'+(cal.busy?'Confirmando...':'Confirmar reunión')+'</button>';
    }
    $('q').innerHTML=h+'</div>';
    document.querySelectorAll('#q .dp').forEach(function(b){b.onclick=function(){cal.day=b.dataset.d;cal.slot=null;paintCal();};});
    document.querySelectorAll('#q .slot').forEach(function(b){b.onclick=function(){cal.slot=b.dataset.s;paintCal();};});
    var k=$('book'); if(k) k.onclick=book;
  }
  function book(){
    if(cal.busy||!cal.slot) return;
    cal.busy=true; err(''); paintCal();
    (savingLead||Promise.resolve()).then(function(){
      return post('book-create',{slug:'camelion',funnel:'sistema-2027',start:cal.slot,lead_id:leadId,answers:answers()});
    }).then(function(d){
      ab('agendo');
      try{sessionStorage.setItem('cam_reserva',JSON.stringify({start:d.booking.start_time,link:d.booking.meeting_link,token:d.booking.cancel_token}));}catch(e){}
      location.href='/v3/gracias/';
    }).catch(function(e){
      cal.busy=false;
      if(/horario/i.test(e.message)){cal.slot=null;loadSlots();}
      paintCal(); err(e.message);
    });
  }
  $('back').onclick=function(){if(i>0&&!cal.busy){i--;draw();}};
  draw();
})();
