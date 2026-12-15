/* DemoVivo — conexión en tiempo real entre el simulador/chat y el panel/CRM de una demo
   (IJV Suite · packages/factory/templates/site/demo-vivo.js). Decisión de Nacho, 15-dic-2026:
   en toda demo, lo que escribe el prospecto en el simulador se ve al instante en el panel.
   Vanilla, sin dependencias, ES5 (igual que crm-motor.js).

   Tres vías, de la más rápida a la más lenta, y todas desembocan en el mismo `suscribir`:
     1. publicar() en la misma pestaña -> aviso inmediato a los suscriptores.
     2. BroadcastChannel `demo-vivo:<slug>` (y el evento `storage` de respaldo) -> otra pestaña del
        mismo navegador, sin red.
     3. Sondeo del feed remoto de n8n (`feedUrl`) -> leads que entraron por el chat web real o desde
        otro dispositivo. Pausa con la pestaña oculta y espacia los intentos si falla.
   Los leads de la demo son de ejemplo: nada de aquí inventa métricas. */
(function(g){
'use strict';

var MAX_LEADS = 200;
var MAX_BACKOFF_MS = 60000;
var cfg = { slug:'demo', storageKey:'demo:leads:v1', feedUrl:'', cadaMs:4000 };
var remotos = [];            // leads del feed (solo en memoria; el feed es la fuente de verdad)
var suscriptores = [];
var firmas = {};             // id -> firma de lo último que se avisó
var canal = null;
var timer = null;
var fallos = 0;
var feedCargado = false;
var configurado = false;

function ahoraIso(){ return new Date().toISOString(); }
function esObj(x){ return x && typeof x === 'object' && !Array.isArray(x); }
function firma(l){ return [l.etapa||'', l.mensajes==null?'':l.mensajes, l.estado||'', l.ultimo||''].join('|'); }
function ts(l){ var t = Date.parse(l && l.actualizado); return isFinite(t) ? t : 0; }

/* ---- almacenamiento local ---- */
function leerLocal(){
  try{
    var a = JSON.parse(g.localStorage.getItem(cfg.storageKey)||'[]');
    return Array.isArray(a) ? a.filter(function(x){ return esObj(x) && x.id; }) : [];
  }catch(e){ return []; }
}
function escribirLocal(a){
  try{ g.localStorage.setItem(cfg.storageKey, JSON.stringify(a.slice(0, MAX_LEADS))); return true; }catch(e){ return false; }
}

/* ---- mezcla local + remoto sin duplicar ids ----
   Si el mismo id está en las dos fuentes manda la versión más reciente (`actualizado`) y la otra
   solo completa las claves que falten; entonces deja de ser «remoto» porque el navegador lo conoce. */
function mezclar(local, remoto){
  var por = {}, orden = [];
  function poner(l, esRemoto){
    var id = String(l.id), previo = por[id];
    if(!previo){ por[id] = Object.assign({}, l, esRemoto ? { remoto:true } : {}); orden.push(id); return; }
    var nuevoMasReciente = ts(l) > ts(previo);
    var base = nuevoMasReciente ? l : previo, resto = nuevoMasReciente ? previo : l;
    var m = Object.assign({}, resto, base);
    delete m.remoto;
    por[id] = m;
  }
  local.forEach(function(l){ poner(l, false); });
  remoto.forEach(function(l){ poner(l, true); });
  return orden.map(function(id){ return por[id]; }).sort(function(a,b){ return ts(b) - ts(a); }).slice(0, MAX_LEADS);
}
function leer(){ return mezclar(leerLocal(), remotos); }

/* ---- diff y aviso ---- */
function avisar(forzarInicial){
  var leads = leer(), nuevos = [], cambiados = [], sig = {};
  leads.forEach(function(l){
    var id = String(l.id), f = firma(l);
    sig[id] = f;
    if(!(id in firmas)) nuevos.push(id);
    else if(firmas[id] !== f) cambiados.push(id);
  });
  var primera = !!forzarInicial;
  firmas = sig;
  if(primera){ nuevos = []; cambiados = []; }
  else if(!nuevos.length && !cambiados.length) return;
  var ev = { leads: leads, nuevos: nuevos, cambiados: cambiados };
  if(primera) ev.inicial = true;
  suscriptores.slice().forEach(function(cb){ try{ cb(ev); }catch(e){} });
}

/* ---- API: publicar / suscribir / leer / limpiar ---- */
function publicar(lead){
  if(!esObj(lead) || !lead.id) return null;
  var id = String(lead.id), a = leerLocal(), previo = null;
  a = a.filter(function(x){ if(String(x.id)===id){ previo = x; return false; } return true; });
  var l = Object.assign({}, previo || {}, lead, { id:id, actualizado: lead.actualizado || ahoraIso() });
  a.unshift(l);
  escribirLocal(a);
  if(canal){ try{ canal.postMessage({ tipo:'cambio', id:id }); }catch(e){} }
  avisar(false);
  return l;
}
function suscribir(cb){
  if(typeof cb !== 'function') return function(){};
  suscriptores.push(cb);
  return function(){ var i = suscriptores.indexOf(cb); if(i>-1) suscriptores.splice(i,1); };
}
function limpiar(){
  try{ g.localStorage.removeItem(cfg.storageKey); }catch(e){}
  remotos = [];
  if(canal){ try{ canal.postMessage({ tipo:'limpiar' }); }catch(e){} }
  avisar(false);
}

/* ---- feed remoto ---- */
function limpiarRemoto(x){
  if(!esObj(x) || !x.id) return null;
  var t = function(v, n){ return String(v==null?'':v).slice(0, n); };
  return {
    id: t(x.id, 120), origen: t(x.origen, 20), etapa: t(x.etapa, 30),
    mensajes: Number(x.mensajes)||0, ultimo: t(x.ultimo, 140), idioma: t(x.idioma, 5),
    nombre: t(x.nombre, 80), calificacion: t(x.calificacion, 40), actualizado: t(x.actualizado, 40)
  };
}
function siguiente(ms){
  clearTimeout(timer); timer = null;
  if(!cfg.feedUrl || (g.document && g.document.hidden)) return;   // oculta: no se sondea; visibilitychange lo retoma
  var espera = fallos ? Math.min(cfg.cadaMs * Math.pow(2, fallos), MAX_BACKOFF_MS) : cfg.cadaMs;
  timer = setTimeout(sondear, ms==null ? espera : ms);
}
function sondear(){
  timer = null;
  if(!cfg.feedUrl || typeof g.fetch !== 'function'){ return; }
  if(g.document && g.document.hidden) return;
  var url = cfg.feedUrl;
  g.fetch(url, { method:'GET', credentials:'omit', cache:'no-store' })
    .then(function(r){ if(!r.ok) throw new Error('http'); return r.json(); })
    .then(function(j){
      if(!j || j.ok !== true || !Array.isArray(j.leads)) throw new Error('forma');
      fallos = 0;
      remotos = j.leads.map(limpiarRemoto).filter(Boolean).slice(0, MAX_LEADS);
      var primera = !feedCargado; feedCargado = true;
      avisar(primera);
    })
    .then(function(){ siguiente(); }, function(){ fallos++; siguiente(); });   // silencioso a propósito: no inundar la consola
}

/* ---- configuración ---- */
function configurar(o){
  o = o || {};
  cfg.slug = o.slug || cfg.slug;
  cfg.storageKey = o.storageKey || (cfg.slug + ':leads:v1');
  cfg.feedUrl = o.feedUrl || '';
  cfg.cadaMs = Math.max(1000, Number(o.cadaMs) || 4000);
  fallos = 0; feedCargado = false; remotos = [];
  clearTimeout(timer); timer = null;
  if(canal){ try{ canal.close(); }catch(e){} canal = null; }
  if(typeof g.BroadcastChannel === 'function'){
    try{
      canal = new g.BroadcastChannel('demo-vivo:' + cfg.slug);
      canal.onmessage = function(){ avisar(false); };
    }catch(e){ canal = null; }
  }
  if(!configurado){
    configurado = true;
    if(g.addEventListener) g.addEventListener('storage', function(ev){
      if(!ev || ev.key === null || ev.key === cfg.storageKey) avisar(false);   // respaldo de BroadcastChannel
    });
    if(g.document && g.document.addEventListener) g.document.addEventListener('visibilitychange', function(){
      if(!g.document.hidden && cfg.feedUrl){ fallos = 0; siguiente(0); }
    });
  }
  // línea base: lo que ya estaba no cuenta como «nuevo»
  firmas = {}; leer().forEach(function(l){ firmas[String(l.id)] = firma(l); });
  siguiente(0);
  return api;
}

var api = { configurar:configurar, publicar:publicar, suscribir:suscribir, leer:leer, limpiar:limpiar };
g.DemoVivo = api;
})(typeof window !== 'undefined' ? window : this);
