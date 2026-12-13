/* Firebase Cloud Messaging — تسجيل الجهاز للإشعارات */
(function(){
'use strict';
const CFG={
  apiKey:"AIzaSyCWFxI-jWaO6XjdHCC8AAb780wjeWThg8U",
  authDomain:"itqan-ifrs.firebaseapp.com",
  projectId:"itqan-ifrs",
  storageBucket:"itqan-ifrs.firebasestorage.app",
  messagingSenderId:"270743202291",
  appId:"1:270743202291:web:b40721219c3eae607f0a86"
};
const VAPID="BPz9i3-7KKQGDJfJtj7kaIdb47B1Oc1domYC7lPgk8tJk641lphhhZc6_GFpucvUDZ8fKNGJaUJOA4Bpwbyqj1E";
window.EQTBAS_FCM={CFG,VAPID,ready:false,token:''};
async function init(){
  if(!('Notification' in window)||!('serviceWorker' in navigator)) return null;
  if(!window.firebase) return null;
  if(!firebase.apps.length) firebase.initializeApp(CFG);
  const reg=await navigator.serviceWorker.ready;
  const messaging=firebase.messaging();
  const token=await messaging.getToken({vapidKey:VAPID,serviceWorkerRegistration:reg});
  if(!token) return null;
  window.EQTBAS_FCM.token=token; window.EQTBAS_FCM.ready=true;
  try{
    await firebase.firestore().collection('eqtbas_push').doc(token).set({
      token, ua:navigator.userAgent.slice(0,180),
      lang:navigator.language||'', ts:Date.now()
    },{merge:true});
  }catch(e){ /* rules may block; the Apps Script store below is the working path */ }
  try{
    await fetch('https://script.google.com/macros/s/AKfycbwl-mrj_9EdIdU1av5vVspPCkU0ZGPt80VVBW3ZuksNbExf9bjG2dVUvA7Nmd6HOT3_/exec',{
      method:'POST', mode:'no-cors',
      headers:{'Content-Type':'text/plain;charset=utf-8'},
      body:JSON.stringify({token:token, ua:navigator.userAgent.slice(0,180), lang:navigator.language||''})
    });
  }catch(e){ console.warn('register',e.message); }
  messaging.onMessage(p=>{
    const t=(p.notification&&p.notification.title)||'اقتباس اليوم';
    const b=(p.notification&&p.notification.body)||'';
    const el=document.getElementById('toast');
    if(el){ el.textContent=t+' — '+b; el.classList.add('on'); setTimeout(()=>el.classList.remove('on'),6000); }
    window.__lastPush={t,b,at:Date.now()};
  });
  return token;
}
window.eqtbasEnablePush=async function(){
  if(!('Notification' in window)) return {ok:false,reason:'no-api'};
  let perm=Notification.permission;
  if(perm!=='granted'){ try{ perm=await Notification.requestPermission(); }catch(e){ perm='denied'; } }
  if(perm!=='granted') return {ok:false,reason:'denied'};
  try{
    const token=await init();
    if(token){ localStorage.setItem('eqtbas.push','1'); localStorage.setItem('eqtbas.token',token); return {ok:true,token}; }
    return {ok:false,reason:'no-token'};
  }catch(e){ return {ok:false,reason:e.message}; }
};
if(localStorage.getItem('eqtbas.push')==='1' && ('Notification' in window) && Notification.permission==='granted'){
  setTimeout(()=>{init().catch(()=>{});},2000);
}

const EP='https://script.google.com/macros/s/AKfycbwl-mrj_9EdIdU1av5vVspPCkU0ZGPt80VVBW3ZuksNbExf9bjG2dVUvA7Nmd6HOT3_/exec';
const TEST_KEY='test-3k9p2';
window.eqtbasTestPush=async function(){
  const token=window.EQTBAS_FCM.token||localStorage.getItem('eqtbas.token')||'';
  if(!token) return {ok:false,reason:'no-token'};
  try{
    await fetch(EP,{method:'POST',mode:'no-cors',
      headers:{'Content-Type':'text/plain;charset=utf-8'},
      body:JSON.stringify({test:true,key:TEST_KEY,token:token})});
    return {ok:true};
  }catch(e){ return {ok:false,reason:e.message}; }
};
})();
