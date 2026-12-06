'use strict';
const SB_URL='https://bughdqqzisvmptllqkfi.supabase.co';
const SB_KEY='sb_publishable_OivcklyEgGdQw0g-bb9jQQ_dNAn1JIJ';
const IG='https://www.instagram.com/eghtirab.1';
const sb=supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* Arabic normalisation: same rules as the database function norm_ar */
const norm=t=>(t||'').replace(/[\u064B-\u065F\u0670\u0640\u06D6-\u06ED]/g,'').replace(/[إأآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/ؤ/g,'و').replace(/ئ/g,'ي').toLowerCase();
const S={user:null,admin:false,worlds:[],topics:[],pickCfg:{mode:'auto',text_id:null}};
const wName=s=>(S.worlds.find(w=>w.slug===s)||{}).name||s;
const tName=s=>(S.topics.find(t=>t.slug===s)||{}).name||s;
const COLS=['prose','poetry','wisdom','letter'];
/* ---------- helpers ---------- */
const toast=m=>{const t=$('#toast');t.textContent=m;t.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove('show'),2000)};
const store={get(k,d){try{return JSON.parse(localStorage.getItem('eg_'+k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem('eg_'+k,JSON.stringify(v))}catch(e){}}};
function setTheme(t){document.documentElement.dataset.theme=t;store.set('theme',t);$('meta[name=theme-color]').content=t==='night'?'#081C2B':'#F5F0E6'}
setTheme(store.get('theme',matchMedia('(prefers-color-scheme: light)').matches?'day':'night'));
$('#themeBtn').onclick=()=>setTheme(document.documentElement.dataset.theme==='night'?'day':'night');
const nav=$('#nav');
$('#burger').onclick=e=>{const o=nav.classList.toggle('open');e.currentTarget.setAttribute('aria-expanded',o)};
addEventListener('scroll',()=>{nav.classList.toggle('top',scrollY<40&&isHome());nav.classList.toggle('shrunk',scrollY>40);const p=$('.hero-photo');if(p&&scrollY<innerHeight)p.style.transform=`scale(1.08) translateY(${scrollY*.1}px)`},{passive:true});
const isHome=()=>(location.hash||'#/')==='#/'||location.hash==='#';
const fmtDate=d=>new Date(d).toLocaleDateString('ar',{year:'numeric',month:'long',day:'numeric'});
const textUrl=id=>location.origin+location.pathname+'#/read/'+id;
const full=t=>`${t.body}\n\n— ${t.author||'غير معروف'}${t.source?' ('+t.source+')':''}`;
const tags=t=>`<span class="badge">${esc(wName(t.world))}</span>${t.is_original?'<span class="badge own">من قلمي</span>':''}${t.is_sample?'<span class="badge ph">نص تجريبي</span>':''}${t.status==='draft'?'<span class="badge ph">مسودة</span>':''}`;
const lines=t=>t.body.split('\n').filter(l=>l.trim()).map(l=>`<span>${esc(l)}</span>`).join('');
const FIELDS='id,world,title,body,author,source,topics,is_original,is_sample,status,published_at,image_url';
function actions(t){return `<div class="acts"><button class="act" data-a="copy" data-id="${t.id}" type="button">نسخ</button></div>`}
const cache=new Map();const remember=a=>a.forEach(t=>cache.set(t.id,t));
function card(t,cls=''){return `<article class="rcard ${cls}${t.image_url?' wimg':''}" data-w="${esc(t.world)}">${t.image_url?`<img class="q-img" src="${esc(t.image_url)}" alt="" loading="lazy">`:''}<div class="q-main"><div>${tags(t)}</div>${t.title&&t.is_original?`<h3 class="ct">${esc(t.title)}</h3>`:''}<a class="q-text${t.world==='poetry'?' verse':''}" href="#/read/${t.id}">${t.body.length>260?esc(t.body.slice(0,240).trim())+'…':lines(t)}</a><div class="q-meta">${esc(t.author||'')}<small>${esc(t.source||'')}</small></div>${actions(t)}</div></article>`}
/* ---------- actions ---------- */
document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-a]');if(!b)return;const id=b.dataset.id;const t=cache.get(id);const a=b.dataset.a;
  if(a==='copy'&&t){try{await navigator.clipboard.writeText(full(t))}catch(_){const x=document.createElement('textarea');x.value=full(t);document.body.appendChild(x);x.select();document.execCommand('copy');x.remove()}b.classList.add('pop');toast('تم نسخ النص مع نسبته');setTimeout(()=>b.classList.remove('pop'),600)}
});
/* ---------- data ---------- */
async function loadMeta(){
  const [w,t,s]=await Promise.all([sb.from('worlds').select('*').order('sort'),sb.from('topics').select('*').order('sort'),sb.from('settings').select('*').eq('key','daily_pick').maybeSingle()]);
  S.worlds=w.data||[];S.topics=t.data||[];if(s.data)S.pickCfg=s.data.value;
}
async function loadUser(){
  const {data}=await sb.auth.getSession();S.user=data.session?data.session.user:null;S.admin=false;
  if(S.user){const a=await sb.rpc('is_admin');S.admin=a.data===true}
  $('#adminLink').hidden=!S.admin;
}
async function dailyPick(){
  const c=S.pickCfg||{};
  if(c.mode==='manual'&&c.text_id){const r=await sb.from('texts').select(FIELDS).eq('id',c.text_id).eq('status','published').maybeSingle();if(r.data)return r.data}
  const ids=await sb.from('texts').select('id').eq('status','published').order('published_at').order('id');
  const a=ids.data||[];if(!a.length)return null;
  const d=new Date();const day=Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5);
  const r=await sb.from('texts').select(FIELDS).eq('id',a[day%a.length].id).maybeSingle();return r.data;
}
async function query({q='',world='',topic='',original=false,author='',limit=24,from=0}={}){
  let r=sb.from('texts').select(FIELDS,{count:'exact'}).order('published_at',{ascending:false});
  if(!S.admin||true)r=r.eq('status','published');
  if(world)r=r.eq('world',world);if(topic)r=r.contains('topics',[topic]);if(original)r=r.eq('is_original',true);
  if(author)r=r.eq('author',author);
  const n=norm(q.trim()).replace(/[%_\\,()]/g,' ').replace(/\s+/g,' ').trim();
  if(n){const pat='%'+n.split(' ').join('%')+'%';
    const tm=S.topics.filter(t=>norm(t.name).includes(n)||n.includes(norm(t.name))).map(t=>t.slug);
    const wm=S.worlds.filter(w=>norm(w.name).includes(n)||n.includes(norm(w.name))).map(w=>w.slug);
    const ors=['search_text.ilike.'+pat.replace(/[,()]/g,' ')];tm.forEach(s=>ors.push('topics.cs.{'+s+'}'));wm.forEach(s=>ors.push('world.eq.'+s));
    r=r.or(ors.join(','));}
  const x=await r.range(from,from+limit-1);if(x.error)throw x.error;remember(x.data);return {rows:x.data,count:x.count};
}
/* ---------- views ---------- */
const app=$('#app');
const loading=()=>`<div class="sec"><p class="empty">جارٍ التحميل…</p></div>`;
function ornament(){return '<svg class="orn-s" viewBox="0 0 120 20"><path d="M0 10h44M76 10h44" stroke="currentColor" stroke-width="1"/><path d="M60 2l6 8-6 8-6-8z" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>'}
async function viewHome(){
  app.innerHTML=`
  <section class="hero" id="top"><img class="hero-photo" src="logo.jpg" alt="" fetchpriority="high"><div class="hero-shade"></div><div class="rays"></div><span class="star s1"></span><span class="star s2"></span><span class="star s3"></span>
    <svg class="waves" viewBox="0 0 1440 320" preserveAspectRatio="none" aria-hidden="true"><path class="w1" d="M0 200 C240 140 480 260 720 200 S1200 140 1440 210 V320 H0z"/><path class="w2" d="M0 240 C260 190 520 290 780 240 S1220 200 1440 250 V320 H0z"/><path class="w3" d="M0 285 C300 255 560 315 820 282 S1250 262 1440 292 V320 H0z"/></svg>
    <div class="hero-in"><div class="title-wrap"><h1 class="title">اغتراب</h1></div><div class="line"></div>
    <p class="tag"><span>كلامٌ مَنثورٌ وشِعرٌ مَرصوفٌ</span><span>ومَوعِظةٌ بالِغةٌ ورسالةٌ بَليغة</span></p>
    <div class="cta"><a class="btn gold" href="#/library">استكشف المكتبة</a><a class="btn ghost" href="#/search">ابحث عن نص</a></div></div>
    <a class="scroll-hint" href="#today" onclick="document.getElementById('today').scrollIntoView({behavior:'smooth'});return false" aria-label="مرّر للأسفل"><span></span></a></section>
  <section class="sec" id="today"><div class="sec-h reveal"><h2>مختارة اليوم</h2>${ornament()}</div><div id="pick" class="pick reveal"><p class="empty">…</p></div></section>
  <section class="sec" id="worlds"><div class="sec-h reveal"><h2>الأبواب الأدبية</h2>${ornament()}</div><div class="doors" id="doors"></div></section>
  <section class="sec mine" id="mine"><div class="mine-bg" aria-hidden="true"><img src="logo.jpg" alt=""></div><div class="mine-grid"><div class="mine-head reveal"><img class="mine-logo" src="logo.jpg" alt="صورة اغتراب" width="150" height="150"><h2>من قلمي</h2><p>كتابات صاحب اغتراب الأصلية، تُميَّز بعلامة خاصة عن اقتباسات الأدباء.</p><a class="btn gold" href="#/library?original=1">كل كتاباتي</a></div><div class="mine-list" id="mineList"></div></div></section>
  <section class="sec" id="feel"><div class="sec-h reveal"><h2>ابحث عمّا تشعر به</h2><p class="quote">لعلَّ في الكلمات ما يُعبِّر عمّا يعجز القلب عن قوله.</p>${ornament()}</div>
    <form class="sbox reveal" id="hsForm"><input id="hq" type="search" placeholder="كلمة أو عبارة أو اسم كاتب…" aria-label="بحث"><button class="btn gold" type="submit">بحث</button></form>
    <div class="cloud reveal" id="cloud"></div></section>
  <section class="sec" id="latest"><div class="sec-h reveal"><h2>أحدث ما نُشر</h2>${ornament()}</div><div class="mag" id="mag"></div><p style="text-align:center"><a class="btn ghost-d" href="#/library">كل النصوص</a></p></section>`;
  $('#hsForm').onsubmit=e=>{e.preventDefault();location.hash='#/search?q='+encodeURIComponent($('#hq').value)};
  const counts=await sb.from('texts').select('world,topics').eq('status','published').limit(3000);
  const cw={},ct={};(counts.data||[]).forEach(r=>{cw[r.world]=(cw[r.world]||0)+1;(r.topics||[]).forEach(x=>ct[x]=(ct[x]||0)+1)});
  $('#doors').innerHTML=S.worlds.map((w,i)=>`<a class="door ${COLS[i%4]} reveal" href="#/library?world=${w.slug}"><h3>${esc(w.name)}</h3><p>${esc(w.blurb)}</p><div class="meta"><span><b>${cw[w.slug]||0}</b> نص</span><span>ادخل الباب ←</span></div></a>`).join('');
  const mx=Math.max(1,...Object.values(ct));
  $('#cloud').innerHTML=S.topics.map((t,i)=>{const c=ct[t.slug]||0;const sz=1.45+(c/mx)*1.1+((i*5)%4)*.12;return `<a class="tw" style="font-size:${sz.toFixed(2)}rem;--c:${['#E9B63F','#36B8B8','#F5F0E6','#C6A15B','#7fd1b9'][i%5]}" href="#/library?topic=${t.slug}">${esc(t.name)}${c?`<sup>${c}</sup>`:''}</a>`}).join('');
  const [pk,mn,lt]=await Promise.all([dailyPick(),query({original:true,limit:3}),query({limit:6})]);
  $('#pick').innerHTML=pk?`<div>${tags(pk)}</div><div class="q-text${pk.world==='poetry'?' verse':''}">${lines(pk)}</div><div class="q-meta">${esc(pk.author||'')}<small>${esc(pk.source||'')}</small></div>${actions(pk)}<p class="mini"><a href="#/read/${pk.id}">اقرأ النص كاملاً</a></p>`:'<p class="empty">لا نصوص منشورة بعد.</p>';
  if(pk)remember([pk]);
  $('#mineList').innerHTML=mn.rows.length?mn.rows.map(t=>`<div class="mcard reveal">${card(t,'bare')}</div>`).join(''):'<p class="empty">لم تُنشر كتابات أصلية بعد.</p>';
  $('#mag').innerHTML=lt.rows.map(t=>card(t)).join('')||'<p class="empty">لا نصوص بعد.</p>';
  watch();
}
function worldTabs(cur){return `<div class="seg"><a class="${!cur?'on':''}" href="#/library">الكل</a>${S.worlds.map(w=>`<a class="${cur===w.slug?'on':''}" href="#/library?world=${w.slug}">${esc(w.name)}</a>`).join('')}</div>`}
async function viewLibrary(p){
  const world=p.get('world')||'',topic=p.get('topic')||'',original=p.get('original')==='1',author=p.get('author')||'',pg=+(p.get('p')||0),L=20;
  app.innerHTML=`<section class="sec page"><div class="sec-h"><h1 class="h1">${original?'من قلمي':world?esc(wName(world)):topic?esc(tName(topic)):author?esc(author):'المكتبة'}</h1>${ornament()}</div>
  ${worldTabs(original?'':world)}
  <div class="filters2"><select id="fTopic" aria-label="الموضوع"><option value="">كل الموضوعات</option>${S.topics.map(t=>`<option value="${t.slug}"${t.slug===topic?' selected':''}>${esc(t.name)}</option>`).join('')}</select>
  <label class="chk"><input type="checkbox" id="fOrig"${original?' checked':''}> كتابات اغتراب فقط</label></div>
  <div class="results" id="res">${loading()}</div><div class="pager" id="pager"></div></section>`;
  const go=(o)=>{const q=new URLSearchParams();const m={world,topic,original:original?'1':'',author,...o};for(const k in m)if(m[k])q.set(k,m[k]);location.hash='#/library'+(q.toString()?'?'+q:'')};
  $('#fTopic').onchange=e=>go({topic:e.target.value,p:''});$('#fOrig').onchange=e=>go({original:e.target.checked?'1':'',p:''});
  try{const r=await query({world,topic,original,author,limit:L,from:pg*L});
    $('#res').innerHTML=r.rows.length?r.rows.map(t=>card(t)).join(''):'<p class="empty">لا نصوص مطابقة.</p>';
    const pages=Math.ceil(r.count/L);if(pages>1){const q=n=>{const u=new URLSearchParams(p);u.set('p',n);return '#/library?'+u};$('#pager').innerHTML=(pg>0?`<a class="btn ghost-d" href="${q(pg-1)}">السابق</a>`:'')+`<span>${pg+1} / ${pages}</span>`+(pg<pages-1?`<a class="btn ghost-d" href="${q(pg+1)}">التالي</a>`:'')}
  }catch(e){$('#res').innerHTML=`<p class="empty">تعذّر التحميل: ${esc(e.message)}</p>`}
}
async function viewSearch(p){
  const q0=p.get('q')||'';
  app.innerHTML=`<section class="sec page"><div class="sec-h"><h1 class="h1">ابحث عمّا تشعر به</h1><p class="quote">لعلَّ في الكلمات ما يُعبِّر عمّا يعجز القلب عن قوله.</p>${ornament()}</div>
  <form class="sbox" id="sf"><input id="q" type="search" value="${esc(q0)}" placeholder="كلمة، عبارة، اسم كاتب، موضوع…" autocomplete="off" aria-label="بحث">
  <div class="filters"><select id="sw" aria-label="الباب"><option value="">كل الأبواب</option>${S.worlds.map(w=>`<option value="${w.slug}">${esc(w.name)}</option>`).join('')}</select><select id="st" aria-label="الموضوع"><option value="">كل الموضوعات</option>${S.topics.map(t=>`<option value="${t.slug}">${esc(t.name)}</option>`).join('')}</select></div>
  <p class="hint">يعمل البحث بالنص المشكّل وغير المشكّل. مثال: ابحث عن «الحنين» أو «الغربه».</p></form><div class="results" id="res"></div></section>`;
  let tm;const run=async()=>{const q=$('#q').value,w=$('#sw').value,t=$('#st').value;
    if(!q.trim()&&!w&&!t){$('#res').innerHTML='<p class="empty">اكتب كلمة أو اختر باباً أو موضوعاً.</p>';return}
    try{const r=await query({q,world:w,topic:t,limit:40});$('#res').innerHTML=`<p class="empty">${r.count} نتيجة</p>`+(r.rows.map(t=>card(t)).join(''))}catch(e){$('#res').innerHTML=`<p class="empty">تعذّر البحث: ${esc(e.message)}</p>`}};
  $('#sf').onsubmit=e=>{e.preventDefault();run()};['q','sw','st'].forEach(id=>$('#'+id).addEventListener('input',()=>{clearTimeout(tm);tm=setTimeout(run,250)}));
  run();if(!q0)$('#q').focus();
}
async function viewRead(id){
  app.innerHTML=loading();
  const r=await sb.from('texts').select(FIELDS).eq('id',id).maybeSingle();
  if(!r.data){app.innerHTML=`<section class="sec page"><p class="empty">النص غير موجود أو غير منشور.</p><p style="text-align:center"><a class="btn gold" href="#/library">إلى المكتبة</a></p></section>`;return}
  const t=r.data;remember([t]);document.title=(t.title||t.body.slice(0,40))+' | اغتراب';
  const more=await sb.from('texts').select(FIELDS).eq('status','published').eq('world',t.world).neq('id',t.id).order('published_at',{ascending:false}).limit(3);remember(more.data||[]);
  app.innerHTML=`<article class="sec page read" data-w="${esc(t.world)}"><div class="r-top"><a class="back" href="javascript:history.back()">→ رجوع</a><div>${tags(t)}</div></div>
  ${t.title&&t.is_original?`<h1 class="h1 r-title">${esc(t.title)}</h1>`:''}
  ${t.image_url?`<img class="r-img" src="${esc(t.image_url)}" alt="" loading="lazy">`:''}
  <div class="r-body${t.world==='poetry'?' verse':''}" id="rb">${lines(t)}</div>${ornament()}
  <div class="q-meta big">${t.author?`<a href="#/library?author=${encodeURIComponent(t.author)}">${esc(t.author)}</a>`:''}<small>${esc(t.source||'')}</small><small>${fmtDate(t.published_at)}</small></div>
  <div class="chips">${(t.topics||[]).map(x=>`<a class="chip" href="#/library?topic=${x}">${esc(tName(x))}</a>`).join('')}</div>
  ${actions(t)}
  ${t.is_sample?'<p class="note">هذا نص تجريبي لإظهار شكل الصفحة، ويُستبدل من لوحة الإدارة.</p>':''}
  ${(more.data||[]).length?`<h2 class="h2">من الباب نفسه</h2><div class="mag">${more.data.map(x=>card(x)).join('')}</div>`:''}</article>`;
  window.scrollTo(0,0);
}
function viewLogin(){
  let mode='in';
  const draw=()=>{app.innerHTML=`<section class="sec page narrow"><div class="sec-h"><h1 class="h1">${mode==='in'?'دخول الإدارة':'استعادة كلمة المرور'}</h1>${ornament()}</div>
  <form class="rcard form" id="af"><label>البريد الإلكتروني<input type="email" id="em" required autocomplete="email" dir="ltr"></label>
  ${mode==='in'?`<label>كلمة المرور<input type="password" id="pw" required minlength="8" autocomplete="current-password" dir="ltr"></label>`:''}
  <button class="btn gold" type="submit">${mode==='in'?'دخول':'أرسل رابط الاستعادة'}</button><p class="msg" id="msg" role="alert"></p>
  <p class="mini">${mode==='in'?'<a href="#" data-m="reset">نسيت كلمة المرور</a>':'<a href="#" data-m="in">العودة لتسجيل الدخول</a>'}</p></form>
  <p class="note">هذه الصفحة لمدير المكتبة فقط.</p></section>`;
    $$('[data-m]').forEach(a=>a.onclick=e=>{e.preventDefault();mode=a.dataset.m;draw()});
    $('#af').onsubmit=async e=>{e.preventDefault();const em=$('#em').value.trim(),pw=($('#pw')||{}).value,msg=$('#msg');msg.textContent='…';
      if(mode==='reset'){const r=await sb.auth.resetPasswordForEmail(em,{redirectTo:location.origin+location.pathname+'#/recover'});msg.textContent=r.error?r.error.message:'إن كان البريد مسجلاً فسيصلك رابط الاستعادة.';return}
      const r=await sb.auth.signInWithPassword({email:em,password:pw});
      if(r.error){msg.textContent=r.error.message.includes('Invalid login')?'البريد أو كلمة المرور غير صحيحة':r.error.message;return}
      await loadUser();if(!S.admin){await sb.auth.signOut();await loadUser();msg.textContent='هذا الحساب ليس حساب المدير.';return}
      toast('أهلاً بك');route()}};
  draw();
}
function viewRecover(){
  if(!S.user){app.innerHTML=`<section class="sec page narrow"><p class="empty">الرابط غير صالح أو منتهٍ. اطلب رابطاً جديداً من صفحة الدخول.</p><p class="mini"><a class="btn gold" href="#/admin">صفحة الدخول</a></p></section>`;return}
  app.innerHTML=`<section class="sec page narrow"><div class="sec-h"><h1 class="h1">كلمة مرور جديدة</h1>${ornament()}</div><form class="rcard form" id="rf"><label>كلمة المرور الجديدة<input type="password" id="np" required minlength="8" dir="ltr" autocomplete="new-password"></label><button class="btn gold" type="submit">حفظ</button><p class="msg" id="msg" role="alert"></p></form></section>`;
  $('#rf').onsubmit=async e=>{e.preventDefault();const r=await sb.auth.updateUser({password:$('#np').value});if(r.error){$('#msg').textContent=r.error.message;return}toast('تم تغيير كلمة المرور');location.hash='#/admin'};
}
const PAGES={contact:['التواصل','للتواصل مع اغتراب راسلنا عبر حساب الإنستغرام الرسمي أو قناة تيليغرام الموجودين أسفل الصفحة.'],privacy:['سياسة الخصوصية','تصفح المكتبة وقراءتها ونسخها لا يتطلب حساباً، ولا نجمع أي بيانات شخصية عن الزوار ولا نطلب منهم تسجيلاً.'],rights:['حقوق النشر','تُنسب النصوص إلى أصحابها مع ذكر المصدر ما أمكن، ويُعلَّم المشكوك فيه. النصوص الموسومة «من قلمي» ملك لصاحب اغتراب. لأصحاب الحقوق طلب التصحيح أو الإزالة بالتواصل معنا.']};
function viewPage(k){const p=PAGES[k]||['','الصفحة غير موجودة'];app.innerHTML=`<section class="sec page narrow"><div class="sec-h"><h1 class="h1">${p[0]}</h1>${ornament()}</div><div class="rcard"><p class="prose">${p[1]}</p>${k==='contact'?`<p><a class="btn gold" href="${IG}" target="_blank" rel="noopener">إنستغرام</a> <a class="btn ghost-d" href="https://t.me/eghtirab1" target="_blank" rel="noopener">تيليغرام</a></p>`:''}</div></section>`}
/* ---------- admin ---------- */
async function viewAdmin(p){
  if(!S.user){viewLogin();return}
  if(!S.admin){app.innerHTML=`<section class="sec page narrow"><p class="empty">هذه الصفحة لمدير المكتبة فقط.</p><p class="mini"><button class="btn ghost-d" id="out" type="button">تسجيل الخروج</button></p></section>`;$('#out').onclick=async()=>{await sb.auth.signOut();await loadUser();location.hash='#/'};return}
  const editId=p.get('edit'),isNew=p.get('new')==='1';
  if(editId||isNew)return adminForm(editId);
  app.innerHTML=`<section class="sec page"><div class="sec-h"><h1 class="h1">لوحة الإدارة</h1>${ornament()}</div>
  <div class="adm-bar"><a class="btn gold" href="#/admin?new=1">+ نص جديد</a><button class="btn ghost-d" id="bk" type="button">نسخة احتياطية (JSON)</button><button class="btn ghost-d" id="lo" type="button">خروج</button><input id="aq" type="search" placeholder="بحث في النصوص…" aria-label="بحث"><select id="as"><option value="">كل الحالات</option><option value="published">منشور</option><option value="draft">مسودة</option></select></div>
  <div class="rcard pickcfg" id="pc"></div><div class="rcard doorscfg" id="dc"></div><div id="al">${loading()}</div></section>`;
  $('#lo').onclick=async()=>{await sb.auth.signOut();await loadUser();location.hash='#/'};
  $('#bk').onclick=async()=>{const [t,w,tp,st]=await Promise.all([sb.from('texts').select('*'),sb.from('worlds').select('*'),sb.from('topics').select('*'),sb.from('settings').select('*')]);
    const blob=new Blob([JSON.stringify({exported_at:new Date().toISOString(),texts:t.data,worlds:w.data,topics:tp.data,settings:st.data},null,1)],{type:'application/json'});
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='eghtirab-backup-'+new Date().toISOString().slice(0,10)+'.json';a.click();toast('تم تنزيل النسخة الاحتياطية')};
  const drawPick=()=>{const c=S.pickCfg;$('#pc').innerHTML=`<b>مختارة اليوم:</b> ${c.mode==='manual'&&c.text_id?'يدوي (نص محدد). <button class="act" id="auto" type="button">العودة للتلقائي</button>':'تلقائي (يتغير كل يوم). لتثبيت نص اضغط «اجعلها مختارة اليوم» بجانبه.'}`;const b=$('#auto');if(b)b.onclick=async()=>{await setPick({mode:'auto',text_id:null});drawPick();toast('أصبح الاختيار تلقائياً')}};
  const setPick=async v=>{const r=await sb.from('settings').upsert({key:'daily_pick',value:v});if(r.error){toast(r.error.message);return false}S.pickCfg=v;return true};
  drawPick();
  const refreshWorlds=async()=>{const w=await sb.from('worlds').select('*').order('sort');S.worlds=w.data||[]};
  const drawDoors=()=>{$('#dc').innerHTML=`<b>الأبواب:</b> تعديل الأسماء والأوصاف، أو إضافة باب جديد. لا يمكن حذف باب فيه نصوص.${S.worlds.map(w=>`<div class="door-row"><input type="text" class="dn" value="${esc(w.name)}" aria-label="اسم الباب"><input type="text" class="db" value="${esc(w.blurb)}" aria-label="وصف الباب"><button class="act" data-save="${w.slug}" type="button">حفظ</button><button class="act danger" data-rm="${w.slug}" type="button">حذف</button></div>`).join('')}<div class="door-row"><input type="text" id="wn" placeholder="اسم باب جديد" aria-label="اسم باب جديد"><input type="text" id="wb" placeholder="وصف قصير" aria-label="وصف الباب"><button class="act" id="wadd" type="button">إضافة باب</button></div>`;
    $$('[data-save]').forEach(b=>b.onclick=async()=>{const row=b.closest('.door-row');const r=await sb.from('worlds').update({name:row.querySelector('.dn').value.trim(),blurb:row.querySelector('.db').value.trim()}).eq('slug',b.dataset.save);if(r.error){toast(r.error.message);return}await refreshWorlds();drawDoors();toast('حُفظ الباب')});
    $$('[data-rm]').forEach(b=>b.onclick=async()=>{const c=await sb.from('texts').select('id',{count:'exact',head:true}).eq('world',b.dataset.rm);if(c.count){toast('انقل نصوص هذا الباب إلى باب آخر أولاً ('+c.count+' نص)');return}if(b.dataset.s!=='1'){b.dataset.s='1';b.textContent='تأكيد الحذف';setTimeout(()=>{b.dataset.s='';b.textContent='حذف'},3500);return}const r=await sb.from('worlds').delete().eq('slug',b.dataset.rm);if(r.error){toast(r.error.message);return}await refreshWorlds();drawDoors();toast('حُذف الباب')});
    $('#wadd').onclick=async()=>{const n=$('#wn').value.trim();if(!n){toast('اكتب اسم الباب أولاً');return}const sort=Math.max(0,...S.worlds.map(w=>w.sort))+1;const r=await sb.from('worlds').insert({slug:'w'+Date.now().toString(36),name:n,blurb:$('#wb').value.trim(),sort});if(r.error){toast(r.error.message);return}await refreshWorlds();drawDoors();toast('أُضيف الباب')}};
  drawDoors();
  let tm;const load=async()=>{const q=norm($('#aq').value.trim()).replace(/[%_\\,()]/g,' ').trim(),st=$('#as').value;
    let r=sb.from('texts').select(FIELDS).order('published_at',{ascending:false}).limit(100);if(st)r=r.eq('status',st);if(q)r=r.ilike('search_text','%'+q.split(/\s+/).join('%')+'%');
    const x=await r.limit(100);if(x.error){$('#al').innerHTML=`<p class="empty">${esc(x.error.message)}</p>`;return}remember(x.data);
    $('#al').innerHTML=x.data.length?x.data.map(t=>`<div class="adm-row"><div><div>${tags(t)}</div><p class="adm-t">${esc((t.title&&t.is_original?t.title+': ':'')+t.body.replace(/\n/g,' ').slice(0,90))}</p><small>${esc(t.author||'')} · ${fmtDate(t.published_at)}</small></div><div class="adm-act"><a class="act" href="#/admin?edit=${t.id}">تعديل</a>${t.status==='published'?`<button class="act" data-pick="${t.id}" type="button">اجعلها مختارة اليوم</button>`:''}<button class="act danger" data-del="${t.id}" type="button">حذف</button></div></div>`).join(''):'<p class="empty">لا نصوص.</p>';
    $$('[data-pick]').forEach(b=>b.onclick=async()=>{if(await setPick({mode:'manual',text_id:b.dataset.pick})){drawPick();toast('ثُبّتت مختارة اليوم')}});
    $$('[data-del]').forEach(b=>b.onclick=async()=>{if(b.dataset.s!=='1'){b.dataset.s='1';b.textContent='تأكيد الحذف';setTimeout(()=>{b.dataset.s='';b.textContent='حذف'},3500);return}
      const r=await sb.from('texts').delete().eq('id',b.dataset.del);if(r.error){toast(r.error.message);return}toast('حُذف النص');load()});};
  $('#aq').oninput=()=>{clearTimeout(tm);tm=setTimeout(load,250)};$('#as').onchange=load;load();
}
async function adminForm(id){
  let t={world:S.worlds[0]?.slug,title:'',body:'',author:'',source:'',topics:[],is_original:false,is_sample:false,status:'published',published_at:new Date().toISOString(),image_url:''};
  if(id){const r=await sb.from('texts').select(FIELDS).eq('id',id).maybeSingle();if(!r.data){toast('النص غير موجود');location.hash='#/admin';return}t=r.data}
  const dt=new Date(t.published_at);const loc=new Date(dt.getTime()-dt.getTimezoneOffset()*6e4).toISOString().slice(0,16);
  app.innerHTML=`<section class="sec page narrow"><div class="sec-h"><h1 class="h1">${id?'تعديل نص':'نص جديد'}</h1>${ornament()}</div>
  <form class="rcard form" id="tf">
   <label>الباب<select id="fw">${S.worlds.map(w=>`<option value="${w.slug}"${w.slug===t.world?' selected':''}>${esc(w.name)}</option>`).join('')}</select></label>
   <label>العنوان (اختياري)<input id="ft" value="${esc(t.title||'')}"></label>
   <label>النص (كل بيت أو سطر في سطر)<textarea id="fb" rows="8" required>${esc(t.body)}</textarea></label>
   <label>الكاتب<input id="fa" value="${esc(t.author)}" placeholder="اتركه فارغاً إذا كان مجهولاً"></label>
   <label>المصدر<input id="fs" value="${esc(t.source)}"></label>
   <fieldset><legend>الموضوعات</legend><div class="chips">${S.topics.map(x=>`<label class="chipc"><input type="checkbox" value="${x.slug}"${(t.topics||[]).includes(x.slug)?' checked':''}><span>${esc(x.name)}</span></label>`).join('')}</div></fieldset>
   <label class="chk"><input type="checkbox" id="fo"${t.is_original?' checked':''}> من كتابات صاحب اغتراب (نص أصلي)</label>
   <label class="chk"><input type="checkbox" id="fx"${t.is_sample?' checked':''}> نص تجريبي</label>
   <label>تاريخ النشر<input type="datetime-local" id="fd" value="${loc}"></label>
   <label>صورة اختيارية<input type="file" id="fi" accept="image/*"></label>${t.image_url?`<img class="r-img sm" src="${esc(t.image_url)}" alt=""><label class="chk"><input type="checkbox" id="fri"> إزالة الصورة</label>`:''}
   <div class="row2"><button class="btn gold" type="submit" data-st="published">نشر</button><button class="btn ghost-d" type="submit" data-st="draft">حفظ كمسودة</button></div><p class="msg" id="msg" role="alert"></p></form></section>`;
  let st='published';$$('#tf button[type=submit]').forEach(b=>b.onclick=()=>st=b.dataset.st);
  $('#tf').onsubmit=async e=>{e.preventDefault();const msg=$('#msg');msg.textContent='جارٍ الحفظ…';
    let image_url=t.image_url||null;if($('#fri')&&$('#fri').checked)image_url=null;
    const f=$('#fi').files[0];if(f){const ext=(f.name.split('.').pop()||'jpg').toLowerCase().replace(/[^a-z0-9]/g,'');const path=`${Date.now()}-${Math.random().toString(36).slice(2,8)}.${ext}`;const up=await sb.storage.from('text-images').upload(path,f,{contentType:f.type});if(up.error){msg.textContent='تعذّر رفع الصورة: '+up.error.message;return}image_url=sb.storage.from('text-images').getPublicUrl(path).data.publicUrl}
    const row={world:$('#fw').value,title:$('#ft').value.trim()||null,body:$('#fb').value.trim(),author:$('#fa').value.trim(),source:$('#fs').value.trim(),topics:$$('.chipc input:checked').map(x=>x.value),is_original:$('#fo').checked,is_sample:$('#fx').checked,status:st,published_at:new Date($('#fd').value).toISOString(),image_url};
    if(!row.body){msg.textContent='النص مطلوب';return}
    const r=id?await sb.from('texts').update(row).eq('id',id).select('id').single():await sb.from('texts').insert(row).select('id').single();
    if(r.error){msg.textContent='تعذّر الحفظ: '+r.error.message;return}
    toast(st==='published'?'نُشر النص':'حُفظت المسودة');location.hash=st==='published'?'#/read/'+r.data.id:'#/admin'};
}
/* ---------- router ---------- */
const io='IntersectionObserver'in window?new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.1}):null;
const watch=()=>$$('.reveal:not(.in)').forEach(el=>io?io.observe(el):el.classList.add('in'));
async function route(){
  const h=location.hash||'#/';const [path,qs]=h.slice(1).split('?');const p=new URLSearchParams(qs||'');const parts=path.split('/').filter(Boolean);
  nav.classList.remove('open');document.title='اغتراب | كلامٌ مَنثورٌ وشِعرٌ مَرصوفٌ ومَوعِظةٌ بالِغةٌ ورسالةٌ بَليغة';
  nav.classList.toggle('top',!parts.length&&scrollY<40);
  const r=parts[0]||'home';$$('#menu a').forEach(a=>a.classList.toggle('on',a.dataset.r===r&&!(r==='library'&&p.get('original')==='1')||(a.dataset.r==='mine'&&r==='library'&&p.get('original')==='1')));
  app.classList.remove('in');
  try{
    if(r==='home')await viewHome();else if(r==='library')await viewLibrary(p);else if(r==='search')await viewSearch(p);else if(r==='read')await viewRead(parts[1]);
    else if(r==='me'||r==='account')location.hash='#/admin';else if(r==='admin')await viewAdmin(p);else if(r==='recover')viewRecover();else if(r==='page')viewPage(parts[1]);else await viewHome();
  }catch(e){app.innerHTML=`<section class="sec page"><p class="empty">حدث خطأ: ${esc(e.message||e)}</p><p style="text-align:center"><a class="btn gold" href="#/">الرئيسية</a></p></section>`}
  if(r!=='home'&&r!=='read')scrollTo(0,0);
  app.classList.add('in');watch();
}
addEventListener('hashchange',route);
/* PWA */
let dp;addEventListener('beforeinstallprompt',e=>{e.preventDefault();dp=e;$('#installBtn').hidden=false});
$('#installBtn').onclick=async()=>{if(dp){dp.prompt();dp=null;$('#installBtn').hidden=true}};
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
/* boot */
(async()=>{
  // Email links (recovery / invite) return tokens in the URL fragment. The hash router would swallow them, so handle them first.
  let target='';const raw=location.href,tk=/[#&?]access_token=([^&#]+)/.exec(raw),rt=/[#&?]refresh_token=([^&#]+)/.exec(raw),ty=/[#&?]type=([a-z]+)/.exec(raw);
  if(tk&&rt){
    const r=await sb.auth.setSession({access_token:decodeURIComponent(tk[1]),refresh_token:decodeURIComponent(rt[1])});
    history.replaceState(null,'',location.pathname+location.search);
    target=(!r.error&&ty&&(ty[1]==='recovery'||ty[1]==='invite'))?'#/recover':'#/admin';
    if(r.error)setTimeout(()=>toast('تعذّر التحقق من الرابط، اطلب رابطاً جديداً'),500);
  }else if(/[#&?]error(_code)?=/.test(raw)){
    history.replaceState(null,'',location.pathname+location.search);target='#/admin';
    setTimeout(()=>toast('انتهت صلاحية الرابط أو استُخدم من قبل. اطلب رابطاً جديداً من «نسيت كلمة المرور».'),600);
  }
  await Promise.all([loadMeta(),loadUser()]);
  if(target&&location.hash!==target){location.hash=target;return}
  if(target){await route();return}
  // handle Supabase email links (confirmation / recovery) that return tokens in the hash
  await route();
})();
