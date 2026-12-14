/* اقتباس — محرك الموقع */
(function(){
'use strict';
const Q = window.QUOTES||[], A = window.AUTHORS||[], C = window.CATS||[], U = window.UNSURE||[];
const byAuthor = {}; A.forEach(a=>byAuthor[a.id]=a);
const byId = {}; Q.forEach(q=>byId[q.i]=q);
const catName = {}; C.forEach(c=>catName[c.id]=c.name);
const el = s=>document.querySelector(s);
const main = el('#main');

/* ---------- Arabic text normalisation ---------- */
function norm(s){
  return (s||'').toString()
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g,'')
    .replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه')
    .replace(/[ؤئ]/g,'ء').replace(/\s+/g,' ')
    .trim().toLowerCase();
}
function esc(s){return (s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
const qIndex = Q.map(q=>{
  const a = byAuthor[q.a];
  return {q, hay: norm(q.t+' '+(a?a.n:'')+' '+(q.s||'')+' '+(q.g||[]).join(' ')+' '+(q.tr||''))};
});

/* ---------- toast ---------- */
let toastT;
function toast(msg){const t=el('#toast');t.textContent=msg;t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('on'),2200);}
/* --- كشف الآيفون وطريقة تفعيل الإشعارات عليه --- */
const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isStandalone = (window.navigator.standalone === true) || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
const iosNeedsInstall = isIOS && !isStandalone;
function iosHelp(){
  let d = document.getElementById('ios-help');
  if(d){ d.classList.add('on'); return; }
  d = document.createElement('div');
  d.id = 'ios-help';
  d.className = 'ios-wrap';
  d.innerHTML = `<div class="ios-card">
    <h3>الإشعارات على الآيفون</h3>
    <p>سفاري في التاب مش بيسمح بالإشعارات. لازم تضيف الموقع للشاشة الرئيسية الأول:</p>
    <ol>
      <li>اضغط زر المشاركة <b>(المربع اللي فيه سهم لفوق)</b> في شريط سفاري.</li>
      <li>اختار <b>«إضافة إلى الشاشة الرئيسية»</b>.</li>
      <li>اقفل سفاري وافتح <b>«اقتباس»</b> من الأيقونة اللي اتضافت.</li>
      <li>اضغط <b>«تفعيل»</b> — هيوصلك إشعار تجريبي على طول.</li>
    </ol>
    <p class="ios-note">محتاج iOS 16.4 أو أحدث، ويفضّل يكون الجهاز مش في وضع الطاقة المنخفضة.</p>
    <button class="btn primary" id="ios-help-close">تمام</button>
  </div>`;
  document.body.appendChild(d);
  d.addEventListener('click', e=>{ if(e.target.id==='ios-help-close' || e.target===d){ d.classList.remove('on'); } });
  requestAnimationFrame(()=>d.classList.add('on'));
}
window.__eqtbasIosHelp = iosHelp;

/* ---------- categories nav ---------- */
function renderCats(active){
  el('#cats').innerHTML = [{id:'',name:'الكل'}].concat(C).map(c=>
    `<a class="cat-chip ${active===c.id?'on':''}" href="${c.id?'#/cat/'+c.id:'#/'}">${esc(c.name)}</a>`).join('');
}

/* ---------- quote card ---------- */
function badge(l){
  if(l==='A') return '<span class="badge A">موثّق من نص العمل</span>';
  if(l==='B') return '<span class="badge B">إسناد مرجعي</span>';
  return '<span class="badge C">شائع النسبة — لم نتحقق</span>';
}
function qcard(q, opts){
  opts = opts||{};
  const a = byAuthor[q.a]||{n:'غير معروف',id:''};
  const tags = (q.g||[]).map(g=>`<a class="tag" href="#/search?q=${encodeURIComponent(g)}">${esc(g)}</a>`).join('');
  const orig = q.tr ? `<div class="orig" dir="ltr"><span class="origlbl">النص الأصلي</span>“${esc(q.tr)}”</div>` : '';
  const srcLine = `<span class="src">${esc(q.s||'')}${q.d?' — '+esc(q.d):''}${q.y?' · '+esc(q.y):''} ${q.u?`· <a href="${esc(q.u)}" target="_blank" rel="noopener">${esc(q.ul||'المصدر')}</a>`:''}</span>`;
  return `<article class="qcard ${opts.cls||''}" data-id="${q.i}">
    <p class="qt">${esc(q.t)}</p>
    ${orig}
    <div class="qm"><a href="#/author/${a.id}"><b>${esc(a.n)}</b></a> ${badge(q.l||'B')}</div>
    ${srcLine}
    ${tags?`<div class="tags">${tags}</div>`:''}
    <div class="qacts">
      <button class="qact" data-act="copy">نسخ</button>
      <button class="qact" data-act="img">صورة</button>
      <button class="qact" data-act="share">مشاركة</button>
    </div>
  </article>`;
}

/* ---------- views ---------- */
function dayIndex(){
  const d = new Date(); const seed = d.getFullYear()*1000 + (d.getMonth()+1)*40 + d.getDate();
  return seed % Math.max(Q.length,1);
}
function viewHome(){
  const tq = Q[dayIndex()];
  const counts = {}; Q.forEach(q=>counts[q.a]=(counts[q.a]||0)+1);
  const topAuthors = Object.keys(counts).sort((x,y)=>counts[y]-counts[x]).slice(0,6);
  const recent = Q.slice(-8).reverse();
  const notifOn = localStorage.getItem('eqtbas.notify')==='1';
  main.innerHTML = `
    ${notifOn?`<div class="note" style="display:flex;align-items:center;gap:10px;justify-content:space-between">
      <span>الإشعارات مفعّلة على هذا الجهاز. جرّبها الآن.</span>
      <button class="btn" id="test-notif" style="white-space:nowrap">إرسال إشعار تجريبي</button></div>`:`<div class="note" style="display:flex;align-items:center;gap:10px;justify-content:space-between">
      <span>${iosNeedsInstall?'على الآيفون: أضف الموقع للشاشة الرئيسية الأول، وبعدها فعّل الإشعارات.':'فعّل التذكير اليومي ليصلك اقتباس جديد كل يوم على جوالك.'}</span>
      <button class="btn primary" id="enable-notif" style="white-space:nowrap">${iosNeedsInstall?'طريقة التفعيل':'تفعيل'}</button></div>`}
    <section class="hero">
      <div class="hero-label">اقتباس اليوم</div>
      ${tq?qcard(tq,{cls:'today'}):''}
    </section>
    <div class="sect-h"><h2>الأقسام</h2><span style="font-size:.74rem;color:var(--muted)">${Q.length} اقتباسًا موثقًا</span></div>
    <div class="cgrid">${C.map(c=>{
      const n = Q.filter(q=>q.c===c.id).length;
      return `<a class="cbox" href="#/cat/${c.id}"><b>${esc(c.name)}</b><span>${n} اقتباسًا</span></a>`;
    }).join('')}</div>
    <a class="cbox wide" href="#/images" style="margin-bottom:6px"><b>صور الحكم والأقوال</b><span>${(window.IMAGES||[]).length} صورة جاهزة للمشاركة</span></a>
    <div class="sect-h"><h2>أكثر المؤلفين اقتباسًا</h2></div>
    <div class="cgrid">${topAuthors.map(id=>`<a class="cbox" href="#/author/${id}"><b>${esc(byAuthor[id].n)}</b><span>${counts[id]} اقتباسًا</span></a>`).join('')}</div>
    <div class="sect-h"><h2>أحدث الإضافات</h2><a href="#/cat/">تصفح الكل</a></div>
    ${recent.map(q=>qcard(q)).join('')}
  `;
  renderCats('');
}
function viewCat(id){
  const list = id? Q.filter(q=>q.c===id) : Q.slice().reverse();
  const title = id? (catName[id]||'قسم') : 'كل الأقوال';
  main.innerHTML = `<div class="sect-h"><h2>${esc(title)}</h2><span style="font-size:.74rem;color:var(--muted)">${list.length} اقتباسًا</span></div>
    ${list.length? list.map(q=>qcard(q)).join('') : '<div class="empty">لا توجد أقوال في هذا القسم بعد.</div>'}`;
  renderCats(id||'');
}
function viewAuthor(id){
  const a = byAuthor[id];
  if(!a){main.innerHTML='<div class="empty">المؤلف غير موجود.</div>';return;}
  const list = Q.filter(q=>q.a===id);
  main.innerHTML = `<div class="author-hd">
      <h1>${esc(a.n)}</h1>
      <div class="meta"><span dir="ltr" style="unicode-bidi:isolate">${esc(a.y||'')}</span> · ${esc(catName[a.c]||'')} · ${list.length} اقتباسًا</div>
      ${a.bio?`<p>${esc(a.bio)}</p>`:''}
      ${a.wp?`<a href="${esc(a.wp)}" target="_blank" rel="noopener" style="font-size:.78rem">صفحة المؤلف ↗</a>`:''}
    </div>
    ${list.map(q=>qcard(q)).join('')}`;
  renderCats('');
}
function viewSearch(term){
  const n = norm(term);
  const hits = n? qIndex.filter(x=>x.hay.includes(n)).map(x=>x.q) : [];
  const authors = n? A.filter(a=>norm(a.n).includes(n)) : [];
  main.innerHTML = `<div class="sect-h"><h2>نتائج البحث</h2><span style="font-size:.74rem;color:var(--muted)">${hits.length} نتيجة</span></div>
    ${authors.length?`<div class="note">مؤلفون: ${authors.map(a=>`<a href="#/author/${a.id}">${esc(a.n)}</a>`).join(' · ')}</div>`:''}
    ${hits.length? hits.map(q=>qcard(q)).join('') : `<div class="empty">لا نتائج عن «${esc(term)}». جرّب كلمة أخرى أو تصفح الأقسام.</div>`}`;
  renderCats('');
}
function viewUnsure(){
  main.innerHTML = `<div class="author-hd"><h1>مقولة شائعة النسبة — لم نتحقق منها</h1>
    <div class="meta">${U.length} مقولة</div>
    <p>هذه أقوال مشهورة تُنسب إلى فلاسفة وأدباء وعلماء، لكننا لم نجد لها نصًّا في أعمالهم أو إسنادًا موثوقًا. نعرضها هنا للتنبيه فقط، ولا نعدّها من محتوى الموقع الموثق.</p></div>
    ${U.map(x=>`<article class="qcard"><p class="qt">${esc(x.t)}</p>
      <div class="qm"><span style="color:var(--muted)">تُنسب إلى: ${esc(x.a||'غير معروف')}</span> ${badge('C')}</div>
      <span class="src">${esc(x.why||'')}</span></article>`).join('')}`;
  renderCats('');
}
function viewSingle(id){
  const q=byId[id];
  if(!q){main.innerHTML='<div class="empty">الاقتباس غير موجود.</div>';return;}
  const a=byAuthor[q.a]||{n:''};
  main.innerHTML=`<div class="sect-h"><h2>اقتباس</h2><a href="#/">الرئيسية</a></div>
    ${qcard(q,{cls:'today'})}
    <div class="sect-h"><h2>من المؤلف</h2><a href="#/author/${a.id}">كل أقواله</a></div>
    ${Q.filter(x=>x.a===q.a&&x.i!==q.i).slice(0,3).map(x=>qcard(x)).join('')}`;
  renderCats('');
}
function viewImages(){
  const I = window.IMAGES||[];
  main.innerHTML = `<div class="sect-h"><h2>صور الحكم والأقوال</h2><span style="font-size:.74rem;color:var(--muted)">${I.length} صورة</span></div>
    <div class="note">كل صورة جاهزة للمشاركة: اضغط عليها لتكبيرها وتحميلها أو مشاركتها.</div>
    <div class="igrid">${I.map((x,i)=>`<a class="icell" href="#/imgfull/${x.f}" data-f="${x.f}"><img loading="lazy" src="images/${x.f}" alt="اقتباس"></a>`).join('')}</div>`;
  renderCats('');
}
function viewImageFull(fn){
  const I=(window.IMAGES||[]).find(x=>x.f===fn);
  const q=I?byId[I.q]:null;
  main.innerHTML = `<div class="sect-h"><h2>صورة اقتباس</h2><a href="#/images">كل الصور</a></div>
    <img class="ifull" src="images/${fn}" alt="اقتباس">
    <div class="img-btns" style="margin-top:14px">
      <a class="btn primary" href="images/${fn}" download>تحميل الصورة</a>
      ${q?`<a class="btn" href="#/q/${q.i}">صفحة الاقتباس</a>`:''}
    </div>`;
  renderCats('');
}
function viewAbout(){
  main.innerHTML = `<div class="author-hd"><h1>عن اقتباس</h1>
    <p>«اقتباس» مكتبة عربية للأقوال والحكم من الفلاسفة والأدباء والعلماء والقادة والشعراء، ومن الأمثال الشعبية. لكل قول بطاقة تحمل صاحبه ومصدره، ورابطًا للتحقق.</p></div>
    <div class="stats">
      <div class="stat"><b>${Q.length}</b><span>اقتباسًا منشورًا</span></div>
      <div class="stat"><b>${A.length}</b><span>مؤلفًا</span></div>
      <div class="stat"><b>${U.length}</b><span>مقولة مرفوضة/مشكوكة</span></div>
      <div class="stat"><b>${(window.IMAGES||[]).length}</b><span>صورة جاهزة</span></div>
    </div>
    <div class="note"><b>قاعدة النشر:</b> لا يُنشر قول بلا مصدر. ما نعرف أنه منسوب خطأً لا يُنشر، وما لم نتحقق منه يُوضع في <a href="#/unsure">قسم «شائعة النسبة»</a>.</div>
    <div class="note"><b>المستويات:</b><br>
      <span class="badge A">موثّق من نص العمل</span> النص موجود في مصدر عام (ويكي مصدر، غوتنبرغ، أرشيف).<br>
      <span class="badge B">إسناد مرجعي</span> القول ثابت في العمل/المصدر المذكور، والرابط مرجع للعمل أو المؤلف.<br>
      <span class="badge C">شائع النسبة</span> لم نجد له إسنادًا موثوقًا.</div>
    <div class="note"><b>الاقتباسات الأجنبية:</b> نعرض النص الأصلي بلغته، والترجمة العربية من عندنا (ترجمة «اقتباس»)، ولا ننقل ترجمات منشورة محمية بحقوق مترجميها.</div>
    <div class="note"><b>الموقع مجاني</b>، ويُطوَّر باستمرار. تقترح قولًا أو تصحيحًا؟ <a href="#/about">راسلنا</a>.</div>`;
  renderCats('');
}

/* ---------- router ---------- */
function route(){
  const h = location.hash.replace(/^#/,'') || '/';
  const [path, qs] = h.split('?');
  const parts = path.split('/').filter(Boolean);
  if(parts[0]==='cat') viewCat(parts[1]||'');
  else if(parts[0]==='author') viewAuthor(parts[1]);
  else if(parts[0]==='search') viewSearch(decodeURIComponent((qs||'').replace(/^q=/,'')));
  else if(parts[0]==='q') viewSingle(parts[1]);
  else if(parts[0]==='images') viewImages();
  else if(parts[0]==='imgfull') viewImageFull(parts[1]);
  else if(parts[0]==='unsure') viewUnsure();
  else if(parts[0]==='about') viewAbout();
  else if(parts[0]==='img'){ viewHome(); const q=byId[parts[1]]; if(q) setTimeout(()=>openImg(q),150); }
  else viewHome();
  window.scrollTo({top:0,behavior:'instant'});
}

/* ---------- actions ---------- */
function copyText(t){
  if(navigator.clipboard&&window.isSecureContext) return navigator.clipboard.writeText(t);
  const ta=document.createElement('textarea');ta.value=t;document.body.appendChild(ta);ta.select();
  document.execCommand('copy');ta.remove();return Promise.resolve();
}
function quoteLine(q){
  const a=byAuthor[q.a]||{n:''};
  return `«${q.t}»\n— ${a.n}${q.s?'\n'+q.s:''}`;
}
main.addEventListener('click', async e=>{
  const btn = e.target.closest('.qact'); if(!btn) return;
  const id = btn.closest('.qcard').dataset.id; const q = byId[id]; if(!q) return;
  const act = btn.dataset.act;
  if(act==='copy'){ await copyText(quoteLine(q)+'\n'+location.origin+location.pathname+'#/q/'+q.i); toast('تم نسخ الاقتباس'); }
  if(act==='img'){ openImg(q); }
  if(act==='share'){
    const txt = quoteLine(q);
    if(navigator.share){ try{ await navigator.share({text:txt,title:'اقتباس'}); }catch(_){} }
    else { await copyText(txt); toast('تم نسخ الاقتباس للمشاركة'); }
  }
});
el('#btn-random').onclick=()=>{ const q=Q[Math.floor(Math.random()*Q.length)]; if(q) openImg(q); };
el('#btn-about').onclick=()=>location.hash='#/about';
/* --- التذكير اليومي --- */
function todayKey(){const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();}
function bellState(){
  const on=localStorage.getItem('eqtbas.notify')==='1' && ('Notification' in window) && Notification.permission==='granted';
  const b=el('#btn-bell'); if(b){b.classList.toggle('on',on);b.title=on?'التذكير اليومي مفعّل':'فعّل التذكير اليومي';}
  return on;
}
async function showDaily(){
  if(!bellState()) return;
  const q=Q[dayIndex()]; if(!q) return;
  const a=byAuthor[q.a]||{n:''};
  const reg=await navigator.serviceWorker.ready;
  if(!reg.showNotification) return;
  await reg.showNotification('اقتباس اليوم',{
    body:'«'+q.t+'» — '+a.n,
    icon:'assets/icon-192.png', badge:'assets/icon-192.png',
    tag:'eqtbas-daily', data:{url:'#/q/'+q.i}
  });
  localStorage.setItem('eqtbas.notified',todayKey());
}
async function toggleDaily(){
  if(iosNeedsInstall){ iosHelp(); return; }
  if(!('Notification' in window)){ toast(isIOS?'الإشعارات محتاجة iOS 16.4 أو أحدث، وبعد إضافة الموقع للشاشة الرئيسية':'جهازك لا يدعم الإشعارات'); return; }
  if(bellState()){ localStorage.setItem('eqtbas.notify','0'); bellState(); toast('تم إيقاف التذكير اليومي'); return; }
  let perm='denied';
  try{ perm = Notification.permission==='granted' ? 'granted' : await Notification.requestPermission(); }catch(_){ perm='denied'; }
  if(perm!=='granted'){ toast('لم يُسمح بالإشعارات من المتصفح'); return; }
  if(window.eqtbasEnablePush){
    const r=await window.eqtbasEnablePush();
    if(r && r.ok){
      localStorage.setItem('eqtbas.notify','1'); bellState();
      toast('تم التفعيل — بنبعتلك إشعار تجريبي دلوقتي');
      if(window.eqtbasTestPush) window.eqtbasTestPush().catch(()=>{});
      setTimeout(()=>{ if(location.hash===''||location.hash==='#/') route(); },1200);
      return;
    }
    if(r && r.reason==='denied'){ toast('لم يُسمح بالإشعارات من المتصفح'); return; }
  }
  localStorage.setItem('eqtbas.notify','1');
  try{
    const reg=await navigator.serviceWorker.ready;
    if('periodicSync' in reg){ await reg.periodicSync.register('daily-quote',{minInterval:12*60*60*1000}); }
  }catch(e){}
  bellState(); toast('تم تفعيل التذكير اليومي باقتباس جديد كل يوم');
  if(localStorage.getItem('eqtbas.notified')!==todayKey()) showDaily().catch(()=>{});
}
el('#btn-bell').onclick=toggleDaily;
main.addEventListener('click',async e=>{
  if(e.target.id==='enable-notif'){ toggleDaily(); return; }
  if(e.target.id==='test-notif'){
    if(!window.eqtbasTestPush){ toast('الإشعارات غير مفعّلة على هذا الجهاز'); return; }
    const r=await window.eqtbasTestPush();
    toast(r&&r.ok?'تم إرسال إشعار تجريبي — هيوصل خلال ثوانٍ':'تعذر الإرسال، جرّب تاني');
  }
});
if(localStorage.getItem('eqtbas.notify')==='1'){
  setTimeout(()=>{ bellState(); if(localStorage.getItem('eqtbas.notified')!==todayKey()) showDaily().catch(()=>{}); },1500);
}
el('#q').addEventListener('input',e=>{
  const v=e.target.value.trim();
  el('#q-clear').hidden=!v;
  if(v.length>1) location.hash='#/search?q='+encodeURIComponent(v);
  else if(location.hash.startsWith('#/search')) location.hash='#/';
});
el('#q-clear').onclick=()=>{el('#q').value='';el('#q-clear').hidden=true;location.hash='#/';};

/* ---------- share image ---------- */
const PAL = {
  midnight:{bg:['#0d0b09','#221b13'],ink:'#f6efdf',gold:'#d9b463',soft:'rgba(217,180,99,.55)'},
  emerald:{bg:['#06110e','#0e2b22'],ink:'#eef6ee',gold:'#cbb26a',soft:'rgba(203,178,106,.5)'},
  parchment:{bg:['#f3e8ce','#e3d2ab'],ink:'#2b2114',gold:'#8a6a2a',soft:'rgba(120,90,40,.45)'}
};
let curQ=null, curV='midnight', curS='square';
const cv = el('#share-canvas');
const ctx = cv.getContext('2d');

function wrap(text, maxW){
  const words = text.split(/\s+/); const lines=[]; let line='';
  for(const w of words){
    const test = line? line+' '+w : w;
    if(ctx.measureText(test).width > maxW && line){ lines.push(line); line=w; }
    else line=test;
  }
  if(line) lines.push(line);
  return lines;
}
function roundRect(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
function diamond(x,y,r){ctx.beginPath();ctx.moveTo(x,y-r);ctx.lineTo(x+r,y);ctx.lineTo(x,y+r);ctx.lineTo(x-r,y);ctx.closePath();ctx.fill();}

async function drawCard(q){
  const p = PAL[curV];
  const story = curS==='story';
  const W=1080, H= story?1920:1080;
  cv.width=W; cv.height=H;
  const g = ctx.createLinearGradient(0,0,W,H);
  g.addColorStop(0,p.bg[0]); g.addColorStop(1,p.bg[1]);
  ctx.fillStyle=g; ctx.fillRect(0,0,W,H);
  // glow
  const rg = ctx.createRadialGradient(W*0.75,H*0.12,0,W*0.75,H*0.12,W*0.9);
  rg.addColorStop(0, curV==='parchment'?'rgba(255,255,255,.35)':'rgba(217,180,99,.16)');
  rg.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=rg; ctx.fillRect(0,0,W,H);
  // frame
  ctx.strokeStyle=p.gold; ctx.lineWidth=5; ctx.globalAlpha=.85;
  roundRect(54,54,W-108,H-108,26); ctx.stroke();
  ctx.lineWidth=1.5; ctx.globalAlpha=.45;
  roundRect(76,76,W-152,H-152,18); ctx.stroke();
  ctx.globalAlpha=1;
  // corner diamonds
  ctx.fillStyle=p.gold;
  [[54,54],[W-54,54],[54,H-54],[W-54,H-54]].forEach(([x,y])=>diamond(x,y,11));

  const maxW = W-220;
  const text = q.t;
  let fs = text.length>320?42 : text.length>230?48 : text.length>170?56 : text.length>120?64 : text.length>70?78 : 96;
  const a = byAuthor[q.a]||{n:''};
  ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.direction='rtl';
  ctx.font = `700 ${fs}px Amiri, serif`;
  let lines = wrap(text, maxW);
  // shrink to fit vertical space
  const avail = story? H-700 : H-440;
  while(lines.length*fs*1.75 > avail && fs>30){
    fs-=4; ctx.font=`700 ${fs}px Amiri, serif`; lines=wrap(text,maxW);
  }
  const lh = fs*1.75;
  const blockH = lines.length*lh;
  const totalH = blockH + 34 + 62 + (q.s?52:0);
  let cy = (H-totalH)/2 + lh/2;
  ctx.fillStyle=p.ink;
  lines.forEach((ln,i)=>{ ctx.fillText(ln, W/2, cy + i*lh); });
  let y = cy + lines.length*lh + 34;
  // divider
  ctx.strokeStyle=p.soft; ctx.lineWidth=2;
  ctx.beginPath(); ctx.moveTo(W/2-120,y); ctx.lineTo(W/2-24,y); ctx.moveTo(W/2+24,y); ctx.lineTo(W/2+120,y); ctx.stroke();
  ctx.fillStyle=p.gold; diamond(W/2,y,7);
  // author
  y += 62;
  ctx.font='700 46px Amiri, serif'; ctx.fillStyle=p.gold;
  ctx.fillText('— '+a.n, W/2, y);
  // source
  if(q.s){
    y += 52; ctx.font='400 30px Tajawal, sans-serif'; ctx.fillStyle=p.soft;
    let src = q.s + (q.d?' — '+q.d:'') + (q.y?' · '+q.y:'');
    const sl = wrap(src, W-260);
    sl.slice(0,2).forEach((ln,i)=>ctx.fillText(ln, W/2, y + i*40));
  }
  // footer brand
  ctx.font='400 26px Tajawal, sans-serif'; ctx.fillStyle=p.soft; ctx.globalAlpha=.9;
  ctx.fillText('اقتباس · eqtbas', W/2, H-104);
  ctx.globalAlpha=1;
}
async function ensureFonts(){
  try{
    await Promise.all([
      document.fonts.load('700 60px Amiri'),
      document.fonts.load('400 60px Amiri'),
      document.fonts.load('400 30px Tajawal'),
      document.fonts.load('700 30px Tajawal')
    ]);
    await document.fonts.ready;
  }catch(_){}
}
async function openImg(q){
  curQ=q; el('#img-modal').hidden=false;
  await ensureFonts(); await drawCard(q);
}
el('#img-close').onclick=()=>{el('#img-modal').hidden=true;};
el('#img-modal').addEventListener('click',e=>{if(e.target.id==='img-modal')el('#img-modal').hidden=true;});
el('#variants').addEventListener('click',e=>{
  const b=e.target.closest('button'); if(!b)return;
  [...el('#variants').children].forEach(x=>x.classList.toggle('on',x===b));
  curV=b.dataset.v; if(curQ) drawCard(curQ);
});
el('#sizes').addEventListener('click',e=>{
  const b=e.target.closest('button'); if(!b)return;
  [...el('#sizes').children].forEach(x=>x.classList.toggle('on',x===b));
  curS=b.dataset.s; if(curQ) drawCard(curQ);
});
function fileName(){
  const a=(byAuthor[curQ.a]||{n:'quote'}).n.replace(/\s+/g,'-');
  return `eqtbas-${a}-${curS}.png`;
}
el('#img-dl').onclick=()=>{
  if(!curQ)return;
  cv.toBlob(b=>{
    const url=URL.createObjectURL(b); const a=document.createElement('a');
    a.href=url; a.download=fileName(); a.click();
    setTimeout(()=>URL.revokeObjectURL(url),4000); toast('تم تحميل الصورة');
  },'image/png');
};
el('#img-share').onclick=()=>{
  if(!curQ)return;
  cv.toBlob(async b=>{
    const f=new File([b],fileName(),{type:'image/png'});
    if(navigator.canShare && navigator.canShare({files:[f]})){
      try{ await navigator.share({files:[f],text:quoteLine(curQ)}); }catch(_){}
    } else { toast('التحميل متاح — المشاركة من ملف الصورة'); }
  },'image/png');
};

/* ---------- install prompt ---------- */
let deferredPrompt=null;
window.addEventListener('beforeinstallprompt',e=>{
  e.preventDefault(); deferredPrompt=e;
  if(window.matchMedia('(display-mode: standalone)').matches) return;
  if(localStorage.getItem('eqtbas.installed')==='1') return;
  const bar=document.createElement('div');
  bar.className='note';
  bar.style.cssText='display:flex;align-items:center;gap:10px;justify-content:space-between;margin:14px';
  bar.innerHTML='<span>ثبّت «اقتباس» على شاشتك الرئيسية لتفتحه بسرعة ويصلك التذكير اليومي.</span><button class="btn primary" id="do-install" style="white-space:nowrap">تثبيت</button>';
  main.parentNode.insertBefore(bar,main);
  bar.querySelector('#do-install').onclick=async()=>{
    bar.remove(); if(!deferredPrompt) return;
    deferredPrompt.prompt(); await deferredPrompt.userChoice; deferredPrompt=null;
  };
});
window.addEventListener('appinstalled',()=>{localStorage.setItem('eqtbas.installed','1');});

/* ---------- boot ---------- */
window.addEventListener('hashchange',route);
route();
if('serviceWorker' in navigator) window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
})();
