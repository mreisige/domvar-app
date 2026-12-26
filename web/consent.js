/* DOMVAR Einwilligungen (Cookie-Banner). Dienste werden erst nach Zustimmung geladen.
   Zum Aktivieren nur die IDs unten eintragen und die Datenschutzerklärung ergänzen. */
(function(){
if(window.DOMVAR_APP)return; /* In der iPhone-App: keine Statistik, kein Banner */
var CFG={
  version:1,                 // erhöhen, wenn neue Dienste dazukommen: dann wird neu gefragt
  ga4:'',                    // Google Analytics 4, z. B. 'G-XXXXXXX'  (Kategorie Statistik)
  gads:'',                   // Google Ads, z. B. 'AW-XXXXXXX'          (Kategorie Marketing)
  metaPixel:''               // Meta Pixel, z. B. '123456789012345'      (Kategorie Marketing)
};
var KEY='domvar_consent',MAXAGE=365*864e5;
var cats=[
 {id:'nec',t:'Notwendig',d:'Anmeldung, Sicherheit und deine Auswahl hier. Immer aktiv, weil DOMVAR sonst nicht funktioniert.',fix:true,on:true},
 {id:'stat',t:'Statistik',d:'Anonymisierte Auswertung, welche Seiten genutzt werden, damit wir DOMVAR verbessern können.'+(CFG.ga4?' Dienst: Google Analytics.':' Derzeit kein Dienst aktiv.'),on:!!CFG.ga4},
 {id:'mkt',t:'Marketing',d:'Messung, ob unsere Werbung bei Google oder Meta (Facebook, Instagram) wirkt.'+((CFG.gads||CFG.metaPixel)?' Dienste: '+[CFG.gads&&'Google Ads',CFG.metaPixel&&'Meta Pixel'].filter(Boolean).join(', ')+'.':' Derzeit kein Dienst aktiv.'),on:!!(CFG.gads||CFG.metaPixel)}
];
function get(){try{var c=JSON.parse(localStorage.getItem(KEY)||'null');if(!c||c.v!==CFG.version||Date.now()-c.ts>MAXAGE)return null;return c}catch(_){return null}}
function put(stat,mkt){var c={v:CFG.version,ts:Date.now(),stat:!!stat,mkt:!!mkt};try{localStorage.setItem(KEY,JSON.stringify(c))}catch(_){}apply(c);return c}
var needed=cats.some(function(c){return !c.fix&&c.on});
var loaded={};
function js(src){var s=document.createElement('script');s.async=true;s.src=src;document.head.appendChild(s)}
window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}
if(CFG.ga4||CFG.gads){window.gtag=gtag;gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied',wait_for_update:500})}
function apply(c){
 if(CFG.ga4||CFG.gads){
  gtag('consent','update',{analytics_storage:c.stat?'granted':'denied',ad_storage:c.mkt?'granted':'denied',ad_user_data:c.mkt?'granted':'denied',ad_personalization:c.mkt?'granted':'denied'});
  if((c.stat&&CFG.ga4)||(c.mkt&&CFG.gads)){if(!loaded.g){loaded.g=1;js('https://www.googletagmanager.com/gtag/js?id='+(CFG.ga4||CFG.gads));gtag('js',new Date())}
   if(c.stat&&CFG.ga4&&!loaded.ga4){loaded.ga4=1;gtag('config',CFG.ga4,{anonymize_ip:true})}
   if(c.mkt&&CFG.gads&&!loaded.gads){loaded.gads=1;gtag('config',CFG.gads)}}
 }
 if(c.mkt&&CFG.metaPixel&&!loaded.fb){loaded.fb=1;!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init',CFG.metaPixel);fbq('track','PageView')}
 if(!c.mkt&&window.fbq&&loaded.fb){try{fbq('consent','revoke')}catch(_){}}
}
var css='#kcb{position:fixed;left:16px;right:16px;bottom:16px;z-index:9999;max-width:560px;margin:0 auto;background:var(--bg,#fff);color:var(--ink,#17191e);border:1px solid var(--line,#e4ded4);border-radius:14px;box-shadow:0 12px 40px rgba(0,0,0,.18);padding:20px;font:15px/1.5 "Instrument Sans",system-ui,sans-serif}#kcb h2{font:700 18px Archivo,sans-serif;margin:0 0 6px}#kcb p{margin:0 0 12px}#kcb .r{display:flex;gap:8px;flex-wrap:wrap}#kcb button{flex:1 1 140px;min-height:44px;border-radius:10px;border:1px solid var(--ink,#17191e);background:transparent;color:inherit;font:600 15px inherit;cursor:pointer}#kcb button.k{background:var(--ink,#17191e);color:var(--bg,#fff)}#kcb label{display:flex;gap:10px;align-items:flex-start;padding:10px 0;border-top:1px solid var(--line,#e4ded4)}#kcb input{width:20px;height:20px;margin-top:2px;flex:none}#kcb small{display:block;color:var(--mut,#5e6169)}#kcb a{color:var(--acc,#a63a1f)}';
function show(detail){
 var old=document.getElementById('kcb');if(old)old.remove();
 if(!document.getElementById('kcbcss')){var st=document.createElement('style');st.id='kcbcss';st.textContent=css;document.head.appendChild(st)}
 var c=get()||{stat:false,mkt:false};
 var d=document.createElement('div');d.id='kcb';d.setAttribute('role','dialog');d.setAttribute('aria-label','Cookie-Einstellungen');
 var h='<h2>Datenschutz-Einstellungen</h2><p>DOMVAR nutzt nur, was für den Betrieb nötig ist. '+(needed?'Mit deiner Zustimmung setzen wir zusätzlich Dienste für Statistik und Werbemessung ein. Du kannst die Auswahl jederzeit unter „Cookie-Einstellungen“ ändern.':'Derzeit setzen wir keine Statistik- oder Werbedienste ein.')+' Mehr in der <a href="datenschutz.html" target="_blank">Datenschutzerklärung</a>.</p>';
 if(detail){cats.forEach(function(k){h+='<label><input type="checkbox" data-c="'+k.id+'"'+(k.fix?' checked disabled':((c[k.id]?' checked':'')+(k.on?'':' disabled')))+'><span><b>'+k.t+'</b><small>'+k.d+'</small></span></label>'});
  h+='<div class="r"><button data-a="save">Auswahl speichern</button><button data-a="all" class="k">Alle akzeptieren</button></div>'}
 else h+='<div class="r"><button data-a="none">Nur notwendige</button><button data-a="detail">Einstellungen</button><button data-a="all" class="k">Alle akzeptieren</button></div>';
 if(!needed)h='<h2>Datenschutz-Einstellungen</h2><p>DOMVAR verwendet derzeit nur technisch notwendige Speicherung (Anmeldung, Sicherheit, deine Einstellungen). Statistik- oder Werbedienste sind nicht aktiv, deshalb ist keine Zustimmung nötig. Mehr in der <a href="datenschutz.html" target="_blank">Datenschutzerklärung</a>.</p><div class="r"><button data-a="close" class="k">Schließen</button></div>';
 d.innerHTML=h;document.body.appendChild(d);
 d.addEventListener('click',function(e){var a=e.target.closest('button')&&e.target.closest('button').dataset.a;if(!a)return;
  if(a==='all')put(cats[1].on,cats[2].on);else if(a==='none')put(false,false);else if(a==='detail')return show(true);
  else if(a==='save'){var g=function(id){var i=d.querySelector('[data-c="'+id+'"]');return i&&i.checked};put(g('stat'),g('mkt'))}
  d.remove()});
 var f=d.querySelector('button');if(f)f.focus();
}
window.kontorConsent={open:function(){show(true)},get:get,cfg:CFG};
document.addEventListener('click',function(e){var a=e.target.closest('[data-consent]');if(a){e.preventDefault();show(needed)}});
function init(){var c=get();if(c)apply(c);else if(needed||/[?&]consent=1/.test(location.search))show(false)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
