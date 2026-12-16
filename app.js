/* اقتباس — محرك الموقع (v3) */
(function(){
'use strict';
const Q = window.QUOTES||[], A = window.AUTHORS||[], C = window.CATS||[], U = window.UNSURE||[], IMG = window.IMAGES||[];
const TOPICS = window.TOPICS||[], COLS = window.COLLECTIONS||[];
const CANON = 'https://eqtbas.itqan-ifrs.com/';
const BASE = window.EQT_BASE || '/';
const byAuthor={}, byId={}, catName={}, authorQ={};
A.forEach(a=>{byAuthor[a.id]=a;authorQ[a.id]=[];});
Q.forEach(q=>{byId[q.i]=q; if(authorQ[q.a]) authorQ[q.a].push(q);});
C.forEach(c=>catName[c.id]=c.name);
const el=s=>document.querySelector(s);
const main=el('#main');

/* ---------- utils ---------- */
function esc(s){return (s==null?'':String(s)).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function norm(s){return (s||'').toString().replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g,'')
  .replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/[ؤئ]/g,'ء').replace(/\s+/g,' ').trim().toLowerCase();}
function href(r){return BASE+(r||'');}
function canon(r){return CANON+(r||'');}
function go(r,opts){opts=opts||{};history.pushState({},'',href(r));route();if(!opts.keep)window.scrollTo({top:0,behavior:'instant'});}
function fmtDate(d){try{return d.toLocaleDateString('ar-EG',{day:'numeric',month:'long',year:'numeric'});}catch(_){return d.toISOString().slice(0,10);}}
function fmtDay(d){try{return d.toLocaleDateString('ar-EG',{weekday:'long',day:'numeric',month:'long'});}catch(_){return d.toISOString().slice(0,10);}}
function pad(n){return n<10?'0'+n:''+n;}
function todayKey(){const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());}

/* ---------- storage ---------- */
const S={
  get(k,d){try{const v=localStorage.getItem('eqtbas.'+k);return v==null?d:JSON.parse(v);}catch(_){return d;}},
  set(k,v){try{localStorage.setItem('eqtbas.'+k,JSON.stringify(v));}catch(_){}},
  raw(k,d){try{const v=localStorage.getItem('eqtbas.'+k);return v==null?d:v;}catch(_){return d;}},
  setRaw(k,v){try{localStorage.setItem('eqtbas.'+k,v);}catch(_){}}
};
/* engagement: {qid:{r:reads,c:copies,s:shares,v:saves,i:images,d:downloads}} */
function eng(){return S.get('eng',{});}
function bump(id,kind,n){
  if(!id) return;
  const e=eng(); const row=e[id]||(e[id]={});
  row[kind]=(row[kind]||0)+(n||1);
  S.set('eng',e);
}
function engScore(row){ if(!row) return 0; return (row.r||0)*1+(row.c||0)*3+(row.s||0)*4+(row.v||0)*5+(row.i||0)*2+(row.d||0)*2; }

/* points + badges */
function P(){return S.get('pts',{p:0,read:{},saved:{},shared:{},quizBest:0,quizRight:0,streak:0,lastDaily:''});}
function addPts(n,reason){
  const p=P(); p.p=(p.p||0)+n; S.set('pts',p);
  if(reason) toast('+'+n+' نقطة · '+reason);
  return p;
}
const BADGES=[
  {id:'r1',ico:'★',name:'أول قراءة',test:p=>Object.keys(p.read||{}).length>=1},
  {id:'r10',ico:'✦',name:'١٠ اقتباسات',test:p=>Object.keys(p.read||{}).length>=10},
  {id:'r50',ico:'◈',name:'٥٠ اقتباسًا',test:p=>Object.keys(p.read||{}).length>=50},
  {id:'r100',ico:'◆',name:'١٠٠ اقتباس',test:p=>Object.keys(p.read||{}).length>=100},
  {id:'s1',ico:'♡',name:'أول حفظ',test:p=>Object.keys(p.saved||{}).length>=1},
  {id:'s10',ico:'♥',name:'١٠ محفوظات',test:p=>Object.keys(p.saved||{}).length>=10},
  {id:'sh1',ico:'▲',name:'أول مشاركة',test:p=>Object.keys(p.shared||{}).length>=1},
  {id:'sh10',ico:'■',name:'١٠ مشاركات',test:p=>Object.keys(p.shared||{}).length>=10},
  {id:'qz1',ico:'●',name:'أول إجابة صحيحة',test:p=>(p.quizRight||0)>=1},
  {id:'qz10',ico:'◆',name:'١٠ إجابات',test:p=>(p.quizRight||0)>=10},
  {id:'st3',ico:'✦',name:'٣ أيام متتابعة',test:p=>(p.streak||0)>=3},
  {id:'st7',ico:'★',name:'٧ أيام متتابعة',test:p=>(p.streak||0)>=7}
];
function badgesEarned(){const p=P();return BADGES.filter(b=>{try{return b.test(p);}catch(_){return false;}});}

/* favorites */
function favs(){return S.get('favs',[]);}
function isFav(id){return favs().indexOf(id)>-1;}
function toggleFav(id){
  const f=favs(); const i=f.indexOf(id);
  if(i>-1){f.splice(i,1);S.set('favs',f);bump(id,'v',0);toast('اتشال من المفضلة');}
  else{f.unshift(id);S.set('favs',f);const p=P();p.saved=p.saved||{};if(!p.saved[id]){p.saved[id]=1;S.set('pts',p);addPts(2,'حفظ اقتباس');}bump(id,'v');toast('اتحفظ في المفضلة ♡');}
  return isFav(id);
}

/* read tracking (once per quote per day) */
function markRead(id){
  if(!id) return;
  const key=todayKey();
  const seen=S.get('read.'+key,{});
  if(seen[id]) return;
  seen[id]=1; S.set('read.'+key,seen);
  const p=P(); p.read=p.read||{}; if(!p.read[id]){p.read[id]=1;}
  p.p=(p.p||0)+1; S.set('pts',p);
  bump(id,'r');
}
function observeReads(root){
  const cards=[...(root||main).querySelectorAll('.qcard[data-id]')];
  if(!('IntersectionObserver' in window)){cards.slice(0,6).forEach(c=>markRead(c.dataset.id));return;}
  const io=new IntersectionObserver(es=>{es.forEach(e=>{if(e.isIntersecting){markRead(e.target.dataset.id);io.unobserve(e.target);}});},{threshold:.35});
  cards.forEach(c=>io.observe(c));
}

/* ---------- toast ---------- */
let toastT;
function toast(msg){const t=el('#toast');if(!t)return;t.textContent=msg;t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('on'),2400);}

/* ---------- cards ---------- */
function badge(l){
  if(l==='A') return '<span class="badge A">موثّق من نص العمل</span>';
  if(l==='B') return '<span class="badge B">إسناد مرجعي</span>';
  return '<span class="badge C">شائع النسبة — لم نتحقق</span>';
}
const IC={
  copy:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h8"/></svg>',
  img:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m4 18 5-5 4 4 3-3 4 4"/></svg>',
  share:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 16V4m0 0L8 8m4-4 4 4"/><path d="M4 14v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/></svg>',
  wa:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.5 15.2L2 22l4.9-1.4A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.2 1.2-1.7 1.2-.5.1-1 .1-1.7-.1a11 11 0 0 1-5.7-5c-.4-.7-.8-1.5-.8-2.3 0-.8.4-1.2.6-1.4.2-.2.4-.3.6-.3h.5c.2 0 .4 0 .6.4l.7 1.7c.1.2 0 .4-.1.5l-.4.5c-.1.2-.2.3 0 .6.3.5.7 1 1.2 1.4.5.4 1 .6 1.3.8.2.1.4.1.6-.1l.6-.7c.2-.2.3-.2.5-.1l1.6.8c.3.1.4.2.4.4 0 .1 0 .7-.1 1Z"/></svg>',
  hear:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="2" y="13" width="4" height="7" rx="2"/><rect x="18" y="13" width="4" height="7" rx="2"/></svg>',
  heart:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 20s-7-4.4-7-9.3A3.7 3.7 0 0 1 12 8a3.7 3.7 0 0 1 7 2.7C19 15.6 12 20 12 20Z"/></svg>',
  link:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M10 13a5 5 0 0 0 7 0l2-2a5 5 0 0 0-7-7l-1 1"/><path d="M14 11a5 5 0 0 0-7 0l-2 2a5 5 0 0 0 7 7l1-1"/></svg>'
};
function qcard(q,opts){
  opts=opts||{};
  const a=byAuthor[q.a]||{n:'غير معروف',id:''};
  const tags=(q.g||[]).map(g=>{const t=TOPICS.find(x=>x.name===g);return `<a class="tag" href="${href(t?'topic/'+t.slug+'/':'search/?q='+encodeURIComponent(g))}" data-nav>${esc(g)}</a>`;}).join('');
  const orig=q.tr?`<div class="orig" dir="ltr"><span class="origlbl">النص الأصلي</span>“${esc(q.tr)}”</div>`:'';
  const srcLine=`<span class="src">${esc(q.s||'')}${q.d?' — '+esc(q.d):''}${q.y?' · '+esc(q.y):''} ${q.u?`· <a href="${esc(q.u)}" target="_blank" rel="noopener nofollow">${esc(q.ul||'المصدر')}</a>`:''}</span>`;
  const fav=isFav(q.i);
  return `<article class="qcard ${opts.cls||''}" data-id="${q.i}">
    <p class="qt">${esc(q.t)}</p>
    ${orig}
    <div class="qm"><a href="${href('author/'+a.id+'/')}" data-nav><b>${esc(a.n)}</b></a> ${badge(q.l||'B')}</div>
    ${srcLine}
    ${tags?`<div class="tags">${tags}</div>`:''}
    <div class="qacts">
      <button class="qact" data-act="copy" title="نسخ">${IC.copy}نسخ</button>
      <button class="qact" data-act="img" title="صورة">${IC.img}صورة</button>
      <button class="qact wa" data-act="wa" title="واتساب">${IC.wa}واتساب</button>
      <button class="qact" data-act="hear" title="استمع">${IC.hear}استمع</button>
      <button class="qact ${fav?'fav-on':''}" data-act="fav" title="حفظ">${IC.heart}${fav?'محفوظ':'حفظ'}</button>
    </div>
  </article>`;
}
function quoteLink(q){return canon('q/'+q.i+'/');}
function quoteLine(q){
  const a=byAuthor[q.a]||{n:''};
  return `«${q.t}»\n— ${a.n}${q.s?'\n'+q.s+(q.y?' · '+q.y:''):''}`;
}
function postText(q){
  const a=byAuthor[q.a]||{n:''};
  const src=[q.s,q.d,q.y].filter(Boolean).join(' — ');
  return `«${q.t}»\n\n— ${a.n}${src?'\n'+src:''}\n\n${quoteLink(q)}\n\n#اقتباس #حكم_وأقوال`;
}

/* ---------- data helpers ---------- */
function daySeed(d){d=d||new Date();return d.getFullYear()*1000+(d.getMonth()+1)*40+d.getDate();}
function quoteOfDay(d){return Q[daySeed(d)%Q.length];}
function weekSeed(d){
  d=d||new Date();
  const t=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()));
  const day=t.getUTCDay()||7; t.setUTCDate(t.getUTCDate()+4-day);
  const y0=new Date(Date.UTC(t.getUTCFullYear(),0,1));
  return t.getUTCFullYear()*100+Math.ceil(((t-y0)/86400000+1)/7);
}
function seededShuffle(arr,seed){
  const a=arr.slice(); let s=((seed||1)%2147483646)+1;
  for(let i=a.length-1;i>0;i--){s=(s*16807)%2147483647;const j=s%(i+1);const t=a[i];a[i]=a[j];a[j]=t;}
  return a;
}
function byTag(tags){
  if(!tags||!tags.length) return [];
  const set=tags.map(norm);
  return Q.filter(q=>(q.g||[]).some(g=>set.indexOf(norm(g))>-1));
}
function slugInfo(slug){
  const t=TOPICS.find(x=>x.slug===slug);
  if(t) return {type:'topic',slug:t.slug,title:t.name,tags:t.tags||[t.name],intro:''};
  const c=COLS.find(x=>x.slug===slug);
  if(c) return {type:'collection',slug:c.slug,title:c.title,tags:c.tags||[],intro:c.intro||''};
  return null;
}
function packList(slug){
  const info=slugInfo(slug); if(!info) return [];
  const list=byTag(info.tags);
  return seededShuffle(list,weekSeed()).slice(0,7);
}
function catOf(q){return catName[q.c]||'';}
function authorLink(a){return href('author/'+a.id+'/');}
function topicLink(name){const t=TOPICS.find(x=>x.name===name);return t?href('topic/'+t.slug+'/'):href('search/?q='+encodeURIComponent(name));}

/* ---------- views: home ---------- */
function notifBar(){
  const on=S.raw('notify','0')==='1';
  if(on) return `<div class="note" style="display:flex;align-items:center;gap:10px;justify-content:space-between">
    <span>الإشعارات مفعّلة على هذا الجهاز — هيوصلك «اقتباس اليوم» وتحدي النهاردة.</span>
    <button class="btn" id="test-notif" style="white-space:nowrap">تجربة</button></div>`;
  return `<div class="note" style="display:flex;align-items:center;gap:10px;justify-content:space-between">
    <span>فعّل التذكير اليومي ليصلك اقتباس جديد وتحدي النهاردة على جوالك.</span>
    <button class="btn primary" id="enable-notif" style="white-space:nowrap">تفعيل</button></div>`;
}
function quickPills(){
  const items=[
    ['topics/','موضوعات'],['collections/','كولكشنات'],['packs/','حزمة الأسبوع'],['quiz/','لعبة «مين قال؟»'],
    ['daily/','تحدي اليوم'],['top/','أفضل ١٠٠'],['favorites/','المفضلة'],['archive/','الأرشيف'],
    ['en/','English'],['stats/','إحصاءات'],['me/','نقاطي']
  ];
  return `<div class="cats" style="border:0;background:transparent;padding:0;margin:6px 0 4px">`+
    items.map(([r,n])=>`<a class="cat-chip" href="${href(r)}" data-nav>${n}</a>`).join('')+`</div>`;
}
function viewHome(){
  const tq=quoteOfDay();
  const counts={}; Q.forEach(q=>counts[q.a]=(counts[q.a]||0)+1);
  const topAuthors=Object.keys(counts).sort((x,y)=>counts[y]-counts[x]).slice(0,6);
  const recent=Q.slice(-6).reverse();
  const p=P();
  main.innerHTML=`
    ${notifBar()}
    <section class="hero">
      <div class="hero-label">اقتباس اليوم · ${esc(fmtDay(new Date()))}</div>
      ${tq?qcard(tq,{cls:'today'}):''}
    </section>
    <div class="sect-h"><h2>تحدي اليوم</h2><a href="${href('daily/')}" data-nav>اللعب والنتيجة</a></div>
    <a class="col" href="${href('daily/')}" data-nav style="display:flex;align-items:center;gap:12px">
      <span style="font-size:1.7rem">★</span>
      <span style="flex:1"><b>مين قال الاقتباس؟</b><em>سؤال واحد كل يوم + نتيجة + سلسلة أيام</em></span>
      <span class="cnum">${(p.streak||0)>0?('🔥 '+p.streak+' يوم'):'ابدأ'}</span>
    </a>
    ${quickPills()}
    <div class="sect-h"><h2>الأقسام</h2><span style="font-size:.74rem;color:var(--muted)">${Q.length} اقتباسًا موثقًا · ${A.length} مؤلفًا</span></div>
    <div class="cgrid">${C.map(c=>{
      const n=Q.filter(q=>q.c===c.id).length;
      return `<a class="cbox" href="${href('cat/'+c.id+'/')}" data-nav><b>${esc(c.name)}</b><span>${n} اقتباسًا</span></a>`;
    }).join('')}</div>
    <div class="sect-h"><h2>موضوعات</h2><a href="${href('topics/')}" data-nav>كل الموضوعات</a></div>
    <div class="tgrid">${TOPICS.slice(0,6).map(t=>`<a class="tbox" href="${href('topic/'+t.slug+'/')}" data-nav>${esc(t.name)}<span>${t.count}</span></a>`).join('')}</div>
    <div class="sect-h"><h2>كولكشنات جاهزة</h2><a href="${href('collections/')}" data-nav>الكل</a></div>
    <div class="cols">${COLS.slice(0,4).map(c=>`<a class="col" href="${href('collection/'+c.slug+'/')}" data-nav><b>${esc(c.title)}</b><em>${esc(c.intro||'')}</em><span class="cnum">${byTag(c.tags).length} اقتباسًا</span></a>`).join('')}</div>
    <a class="cbox wide" href="${href('images/')}" data-nav style="margin-top:14px"><b>صور الحكم والأقوال</b><span>${IMG.length} صورة جاهزة للمشاركة</span></a>
    <div class="sect-h"><h2>أكثر المؤلفين اقتباسًا</h2></div>
    <div class="cgrid">${topAuthors.map(id=>`<a class="cbox" href="${authorLink(byAuthor[id])}" data-nav><b>${esc(byAuthor[id].n)}</b><span>${counts[id]} اقتباسًا</span></a>`).join('')}</div>
    <div class="sect-h"><h2>أحدث الإضافات</h2><a href="${href('cat/')}" data-nav>تصفح الكل</a></div>
    ${recent.map(q=>qcard(q)).join('')}`;
  renderCats(''); observeReads();
}

/* ---------- views: category ---------- */
function viewCat(id){
  const list=id?Q.filter(q=>q.c===id):Q.slice().reverse();
  const title=id?(catName[id]||'قسم'):'كل الأقوال';
  main.innerHTML=`<div class="sect-h"><h2>${esc(title)}</h2><span style="font-size:.74rem;color:var(--muted)">${list.length} اقتباسًا</span></div>
    ${list.length?list.map(q=>qcard(q)).join(''):'<div class="empty">لا توجد أقوال في هذا القسم بعد.</div>'}`;
  renderCats(id||''); observeReads();
}

/* ---------- views: single quote ---------- */
function viewQuote(id){
  const q=byId[id];
  if(!q){main.innerHTML='<div class="empty">الاقتباس غير موجود. <a href="'+href('')+'" data-nav>الرئيسية</a></div>';return;}
  const a=byAuthor[q.a]||{n:'',id:''};
  const sameAuthor=(authorQ[q.a]||[]).filter(x=>x.i!==q.i).slice(0,3);
  const tags=(q.g||[]);
  const rel=tags.length?seededShuffle(byTag(tags).filter(x=>x.i!==q.i),q.i.length+3).slice(0,3):[];
  main.innerHTML=`<div class="sect-h"><h2>اقتباس</h2><a href="${href('')}" data-nav>الرئيسية</a></div>
    ${qcard(q,{cls:'today'})}
    <div class="packbar">
      <button class="btn primary" id="q-post">منشور جاهز للنشر</button>
      <a class="btn" href="${href('author/'+a.id+'/')}" data-nav>صفحة ${esc(a.n)}</a>
    </div>
    ${sameAuthor.length?`<div class="sect-h"><h2>من أقوال ${esc(a.n)}</h2><a href="${authorLink(a)}" data-nav>كلها</a></div>${sameAuthor.map(x=>qcard(x)).join('')}`:''}
    ${rel.length?`<div class="sect-h"><h2>اقتباسات قريبة الموضوع</h2>${tags.slice(0,2).map(t=>`<a href="${topicLink(t)}" data-nav>${esc(t)}</a>`).join(' · ')}</div>${rel.map(x=>qcard(x)).join('')}`:''}`;
  renderCats(''); observeReads();
  const pb=el('#q-post'); if(pb) pb.onclick=()=>openPost(q);
}

/* ---------- views: author ---------- */
function viewAuthor(id){
  const a=byAuthor[id];
  if(!a){main.innerHTML='<div class="empty">المؤلف غير موجود. <a href="'+href('')+'" data-nav>الرئيسية</a></div>';return;}
  const list=authorQ[id]||[];
  main.innerHTML=`<div class="author-hd">
      <h1>${esc(a.n)}</h1>
      <div class="meta"><span dir="ltr" style="unicode-bidi:isolate">${esc(a.y||'')}</span> · ${esc(catName[a.c]||'')} · ${list.length} اقتباسًا</div>
      ${a.bio?`<p>${esc(a.bio)}</p>`:''}
      ${a.w?`<a href="https://ar.wikipedia.org/wiki/${encodeURIComponent(a.w.replace(/ /g,'_'))}" target="_blank" rel="noopener nofollow" style="font-size:.78rem">صفحة المؤلف على ويكيبيديا ↗</a>`:''}
      <div class="packbar" style="margin:12px 0 0">
        <a class="btn" href="${href('cat/'+a.c+'/')}" data-nav>${esc(catName[a.c]||'')}</a>
        <button class="btn" id="a-copy">نسخ لينك الصفحة</button>
      </div>
    </div>
    ${list.map(q=>qcard(q)).join('')}`;
  renderCats(''); observeReads();
  const b=el('#a-copy'); if(b) b.onclick=async()=>{await copyText(canon('author/'+a.id+'/'));toast('اتنسخ لينك صفحة المؤلف');};
}

/* ---------- views: search ---------- */
function viewSearch(term){
  const n=norm(term);
  const hits=n?Q.filter(q=>{const a=byAuthor[q.a];return norm(q.t+' '+(a?a.n:'')+' '+(q.s||'')+' '+(q.g||[]).join(' ')+' '+(q.tr||'')).indexOf(n)>-1;}):[];
  const authors=n?A.filter(a=>norm(a.n).indexOf(n)>-1):[];
  const topics=n?TOPICS.filter(t=>norm(t.name).indexOf(n)>-1):[];
  main.innerHTML=`<div class="sect-h"><h2>نتائج البحث</h2><span style="font-size:.74rem;color:var(--muted)">${hits.length} نتيجة</span></div>
    ${authors.length?`<div class="note">مؤلفون: ${authors.map(a=>`<a href="${authorLink(a)}" data-nav>${esc(a.n)}</a>`).join(' · ')}</div>`:''}
    ${topics.length?`<div class="note">موضوعات: ${topics.map(t=>`<a href="${href('topic/'+t.slug+'/')}" data-nav>${esc(t.name)}</a>`).join(' · ')}</div>`:''}
    ${hits.length?hits.map(q=>qcard(q)).join(''):`<div class="empty">لا نتائج عن «${esc(term)}». جرّب كلمة أخرى أو تصفح <a href="${href('topics/')}" data-nav>الموضوعات</a>.</div>`}`;
  renderCats(''); observeReads();
}

/* ---------- views: unsure / about / images ---------- */
function viewUnsure(){
  main.innerHTML=`<div class="author-hd"><h1>مقولة شائعة النسبة — لم نتحقق منها</h1>
    <div class="meta">${U.length} مقولة</div>
    <p>هذه أقوال مشهورة تُنسب إلى فلاسفة وأدباء وعلماء، لكننا لم نجد لها نصًّا في أعمالهم أو إسنادًا موثوقًا. نعرضها هنا للتنبيه فقط، ولا نعدّها من محتوى الموقع الموثق.</p></div>
    ${U.map(x=>`<article class="qcard"><p class="qt">${esc(x.t)}</p>
      <div class="qm"><span style="color:var(--muted)">تُنسب إلى: ${esc(x.a||'غير معروف')}</span> ${badge('C')}</div>
      <span class="src">${esc(x.why||'')}</span></article>`).join('')}`;
  renderCats('');
}
function viewAbout(){
  const p=P();
  main.innerHTML=`<div class="author-hd"><h1>عن اقتباس</h1>
    <p>«اقتباس» مكتبة عربية للأقوال والحكم من الفلاسفة والأدباء والعلماء والقادة والشعراء، ومن الأمثال الشعبية. لكل قول بطاقة تحمل صاحبه ومصدره، ورابطًا للتحقق، وصفحة مستقلة.</p></div>
    <div class="stats">
      <div class="stat"><b>${Q.length}</b><span>اقتباسًا منشورًا</span></div>
      <div class="stat"><b>${A.length}</b><span>مؤلفًا</span></div>
      <div class="stat"><b>${TOPICS.length}</b><span>موضوعًا</span></div>
      <div class="stat"><b>${U.length}</b><span>مقولة مرفوضة/مشكوكة</span></div>
    </div>
    <div class="note"><b>قاعدة النشر:</b> لا يُنشر قول بلا مصدر. ما نعرف أنه منسوب خطأً لا يُنشر، وما لم نتحقق منه يُوضع في <a href="${href('unsure/')}" data-nav>قسم «شائعة النسبة»</a>.</div>
    <div class="note"><b>المستويات:</b><br>
      <span class="badge A">موثّق من نص العمل</span> النص موجود في مصدر عام (ويكي مصدر، غوتنبرغ، أرشيف).<br>
      <span class="badge B">إسناد مرجعي</span> القول ثابت في العمل/المصدر المذكور، والرابط مرجع للعمل أو المؤلف.<br>
      <span class="badge C">شائع النسبة</span> لم نجد له إسنادًا موثوقًا.</div>
    <div class="note"><b>الاقتباسات الأجنبية:</b> نعرض النص الأصلي بلغته، والترجمة العربية من عندنا (ترجمة «اقتباس»)، ولا ننقل ترجمات منشورة محمية بحقوق مترجميها.</div>
    <div class="note"><b>الموقع مجاني</b>، ويُطوَّر باستمرار. كل الأقسام تعمل على جهازك بدون حساب، وتفضيلاتك ومفضلتك محفوظة عندك فقط.</div>
    <div class="sect-h"><h2>أدوات</h2></div>
    <div class="packbar">
      <button class="btn" id="exp-json">تصدير كل الاقتباسات JSON</button>
      <a class="btn" href="${href('suggest/')}" data-nav>اقترح اقتباسًا</a>
      <a class="btn" href="${href('stats/')}" data-nav>إحصاءاتك</a>
      <a class="btn" href="${href('me/')}" data-nav>نقاطك وشاراتك (${p.p||0})</a>
    </div>`;
  renderCats('');
  const b=el('#exp-json'); if(b) b.onclick=exportAllJSON;
}
function viewImages(){
  const I=IMG;
  main.innerHTML=`<div class="sect-h"><h2>صور الحكم والأقوال</h2><span style="font-size:.74rem;color:var(--muted)">${I.length} صورة</span></div>
    <div class="note">كل صورة جاهزة للمشاركة. اضغط عليها لتكبيرها وتحميلها أو مشاركتها، أو ولّد صورة جديدة من زر «صورة» في أي اقتباس.</div>
    <div class="igrid">${I.map(x=>`<a class="icell" href="${href('imgfull/'+x.f+'/')}" data-nav><img loading="lazy" src="${href('images/'+x.f)}" alt="اقتباس"></a>`).join('')}</div>`;
  renderCats('');
}
function viewImageFull(fn){
  const I=IMG.find(x=>x.f===fn);
  const q=I?byId[I.q]:null;
  main.innerHTML=`<div class="sect-h"><h2>صورة اقتباس</h2><a href="${href('images/')}" data-nav>كل الصور</a></div>
    <img class="ifull" src="${href('images/'+fn)}" alt="اقتباس">
    <div class="img-btns" style="margin-top:14px">
      <a class="btn primary" href="${href('images/'+fn)}" download>تحميل الصورة</a>
      ${q?`<a class="btn" href="${href('q/'+q.i+'/')}" data-nav>صفحة الاقتباس</a>`:''}
    </div>`;
  renderCats('');
}

/* ---------- views: topics ---------- */
function viewTopics(){
  main.innerHTML=`<div class="author-hd"><h1>الموضوعات</h1>
    <p>${TOPICS.length} موضوعًا مستخرجًا من وسوم الأقوال. اختر موضوعًا لتشوف أقواله، أو خُد حزمة أسبوع من ٧ اقتباسات عنه.</p></div>
    <div class="tgrid">${TOPICS.map(t=>`<a class="tbox" href="${href('topic/'+t.slug+'/')}" data-nav>${esc(t.name)}<span>${t.count}</span></a>`).join('')}</div>`;
  renderCats('');
}
function viewTopic(slug){
  const t=TOPICS.find(x=>x.slug===slug);
  if(!t){main.innerHTML='<div class="empty">الموضوع غير موجود. <a href="'+href('topics/')+'" data-nav>كل الموضوعات</a></div>';return;}
  const list=byTag([t.name]);
  main.innerHTML=`<div class="author-hd"><h1>${esc(t.name)}</h1>
      <div class="meta">${list.length} اقتباسًا في هذا الموضوع</div></div>
    <div class="packbar">
      <a class="btn primary" href="${href('pack/'+t.slug+'/')}" data-nav>حزمة الأسبوع: ٧ اقتباسات</a>
      <a class="btn" href="${href('topics/')}" data-nav>كل الموضوعات</a>
    </div>
    ${list.map(q=>qcard(q)).join('')}`;
  renderCats(''); observeReads();
}

/* ---------- views: collections ---------- */
function viewCollections(){
  main.innerHTML=`<div class="author-hd"><h1>كولكشنات جاهزة</h1>
    <p>مجموعات مختارة بالموضوع، كل واحدة قابلة للتصفح والتنزيل كحزمة صور أو منشورات.</p></div>
    <div class="cols">${COLS.map(c=>`<a class="col" href="${href('collection/'+c.slug+'/')}" data-nav>
      <b>${esc(c.emoji||'')} ${esc(c.title)}</b><em>${esc(c.intro||'')}</em>
      <span class="cnum">${byTag(c.tags).length} اقتباسًا</span></a>`).join('')}</div>`;
  renderCats('');
}
function viewCollection(slug){
  const c=COLS.find(x=>x.slug===slug);
  if(!c){main.innerHTML='<div class="empty">الكولكشن غير موجود. <a href="'+href('collections/')+'" data-nav>كل الكولكشنات</a></div>';return;}
  const list=byTag(c.tags);
  main.innerHTML=`<div class="author-hd"><h1>${esc(c.emoji||'')} ${esc(c.title)}</h1>
      <div class="meta">${list.length} اقتباسًا · ${c.tags.map(esc).join(' · ')}</div>
      <p>${esc(c.intro||'')}</p></div>
    <div class="packbar">
      <a class="btn primary" href="${href('pack/'+c.slug+'/')}" data-nav>حزمة الأسبوع (٧ اقتباسات)</a>
      <button class="btn" id="c-print">طباعة الكولكشن</button>
    </div>
    ${list.map(q=>qcard(q)).join('')}`;
  renderCats(''); observeReads();
  const b=el('#c-print'); if(b) b.onclick=()=>window.print();
}

/* ---------- views: packs ---------- */
function viewPacks(){
  main.innerHTML=`<div class="author-hd"><h1>حزمة الأسبوع</h1>
    <p>٧ اقتباسات مختارة حسب الموضوع، تتغيّر كل أسبوع. تنزّل كل الصور مرة واحدة (ZIP) أو تطبعها PDF أو تصدّرها منشورات جاهزة.</p>
    <div class="weeklabel">أسبوع ${weekSeed()%100} · ${esc(fmtDate(new Date()))}</div></div>
    <div class="cols">${TOPICS.slice(0,24).map(t=>`<a class="col" href="${href('pack/'+t.slug+'/')}" data-nav>
      <b>${esc(t.name)}</b><em>٧ اقتباسات من ${t.count}</em><span class="cnum">فتح الحزمة</span></a>`).join('')}</div>`;
  renderCats('');
}
let packStyle='midnight';
function viewPack(slug){
  const info=slugInfo(slug);
  if(!info){main.innerHTML='<div class="empty">الحزمة غير موجودة. <a href="'+href('packs/')+'" data-nav>كل الحزم</a></div>';return;}
  const list=packList(slug);
  main.innerHTML=`<div class="author-hd"><h1>حزمة الأسبوع · ${esc(info.title)}</h1>
      <div class="meta">${list.length} اقتباسات · أسبوع ${weekSeed()%100} · ${esc(fmtDate(new Date()))}</div>
      <p>سبع اقتباسات مختارة من موضوع «${esc(info.title)}». نزّل الصور مرة واحدة، أو اطبعها، أو صدّرها منشورات جاهزة للنشر.</p></div>
    <div class="packbar">
      <button class="btn primary" id="p-zip">تنزيل ٧ صور (ZIP)</button>
      <button class="btn" id="p-print">طباعة / PDF</button>
      <button class="btn" id="p-txt">منشورات (TXT)</button>
      <button class="btn" id="p-json">حزمة لروج (JSON)</button>
    </div>
    <div class="note" style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
      <span>ستايل الصور:</span>
      <span class="seg" id="p-style">${STYLES.map(s=>`<button data-v="${s.id}" class="${s.id===packStyle?'on':''}">${s.name}</button>`).join('')}</span>
    </div>
    ${list.map(q=>qcard(q)).join('')}`;
  renderCats(''); observeReads();
  el('#p-print').onclick=()=>window.print();
  el('#p-txt').onclick=()=>downloadText('eqtbas-pack-'+slug+'.txt',list.map(q=>postText(q)).join('\n\n———\n\n'));
  el('#p-json').onclick=()=>downloadJSON('eqtbas-pack-'+slug+'.json',list.map(rojPost));
  el('#p-style').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
    packStyle=b.dataset.v;[...el('#p-style').children].forEach(x=>x.classList.toggle('on',x===b));});
  el('#p-zip').onclick=()=>downloadPackZip(list,slug,el('#p-zip'));
}

/* ---------- views: archive ---------- */
function viewArchive(){
  const days=60, rows=[];
  const now=new Date();
  for(let i=0;i<days;i++){const d=new Date(now.getTime()-i*86400000);rows.push({d,q:quoteOfDay(d)});}
  main.innerHTML=`<div class="author-hd"><h1>أرشيف اقتباسات الأيام</h1>
    <p>كل اقتباس «اقتباس اليوم» لآخر ${days} يومًا. نفس الاقتباس يظهر لكل الزوار في نفس اليوم.</p></div>
    ${rows.map(r=>`<div class="sect-h"><h2 style="font-size:.9rem">${esc(fmtDay(r.d))}</h2>${r.d.toDateString()===now.toDateString()?'<span style="font-size:.72rem;color:var(--gold)">النهاردة</span>':''}</div>${qcard(r.q)}`).join('')}`;
  renderCats(''); observeReads();
}

/* ---------- views: top 100 ---------- */
function viewTop(){
  const e=eng();
  const scored=Q.map(q=>({q,score:engScore(e[q.i])}));
  const any=scored.some(x=>x.score>0);
  scored.sort((x,y)=> y.score-x.score || (x.q.l==='A'?0:1)-(y.q.l==='A'?0:1));
  const top=scored.slice(0,100);
  main.innerHTML=`<div class="author-hd"><h1>أفضل ١٠٠ اقتباس</h1>
    <p>مرتبة بحسب التفاعل: القراءة، النسخ، المشاركة، الحفظ، وتوليد الصور — كما حصل على هذا الجهاز.</p>
    <div class="meta">${any?'الترتيب مبني على تفاعلك المحفوظ على هذا الجهاز':'لسه مفيش تفاعل على الجهاز، فالترتيب مبدئي (الموثق أولًا)'}</div></div>
    ${top.map((x,i)=>`<div class="sect-h"><h2 style="font-size:.82rem;color:var(--muted)">#${i+1}${x.score?' · تفاعل '+x.score:''}</h2></div>${qcard(x.q)}`).join('')}`;
  renderCats(''); observeReads();
}

/* ---------- views: english ---------- */
function viewEn(){
  const list=Q.filter(q=>q.tr);
  main.innerHTML=`<div class="en">
    <div class="author-hd"><h1>English originals</h1>
      <div class="meta">${list.length} quotes with their original English text</div>
      <p>These quotes were written in English. We show the original wording with the Arabic translation used across the site, plus the source and the author.</p></div>
    <div class="searchwrap" style="padding:0;margin:0 0 12px"><input id="en-q" type="search" placeholder="Filter by author, source or word…" dir="ltr"></div>
    <div id="en-list">${enItems(list)}</div>
  </div>`;
  renderCats('');
  const inp=el('#en-q');
  inp.addEventListener('input',()=>{
    const v=norm(inp.value);
    const f=v?list.filter(q=>norm(q.tr+' '+q.t+' '+(byAuthor[q.a]||{}).n+' '+(q.s||'')).indexOf(v)>-1):list;
    el('#en-list').innerHTML=enItems(f);
  });
  observeReads();
}
function enItems(list){
  return list.map(q=>{
    const a=byAuthor[q.a]||{n:''};
    return `<article class="qcard" data-id="${q.i}">
      <p class="qt" dir="ltr" style="text-align:left">“${esc(q.tr)}”</p>
      <p class="ar">«${esc(q.t)}»</p>
      <div class="qm"><b>${esc(a.n)}</b> ${badge(q.l||'B')}</div>
      <span class="src" dir="ltr">${esc(q.s||'')}${q.y?' · '+esc(q.y):''}</span>
      <div class="qacts"><a class="qact" href="${href('q/'+q.i+'/')}" data-nav>${IC.link}الصفحة</a></div>
    </article>`;
  }).join('')||'<div class="empty">No matches.</div>';
}

/* ---------- views: favorites ---------- */
function viewFavorites(){
  const f=favs().map(id=>byId[id]).filter(Boolean);
  main.innerHTML=`<div class="author-hd"><h1>المفضلة</h1>
      <div class="meta">${f.length} اقتباسًا محفوظًا على هذا الجهاز</div></div>
    <div class="packbar">
      <button class="btn primary" id="f-random">اقتباس عشوائي</button>
      <button class="btn" id="f-copy">نسخ كل المفضلة</button>
      ${f.length?'<button class="btn" id="f-print">طباعة</button>':''}
    </div>
    ${f.length?f.map(q=>qcard(q)).join(''):`<div class="empty">لسه مفيش اقتباسات محفوظة. اضغط ♡ «حفظ» في أي اقتباس.<br><br><a class="btn primary" href="${href('')}" data-nav>ابدأ من الرئيسية</a></div>`}`;
  renderCats(''); observeReads();
  el('#f-random').onclick=()=>go('q/'+Q[Math.floor(Math.random()*Q.length)].i+'/');
  el('#f-copy').onclick=async()=>{if(!f.length)return;await copyText(f.map(q=>quoteLine(q)+'\n'+quoteLink(q)).join('\n\n———\n\n'));toast('اتنسخت المفضلة');};
  const p=el('#f-print'); if(p) p.onclick=()=>window.print();
}

/* ---------- views: me (points & badges) ---------- */
function viewMe(){
  const p=P(), earned=badgesEarned(), ids=earned.map(b=>b.id);
  const reads=Object.keys(p.read||{}).length, saves=Object.keys(p.saved||{}).length, shares=Object.keys(p.shared||{}).length;
  main.innerHTML=`<div class="author-hd"><h1>نقاطي وشاراتي</h1>
      <div class="meta">${p.p||0} نقطة · ${earned.length}/${BADGES.length} شارة · سلسلة ${p.streak||0} يوم</div></div>
    <div class="stats">
      <div class="stat"><b>${p.p||0}</b><span>نقطة</span></div>
      <div class="stat"><b>${reads}</b><span>اقتباسًا قرأته</span></div>
      <div class="stat"><b>${saves}</b><span>حفظته</span></div>
      <div class="stat"><b>${shares}</b><span>شاركته</span></div>
    </div>
    <div class="note">النقاط: قراءة +١ · حفظ +٢ · نسخ/مشاركة +٣ · إجابة صحيحة في اللعبة +٥ · تحدي اليوم +١٠. كل حاجة محفوظة على جهازك.</div>
    <div class="sect-h"><h2>الشارات</h2><span style="font-size:.74rem;color:var(--muted)">${earned.length} مفتوحة</span></div>
    <div class="bdggrid">${BADGES.map(b=>`<div class="bdg ${ids.indexOf(b.id)>-1?'':'locked'}"><i>${b.ico}</i><b>${esc(b.name)}</b><span>${ids.indexOf(b.id)>-1?'مفتوحة':'مقفولة'}</span></div>`).join('')}</div>
    <div class="packbar" style="margin-top:16px">
      <a class="btn" href="${href('quiz/')}" data-nav>العب «مين قال؟»</a>
      <a class="btn" href="${href('daily/')}" data-nav>تحدي اليوم</a>
    </div>`;
  renderCats('');
}

/* ---------- quiz ---------- */
function makeQuestions(n){
  const pool=seededShuffle(Q,Date.now()%99991);
  const qs=[];
  pool.slice(0,n).forEach(q=>{
    const a=byAuthor[q.a]||{n:'',c:''};
    const same=A.filter(x=>x.id!==q.a&&x.c===a.c).map(x=>x.n);
    const all=A.filter(x=>x.id!==q.a).map(x=>x.n);
    const src=same.length>=3?same:all;
    const opts=[a.n];
    seededShuffle(src,q.i.length+7).forEach(nm=>{if(opts.length<4&&opts.indexOf(nm)<0)opts.push(nm);});
    let guard=0;
    while(opts.length<4&&guard++<200){const r=A[Math.floor(Math.random()*A.length)].n;if(opts.indexOf(r)<0)opts.push(r);}
    qs.push({q,opts:seededShuffle(opts,q.i.length+11),correct:a.n});
  });
  return qs;
}
let quiz=null;
function viewQuiz(){
  quiz={list:makeQuestions(10),i:0,score:0,answered:false};
  renderQuiz();
  renderCats('');
}
function renderQuiz(){
  if(!quiz) quiz={list:makeQuestions(10),i:0,score:0,answered:false};
  if(quiz.i>=quiz.list.length){return quizResult();}
  const it=quiz.list[quiz.i];
  main.innerHTML=`<div class="author-hd"><h1>مين قال الاقتباس؟</h1>
      <div class="meta">١٠ أسئلة · اختار القائل الصحيح</div></div>
    <div class="quiz-hd"><span class="prog">سؤال ${quiz.i+1} من ${quiz.list.length}</span><span class="score">${quiz.score} صح</span></div>
    <div class="qcard" style="margin-bottom:14px"><p class="qt">${esc(it.q.t)}</p>
      <span class="src">${esc(it.q.s||'')}${it.q.y?' · '+esc(it.q.y):''}</span></div>
    <div id="qopts">${it.opts.map(o=>`<button class="qopt" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div>
    <div id="qnext"></div>`;
  observeReads();
  el('#qopts').addEventListener('click',e=>{
    const b=e.target.closest('.qopt'); if(!b||quiz.answered) return;
    quiz.answered=true;
    const ok=b.dataset.o===it.correct;
    [...el('#qopts').children].forEach(x=>{
      x.disabled=true;
      if(x.dataset.o===it.correct) x.classList.add('correct');
      else if(x===b) x.classList.add('wrong');
    });
    if(ok){
      quiz.score++;
      const p=P(); p.quizRight=(p.quizRight||0)+1; p.p=(p.p||0)+5; S.set('pts',p);
      toast('+5 نقطة · إجابة صحيحة');
    } else {
      toast('الإجابة الصح: '+it.correct);
    }
    el('#qnext').innerHTML=`<button class="btn primary" id="q-go" style="width:100%;margin-top:6px">${quiz.i+1<quiz.list.length?'السؤال اللي بعده':'النتيجة'}</button>`;
    el('#q-go').onclick=()=>{quiz.i++;quiz.answered=false;renderQuiz();window.scrollTo({top:0,behavior:'instant'});};
  });
}
function quizResult(){
  const p=P();
  if(quiz.score>=(p.quizBest||0)){p.quizBest=quiz.score;S.set('pts',p);}
  const msg=quiz.score===10?'كامل! موسوعة حقيقية':quiz.score>=7?'ممتاز':quiz.score>=4?'كويس — جرّب تاني':'محتاج تقرا أكتر';
  main.innerHTML=`<div class="author-hd"><h1>نتيجة اللعبة</h1></div>
    <div class="quizres"><b>${quiz.score} من ${quiz.list.length}</b><p>${msg}</p>
      <p>أحسن نتيجة: ${p.quizBest||quiz.score}</p></div>
    <div class="packbar">
      <button class="btn primary" id="q-again">العب تاني</button>
      <button class="btn" id="q-share">شارك النتيجة</button>
      <a class="btn" href="${href('me/')}" data-nav>نقاطي وشاراتي</a>
    </div>`;
  renderCats('');
  el('#q-again').onclick=()=>{quiz=null;viewQuiz();};
  el('#q-share').onclick=async()=>{
    const txt=`لعبت «مين قال الاقتباس؟» في اقتباس وجبت ${quiz.score} من ${quiz.list.length}. جرّب انت: ${canon('quiz/')}`;
    if(navigator.share){try{await navigator.share({text:txt,title:'اقتباس'});return;}catch(_){}}
    await copyText(txt); toast('اتنسخت النتيجة');
  };
}

/* ---------- daily challenge ---------- */
function yesterdayKey(){const d=new Date(Date.now()-86400000);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());}
function dailyQuestion(){
  const q=quoteOfDay();
  const a=byAuthor[q.a]||{n:''};
  const same=A.filter(x=>x.id!==q.a&&x.c===a.c).map(x=>x.n);
  const src=same.length>=3?same:A.filter(x=>x.id!==q.a).map(x=>x.n);
  const opts=[a.n];
  seededShuffle(src,q.i.length+3).forEach(nm=>{if(opts.length<4&&opts.indexOf(nm)<0)opts.push(nm);});
  let g=0; while(opts.length<4&&g++<200){const r=A[Math.floor(Math.random()*A.length)].n;if(opts.indexOf(r)<0)opts.push(r);}
  return {q,opts:seededShuffle(opts,q.i.length+5),correct:a.n};
}
function dailyState(){return S.get('daily',{date:'',done:false,correct:false,streak:0,lastDate:''});}
function viewDaily(){
  const d=dailyState(), it=dailyQuestion(), today=todayKey();
  const done=d.date===today&&d.done;
  main.innerHTML=`<div class="author-hd"><h1>تحدي اليوم</h1>
      <div class="meta">${esc(fmtDay(new Date()))} · سؤال واحد كل يوم</div>
      <p>اقتباس النهاردة من غير اسم قائله — اختار مين قاله. الإجابة الصح +١٠ نقاط، والسلسلة بتزيد كل يوم تلعب فيه.</p>
      <div style="margin-top:10px"><span class="streak">🔥 سلسلة ${d.streak||0} يوم</span></div></div>
    <div class="qcard today" style="margin-bottom:14px"><p class="qt">${esc(it.q.t)}</p>
      <span class="src">${esc(it.q.s||'')}${it.q.y?' · '+esc(it.q.y):''}</span></div>
    <div id="dopts">${it.opts.map(o=>`<button class="qopt" data-o="${esc(o)}" ${done?'disabled':''}>${esc(o)}</button>`).join('')}</div>
    <div id="dres"></div>`;
  renderCats('');
  const showDone=()=>{
    [...el('#dopts').children].forEach(x=>{x.disabled=true;if(x.dataset.o===it.correct)x.classList.add('correct');});
    el('#dres').innerHTML=`<div class="note" style="margin-top:12px">${d.correct?'إجابة صحيحة النهاردة 🎉':'الإجابة الصح: <b>'+esc(it.correct)+'</b>'}<br>تعالى بكرة لسؤال جديد${(d.streak||0)>1?' — حافظ على السلسلة 🔥':''}.</div>
      <div class="packbar"><a class="btn primary" href="${href('quiz/')}" data-nav>العب ١٠ أسئلة</a>
      <a class="btn" href="${href('q/'+it.q.i+'/')}" data-nav>صفحة الاقتباس</a></div>`;
  };
  if(done){showDone();return;}
  el('#dopts').addEventListener('click',e=>{
    const b=e.target.closest('.qopt'); if(!b) return;
    const ok=b.dataset.o===it.correct;
    const st=dailyState();
    st.date=today; st.done=true; st.correct=ok;
    st.streak=(st.lastDate===yesterdayKey())?Math.max(1,(st.streak||0)+1):(st.lastDate===today?Math.max(1,st.streak||1):1);
    st.lastDate=today; S.set('daily',st);
    if(ok){const pp=P();pp.streak=st.streak;pp.lastDaily=today;pp.p=(pp.p||0)+10;S.set('pts',pp);toast('+10 نقاط · تحدي اليوم');}
    Object.assign(d,st);
    showDone();
  });
}

/* ---------- suggestions ---------- */
function suggList(){return S.get('sugg',[]);}
function viewSuggest(){
  const list=suggList();
  main.innerHTML=`<div class="author-hd"><h1>اقترح اقتباسًا</h1>
      <p>عندك قول موثق بمصدره؟ ابعته. الاقتراح بيتحفظ في طابور مراجعة، ومش بيتنشر غير بعد التحقق من المصدر.</p></div>
    <form id="sform">
      <label class="fld"><span>نص الاقتباس *</span><textarea id="s-text" required placeholder="اكتب القول كما ورد…"></textarea></label>
      <label class="fld"><span>القائل *</span><input id="s-author" required placeholder="اسم المؤلف أو الشاعر"></label>
      <label class="fld"><span>المصدر (الكتاب/القصيدة/الصفحة) *</span><input id="s-src" required placeholder="مثال: ديوان… / الكتاب… ص…"></label>
      <label class="fld"><span>ملاحظة أو رابط للتحقق</span><input id="s-note" placeholder="لينك ويكي مصدر أو أرشيف (اختياري)"></label>
      <label class="fld"><span>اسمك (اختياري)</span><input id="s-name" placeholder="اختياري"></label>
      <button class="btn primary" type="submit" style="width:100%">أرسل الاقتراح للمراجعة</button>
    </form>
    <div class="note" style="margin-top:16px">الاقتراح بيتسجل على جهازك في <a href="${href('review/')}" data-nav>طابور المراجعة</a> (${list.filter(x=>(x.status||'pending')==='pending').length} بانتظار المراجعة). الموقع بينشر الأقوال الموثقة فقط.</div>`;
  renderCats('');
  el('#sform').addEventListener('submit',e=>{
    e.preventDefault();
    const t=el('#s-text').value.trim(), a=el('#s-author').value.trim(), s=el('#s-src').value.trim();
    if(!t||!a||!s){toast('لازم النص والقائل والمصدر');return;}
    const list=suggList();
    list.unshift({id:'s'+Date.now(),ts:Date.now(),text:t,author:a,source:s,note:el('#s-note').value.trim(),name:el('#s-name').value.trim(),status:'pending'});
    S.set('sugg',list);
    toast('تم الحفظ في طابور المراجعة');
    viewSuggest();
  });
}
function viewReview(){
  const list=suggList();
  const st=(x)=>x.status||'pending';
  main.innerHTML=`<div class="author-hd"><h1>طابور المراجعة</h1>
      <div class="meta">${list.length} اقتراحًا · ${list.filter(x=>st(x)==='pending').length} بانتظار المراجعة</div>
      <p>راجع كل اقتراح: اعتمد اللي مصدره واضح، وارفض اللي من غير إسناد. زر «نسخ JSON» بيطلع صيغة data.js للإضافة بعد التحقق.</p></div>
    <div class="packbar">
      <button class="btn" id="r-export">تصدير الطابور JSON</button>
      <a class="btn" href="${href('suggest/')}" data-nav>اقتراح جديد</a>
    </div>
    ${list.length?list.map(x=>`<div class="sugg-item ${st(x)}" data-id="${x.id}">
        <span class="st">${st(x)==='pending'?'بانتظار المراجعة':st(x)==='approved'?'معتمد':'مرفوض'}</span>
        <p>«${esc(x.text)}»</p>
        <div class="meta">${esc(x.author)} — ${esc(x.source)}${x.name?' · من: '+esc(x.name):''}${x.note?' · '+esc(x.note):''}</div>
        <div class="row">
          <button class="btn" data-a="ok">اعتماد</button>
          <button class="btn" data-a="no">رفض</button>
          <button class="btn" data-a="json">نسخ JSON</button>
          <button class="btn" data-a="del">حذف</button>
        </div>
      </div>`).join(''):'<div class="empty">الطابور فاضي.</div>'}`;
  renderCats('');
  el('#r-export').onclick=()=>downloadJSON('eqtbas-suggestions.json',suggList());
  main.querySelectorAll('.sugg-item').forEach(box=>{
    box.addEventListener('click',async e=>{
      const b=e.target.closest('button[data-a]'); if(!b) return;
      const id=box.dataset.id, list=suggList(), i=list.findIndex(x=>x.id===id);
      if(i<0) return;
      const a=b.dataset.a;
      if(a==='ok'){list[i].status='approved';S.set('sugg',list);toast('اتعتمد — انسخ JSON لإضافته');viewReview();}
      if(a==='no'){list[i].status='rejected';S.set('sugg',list);viewReview();}
      if(a==='del'){list.splice(i,1);S.set('sugg',list);viewReview();}
      if(a==='json'){
        const x=list[i];
        const aid=norm(x.author).replace(/[^a-z0-9\u0600-\u06FF]+/g,'-').slice(0,24)||'author';
        const obj={t:x.text,a:aid,s:x.source,g:[],l:'C',w:x.author+' '+x.source,u:x.note||'',ul:'رابط التحقق',i:'q'+(Q.length+1),c:'arab'};
        await copyText(JSON.stringify(obj));
        toast('اتنسخ JSON — ينضاف بعد التحقق من المصدر');
      }
    });
  });
}

/* ---------- stats (local analytics) ---------- */
function viewStats(){
  const e=eng();
  const rows=Q.map(q=>({q,r:e[q.i]})).filter(x=>x.r&&engScore(x.r)>0).sort((x,y)=>engScore(y.r)-engScore(x.r));
  let reads=0,copies=0,shares=0,saves=0,imgs=0;
  Object.keys(e).forEach(k=>{const r=e[k]||{};reads+=r.r||0;copies+=r.c||0;shares+=r.s||0;saves+=r.v||0;imgs+=r.i||0;});
  main.innerHTML=`<div class="author-hd"><h1>إحصاءاتك</h1>
      <div class="meta">تفاعلك على هذا الجهاز فقط — مفيش أي تتبع للزوار</div></div>
    <div class="stats">
      <div class="stat"><b>${reads}</b><span>قراءة</span></div>
      <div class="stat"><b>${copies}</b><span>نسخ</span></div>
      <div class="stat"><b>${shares}</b><span>مشاركة</span></div>
      <div class="stat"><b>${saves}</b><span>حفظ</span></div>
      <div class="stat"><b>${imgs}</b><span>صورة</span></div>
    </div>
    <div class="sect-h"><h2>أكتر الاقتباسات تفاعلًا</h2><span style="font-size:.72rem;color:var(--muted)">${rows.length} اقتباس</span></div>
    ${rows.length?`<table class="stbl"><thead><tr><th>الاقتباس</th><th>تفاعل</th></tr></thead><tbody>
      ${rows.slice(0,30).map(x=>`<tr><td><a href="${href('q/'+x.q.i+'/')}" data-nav>${esc(x.q.t.slice(0,60))}${x.q.t.length>60?'…':''}</a></td><td class="n">${engScore(x.r)}</td></tr>`).join('')}
    </tbody></table>`:'<div class="empty">لسه مفيش تفاعل مسجّل.</div>'}
    <div class="packbar" style="margin-top:16px">
      <button class="btn" id="st-export">تصدير الإحصاءات JSON</button>
      <button class="btn" id="st-reset">تصفير الإحصاءات</button>
    </div>`;
  renderCats('');
  el('#st-export').onclick=()=>downloadJSON('eqtbas-stats.json',{generated:new Date().toISOString(),engagement:e,points:P()});
  el('#st-reset').onclick=()=>{if(confirm('تصفير كل الإحصاءات والنقاط على الجهاز؟')){S.set('eng',{});S.set('pts',{p:0,read:{},saved:{},shared:{},quizBest:0,quizRight:0,streak:0,lastDaily:''});viewStats();toast('اتصفّرت');}};
}

/* ---------- clipboard & downloads ---------- */
function copyText(t){
  if(navigator.clipboard&&window.isSecureContext) return navigator.clipboard.writeText(t).catch(()=>fallbackCopy(t));
  return Promise.resolve(fallbackCopy(t));
}
function fallbackCopy(t){
  const ta=document.createElement('textarea');ta.value=t;ta.style.position='fixed';ta.style.opacity='0';
  document.body.appendChild(ta);ta.select();try{document.execCommand('copy');}catch(_){}
  ta.remove();
}
function downloadBlob(name,blob){
  const url=URL.createObjectURL(blob); const a=document.createElement('a');
  a.href=url; a.download=name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),6000);
}
function downloadText(name,txt){downloadBlob(name,new Blob([txt],{type:'text/plain;charset=utf-8'}));toast('اتنزّل الملف');}
function downloadJSON(name,obj){downloadBlob(name,new Blob([JSON.stringify(obj,null,1)],{type:'application/json;charset=utf-8'}));toast('اتنزّل الملف');}
function exportAllJSON(){
  downloadJSON('eqtbas-quotes.json',{
    site:'اقتباس',url:CANON,generated:new Date().toISOString(),
    counts:{quotes:Q.length,authors:A.length,topics:TOPICS.length,unsure:U.length},
    cats:C,authors:A,quotes:Q,unsure:U
  });
}
/* post object for مركز النشر (روج) */
function rojPost(q){
  const a=byAuthor[q.a]||{n:''};
  const img=IMG.find(x=>x.q===q.i);
  return {
    source:'اقتباس', sourceUrl:quoteLink(q),
    text:postText(q), link:quoteLink(q),
    media:img?canon('images/'+img.f):'', mediaType:img?'image':'',
    targets:[], status:'queued'
  };
}
function nashrUrl(q){
  const img=IMG.find(x=>x.q===q.i);
  const p=new URLSearchParams();
  p.set('from','اقتباس');
  p.set('text',postText(q));
  p.set('link',quoteLink(q));
  if(img) p.set('img',canon('images/'+img.f));
  return 'https://elsayed1334.github.io/nashr/?'+p.toString();
}

/* ---------- speech ---------- */
let speaking=false;
function arVoice(){
  try{const vs=window.speechSynthesis?speechSynthesis.getVoices():[];return vs.find(v=>/^ar(\b|-)/i.test(v.lang))||vs.find(v=>/arabic/i.test(v.name))||null;}catch(_){return null;}
}
if(window.speechSynthesis){try{speechSynthesis.onvoiceschanged=()=>{};}catch(_){}}
function speak(q){
  if(!('speechSynthesis' in window)){toast('جهازك مش بيدعم القراءة الصوتية');return;}
  if(speaking){speechSynthesis.cancel();speaking=false;toast('اتوقف الصوت');return;}
  const txt=q.t+' — '+(byAuthor[q.a]||{}).n;
  const u=new SpeechSynthesisUtterance(txt);
  u.lang='ar-SA'; const v=arVoice(); if(v) u.voice=v;
  u.rate=.94; u.pitch=1;
  u.onend=()=>{speaking=false;};
  u.onerror=()=>{speaking=false;toast('تعذر تشغيل الصوت على المتصفح ده');};
  speaking=true; speechSynthesis.speak(u); toast('بيقرا الاقتباس…');
  if(!v) setTimeout(()=>{if(!speaking)toast('مفيش صوت عربي على الجهاز — هيقرا بالصوت الافتراضي');},1200);
}
function startVoiceSearch(){
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR){toast('البحث الصوتي مش مدعوم في المتصفح ده — جرّب كروم');return;}
  const r=new SR(); r.lang='ar-SA'; r.interimResults=false; r.maxAlternatives=1;
  const b=el('#btn-mic'); if(b) b.classList.add('on');
  r.onresult=ev=>{
    const t=(ev.results[0]&&ev.results[0][0]?ev.results[0][0].transcript:'').trim();
    if(t){el('#q').value=t; el('#q-clear').hidden=false; go('search/?q='+encodeURIComponent(t));}
  };
  r.onerror=()=>toast('مسمعتش كويس — جرّب تاني');
  r.onend=()=>{if(b)b.classList.remove('on');};
  try{r.start();toast('اتكلم دلوقتي…');}catch(_){toast('مش قادر أفتح المايك');}
}

/* ---------- nav / cats / menu ---------- */
function renderCats(active){
  const box=el('#cats'); if(!box) return;
  box.innerHTML=[{id:'',name:'الكل'}].concat(C).map(c=>
    `<a class="cat-chip ${active===c.id?'on':''}" href="${href(c.id?'cat/'+c.id+'/':'')}" data-nav>${esc(c.name)}</a>`).join('');
}
const MENU=[
  ['topics/','◈','الموضوعات','كل موضوع ووسومه'],
  ['collections/','❖','كولكشنات','مجموعات جاهزة بالموضوع'],
  ['packs/','▤','حزمة الأسبوع','٧ اقتباسات + ZIP'],
  ['daily/','★','تحدي اليوم','سؤال كل يوم'],
  ['quiz/','✧','لعبة «مين قال؟»','١٠ أسئلة ونتيجة'],
  ['top/','↑','أفضل ١٠٠','مرتبة بالتفاعل'],
  ['favorites/','♡','المفضلة','محفوظاتك على الجهاز'],
  ['archive/','▦','أرشيف الأيام','اقتباسات الأيام السابقة'],
  ['en/','EN','English','النصوص الإنجليزية الأصلية'],
  ['stats/','▣','إحصاءاتك','أكتر حاجة اتشاركت'],
  ['me/','✪','نقاطي وشاراتي','تقدمك'],
  ['suggest/','✎','اقترح اقتباسًا','بيراجع قبل النشر'],
  ['review/','☑','طابور المراجعة','الاقتراحات'],
  ['images/','▩','صور جاهزة',IMG.length+' صورة'],
  ['unsure/','⚠','شائعة النسبة','مقولة لم نتحقق منها'],
  ['about/','؟','عن اقتباس','المنهج والأدوات']
];
function openMenu(){
  el('#menu-grid').innerHTML=MENU.map(([r,ico,n,d])=>`<a href="${href(r)}" data-nav><b>${ico}</b><span>${esc(n)}<small>${esc(d)}</small></span></a>`).join('');
  el('#menu-modal').hidden=false;
}

/* ---------- card actions ---------- */
main.addEventListener('click',async e=>{
  const btn=e.target.closest('.qact'); if(!btn) return;
  const card=btn.closest('.qcard'); if(!card) return;
  const q=byId[card.dataset.id]; if(!q) return;
  const act=btn.dataset.act;
  if(act==='copy'){
    await copyText(quoteLine(q)+'\n\n'+quoteLink(q));
    bump(q.i,'c'); const p=P(); p.shared=p.shared||{}; p.p=(p.p||0)+3; S.set('pts',p);
    toast('اتنسخ الاقتباس واللينك · +3 نقاط');
  }
  if(act==='img'){ openImg(q); }
  if(act==='wa'){
    const txt=quoteLine(q)+'\n\n'+quoteLink(q);
    bump(q.i,'s'); const p=P(); p.shared=p.shared||{}; p.shared[q.i]=1; p.p=(p.p||0)+3; S.set('pts',p);
    window.open('https://wa.me/?text='+encodeURIComponent(txt),'_blank','noopener');
  }
  if(act==='hear'){ speak(q); }
  if(act==='fav'){ const on=toggleFav(q.i); btn.classList.toggle('fav-on',on); btn.innerHTML=IC.heart+(on?'محفوظ':'حفظ'); }
});

/* ---------- router ---------- */
function route(){
  const qs=new URLSearchParams(location.search);
  let p=location.pathname;
  if(p.indexOf(BASE)===0) p=p.slice(BASE.length);
  p=p.replace(/index\.html$/,'').replace(/^\/+|\/+$/g,'');
  const parts=p?p.split('/'):[];
  const seg=parts[0]||'';
  setActiveTab(seg,parts[1]);
  switch(seg){
    case '': viewHome(); break;
    case 'cat': viewCat(parts[1]||''); break;
    case 'q': viewQuote(parts[1]); break;
    case 'author': viewAuthor(parts[1]); break;
    case 'topic': viewTopic(parts[1]); break;
    case 'topics': viewTopics(); break;
    case 'collection': viewCollection(parts[1]); break;
    case 'collections': viewCollections(); break;
    case 'pack': viewPack(parts[1]); break;
    case 'packs': viewPacks(); break;
    case 'search': viewSearch(qs.get('q')||''); break;
    case 'quiz': viewQuiz(); break;
    case 'daily': viewDaily(); break;
    case 'favorites': viewFavorites(); break;
    case 'top': viewTop(); break;
    case 'archive': viewArchive(); break;
    case 'en': viewEn(); break;
    case 'stats': viewStats(); break;
    case 'suggest': viewSuggest(); break;
    case 'review': viewReview(); break;
    case 'me': viewMe(); break;
    case 'images': viewImages(); break;
    case 'imgfull': viewImageFull(parts[1]); break;
    case 'unsure': viewUnsure(); break;
    case 'about': viewAbout(); break;
    default: viewHome();
  }
  updateMeta(seg,parts);
}
function setActiveTab(seg,sub){
  const map={'':'home','topics':'topics','daily':'daily','favorites':'favorites'};
  document.querySelectorAll('.tabbar a').forEach(a=>{
    const n=a.dataset.nav;
    a.classList.toggle('on',(map[seg]||'')===n);
  });
}
function updateMeta(seg,parts){
  let title='اقتباس — حكم وأقوال المفكرين والأدباء عبر التاريخ';
  if(seg==='q'&&byId[parts[1]]){const q=byId[parts[1]];const a=byAuthor[q.a]||{n:''};title='«'+q.t.slice(0,55)+(q.t.length>55?'…':'')+'» — '+a.n+' | اقتباس';}
  else if(seg==='author'&&byAuthor[parts[1]]){title='أقوال '+byAuthor[parts[1]].n+' — سيرة واقتباسات | اقتباس';}
  else if(seg==='topic'||seg==='collection'||seg==='pack'){
    const info=slugInfo(parts[1]); if(info) title=info.title+' — اقتباسات موثقة | اقتباس';
  }
  document.title=title;
}

/* ================= image engine ================= */
const STYLES=[
  {id:'midnight',name:'ليل',font:'Amiri',w:700,bg:['#0d0b09','#241c12'],ink:'#f6efdf',gold:'#d9b463',soft:'rgba(217,180,99,.62)'},
  {id:'emerald',name:'زمرد',font:'Amiri',w:700,bg:['#06110e','#0f2f25'],ink:'#eef6ee',gold:'#cbb26a',soft:'rgba(203,178,106,.6)'},
  {id:'parchment',name:'رَق',font:'Amiri',w:700,bg:['#f5ebd2','#e2d0a6'],ink:'#2b2114',gold:'#8a6a2a',soft:'rgba(110,80,35,.55)'},
  {id:'kufi',name:'كوفي',font:'Reem Kufi',w:700,bg:['#0a1220','#173444'],ink:'#eaf4f8',gold:'#8fc4da',soft:'rgba(143,196,218,.6)'},
  {id:'ruqaa',name:'رقعة',font:'Aref Ruqaa',w:700,bg:['#1a0d10','#3d1519'],ink:'#f8ebda',gold:'#e2a87c',soft:'rgba(226,168,124,.6)'}
];
const SIZES=[{id:'fb',name:'فيسبوك',w:1200,h:630},{id:'square',name:'مربع',w:1080,h:1080},{id:'story',name:'ستوري',w:1080,h:1920}];
let curQ=null, curV='midnight', curS='square';
const cv=el('#share-canvas');
function wrapText(ctx,text,maxW){
  const words=String(text).split(/\s+/); const lines=[]; let line='';
  for(const w of words){
    const test=line?line+' '+w:w;
    if(ctx.measureText(test).width>maxW&&line){lines.push(line);line=w;}
    else line=test;
  }
  if(line)lines.push(line);
  return lines;
}
function roundRect(ctx,x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
function diamond(ctx,x,y,r){ctx.beginPath();ctx.moveTo(x,y-r);ctx.lineTo(x+r,y);ctx.lineTo(x,y+r);ctx.lineTo(x-r,y);ctx.closePath();ctx.fill();}
function drawCard(canvas,q,styleId,sizeId){
  const st=STYLES.find(s=>s.id===styleId)||STYLES[0];
  const sz=SIZES.find(s=>s.id===sizeId)||SIZES[1];
  const W=sz.w,H=sz.h; canvas.width=W; canvas.height=H;
  const ctx=canvas.getContext('2d');
  const g=ctx.createLinearGradient(0,0,W,H); g.addColorStop(0,st.bg[0]); g.addColorStop(1,st.bg[1]);
  ctx.fillStyle=g; ctx.fillRect(0,0,W,H);
  const rg=ctx.createRadialGradient(W*.72,H*.10,0,W*.72,H*.10,W*.95);
  rg.addColorStop(0,styleId==='parchment'?'rgba(255,255,255,.40)':'rgba(217,180,99,.15)');
  rg.addColorStop(1,'rgba(0,0,0,0)'); ctx.fillStyle=rg; ctx.fillRect(0,0,W,H);
  const m=Math.round(Math.min(W,H)*.052);
  ctx.strokeStyle=st.gold; ctx.lineWidth=Math.max(3,Math.round(W*.0035)); ctx.globalAlpha=.85;
  roundRect(ctx,m,m,W-m*2,H-m*2,Math.round(m*.5)); ctx.stroke();
  ctx.lineWidth=1.5; ctx.globalAlpha=.38;
  roundRect(ctx,m*1.32,m*1.32,W-m*2.64,H-m*2.64,Math.round(m*.42)); ctx.stroke();
  ctx.globalAlpha=1; ctx.fillStyle=st.gold;
  [[m,m],[W-m,m],[m,H-m],[W-m,H-m]].forEach(function(p){diamond(ctx,p[0],p[1],Math.round(m*.2));});
  const a=byAuthor[q.a]||{n:''};
  const maxW=W-m*4.2;
  const footH=Math.round(H*(sizeId==='story'?.10:.13));
  const availH=H-m*3.4-footH;
  function metrics(fs){
    ctx.font=st.w+' '+fs+'px "'+st.font+'", serif';
    const lines=wrapText(ctx,q.t,maxW);
    const lh=fs*1.55;
    const authorFs=Math.round(fs*.56), srcFs=Math.round(fs*.40);
    const total=lines.length*lh+fs*.75+authorFs*1.35+(q.s?srcFs*1.75:0)+srcFs*2.1;
    const widest=Math.max.apply(null,lines.map(function(l){return ctx.measureText(l).width;}));
    return {fs:fs,lines:lines,lh:lh,authorFs:authorFs,srcFs:srcFs,total:total,ok:(total<=availH&&widest<=maxW)};
  }
  let lo=16, hi=Math.round(Math.min(W*.13,H*.17)), best=null;
  while(lo<=hi){
    const mid=(lo+hi)>>1, mt=metrics(mid);
    if(mt.ok){best=mt;lo=mid+1;} else hi=mid-1;
  }
  if(!best) best=metrics(20);
  const fs=best.fs, lines=best.lines, lh=best.lh, authorFs=best.authorFs, srcFs=best.srcFs, total=best.total;
  const top=m*1.7+Math.max(0,(H-m*3.4-total)/2);
  ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.direction='rtl';
  ctx.fillStyle=st.ink;
  ctx.font=st.w+' '+fs+'px "'+st.font+'", serif';
  let y=top+lh*.62;
  lines.forEach(function(ln){ctx.fillText(ln,W/2,y);y+=lh;});
  y=top+lines.length*lh+fs*.62;
  ctx.strokeStyle=st.soft; ctx.lineWidth=Math.max(2,Math.round(W*.0022));
  const dw=Math.min(W*.13,150);
  ctx.beginPath(); ctx.moveTo(W/2-dw,y); ctx.lineTo(W/2-26,y);
  ctx.moveTo(W/2+26,y); ctx.lineTo(W/2+dw,y); ctx.stroke();
  ctx.fillStyle=st.gold; diamond(ctx,W/2,y,Math.max(5,Math.round(W*.007)));
  y+=authorFs*1.05;
  ctx.fillStyle=st.gold; ctx.font='700 '+authorFs+'px "'+st.font+'", serif';
  ctx.fillText('— '+a.n,W/2,y);
  if(q.s){
    y+=srcFs*1.65; ctx.fillStyle=st.soft; ctx.font='400 '+srcFs+'px "Tajawal", sans-serif';
    const src=q.s+(q.d?' — '+q.d:'')+(q.y?' · '+q.y:'');
    ctx.fillText(wrapText(ctx,src,maxW)[0],W/2,y);
  }
  y+=srcFs*2.1;
  ctx.direction='ltr'; ctx.globalAlpha=.9; ctx.fillStyle=st.gold;
  ctx.font='700 '+Math.round(srcFs*.95)+'px "Tajawal", sans-serif';
  ctx.fillText('eqtbas.itqan-ifrs.com · اقتباس',W/2,y);
  ctx.globalAlpha=1; ctx.direction='rtl';
}
async function ensureFonts(){  ctx.globalAlpha=1;
}
async function ensureFonts(){
  try{
    await Promise.all([
      document.fonts.load('700 60px Amiri'),document.fonts.load('400 60px Amiri'),
      document.fonts.load('700 60px "Reem Kufi"'),document.fonts.load('700 60px "Aref Ruqaa"'),
      document.fonts.load('400 30px Tajawal'),document.fonts.load('700 30px Tajawal')
    ]);
    await document.fonts.ready;
  }catch(_){}
}
function openImg(q){
  curQ=q; el('#img-modal').hidden=false;
  el('#variants').innerHTML=STYLES.map(s=>'<button data-v="'+s.id+'" class="'+(s.id===curV?'on':'')+'">'+s.name+'</button>').join('');
  el('#sizes').innerHTML=SIZES.map(s=>'<button data-s="'+s.id+'" class="'+(s.id===curS?'on':'')+'">'+s.name+'</button>').join('');
  ensureFonts().then(function(){drawCard(cv,q,curV,curS);});
}
function imgFileName(q,size){
  const a=(byAuthor[q.a]||{n:'quote'}).n.replace(/\s+/g,'-');
  return 'eqtbas-'+a+'-'+(size||curS)+'.png';
}
function canvasBlob(canvas){return new Promise(function(res){canvas.toBlob(res,'image/png');});}
async function downloadImg(){
  if(!curQ) return;
  const b=await canvasBlob(cv);
  downloadBlob(imgFileName(curQ),b);
  bump(curQ.i,'d'); toast('اتنزّلت الصورة');
}
async function shareImg(){
  if(!curQ) return;
  const b=await canvasBlob(cv);
  const f=new File([b],imgFileName(curQ),{type:'image/png'});
  if(navigator.canShare&&navigator.canShare({files:[f]})){
    try{await navigator.share({files:[f],text:quoteLine(curQ)+'\n'+quoteLink(curQ)});bump(curQ.i,'s');return;}catch(_){}
  }
  downloadBlob(imgFileName(curQ),b); toast('المشاركة مش متاحة — اتنزّلت الصورة');
}
async function copyImg(){
  if(!curQ) return;
  try{
    const b=await canvasBlob(cv);
    if(navigator.clipboard&&window.ClipboardItem){
      await navigator.clipboard.write([new ClipboardItem({'image/png':b})]);
      toast('اتنسخت الصورة'); return;
    }
  }catch(_){}
  toast('المتصفح مش بيسمح بنسخ الصورة — نزّلها');
}

/* ---------- zip ---------- */
function crc32(u8){let crc=0xFFFFFFFF;for(let i=0;i<u8.length;i++){let c=(crc^u8[i])&0xFF;for(let k=0;k<8;k++)c=(c&1)?(0xEDB88320^(c>>>1)):(c>>>1);crc=(crc>>>8)^c;}return (crc^0xFFFFFFFF)>>>0;}
function zipStore(entries){
  const enc=new TextEncoder(); const chunks=[]; const central=[]; let offset=0;
  const d=new Date();
  const time=((d.getHours()&31)<<11)|((d.getMinutes()&63)<<5)|((d.getSeconds()/2)&31);
  const date=(((d.getFullYear()-1980)&127)<<9)|(((d.getMonth()+1)&15)<<5)|(d.getDate()&31);
  entries.forEach(function(en){
    const name=enc.encode(en.name); const data=en.data; const crc=crc32(data);
    const lh=new Uint8Array(30); const dv=new DataView(lh.buffer);
    dv.setUint32(0,0x04034b50,true); dv.setUint16(4,20,true); dv.setUint16(6,0x0800,true); dv.setUint16(8,0,true);
    dv.setUint16(10,time,true); dv.setUint16(12,date,true); dv.setUint32(14,crc,true);
    dv.setUint32(18,data.length,true); dv.setUint32(22,data.length,true);
    dv.setUint16(26,name.length,true); dv.setUint16(28,0,true);
    chunks.push(lh,name,data);
    const cd=new Uint8Array(46); const cv2=new DataView(cd.buffer);
    cv2.setUint32(0,0x02014b50,true); cv2.setUint16(4,20,true); cv2.setUint16(6,20,true);
    cv2.setUint16(8,0x0800,true); cv2.setUint16(10,0,true);
    cv2.setUint16(12,time,true); cv2.setUint16(14,date,true); cv2.setUint32(16,crc,true);
    cv2.setUint32(20,data.length,true); cv2.setUint32(24,data.length,true);
    cv2.setUint16(28,name.length,true); cv2.setUint16(30,0,true); cv2.setUint16(32,0,true);
    cv2.setUint16(34,0,true); cv2.setUint16(36,0,true); cv2.setUint32(38,0,true); cv2.setUint32(42,offset,true);
    central.push({cd:cd,name:name}); offset+=30+name.length+data.length;
  });
  let cdSize=0; central.forEach(function(c){cdSize+=46+c.name.length;});
  const eocd=new Uint8Array(22); const ev=new DataView(eocd.buffer);
  ev.setUint32(0,0x06054b50,true); ev.setUint16(8,entries.length,true); ev.setUint16(10,entries.length,true);
  ev.setUint32(12,cdSize,true); ev.setUint32(16,offset,true);
  const all=chunks.slice(); central.forEach(function(c){all.push(c.cd,c.name);}); all.push(eocd);
  return new Blob(all,{type:'application/zip'});
}
async function downloadPackZip(list,slug,btn){
  if(!list.length) return;
  const old=btn?btn.textContent:'';
  if(btn){btn.disabled=true;btn.textContent='بيجهّز الصور…';}
  try{
    await ensureFonts();
    const off=document.createElement('canvas');
    const entries=[];
    for(let i=0;i<list.length;i++){
      if(btn) btn.textContent='صورة '+(i+1)+' من '+list.length+'…';
      drawCard(off,list[i],packStyle,'square');
      const b=await canvasBlob(off);
      const buf=new Uint8Array(await b.arrayBuffer());
      entries.push({name:'quote-'+(i+1)+'-'+list[i].i+'.png',data:buf});
      list[i] && bump(list[i].i,'d',0);
    }
    const txt=new Blob([list.map(function(q){return postText(q);}).join('\n\n———\n\n')],{type:'text/plain;charset=utf-8'});
    entries.push({name:'posts.txt',data:new Uint8Array(await txt.arrayBuffer())});
    downloadBlob('eqtbas-pack-'+slug+'.zip',zipStore(entries));
    toast('اتنزّلت الحزمة: ٧ صور + المنشورات');
  }catch(err){
    toast('حصلت مشكلة في تجهيز الصور — جرّب تاني');
  }
  if(btn){btn.disabled=false;btn.textContent=old;}
}

/* ================= post modal ================= */
function openPost(q){
  curQ=q;
  const ta=el('#post-text'); ta.value=postText(q);
  el('#post-modal').hidden=false;
}
function wirePostModal(){
  el('#post-close').onclick=()=>{el('#post-modal').hidden=true;};
  el('#post-modal').addEventListener('click',e=>{if(e.target.id==='post-modal')el('#post-modal').hidden=true;});
  el('#post-copy').onclick=async()=>{if(!curQ)return;await copyText(postText(curQ));bump(curQ.i,'c');toast('اتنسخ نص المنشور');};
  el('#post-img').onclick=()=>{if(curQ)copyImg();};
  el('#post-open').onclick=()=>{if(!curQ)return;bump(curQ.i,'s');window.open(nashrUrl(curQ),'_blank','noopener');toast('فتح مركز النشر — اختار الصفحات');};
  el('#post-wa').onclick=()=>{if(!curQ)return;window.open('https://wa.me/?text='+encodeURIComponent(postText(curQ)),'_blank','noopener');};
}

/* ================= notifications ================= */
const isIOS=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const isStandalone=(window.navigator.standalone===true)||(window.matchMedia&&window.matchMedia('(display-mode: standalone)').matches);
const iosNeedsInstall=isIOS&&!isStandalone;
function iosHelp(){
  let d=document.getElementById('ios-help');
  if(d){d.classList.add('on');return;}
  d=document.createElement('div'); d.id='ios-help'; d.className='ios-wrap';
  d.innerHTML='<div class="ios-card"><h3>الإشعارات على الآيفون</h3>'+
    '<p>سفاري في التاب مش بيسمح بالإشعارات. لازم تضيف الموقع للشاشة الرئيسية الأول:</p>'+
    '<ol><li>اضغط زر المشاركة <b>(المربع اللي فيه سهم لفوق)</b> في شريط سفاري.</li>'+
    '<li>اختار <b>«إضافة إلى الشاشة الرئيسية»</b>.</li>'+
    '<li>اقفل سفاري وافتح <b>«اقتباس»</b> من الأيقونة اللي اتضافت.</li>'+
    '<li>اضغط <b>«تفعيل»</b> — هيوصلك إشعار تجريبي على طول.</li></ol>'+
    '<p class="ios-note">محتاج iOS 16.4 أو أحدث، ويفضّل يكون الجهاز مش في وضع الطاقة المنخفضة.</p>'+
    '<button class="btn primary" id="ios-help-close">تمام</button></div>';
  document.body.appendChild(d);
  d.addEventListener('click',e=>{if(e.target.id==='ios-help-close'||e.target===d)d.classList.remove('on');});
  requestAnimationFrame(()=>d.classList.add('on'));
}
function bellState(){
  const on=S.raw('notify','0')==='1'&&('Notification' in window)&&Notification.permission==='granted';
  const b=el('#btn-bell'); if(b){b.classList.toggle('on',on);b.title=on?'التذكير اليومي مفعّل':'فعّل التذكير اليومي';}
  return on;
}
async function showDaily(){
  if(!bellState()) return;
  const q=quoteOfDay(); if(!q) return;
  const a=byAuthor[q.a]||{n:''};
  try{
    const reg=await navigator.serviceWorker.ready;
    if(!reg.showNotification) return;
    await reg.showNotification('اقتباس اليوم',{
      body:'«'+q.t+'» — '+a.n,icon:'assets/icon-192.png',badge:'assets/icon-192.png',
      tag:'eqtbas-daily',data:{url:href('q/'+q.i+'/')}
    });
    S.setRaw('notified',todayKey());
  }catch(_){}
}
async function toggleDaily(){
  if(iosNeedsInstall){iosHelp();return;}
  if(!('Notification' in window)){toast(isIOS?'الإشعارات محتاجة iOS 16.4 أو أحدث، وبعد إضافة الموقع للشاشة الرئيسية':'جهازك لا يدعم الإشعارات');return;}
  if(bellState()){S.setRaw('notify','0');bellState();toast('تم إيقاف التذكير اليومي');return;}
  let perm='denied';
  try{perm=Notification.permission==='granted'?'granted':await Notification.requestPermission();}catch(_){perm='denied';}
  if(perm!=='granted'){toast('لم يُسمح بالإشعارات من المتصفح');return;}
  if(window.eqtbasEnablePush){
    const r=await window.eqtbasEnablePush();
    if(r&&r.ok){
      S.setRaw('notify','1');bellState();
      toast('تم التفعيل — بنبعتلك إشعار تجريبي دلوقتي');
      if(window.eqtbasTestPush) window.eqtbasTestPush().catch(()=>{});
      setTimeout(()=>route(),1400);
      return;
    }
    if(r&&r.reason==='denied'){toast('لم يُسمح بالإشعارات من المتصفح');return;}
  }
  S.setRaw('notify','1');
  try{
    const reg=await navigator.serviceWorker.ready;
    if('periodicSync' in reg){await reg.periodicSync.register('daily-quote',{minInterval:12*60*60*1000});}
  }catch(e){}
  bellState(); toast('تم تفعيل التذكير اليومي باقتباس جديد كل يوم');
  if(S.raw('notified','')!==todayKey()) showDaily().catch(()=>{});
}

/* ================= wiring ================= */
function wireChrome(){
  el('#btn-random').onclick=()=>{const q=Q[Math.floor(Math.random()*Q.length)];if(q)go('q/'+q.i+'/');};
  el('#btn-menu').onclick=openMenu;
  el('#btn-bell').onclick=toggleDaily;
  el('#menu-close').onclick=()=>{el('#menu-modal').hidden=true;};
  el('#menu-modal').addEventListener('click',e=>{if(e.target.id==='menu-modal')el('#menu-modal').hidden=true;});
  el('#img-close').onclick=()=>{el('#img-modal').hidden=true;};
  el('#img-modal').addEventListener('click',e=>{if(e.target.id==='img-modal')el('#img-modal').hidden=true;});
  el('#variants').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
    curV=b.dataset.v;[...el('#variants').children].forEach(x=>x.classList.toggle('on',x===b));
    if(curQ)drawCard(cv,curQ,curV,curS);});
  el('#sizes').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
    curS=b.dataset.s;[...el('#sizes').children].forEach(x=>x.classList.toggle('on',x===b));
    if(curQ)drawCard(cv,curQ,curV,curS);});
  el('#img-dl').onclick=downloadImg;
  el('#img-share').onclick=shareImg;
  el('#img-post').onclick=()=>{if(curQ){el('#img-modal').hidden=true;openPost(curQ);}};
  const qi=el('#q');
  qi.addEventListener('input',()=>{
    const v=qi.value.trim(); el('#q-clear').hidden=!v;
    if(v.length>1){history.replaceState({},'',href('search/?q='+encodeURIComponent(v)));viewSearch(v);}
    else if(location.pathname.indexOf('/search')>-1){history.replaceState({},'',href(''));viewHome();}
  });
  el('#q-clear').onclick=()=>{qi.value='';el('#q-clear').hidden=true;history.replaceState({},'',href(''));viewHome();};
  el('#btn-mic').onclick=startVoiceSearch;
  main.addEventListener('click',e=>{
    if(e.target.id==='enable-notif'){toggleDaily();return;}
    if(e.target.id==='test-notif'){
      if(!window.eqtbasTestPush){toast('الإشعارات غير مفعّلة على هذا الجهاز');return;}
      window.eqtbasTestPush().then(r=>toast(r&&r.ok?'تم إرسال إشعار تجريبي — هيوصل خلال ثوانٍ':'تعذر الإرسال، جرّب تاني'));
    }
  });
}
function wireNav(){
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[data-nav]');
    if(!a) return;
    const nav=a.getAttribute('data-nav');
    if(nav==='menu'){e.preventDefault();openMenu();return;}
    const h=a.getAttribute('href');
    if(!h) return;
    let u; try{u=new URL(h,document.baseURI);}catch(_){return;}
    if(u.origin!==location.origin) return;
    e.preventDefault();
    history.pushState({},'',u.pathname+u.search);
    el('#menu-modal').hidden=true;
    route();
    window.scrollTo({top:0,behavior:'instant'});
  });
  window.addEventListener('popstate',()=>{route();window.scrollTo({top:0,behavior:'instant'});});
}
function legacyHash(){
  const h=location.hash;
  if(h.indexOf('#/')!==0) return;
  let rest=h.slice(2);
  const qi=rest.indexOf('?');
  let p=qi>-1?rest.slice(0,qi):rest;
  const qs=qi>-1?rest.slice(qi+1):'';
  p=p.replace(/^\/+|\/+$/g,'');
  const target=p?p+'/'+(qs?'?'+qs:''):(qs?'?'+qs:'');
  history.replaceState({},'',href(target));
}
function offlineBar(){
  const b=document.createElement('div'); b.className='offline-bar';
  b.textContent='أنت أوفلاين — بتتصفح النسخة المحفوظة على جهازك.';
  document.body.appendChild(b);
  const upd=()=>document.body.classList.toggle('is-offline',!navigator.onLine);
  window.addEventListener('online',upd); window.addEventListener('offline',upd); upd();
}
let deferredPrompt=null;
window.addEventListener('beforeinstallprompt',e=>{
  e.preventDefault(); deferredPrompt=e;
  if(window.matchMedia('(display-mode: standalone)').matches) return;
  if(S.raw('installed','0')==='1') return;
  const bar=document.createElement('div');
  bar.className='note';
  bar.style.cssText='display:flex;align-items:center;gap:10px;justify-content:space-between;margin:14px';
  bar.innerHTML='<span>ثبّت «اقتباس» على شاشتك الرئيسية — يفتح أسرع ويشتغل أوفلاين.</span><button class="btn primary" id="do-install" style="white-space:nowrap">تثبيت</button>';
  main.parentNode.insertBefore(bar,main);
  bar.querySelector('#do-install').onclick=async()=>{
    bar.remove(); if(!deferredPrompt) return;
    deferredPrompt.prompt(); await deferredPrompt.userChoice; deferredPrompt=null;
  };
});
window.addEventListener('appinstalled',()=>S.setRaw('installed','1'));

/* ================= boot ================= */
function absLinks(){
  var map=[['link[rel=icon]','assets/icon-192.png'],['link[rel=apple-touch-icon]','assets/icon-192.png'],['link[rel=manifest]','manifest.json']];
  map.forEach(function(p){var l=document.querySelector(p[0]);if(l)l.setAttribute('href',href(p[1]));});
}
absLinks();
wireChrome(); wireNav(); wirePostModal(); offlineBar();
legacyHash();
route();
if(S.raw('notify','0')==='1'){
  setTimeout(()=>{bellState();if(S.raw('notified','')!==todayKey())showDaily().catch(()=>{});},1500);
}
if('serviceWorker' in navigator){
  window.addEventListener('load',()=>{navigator.serviceWorker.register(href('sw.js')).catch(()=>{});});
}
})();
