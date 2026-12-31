/* خدمة العمل بدون إنترنت — الآلات الهيدرولوكية
   النطاق: /hydraulics/ — الأصول كلها precache، والنسخة بتتغير مع ?v= */
var VER = '68';
var CACHE = 'hyd-v' + VER;
var ASSETS = [
  "./",
  "index.html",
  "data.js",
  "quiz.js",
  "sim.js",
  "sheet1.js",
  "fig-01.png",
  "fig-02.png",
  "fig-03.png",
  "fig-04.png",
  "fig-05.png",
  "fig-06.png",
  "fig-07.png",
  "fig-08.png",
  "fig-09.png",
  "fig-10.png",
  "fig-11.png",
  "fig-12.png",
  "fig-13.png",
  "fig-14.png",
  "fig-15.png",
  "fig-16.png",
  "fig-17.png",
  "fig-18.png",
  "fig-19.png",
  "fig-20.png",
  "fig-21.png",
  "fig-22.png",
  "fig-23.png",
  "fig-24.png",
  "fig-25.png",
  "fig-26v2.png",
  "fig-27.png",
  "fig-28.png",
  "fig-29.png",
  "fig-30v2.png",
  "fig-31.png",
  "fig-32v2.png",
  "fig-33.png",
  "fig-34.png",
  "fig-35.png",
  "fig-36.png",
  "fig-37.png",
  "fig-38.png",
  "fig-39.png",
  "fig-40.png",
  "fig-41v2.png",
  "fig-42v2.png",
  "fig-43.png",
  "fig-44.png",
  "fig-45v2.png",
  "fig-46.png",
  "fig-47v2.png",
  "fig-48.png",
  "fig-49.png",
  "fig-50.png",
  "fig-51.png",
  "fig-52.png",
  "fig-53.png",
  "fig-54v2.png",
  "fig-55.png",
  "fig-56.png",
  "fig-57.png",
  "fig-58.png",
  "fig-59.png",
  "fig-60.png",
  "fig-61.png",
  "fig-62.png",
  "fig-63.png",
  "fig-64.png",
  "fig-65.png",
  "fig-66.png",
  "fig-67.png",
  "fig-68.png",
  "fig-69.png",
  "fig-70.png",
  "fig-71.png",
  "../mep-daily/plex-ar-400.woff2",
  "../mep-daily/plex-ar-500.woff2",
  "../mep-daily/plex-ar-600.woff2",
  "../mep-daily/plex-ar-700.woff2",
  "../mep-daily/plex-la-400.woff2",
  "../mep-daily/plex-la-600.woff2",
  "../mep-daily/plex-la-700.woff2"
];

self.addEventListener('install', function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){
    return Promise.all(ASSETS.map(function(u){
      return c.add(new Request(u, {cache:'reload'})).catch(function(){ return null; });
    }));
  }).then(function(){ return self.skipWaiting(); }));
});

self.addEventListener('activate', function(e){
  e.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.filter(function(k){ return k.indexOf('hyd-v')===0 && k!==CACHE; })
      .map(function(k){ return caches.delete(k); }));
  }).then(function(){ return self.clients.claim(); }));
});

self.addEventListener('fetch', function(e){
  var req = e.request;
  if(req.method !== 'GET') return;
  var url = new URL(req.url);
  if(url.origin !== location.origin) return;
  if(req.mode === 'navigate'){
    // online: هات أحدث نسخة، ولو النت قطع ارجع للكاش
    e.respondWith(fetch(req, {cache:'no-store'}).then(function(res){
      if(res && res.status===200){
        var cp=res.clone();
        caches.open(CACHE).then(function(c){ c.put('index.html', cp); });
      }
      return res;
    }).catch(function(){
      return caches.open(CACHE).then(function(c){
        return c.match('index.html').then(function(r){ return r || c.match('./'); });
      });
    }));
    return;
  }
  e.respondWith(caches.open(CACHE).then(function(c){
    return c.match(req, {ignoreSearch:true}).then(function(hit){
      if(hit) return hit;
      return fetch(req).then(function(res){
        if(res && res.status===200 && res.type==='basic'){ c.put(req, res.clone()); }
        return res;
      }).catch(function(){ return new Response('', {status:504}); });
    });
  }));
});
