const C='eqtbas-v12';
const ASSETS=['./','./index.html','./styles.css?v=3','./app.js?v=4','./data.js','./topics.js','./fcm.js','./manifest.json',
  './assets/logo.png','./assets/icon-192.png','./fonts/fonts.css',
  './fonts/J7aRnpd8CGxBHpUrtLMA7w.woff2','./fonts/J7acnpd8CGxBHp2VkaY6zp5yGw.woff2',
  './fonts/Iura6YBj_oCad4k1nzGBCw.woff2','./fonts/Iurf6YBj_oCad4k1l4qkHrFpiQ.woff2',
  './fonts/aref-ruqaa-700-ar.woff2','./fonts/reem-kufi-700-ar.woff2','./fonts/cairo-700-ar.woff2'];
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(C).then(c=>Promise.all(ASSETS.map(a=>c.add(a).catch(()=>{})))).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET') return;
  const url=new URL(req.url);
  if(url.origin!==location.origin) return;
  if(req.mode==='navigate'){
    e.respondWith(fetch(req).then(res=>{const cl=res.clone();caches.open(C).then(c=>c.put(req,cl));return res;})
      .catch(()=>caches.match(req).then(r=>r||caches.match('./index.html'))));
    return;
  }
  e.respondWith(caches.match(req).then(r=>r||fetch(req).then(res=>{
    if(res.ok){const cl=res.clone();caches.open(C).then(c=>c.put(req,cl));}
    return res;
  }).catch(()=>caches.match('./index.html'))));
});

/* --- Firebase Cloud Messaging --- */
try{
  importScripts('https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js');
  importScripts('https://www.gstatic.com/firebasejs/10.12.0/firebase-messaging-compat.js');
  firebase.initializeApp({
    apiKey:"AIzaSyCWFxI-jWaO6XjdHCC8AAb780wjeWThg8U",
    authDomain:"itqan-ifrs.firebaseapp.com",
    projectId:"itqan-ifrs",
    storageBucket:"itqan-ifrs.firebasestorage.app",
    messagingSenderId:"270743202291",
    appId:"1:270743202291:web:b40721219c3eae607f0a86"
  });
  const _m=firebase.messaging();
  _m.onBackgroundMessage(function(p){
    const n=p.notification||{};
    self.registration.showNotification(n.title||'اقتباس اليوم',{
      body:n.body||'',icon:'./assets/icon-192.png',badge:'./assets/icon-192.png',
      tag:'eqtbas-daily',data:{url:(p.fcmOptions&&p.fcmOptions.link)||(p.data&&p.data.url)||'./'}
    });
  });
}catch(e){}

/* --- التذكير اليومي (محلي) --- */
function dayQuote(){
  try{
    importScripts('./data.js');
    const Q=self.QUOTES||[];
    if(!Q.length) return null;
    const d=new Date();
    const seed=d.getFullYear()*1000+(d.getMonth()+1)*40+d.getDate();
    return Q[seed%Q.length];
  }catch(e){ return null; }
}
async function dailyNotification(){
  const q=dayQuote(); if(!q) return;
  const A=self.AUTHORS||[];
  const a=A.find(x=>x.id===q.a)||{n:''};
  await self.registration.showNotification('اقتباس اليوم',{
    body:'«'+q.t+'» — '+a.n,icon:'./assets/icon-192.png',badge:'./assets/icon-192.png',
    tag:'eqtbas-daily',data:{url:'./q/'+q.i+'/'}
  });
}
self.addEventListener('periodicsync',e=>{ if(e.tag==='daily-quote') e.waitUntil(dailyNotification()); });
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  const url=(e.notification.data&&e.notification.data.url)||'./';
  e.waitUntil(clients.matchAll({type:'window'}).then(list=>{
    for(const c of list){ if('focus' in c){ c.navigate(url); return c.focus(); } }
    return clients.openWindow(url);
  }));
});
