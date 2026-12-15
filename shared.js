/* RD Invest · demo IJV — datos compartidos entre /whatsapp, /panel y /circuito.
   Los leads viajan en vivo con demo-vivo.js: misma pantalla al instante, y del feed de n8n los que escriben desde otro celular. */
(function(){
  var K = 'rdinvest:leads:v1';

  /* Tarifas ESTIMADAS (USD). Corregir aquí cuando se confirmen con Meta y el proveedor de correo.
     No son precios publicados: la demo los rotula siempre como «estimado». */
  var TARIFAS = {
    wa_marketing: 0.0859,    // plantilla Marketing de WhatsApp a Francia, tarifa de lista de Meta leída el 14-dic-2026 (RD = Resto de LatAm: 0.074)
    email_por_mil: 1.50,     // correo masivo, por cada 1 000
    inversion_meta_mes: 2500 // lo que Daniel dijo que invierte al mes en Meta
  };

  var ASESORES = [
    { id:'fk', nombre:'Fednica Kola',    equipo:'Francés', idioma:'FR' },
    { id:'wb', nombre:'Withney Breleur', equipo:'Francés', idioma:'FR' },
    { id:'ls', nombre:'Luz Soto',        equipo:'Español', idioma:'ES' },
    { id:'na', nombre:'Nikaulis Almonte',equipo:'Español', idioma:'ES' }
  ];

  /* Propiedades REALES de discovery/catalogo.json (precios «desde», USD). */
  var BASE = 'https://rdinvestinmobiliaria.com/propiedad/';
  var P = {
    1080:{ id:1080, zona:'Bávaro', hab:1, estado:'obra', desde:168500, hasta:230000, img:'assets/props/1080.jpg', url:BASE+'la-elegancia-tropical-en-el-corazon-de-punta-cana-1080' },
    1096:{ id:1096, zona:'Punta Cana', hab:2, estado:'obra', desde:180000, hasta:450000, img:'assets/props/1096.jpg', url:BASE+'tu-villa-ideal-en-el-corazon-de-punta-cana-1096' },
    1065:{ id:1065, zona:'Punta Cana', hab:3, estado:'listo', desde:145000, hasta:219000, img:'assets/props/1065.jpg', url:BASE+'villas-familiares-y-rentables-1065' },
    1102:{ id:1102, zona:'Punta Cana', hab:1, estado:'listo', desde:349000, hasta:499000, img:'assets/props/1102.jpg', url:BASE+'disenado-para-vivir-un-estilo-de-vida-unico-y-majestuoso-frente-a-la-playa-a-pasos-de-sentir-la-arena-blanca-y-la-agradable-brisa-del-mar-1102' },
    1095:{ id:1095, zona:'Punta Cana', hab:2, estado:'planos', desde:77000, hasta:118000, img:'assets/props/1095.jpg', url:BASE+'projet-punta-cana-economique' },
    1063:{ id:1063, zona:'Vista Cana', hab:1, estado:'listo', desde:131000, hasta:131000, img:'assets/props/1063.jpg', url:BASE+'lujoso-apartamento-en-vista-cana-1063' },
    1044:{ id:1044, zona:'Vista Cana', hab:1, estado:'listo', desde:125000, hasta:125000, img:null, url:BASE+'apartamento-de-una-habitacion-para-inversion-1044' },
    1052:{ id:1052, zona:'Boca Chica (Santo Domingo Este)', hab:3, estado:'planos', desde:61600, hasta:84500, img:'assets/props/1052.jpg', url:BASE+'es-posible-vivir-bonito-con-un-presupuesto-inteligente-1052' },
    1090:{ id:1090, zona:'Ciudad Modelo', hab:3, estado:'planos', desde:69100, hasta:131100, img:'assets/props/1090.jpg', url:BASE+'alto-control-de-seguridad-amplias-areas-de-esparcimiento-y-servicios-privados-para-residentes-1090' },
    1098:{ id:1098, zona:'Las Américas (Santo Domingo Este)', hab:3, estado:'obra', desde:78900, hasta:98200, img:'assets/props/1098.jpg', url:BASE+'bonnelocalisationsursantodomingoeste' }
  };

  /* Leads de ejemplo del panel (todo ficticio: teléfonos 555). */
  var SEEDS = [
    { id:'s1', nombre:'Camille Dubois', idioma:'FR', pais:'Francia', tel:'+33 6 55 55 01 11', origen:'Anuncio Meta · Punta Cana FR', intent:'Inversión', presupuesto:'150-200 mil USD', zona:'Punta Cana', plazo:'6 meses', asesor:'Fednica Kola', estado:'Cita agendada', toque:null, creado:'Hoy 09:14', resumen:'Quiere invertir en Punta Cana. Videollamada jueves con Fednica. Pidió información de villas listas.', demo:true },
    { id:'s2', nombre:'Marc-Antoine Leroy', idioma:'FR', pais:'Martinica', tel:'+596 696 55 01 12', origen:'Anuncio Meta · Punta Cana FR', intent:'Inversión', presupuesto:'100-130 mil USD', zona:'Punta Cana', plazo:'3 meses', asesor:'Withney Breleur', estado:'En seguimiento', toque:2, creado:'Ayer 18:40', resumen:'No contestó 2 llamadas. Entró al seguimiento automático; toque 2 enviado, sin respuesta todavía.', demo:true },
    { id:'s3', nombre:'Sophie Martin', idioma:'FR', pais:'Francia', tel:'+33 6 55 55 01 13', origen:'Anuncio Meta · Punta Cana FR', intent:'Vivir', presupuesto:'200-300 mil USD', zona:'Punta Cana', plazo:'Próximo año', asesor:'Fednica Kola', estado:'Calificado', toque:null, creado:'Hoy 07:55', resumen:'Jubilación en 12 meses. Busca apartamento listo. Pendiente de videollamada.', demo:true },
    { id:'s4', nombre:'Rosanna Féliz', idioma:'ES', pais:'República Dominicana', tel:'+1 809 555 01 14', origen:'Anuncio Meta · Santo Domingo', intent:'Vivir', presupuesto:'40-50 mil USD', zona:'Santo Domingo', plazo:'Próximo año', asesor:'—', estado:'Nutrición', toque:null, creado:'Ayer 12:20', resumen:'Presupuesto por debajo de lo publicado. No se asignó asesor; recibe contenido mensual.', demo:true },
    { id:'s5', nombre:'Julien Bernard', idioma:'FR', pais:'Guadalupe', tel:'+590 690 55 01 15', origen:'Anuncio Meta · Punta Cana FR', intent:'Inversión', presupuesto:'130-180 mil USD', zona:'Punta Cana', plazo:'3 meses', asesor:'Withney Breleur', estado:'Visita realizada', toque:null, creado:'Hace 3 días', resumen:'Videollamada y visita hechas. Compara dos proyectos. Próximo paso: reserva.', demo:true },
    { id:'s6', nombre:'Michael Brown', idioma:'EN', pais:'Canadá', tel:'+1 416 555 01 16', origen:'Anuncio Meta · Punta Cana EN', intent:'Inversión', presupuesto:'300-500 mil USD', zona:'Punta Cana', plazo:'6 meses', asesor:'Luz Soto', estado:'Cita agendada', toque:null, creado:'Hoy 08:30', resumen:'Preguntó por alquiler turístico; no se dieron cifras. Videollamada con Luz.', demo:true },
    { id:'s7', nombre:'Élodie Petit', idioma:'FR', pais:'Francia', tel:'+33 6 55 55 01 17', origen:'Reactivación · base antigua', intent:'Inversión', presupuesto:'150-200 mil USD', zona:'Punta Cana', plazo:'6 meses', asesor:'Fednica Kola', estado:'Reactivado', toque:null, creado:'Hoy 06:10', resumen:'Lead de hace 14 meses. Respondió el correo de reactivación; cita agendada.', demo:true },
    { id:'s8', nombre:'Carlos Reyes', idioma:'ES', pais:'España', tel:'+34 655 55 01 18', origen:'Anuncio Meta · España', intent:'Inversión', presupuesto:'120-160 mil USD', zona:'Punta Cana', plazo:'3 meses', asesor:'Nikaulis Almonte', estado:'En seguimiento', toque:1, creado:'Hoy 10:02', resumen:'2 llamadas sin respuesta. Toque 1 enviado (WhatsApp y correo).', demo:true },
    { id:'s9', nombre:'Nathalie Roy', idioma:'FR', pais:'Francia', tel:'+33 6 55 55 01 19', origen:'Anuncio Meta · Punta Cana FR', intent:'Vivir', presupuesto:'180-250 mil USD', zona:'Santo Domingo', plazo:'6 meses', asesor:'Withney Breleur', estado:'En seguimiento', toque:3, creado:'Hace 6 días', resumen:'Toque 3 (último) enviado con opción de salir. Si no responde, pasa a nutrición.', demo:true },
    { id:'s10', nombre:'Pedro Santana', idioma:'ES', pais:'República Dominicana', tel:'+1 829 555 01 20', origen:'Formulario web', intent:'Vivir', presupuesto:'90-110 mil USD', zona:'Santo Domingo', plazo:'3 meses', asesor:'Luz Soto', estado:'Visita agendada', toque:null, creado:'Ayer 16:05', resumen:'Reside en RD. Visita presencial el sábado con Luz.', demo:true },
    { id:'s11', nombre:'Isabelle Moreau', idioma:'FR', pais:'Suiza', tel:'+41 78 555 01 21', origen:'Anuncio Meta · Punta Cana FR', intent:'Inversión', presupuesto:'250-400 mil USD', zona:'Punta Cana', plazo:'6 meses', asesor:'Fednica Kola', estado:'Venta', toque:null, creado:'Hace 2 semanas', resumen:'Cerrada. Origen: anuncio de Punta Cana. Se envía el evento de compra a Meta.', demo:true },
    { id:'s12', nombre:'Thomas Girard', idioma:'FR', pais:'Francia', tel:'+33 6 55 55 01 22', origen:'Anuncio Meta · Punta Cana FR', intent:'Inversión', presupuesto:'110-140 mil USD', zona:'Juan Dolio', plazo:'Próximo año', asesor:'—', estado:'Nutrición', toque:null, creado:'Hace 4 días', resumen:'Plazo lejano. En nutrición; se reactiva si cambia el plazo.', demo:true }
  ];

  /* Conexión en vivo (regla de oro 238, Nacho 15-dic-2026): simulador, chat y panel comparten los leads EN EL MOMENTO.
     DemoVivo (demo-vivo.js de la Suite) avisa a las otras pestañas al instante y trae del feed de n8n las conversaciones
     que alguien tiene con Léa desde OTRO dispositivo (el celular del prospecto). Sin demo-vivo.js, cae a localStorage. */
  var CFG = window.RDINVEST_CONFIG || {};
  var V = window.DemoVivo ? window.DemoVivo.configurar({ slug:'rdinvest', storageKey:K, feedUrl: CFG.feed || '' }) : null;
  function asesorDe(txt, idioma){
    var t = String(txt||''); for(var i=0;i<ASESORES.length;i++){ if(t.indexOf(ASESORES[i].nombre)>=0) return ASESORES[i].nombre; }
    return '—';
  }
  function hace(iso){
    var ms = Date.now() - Date.parse(iso||''); if(!isFinite(ms) || ms < 60000) return 'Ahora';
    var m = Math.round(ms/60000); return m < 60 ? 'Hace '+m+' min' : 'Hace '+Math.round(m/60)+' h';
  }
  var ETAPA = { conversando:'Conversando con Léa', cita_pedida:'Cita agendada', cita_confirmada:'Cita confirmada' };
  /* Un lead que llega del feed (alguien le escribe a Léa de verdad) trae etapa y último mensaje, no la ficha completa:
     se rellena para que el panel lo pinte igual que a los demás, sin inventar datos que la persona no dio. */
  function normalizar(l){
    if(l.estado && !l.remoto) return l;
    var r = {}; for(var k in l) if(Object.prototype.hasOwnProperty.call(l,k)) r[k]=l[k];
    var cal = l.calificacion || '';
    r.nombre = l.nombre || (l.origen==='simulador' ? 'Escríbele tú (simulador)' : 'Visitante web');
    r.idioma = (l.idioma||'').toUpperCase() || '—';
    r.origen = l.origen==='simulador' ? 'Simulador · Léa en vivo' : 'Chat de la web · Léa en vivo';
    r.estado = ETAPA[l.etapa] || 'Conversando con Léa';
    r.asesor = l.etapa==='conversando' ? '—' : asesorDe(cal, r.idioma);
    r.zona = r.zona || '—'; r.presupuesto = r.presupuesto || '—';
    r.creado = hace(l.actualizado);
    r.resumen = (cal ? cal + ' · ' : '') + (l.ultimo ? 'Último mensaje: «'+l.ultimo+'»' : '') + (l.mensajes ? ' ('+l.mensajes+' mensajes)' : '');
    r.demo = false; r.vivo = true;
    return r;
  }
  function read(){
    if(V) return V.leer().map(normalizar);
    try{ var a = JSON.parse(localStorage.getItem(K)||'[]'); return Array.isArray(a)?a:[]; }catch(e){ return []; }
  }
  function write(a){ try{ localStorage.setItem(K, JSON.stringify(a)); }catch(e){} }

  var NAV = [
    ['sitio','Sitio','index.html'], ['wa','WhatsApp','whatsapp.html'], ['panel','Panel','panel.html'],
    ['circuito','Circuito','circuito.html'], ['propuesta','Propuesta','/propuesta']
  ];
  window.RDI = {
    TARIFAS: TARIFAS, ASESORES: ASESORES, P: P, seeds: SEEDS,
    leads: function(){ return read().concat(SEEDS); },
    mine: read,
    save: function(lead){
      lead.actualizado = new Date().toISOString();
      if(V){ V.publicar(lead); return; }
      var a = read().filter(function(x){ return x.id !== lead.id; }); a.unshift(lead); write(a);
    },
    clear: function(){ if(V){ V.limpiar(); return; } try{ localStorage.removeItem(K); }catch(e){} },
    /* cb({ leads, nuevos:[ids], cambiados:[ids], inicial? }) cada vez que un lead entra o avanza, venga de donde venga. */
    onChange: function(cb){
      if(V) return V.suscribir(cb);
      var h = function(e){ if(e.key===K) cb({ leads: read(), nuevos:[], cambiados:[] }); };
      window.addEventListener('storage', h); return function(){ window.removeEventListener('storage', h); };
    },
    vivo: !!V, feed: !!CFG.feed,
    usd: function(n){ return 'US$ ' + Math.round(n).toLocaleString('en-US'); },
    usd2: function(n){ return 'US$ ' + n.toFixed(2); },
    /* barra común de navegación (pastillas) */
    nav: function(active, el){
      var h = '<nav class="rdi-nav" aria-label="Demo">';
      NAV.forEach(function(n){ h += '<a href="'+n[2]+'"'+(n[0]===active?' class="on" aria-current="page"':'')+'>'+n[1]+'</a>'; });
      el.innerHTML = h + '</nav>';
    }
  };
})();
