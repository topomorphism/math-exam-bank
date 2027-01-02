/* 操作的加強層：接在原本的程式外面，不改它們。拿掉 index.html 裡的 ui.css 和 ui.js，就回到原本的樣子。
   1 圖示與外觀　2 存檔與兩個分頁　3 主選單　4 返回鍵　5 選題首頁　6 答案卡　7 一題一題　8 焦點與鍵盤　9 投影　10 接上原本的程式
   用到的全域：core.js 的 h、$、Q、store、skey、full、blank…；student.js 的 ST、STABS、rec、studentView、nCond、clearCond；present.js 的 present */
(()=>{
'use strict';
const root=document.documentElement,main=$('main'),seen=e=>e.getClientRects().length>0;
if(!root.classList.contains('ui')||!getComputedStyle(root).getPropertyValue('--fill'))return; // ui.css 沒載入：不接上去，維持原本的樣子
// 原本的程式改了名稱、認不得時，也維持原本的樣子
try{if(![studentView,rec,nCond,clearCond,spool,present,h].every(f=>typeof f==='function')||!STABS[ST.tab]||!ST.r||!ST.p||!ST.o)return}catch{return}
// 其他地方對不上而出錯時，只少掉那一項加強，原本的功能照常
const safe=f=>{try{return f()}catch(e){console.error(e)}};
// iOS 16.3 以前讀不懂 stuck.js 的寫法，整個檔案不會執行：補上空的，答錯時才不會卡住，備份也能還原
if(typeof stuck!=='function'){window.WHY={a:1,b:1,c:1,d:1,e:1};window.stuck=()=>h('div',{hidden:true});window.whyView=()=>null}

/* ── 1 圖示與外觀 ── */
const ICON={
 pencil:'<path d="M21.2 6.8a1 1 0 0 0-4-4L3.8 16.2a2 2 0 0 0-.5.8L2 21.4a.5.5 0 0 0 .6.6l4.4-1.3a2 2 0 0 0 .8-.5zM15 5l4 4"/>',
 book:'<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20M9.5 7l5 5M14.5 7l-5 5"/>',
 trend:'<path d="M22 7l-8.5 8.5-5-5L2 17M16 7h6v6"/>',
 bars:'<path d="M3 3v16a2 2 0 0 0 2 2h16M8 7h5M8 12h10M8 17h3"/>',
 card:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 8h3M7 12h3M7 16h3M14 8h3M14 12h3M14 16h3"/>',
 x:'<path d="M18 6L6 18M6 6l12 12"/>'};
const ic=n=>{const t=document.createElement('template');t.innerHTML=`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;return t.content.firstChild};
const sided=matchMedia('(min-width:1060px)'); // 寬到可以在考卷旁邊放答案卡
// 換色時先關掉每個元件自己的漸變，整個畫面一次換好
const relook=v=>{root.classList.add('flip');LOOK.set(v);root.offsetWidth;root.classList.remove('flip')};
{const box=$('look'),sync=()=>{for(const i of box.querySelectorAll('input')){i.checked=i.value===LOOK.mode;i.parentNode.classList.toggle('on',i.checked)}};
 box.addEventListener('change',e=>relook(e.target.value));
 const meta=()=>{document.querySelector('meta[name=theme-color]').content=getComputedStyle(document.querySelector('.top')).backgroundColor};addEventListener('look',()=>{sync();meta()});sync();meta()}
addEventListener('beforeprint',()=>{LOOK.print=true;LOOK.apply()});
addEventListener('afterprint',()=>{LOOK.print=false;LOOK.apply()});
// 可以按一下去做別的事的通知
function tell(t,fn,label){const box=$('toast');clearTimeout(toastT);box.replaceChildren(h('div',{cls:'toast'},h('span',null,t),h('button',{type:'button',on:{click:()=>{box.replaceChildren();fn()}}},label)));toastT=setTimeout(()=>box.replaceChildren(),7000)}

/* ── 2 存檔與兩個分頁 ──
   瀏覽器不讓網站存資料（無痕、空間滿了）時先放在記憶體，關掉分頁前都還在。
   同一個網站開了兩個分頁（例如又點了一次連結）：回到這一頁時先讀進另一頁存的紀錄，才不會用舊的整份蓋掉。
   kept：這一頁最後讀進來或存下的樣子，和現在的不同就是另一頁存過 */
const mem=new Map(),kept={},raw=k=>{try{return localStorage.getItem(skey(k))}catch{return null}},get0=store.get,set0=store.set;
store.get=k=>{const K=skey(k);if(mem.has(K))return JSON.parse(mem.get(K));if(k==='rec'&&!ST.rec||k==='read'&&ST.r.v!==2)kept[K]=raw(k);return get0(k)};
store.set=(k,v)=>{if(k==='rec')safe(()=>swapped(v));if(k==='rec'||k==='read')safe(()=>merge(k,v));const K=skey(k),s=v==null?null:JSON.stringify(v);mem.delete(K);set0(k,v);const now=raw(k);if(now!==s)mem.set(K,s);kept[K]=now};
// 存檔時另一頁剛好也存過（例如打完筆記馬上換到另一頁作答）：只把這一頁改過的部分併進去，不整份蓋掉。
// 直接改 v 裡面的內容，畫面上的按鈕拿著的還是同一份
function merge(k,v){const K=skey(k),now=raw(k);if(!v||!now||now===kept[K])return;const B=JSON.parse(kept[K]||'{}'),T=JSON.parse(now),J=JSON.stringify;
 for(const i in v){const a=v[i],b=B[i]||{},t=T[i];if(!a||typeof a!=='object'||!t||typeof t!=='object')continue;
  if(Array.isArray(a)){const id=i==='exams'?x=>x.t:J,had=new Set(Array.isArray(b)?b.map(J):[]),mine=a.filter(x=>!had.has(J(x))),M=new Map([...t,...mine].map(x=>[id(x),x]));a.splice(0,a.length,...M.values())}
  else{const o={...t};for(const x of new Set([...Object.keys(a),...Object.keys(b)]))if(J(a[x])!==J(b[x]))a[x]===undefined?delete o[x]:o[x]=a[x];for(const x in a)delete a[x];Object.assign(a,o)}}}
// 「清除全部紀錄」會換成一份新的空紀錄：沒寫完的考卷和練習也不再提醒；按「復原」就一起回來
let book=null,gone=null;
function swapped(v){const L=['last','run'];if(book&&v!==book){if(gone?.[0]===v)L.forEach((k,i)=>store.set(k,gone[1][i]));else if(Object.values(v).every(x=>!Object.keys(x||{}).length)){gone=[book,L.map(k=>store.get(k))];for(const k of L)store.set(k,null)}}book=v}
// 只換內容、不換物件，畫面上的按鈕拿著的還是同一份
function pull(){const o=ST.rec,r=ST.r,A=skey('rec'),B=skey('read');let n=0;
 if(o&&raw('rec')!==kept[A]){ST.rec=null;const x=rec();for(const k in o)delete o[k];ST.rec=Object.assign(o,x);n=1}
 if(r.v===2&&raw('read')!==kept[B]){const x=store.get('read')||{};kept[B]=raw('read');r.a=x.a||{};r.g=x.v===2?x.g||{}:{};n=1}
 return n}
const typing=()=>document.activeElement?.matches('textarea,input:not([type=radio])');
const back=()=>{if(document.hidden||!S.loaded||!pull()||ST.p.run||typing()||document.querySelector('.pj,dialog[open]'))return;const y=scrollY;studentView();scrollTo(0,y)}; // 正在做的事不打斷，紀錄已經讀進來了
document.addEventListener('visibilitychange',back);for(const n of['focus','pageshow'])addEventListener(n,back);

/* ── 3 主選單：手機在底部、平板和電腦在左邊；作答時手機收起來 ── */
const TABI={practice:'pencil',wrong:'book',prog:'trend',freq:'bars'};
function navSync(){const n=$('nav'),T=Object.entries(STABS).filter(([k])=>Z==='exam'||k!=='freq');
 if(n.childElementCount!==T.length)n.replaceChildren(...T.map(([k,t])=>h('a',{href:'#'+k,on:{click:e=>{if(e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();openTab(k)}}},ic(TABI[k]||'book'),h('span',null,t))));
 for(const a of n.children)a.hash==='#'+ST.tab?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current');root.classList.add('hasnav')} // 有了主選單，才收起原本的分頁
// 切換分頁；已經在這一頁就回到它的開頭
function openTab(k){shut();if(ST.p.run)leaveRun();ST.tab=k;studentView();scrollTo(0,0)}

/* ── 4 返回鍵：分頁用網址的 #；列出的題目、闖關、作答、答案卡、投影各佔一格歷史紀錄。
   按返回會先關掉最上面那一層，不會直接離開網站。
   瀏覽器的返回鍵會跳過「沒有人操作時網頁自己加的」紀錄，所以每一格都在使用者按下去的當時加，返回時不補 ── */
const isTab=t=>STABS.hasOwnProperty(t),hash=()=>location.hash.slice(1)||'practice';
const some=()=>{const r=ST.r;return!!(r.src?.length||r.unit.length||nCond())};
const closePj=()=>document.querySelector('.pj .pj-exit')?.click();
function pageLayers(){const r=ST.r;if(ST.tab==='freq')return[ST.pick&&(()=>{ST.pick=null;studentView()})];if(ST.tab!=='practice')return[];
 return[some()&&(()=>{clearCond();r.src=[];r.n=20;r.fresh=null;ST.o['r-src']=ST.o['r-unit']=false;studentView();scrollTo(0,startY)}),r.way==='lv'&&(()=>{r.way='list';studentView();scrollTo(0,0)})]}
const NAV={t:0,w:0,skip:0,
 layers:()=>[...pageLayers(),ST.p.run?leaveRun:0,document.querySelector('.pj')?closePj:0,sheet?.open?shut:0].filter(Boolean),
 sync(){clearTimeout(NAV.t);NAV.t=setTimeout(NAV.now)},
 // 退回歷史紀錄是非同步的：上一次還沒退完之前不再退第二次，否則連續操作時會多退一格、離開網站
 now(){if(NAV.skip||!S.loaded)return;try{const at=hash(),want=NAV.layers().length;
  if(at!==ST.tab)history[isTab(at)?'pushState':'replaceState']({d:0},'','#'+ST.tab);
  const have=history.state?.d||0;
  if(want>have)for(let i=have+1;i<=want;i++)history.pushState({d:i},'');
  else if(want<have){NAV.skip=1;NAV.w=setTimeout(()=>{NAV.skip=0;NAV.sync()},1500);history.go(want-have)}}catch{NAV.skip=0}}};
history.scrollRestoration='manual';
addEventListener('popstate',e=>{if(NAV.skip){NAV.skip=0;clearTimeout(NAV.w);return NAV.sync()}if(!S.loaded)return;
 // 回到另一個分頁：那一頁原本列出的題目還在，不用關
 const t=hash();if(isTab(t)&&t!==ST.tab){closePj();openTab(t)}
 for(let L;(L=NAV.layers()).length>(e.state?.d||0);){const n=L.length;L[n-1]();if(NAV.layers().length>=n)break}
 NAV.sync()});

/* ── 5 選題首頁：試卷和單元直接打開，選一份就進去；寫到一半的考卷、練習可以接著做 ── */
let startY=0,wasStart=false,layout='start'; // layout：首頁（start）或列題目（list）的排法；選單開著時不換，選單才不會在手指或滑鼠下面跑掉
const noPick=()=>ST.tab==='practice'&&!ST.p.run&&ST.r.way!=='lv'&&!ST.r.src?.length&&!ST.r.unit.length; // 試卷、單元都還沒選
const isStart=()=>noPick()&&!nCond(),picking=()=>noPick()&&!!(ST.o['r-src']||ST.o['r-unit']); // picking：選單開著，還在選題型、難度
function beforeView(){const now=isStart(),r=ST.r,b=main.querySelector('.omr .obox');boxAt=b&&LST?[LST.L,b.scrollTop]:[];
 if(now&&!wasStart&&!picking()){ST.o['r-src']=true;ST.o['r-unit']=sided.matches;layout='start'}
 else if(ST.tab==='practice'&&!ST.p.run&&r.way!=='lv'&&!now&&!picking())layout='list';
 // 選了試卷或單元就收起選單；只改題型、難度時留著，可以繼續選單元
 if(wasStart&&ST.tab==='practice'&&!ST.p.run&&(r.src?.length||r.unit.length)){startY=scrollY;ST.o['r-src']=ST.o['r-unit']=false;requestAnimationFrame(()=>scrollTo(0,0))}
 wasStart=now||picking()}
const LISTK=['src','unit','types','diffs'];
// 寫到一半、還沒評分的考卷，最近的在前面，最多三份（作答本來就都存著，這裡只記篩選和位置）。
// id：剛作答的那一題；只是翻看時不新增；超過 100 題的清單不記
const halves=()=>{const A=store.get('last');return Array.isArray(A)?A.filter(f=>f&&f.w&&Q.has(f.q)&&LISTK.every(k=>Array.isArray(f[k]))):[]},keyOf=f=>JSON.stringify(LISTK.map(k=>[...f[k]].sort())); // 點選的順序不同也算同一份
const saveHalves=A=>store.set('last',A.length?A.slice(0,3):null);
function keepLast(id){const{L,title}=LST,r=ST.r,A=halves(),old=A.find(f=>keyOf(f)===keyOf(r));if(!id&&!A.length||L.length>100)return;
 const X=L.filter(q=>q.type!=='essay'),w=X.filter(q=>!r.g[q.id]&&!blank(q,r.a[q.id])),rest=A.filter(f=>f!==old&&(w.some(q=>q.id===f.q)||!L.some(q=>q.id===f.q)));
 if(!w.length||!id&&!old){if(rest.length<A.length)saveHalves(rest);return}
 const f={...Object.fromEntries(LISTK.map(k=>[k,[...r[k]]])),only:r.only,t:r.src.length||!r.unit.length?title+(r.unit.length?`（${r.unit.join('、')}）`:''):r.unit.join('、'),w:w.length,n:X.length,q:[id,old?.q].find(x=>w.some(q=>q.id===x))||w[w.length-1].id};
 saveHalves(id?[f,...rest]:A.map(x=>x===old?f:x))}
function startCards(){const box=main.querySelector('.runner.col');if(!box)return;const f=halves().find(f=>spool().some(q=>q.id===f.q)),R=oldRun(), // 只看 108 課綱時，舊考卷先不提

 note=(b,t,go,yes,no)=>h('div',{cls:'note row more'},h('span',null,h('b',null,b),t),h('span',{cls:'two'},btn(yes,go,'pri'),btn('不用了',no)));
 const C=[f&&note(`「${f.t}」寫到一半。`,`已作答 ${f.w} / ${f.n} 題，還沒評分。`,()=>{const r=ST.r;for(const k of LISTK)r[k]=[...f[k]];Object.assign(r,{only:!!f.only,way:'list',n:20,fresh:null});wasStart=false;ST.o['r-src']=ST.o['r-unit']=false;studentView();toQ(f.q)},'繼續寫',()=>{saveHalves(halves().filter(x=>keyOf(x)!==keyOf(f)));studentView()}),
  R&&note('上次的練習還沒做完。',R.mode==='lv'?`${R.title}，難度 ${lvState(R.unit)[0].l}。`:`${R.title}，做到第 ${R.i+1} / ${R.ids.length} 題。`,()=>{hush();goRun(R)},'接著做',()=>{store.set('run',null);studentView()})].filter(Boolean);
 box.prepend(...C)}
const hush=()=>{clearTimeout(toastT);$('toast').replaceChildren()};
// 到某一題：還沒列出來的先列出來，只列到那一題為止
const upTo=id=>{if($('r-'+id)||!LST)return;const i=LST.L.findIndex(q=>q.id===id);if(i>=0){ST.r.n=Math.ceil((i+1)/20)*20;studentView()}};
function toQ(id){upTo(id);const e=$('r-'+id);if(!e)return;e.scrollIntoView({block:'start'});e.tabIndex=-1;e.focus({preventScroll:true});here(id,1)}

/* ── 6 答案卡：每題一列，格子可以直接劃記，和題目同步；評分後變成批改過的卡。
   寬螢幕固定在考卷右邊，其他放在底部拉出來的面板 ── */
let LST=null,rows=null,sheet=null,hop=false; // LST：現在列出的題目 {L,title}；hop：關掉面板是為了跳到某一題
// 目前列出哪些題目：原本的程式只在按「投影作答」時才會交出來，所以代按一次、把題目接住
function listed(){const b=main.querySelector('.rtool .pjb');if(!b)return null;const real=window.present;let got=null;window.present=(ids,_,title)=>{got={L:ids.map(i=>Q.get(i)).filter(Boolean),title}};try{b.click()}finally{window.present=real}return got}
function omr(L){rows=new Map();const many=new Set(L.map(srcName)).size>1,box=h('div',{cls:'obox'});let ty='',sr='';
 for(const q of L){const s=srcName(q);if(many&&s!==sr){box.append(h('p',{cls:'os'},s));sr=s;ty=''}if(q.type!==ty){box.append(h('p',{cls:'ot'},TYPES[q.type]));ty=q.type}
  const r=h('div',{cls:'or t-'+q.type});rows.set(q.id,()=>row(r,q));row(r,q);box.append(r)}
 return box}
// 內容和上次一樣就不重畫；按格子只改那幾格，焦點才不會掉
function row(r,q){const a=ST.r.a?.[q.id],key=JSON.stringify([a,ST.r.g?.[q.id]]);if(r.dataset.v===key)return;const cells=!ST.r.g?.[q.id]&&r.querySelectorAll('button.oc');r.dataset.v=key;
 if(cells?.length){const B=new Set((a||[]).map(Number));cells.forEach((c,i)=>{const on=B.has(i+1);c.classList.toggle('on',on);c.setAttribute('aria-pressed',String(on))});r.firstChild.setAttribute('aria-label',`第 ${q.no||'·'} 題，${blank(q,a)?'還沒作答':'已作答'}`);return}
 const G=!!ST.r.g?.[q.id],es=q.type==='essay',no=q.no||'·',done=!es&&!blank(q,a),
  say=G?es?a==null?'，待給分':`，${num(+a)} 分`:full(q,a)?'，答對':done?'，沒有全對':'，沒作答':es?'':done?'，已作答':'，還沒作答',
  go=()=>{hop=true;shut();toQ(q.id)},to=(cls,...k)=>h('button',{type:'button',cls:'f'+cls,tabindex:-1,'aria-label':`到第 ${no} 題`,on:{click:go}},k);let c;
 if(es)c=to('',G?a==null?'待給分':`${num(+a)} / ${num(+q.points)} 分`:'寫在紙上');
 else if(q.type==='fill')c=to(G?full(q,a)?' ok':' no':'',q.answer.map((_,k)=>h('span',null,a?.[k]==='-'?'−':a?.[k]||'')));
 else{const A=new Set(q.answer.map(Number)),B=new Set((a||[]).map(Number));c=h('div',null,q.options.map((_,k)=>{const n=k+1,on=B.has(n);
   return G?h('span',{cls:'oc'+(A.has(n)?on?' ok':' miss':on?' no':''),'aria-hidden':'true'},n):h('button',{type:'button',cls:'oc'+(on?' on':''),tabindex:-1,'aria-pressed':String(on),'aria-label':`第 ${no} 題選 ${n}`,on:{click:()=>mark(q,n)}},n)}))}
 r.replaceChildren(h('button',{type:'button',cls:'n','data-k':'or:'+q.id,'aria-label':`第 ${no} 題${say}`,on:{click:go}},no),c)}
// 在答案卡上劃記：代按題目上的那個選項，計分和存檔都走原本的程式。按的時候不要捲到那一題
function mark(q,n){const y=scrollY;if(!$('r-'+q.id)){upTo(q.id);scrollTo(0,y)}
 $('r-'+q.id)?.querySelector('.peek button[aria-pressed=true]')?.click(); // 答案開著時不能作答：先收起來
 const b=$('r-'+q.id)?.querySelectorAll('button.opt')[n-1];if(!b)return;const f=HTMLElement.prototype.focus;HTMLElement.prototype.focus=function(){f.call(this,{preventScroll:true})};
 try{b.click()}finally{HTMLElement.prototype.focus=f}paintRow(q.id);keepLast(q.id);[...document.querySelectorAll(`[data-k="or:${q.id}"]`)].find(seen)?.parentElement.querySelectorAll('.oc')[n-1]?.focus({preventScroll:true})}
function paintRow(id){if(id)rows?.get(id)?.();else rows?.forEach(f=>f())}
// boxAt：答案卡捲到哪裡，同一份重畫後放回去
let boxAt=[];
function cardView(){const held=sheet?.hasAttribute('open')?rows:null;LST=null;rows=null;if(ST.tab!=='practice'||ST.p.run||ST.r.way==='lv')return;const X=listed();if(!X)return;LST=X;rows=held;keepLast();for(const e of main.querySelectorAll('.runner>div>.sheet.jump'))e.parentNode.classList.add('jumps');
 const bar=main.querySelector('.gbar');if(!bar||X.L.length>100)return;cardChip();
 if(sided.matches&&root.dataset.view==='list'){const a=h('aside',{cls:'omr','aria-label':'答案卡'},h('h2',null,'答案卡'),omr(X.L),bar,h('p',{cls:'sub oh'},'在題目或這裡作答都可以，寫完一起評分。'));main.querySelector('.runner.col').after(a);a.parentNode.classList.add('two');const[L,y]=boxAt;if(y&&L.length===X.L.length&&L[0]===X.L[0])a.querySelector('.obox').scrollTop=y;follow(y)}
 barSync(bar)}
// 寬螢幕：捲到哪一題，答案卡就標出那一題、捲到看得見的地方；在卡片上劃記時不動。
// 看畫面上方三成的那一題；正在作答或剛跳過去的那一題還在畫面上，就以它為準（最後一題捲不到上面）
let eye=null;
function follow(stay){eye?.disconnect();if(!window.IntersectionObserver)return;eye=new IntersectionObserver(E=>{const e=E.find(e=>e.isIntersecting),f=document.activeElement?.closest?.('article.read'),y=f?.getBoundingClientRect().top;if(e)here((y>=0&&y<innerHeight*.8?f:e.target).id.slice(2),stay);stay=0},{rootMargin:'-30% 0px -65% 0px'});for(const a of main.querySelectorAll('article.read[id]'))eye.observe(a)}
function here(id,stay){const box=main.querySelector('.omr .obox'),r=box?.querySelector(`[data-k="or:${id}"]`)?.parentNode;if(!r)return;box.querySelector('.cur')?.classList.remove('cur');r.classList.add('cur');if(stay||box.matches(':hover'))return; // 滑鼠還在卡片上時不捲，連點兩格才不會點到別題
 const a=r.getBoundingClientRect(),b=box.getBoundingClientRect();if(a.top<b.top+4)box.scrollTop-=b.top+40-a.top;else if(a.bottom>b.bottom-4)box.scrollTop+=a.bottom-b.bottom+40}
// 手機、平板直放：上面那排工具也放一個，還沒作答時（底部那一列還沒出現）就找得到
const cardChip=()=>{const T=main.querySelector('.rtool');if(T&&!T.querySelector('.cc'))T.append(h('button',{type:'button',cls:'chip cc','aria-haspopup':'dialog',on:{click:openCard}},'答案卡'));T?.classList.add('four')};
// 底部那一列：加一個打開答案卡的按鈕（原本的程式每次作答都會重畫這一列）
function barSync(bar=main.querySelector('.gbar')){bar?.classList.toggle('ask',/確定/.test(bar.querySelector('.pri')?.textContent));if(!bar||bar.hidden||sided.matches||!LST||LST.L.length>100||bar.querySelector('.ocb'))return;
 bar.prepend(h('button',{type:'button',cls:'btn ocb','aria-haspopup':'dialog',on:{click:openCard}},ic('card'),'答案卡'))}
function openCard(){if(!sheet){sheet=h('dialog',{cls:'bsheet','aria-label':'答案卡',on:{close:()=>{root.classList.remove('lock');if(!main.querySelector('.omr'))rows=null;NAV.sync();if(!hop)(main.querySelector('.ocb')||main.querySelector('.cc'))?.focus({preventScroll:true});hop=false},click:e=>{if(e.target===sheet){const r=sheet.getBoundingClientRect();if(e.clientY<r.top||e.clientX<r.left||e.clientX>r.right)shut()}}}});document.body.append(sheet)}
 sheet.replaceChildren(h('header',null,h('h2',null,'答案卡'),h('button',{type:'button',cls:'xb','aria-label':'關閉',on:{click:shut}},ic('x'))),omr(LST.L));sheet.showModal?sheet.showModal():sheet.setAttribute('open','');root.classList.add('lock');NAV.sync()}
function shut(){if(!sheet?.hasAttribute('open'))return;if(sheet.close)return sheet.close();sheet.removeAttribute('open');root.classList.remove('lock')}
// 寬度跨過分界（平板轉向、列印）：只搬答案卡和評分列，不重畫題目，打開的詳解和筆記都還在
sided.addEventListener('change',()=>{shut();if(!LST)return;const a=main.querySelector('.omr'),b=main.querySelector('.gbar');if(a){if(b)main.querySelector('.runner.col>.key')?.before(b);a.parentNode.classList.remove('two');a.remove()}b?.querySelector('.ocb')?.remove();cardView()});

/* ── 7 一題一題：進度、離開後可以接著做 ── */
// slot：存起來的就是這一份。只有一題的、闖關的，不會蓋掉另一份還沒做完的練習
let slot=null,lastRun=null,runS=null;
const small=R=>R.mode==='lv'||R.ids.length<2;
const live=R=>R&&!R.end&&R.i<R.ids.length-(R.done[R.ids[R.i]]?1:0); // 還有沒送出的題目
const oldRun=()=>{const R=store.get('run');return R&&Array.isArray(R.ids)&&R.done&&R.a&&R.ids.some(i=>Q.has(i))&&live(R)?R:null};
function goRun(R){R.on='';if(R.mode==='lv')ST.r.way='lv';ST.p.run=R;studentView();scrollTo(0,0)}
function keepRun(){const R=ST.p.run;if(R&&R!==lastRun){const o=small(R)&&oldRun();slot=o&&!small(o)?null:R;runS=null}
 if(slot&&(R||lastRun)){const s=R===slot&&live(R)?JSON.stringify(R):'';if(s!==runS){runS=s;store.set('run',s?R:null)}}
 if(!R)slot=null;lastRun=R}
function leaveRun(){const R=ST.p.run;ST.p.run=slot=lastRun=null;studentView();scrollTo(0,0);if(live(R))tell('已離開練習，做過的題目都有紀錄',()=>goRun(R),'回到練習')}
function runView(){const R=ST.p.run,bar=main.querySelector('.runbar'),X=main.querySelector('.runner');X?.classList.toggle('rv',!!X.querySelector('.q>.sol'));if(!bar||R.mode==='lv')return;const N=R.ids.length;if(N<2)return;
 bar.append(h('div',{cls:'steps','aria-hidden':'true'},N<=40?R.ids.map((id,k)=>h('i',{cls:R.done[id]||(k===R.i?'cur':'')})):[h('i',{cls:'cur',style:`flex:${R.i+1}`}),h('i',{style:`flex:${N-R.i-1}`})]))}

/* ── 8 焦點與鍵盤 ── */
// 原本每按一下就重畫整頁，焦點會掉回最上面：重畫後放回同一個控制項；換到新的一題時移到題號
const nameOf=e=>e.dataset.k||e.id||(e.getAttribute('aria-label')||e.textContent||'').trim();
function focusMemo(){const a=document.activeElement;if(!a||a===main||!main.contains(a))return null;const n=nameOf(a),t=a.tagName;return{n,t,f:a.matches('.favb')?[...main.querySelectorAll('.favb')].indexOf(a):-1,i:[...main.querySelectorAll(t)].filter(e=>nameOf(e)===n).indexOf(a),q:ST.p.run?.ids[ST.p.run.i]}}
function focusBack(m){if(!m||main.contains(document.activeElement)&&document.activeElement!==main)return;const R=ST.p.run;
 if(R&&R.ids[R.i]===m.q||!R){const L=[...main.querySelectorAll(m.t)].filter(e=>nameOf(e)===m.n&&!e.disabled),e=L[m.i]||L[0]||main.querySelectorAll('.favb')[m.f];if(e){if(e.tabIndex<0)e.tabIndex=-1;return e.focus({preventScroll:true})}}
 const t=main.querySelector(R?'.runbar>b,.runner h2':/評分|確定/.test(m.n)&&main.querySelector('#r-sum>*')?'#r-sum>*':'h2,.wayrow button');if(t){if(!t.matches('button'))t.tabIndex=-1;t.focus({preventScroll:true})}}
// 按了會換掉自己的按鈕（收藏、選填的格子）：焦點放回同一個
document.addEventListener('click',()=>{const a=document.activeElement,m=focusMemo();if(m)setTimeout(()=>{if(!a.isConnected&&document.activeElement===document.body)focusBack(m)})},true);
// 一題一題時：數字選答案（選填是填格子）、Enter 是主要按鈕、H 提示。打字、面板、投影時不作用。
// 用 Tab 移到別的按鈕上時，Enter 照原本的意思；停在已經選好的選項上，Enter 是送出
let byTab=false;addEventListener('pointerdown',()=>{byTab=false},true);
addEventListener('keydown',e=>{if(e.key==='Tab'){byTab=true;return}
 if(!ST.p.run||e.ctrlKey||e.metaKey||e.altKey||e.isComposing||e.repeat||typing()||document.querySelector('.pj,dialog[open]'))return;
 const press=b=>{if(b&&!b.disabled){e.preventDefault();b.click()}},k=e.key;if(/^[0-9]$/.test(k))byTab=false; // 用數字鍵作答：接著按 Enter 就是送出
 const pad=t=>[...main.querySelectorAll('.runner .pad button')].find(b=>b.textContent===t),C=[...main.querySelectorAll('.runner .cell')];
 if(C.length&&/^[0-9-]$/.test(k))press(pad(k==='-'?'−':k));
 // 打完一格會自動跳到下一格：下一格還是空的，就退回前一格再清
 else if(C.length&&k==='Backspace'){const i=C.findIndex(c=>c.matches('.cur'));if(i>0&&!C[i].lastChild.textContent.trim())C[i-1].click();press(pad('清除'))}
 else if(/^[1-9]$/.test(k)){const O=main.querySelectorAll('.runner button.opt');if(O.length)press(O[k-1])}
 else if(k==='Enter'){if(byTab&&e.target.closest?.('button,a,summary,select')&&!e.target.closest('.opt[aria-checked=true]'))return;const A=main.querySelector('.runner>.acts');if(!A?.querySelector('.b'))press(A?.querySelector('.pri'))} // 非選自己給分時，不幫忙按「全對」
 else if(k==='h'||k==='H')press(main.querySelector('.runner>.acts .hb'))});
const keyHint=()=>{const A=main.querySelector('.runner>.acts');if(!A||!ST.p.run)return;const o=main.querySelectorAll('.runner button.opt').length,p=!A.querySelector('.b')&&A.querySelector('.pri');
 A.after(h('p',{cls:'sub keyh'},o?[h('kbd',null,'1'),'–',h('kbd',null,String(Math.min(9,o))),' 選答案　']:main.querySelector('.runner .pad')&&[h('kbd',null,'0'),'–',h('kbd',null,'9'),' 填數字　'],p&&[h('kbd',null,'Enter'),' '+p.textContent.trim()+'　'],A.querySelector('.hb:not([hidden])')&&[h('kbd',null,'H'),' 提示']))};

/* ── 9 投影：多一個深色／淺色；手寫換螢幕時對齊原來的字；詳解不壓在寫過的字上 ── */
// 畫圖工具還沒載入時投影會晚一點才出現，所以看畫面上有沒有，不看有沒有呼叫
function pjLook(pj){const b=h('button',{type:'button',cls:'pj-btn lk',on:{click:()=>relook(LOOK.dark?'light':'dark')}}),say=()=>{b.textContent=LOOK.dark?'淺色':'深色';b.title='切換成'+b.textContent;b.setAttribute('aria-label',b.title)},
  // 寬螢幕放在最右邊的空位，原本的工具列位置不變；窄螢幕沒有空位，接在工具列最後面
  put=()=>{const side=pj.querySelector('.pj-side');if(side&&getComputedStyle(side).display!=='none')return side.append(b);const g=pj.querySelector('.pj-mid .pj-g:last-child');g?.insertBefore(b,g.querySelector('.pj-clock'))};
 put();say();addEventListener('look',say);addEventListener('resize',put);return()=>{removeEventListener('look',say);removeEventListener('resize',put)}}
// asked：按了「投影作答」、畫圖工具還在下載。下載完之前已經退回首頁或換了分頁，就不要再跳出來
let asked=false,pjOn=null,pjOff,pjMo=null,pjT;new MutationObserver(()=>{const pj=document.querySelector('.pj');if(pj===pjOn)return;if(pj&&asked){asked=false;if(!LST)return closePj()}pjOn=pj;pjOff?.();pjOff=pj?pjLook(pj):null;NAV.sync();
 // 題目重畫之後照當時的換行；長算式會晚一格才縮小，所以再看一次
 pjMo?.disconnect();pjMo=null;if(pj){pjMo=new MutationObserver(()=>{pjWrap();clearTimeout(pjT);pjT=setTimeout(pjWrap,80)});pjMo.observe(pj.querySelector('.pj-content'),{childList:true,subtree:true});pjWrap()}}).observe(document.body,{childList:true});
/* 手寫：筆跡跟著題目的每一塊走，但螢幕寬度和字級的比例一變，換行的位置就不同，字會跑掉。
   所以寫過字的題目記下當時的版面，換到別的螢幕時把同一個版面等比例放大縮小（樣式在 ui.css 的 .frz）。
   w 投影的寬、u 畫圖工具的單位、d 畫圖選單停在旁邊時題目縮小幾倍、f 字級、c 題目寬、l t 左與上的留白、two 圖在右邊、ne 選項高度不一、
   pc 字級按鈕上的字、g 每張圖的寬、b 每一塊在第幾個字換行 */
const pjEl=()=>document.querySelector('.pj'),INK=()=>window.DRAW?._.INK,half=el=>!!el.querySelector('#tv.hb'),
 pjW=()=>document.querySelector('#tv')?.clientWidth||innerWidth,unit=()=>Math.max(20,pjW()/48),dock=el=>+el.style.getPropertyValue('--pjz')||1,wraps=()=>{const W=store.get('pj.wrap');return W&&typeof W==='object'?W:{}};
function pjFix(id){const el=pjEl(),L=wraps()[id];if(!el)return;const z=L?unit()/L.u:0,on=!!L&&L.w*z<pjW()+2; // 視窗比當時窄很多、放不下時，照原本的方式排
 for(const[c,v]of[['frz',on],['fz2',on&&L.two],['fzn',on&&L.ne],['fzw',on&&L.w>=900]])el.classList.toggle(c,!!v);
 if(on)for(const[k,v]of Object.entries({z,d:L.d||1,f:L.f,c:L.c,l:L.l,t:L.t}))el.style.setProperty('--w'+k,v)}
// leave：要換題或離開了，沒有筆跡就忘掉這一題的版面
function pjKeep(leave){const el=pjEl(),I=INK(),q=el?.querySelector('.pj-q');if(!q||!I?.loaded||half(el))return;const M=wraps(),L=M[I.id];
 if(!I.d.q?.length){if(L&&leave===1){delete M[I.id];store.set('pj.wrap',M)}return}
 if(L?.u)return pjMark(el,I);const k=dock(el),px=v=>Math.round(parseFloat(v)/k*100)/100,s=getComputedStyle(el.querySelector('.pj-stage')),m=el.querySelector('.pj-main');
 M[I.id]={w:pjW(),u:unit(),d:k,f:px(getComputedStyle(q).fontSize),c:px(q.getBoundingClientRect().width),l:px(s.paddingLeft),t:parseFloat(s.paddingTop),two:getComputedStyle(m).gridTemplateColumns.split(' ').length>1,ne:el.classList.contains('pj-ne'),pc:el.querySelector('.pj-pc')?.textContent,g:{},b:{},s:L?.s};
 store.set('pj.wrap',M);pjFix(I.id);pjMark(el,I);pjWrap()}
// 一塊文字裡的每個字；公式裡不能斷開的一小段（.base）算一個字
function*atoms(e){const w=document.createTreeWalker(e,5,n=>n.nodeType===3?1:n.matches('.base')?1:n.matches('.bub,.katex-mathml')?2:3);
 for(let n;n=w.nextNode();){if(n.nodeType===1)yield[n,-1];else if(!n.parentElement.closest('.katex'))for(let k=0;k<n.length;k++)yield[n,k]}}
// 在第幾個字換行
function breaks(e){const r=document.createRange();let i=0,was=-1e9,s='';for(const[n,k]of atoms(e)){if(k>=0){r.setStart(n,k);r.setEnd(n,k+1)}const x=(k<0?n:r).getBoundingClientRect().x;if(x<was)s+=i+' ';was=x;i++}return s}
// 等比例縮放後，剛好在行尾的字可能差不到 1px 就換了行：那一塊先放寬一點點，再直接在當時換行的字前面換行；結果不對就復原
function rebreak(e,b){const t=e.matches('.opt')?e.querySelector(':scope>span:not(.bub)'):e,had=[];t.style.marginRight='-3px';
 for(const i of b.split(' '))if(i&&!breaks(e).split(' ').includes(i)){const[n,k]=[...atoms(e)][i]||[];if(!n)break;const br=h('br');(k>0?n.splitText(k):n).before(br);had.push(br)}
 if(breaks(e)!==b){had.forEach(x=>x.remove());t.style.marginRight=''}}
/* 詳解、提示、答案從寫過的字下面開始，不壓在上面。打開之後才寫在它下面的不算，否則每寫一筆它就往下跳。
   提示（hint）、對錯（vd）、參考答案（ans）、詳解和兩種解法（sol）各算各的：s 記每一塊打開時寫在它下面的筆畫，寫一筆就存一次 */
const top=e=>e.getBoundingClientRect().top,offTop=e=>top(e)-top(DRAW._.H.content);
const boxes=el=>[...el.querySelectorAll('.pj-b2>:is(.pj-vd,.pj-box),.pj-main~:not(.pj-gap)')].map(e=>[e.matches('.pj-main~*')?'sol':e.dataset.a||'vd',e]);
// 筆畫沒有編號：用種類、離它跟著的那一塊多遠和形狀認
const sig=o=>{const a=o.ah||[],s=[o.k,a[0],a[5]-a[3],a[6]-a[4],(o.p||[]).map((v,i,p)=>Math.round(v-p[i%2]))].join();let n=0;for(let i=0;i<s.length;i++)n=n*31+s.charCodeAt(i)|0;return n};
// 每一筆 [認它用的號碼, 最低的地方離題目最上面多遠]。寫在題目上的跟著題目，寫在空白處的跟著頁面捲動：都換算成沒有捲動時的位置。寫在詳解、提示的字上的會跟著它們走，不算
function strokes(I){const{H,VU,iBox,reflow}=DRAW._;reflow(1);const c=H.cv.getBoundingClientRect(),z=c.width/VU(),pin=top(H.stage)+parseFloat(getComputedStyle(H.stage).paddingTop)-top(H.content);
 return(I.d.q||[]).filter(o=>!/^(line|ray|mz)$/.test(o.k)&&!/^(s\d|c[lr]\d|solfig|hint|ans)/.test(o.ah?.[0]||'')).map(o=>[sig(o),iBox(o)[3]*z+c.y-top(H.content)-(o.ah?.[0]?0:pin)])}
let clear={}; // 現在開著的每一塊，打開時讓開了哪幾筆
function pjGap(el,I){if(!I.loaded)return;const T=boxes(el),now=clear;clear={};if(half(el))return el.querySelectorAll('.pj-gap').forEach(e=>e.remove());if(!T.length)return;
 const s=wraps()[I.id]?.s||{},S=strokes(I);
 for(const[k,e]of T){const own=S.filter(([n])=>!s[k]?.includes(n)),p0=e.previousElementSibling,g=p0?.matches('.pj-gap')?p0:h('div',{cls:'pj-gap'});clear[k]??=now[k]||new Set(own.map(x=>x[0]));
  const p=Math.round(Math.max(-1e9,...own.map(x=>x[1]))+14-offTop(e)+(g===p0?g.offsetHeight:0));if(p<=0)g.remove();else{g.style.height=p+'px';if(g!==p0)e.before(g)}}}
// 寫完一筆：現在開著的每一塊，記下寫在它下面的筆畫
function pjMark(el,I){const T=boxes(el);if(!T.length||half(el))return;const M=wraps(),L=M[I.id];if(!L)return;const S=strokes(I),s={...L.s};
 for(const[k,e]of T)if(clear[k])s[k]=S.filter(([n,y])=>!clear[k].has(n)&&y>offTop(e)+4).map(x=>x[0]);
 if(JSON.stringify(s)!==JSON.stringify(L.s||{})){L.s=s;store.set('pj.wrap',M)}}
// 在當時的螢幕上記下每一塊的換行和圖寬（詳解、提示打開了才記），在別的螢幕上照著排
function pjWrap(){const el=pjEl(),I=INK();if(!el||!I)return;const M=wraps(),L=el.matches('.frz')&&!half(el)&&M[I.id];
 if(L&&typeof L.b==='object'&&typeof L.g==='object'&&document.fonts.status!=='loading'){let add=0;const same=pjW()===L.w&&dock(el)===(L.d||1),pc=el.querySelector('.pj-pc');if(L.pc&&pc&&pc.textContent!==L.pc){pc.textContent=L.pc;pc.title=pc.title.replace(/\d+%/,L.pc);pc.setAttribute('aria-label',pc.title)}
  // 詳解圖在「詳解」和「兩種解法」裡的大小不一樣，分開記
  for(const i of el.querySelectorAll('.pj-fig')){const k=i.dataset.a+(i.closest('.pj-solw')?'':el.querySelector('.pj-cmp')?'2':''),w=i.getBoundingClientRect().width;if(L.g[k])i.style.setProperty('width',`calc(${L.g[k]}*var(--c))`,'important');else if(same&&w){L.g[k]=Math.round(w*100)/100;add=1}}
  for(const e of el.querySelectorAll('.pj-content [data-a]:not(img)')){if(!e.getClientRects().length)continue;const k=e.dataset.a,now=breaks(e);if(L.b[k]==null){if(same){L.b[k]=now;add=1}}else if(now!==L.b[k])rebreak(e,L.b[k])}
  if(add)store.set('pj.wrap',M)}
 pjGap(el,I);const c=el.querySelector('.pj-scroll');if(c&&c.scrollTop<pjY)c.scrollTop=pjY;pjMo?.takeRecords()}
// pjY：捲到哪裡。題目重畫的那一刻還沒有空白、變短了，捲動位置會被往上推
let pjY=0;addEventListener('scroll',e=>{if(e.target.matches?.('.pj-scroll'))pjY=e.target.scrollTop},true);
addEventListener('qdraw',()=>{const{load,unmount}=DRAW;DRAW.load=id=>{safe(()=>{pjKeep(1);clear={};pjY=0;pjFix(id)});const r=load(id);INK()?.ready?.then(()=>safe(pjWrap));return r};DRAW.unmount=()=>{safe(()=>pjKeep(1));clear={};return unmount()}});
addEventListener('resize',()=>{const I=INK();if(I)pjFix(I.id)});
for(const n of['pointerup','click'])addEventListener(n,e=>{if(pjEl())setTimeout(pjKeep)});
// 沒有顯示卡加速的電腦，深色投影寫字會慢：量最前面 30 格，太慢就提醒一次
let lag=[];
addEventListener('pointermove',e=>{if(!lag||!LOOK.dark||!e.buttons||e.target.id!=='ink')return;requestAnimationFrame(t=>{if(!lag)return;lag.push(t);if(lag.length<30)return;const d=lag.slice(1).map((v,i)=>v-lag[i]).filter(v=>v>0&&v<400).sort((a,b)=>a-b);lag=null;if(d[d.length>>1]>45)tell('這台電腦用深色寫字會比較慢',()=>relook('light'),'改成淺色')})},true);
// 在寫過字的題目上按字級：先照原本的方式重排（loadingdone 會讓它重新量一次放得下的大小），按鈕才會從現在的大小開始換、也不會改到別題；再記下新的版面
addEventListener('click',e=>{const I=INK();if(!I||!e.target.closest?.('.pj .pj-pc'))return;const M=wraps();if(!M[I.id]?.u)return;M[I.id]={s:M[I.id].s};store.set('pj.wrap',M);pjFix(I.id);[...document.querySelectorAll('.pj .pad button')].find(b=>b.textContent==='收起')?.click();document.fonts.dispatchEvent(new Event('loadingdone'))},true);

/* ── 10 接上原本的程式 ── */
const view0=window.studentView;let first=true;
window.studentView=()=>{const m=safe(()=>{beforeView();return focusMemo()});view0();safe(()=>afterView(m))};
function afterView(m){safe(navSync);const R=ST.p.run;root.dataset.tab=ST.tab;root.dataset.view=R?'run':ST.tab!=='practice'?ST.tab:ST.r.way==='lv'?'lv':layout;root.classList.toggle('idle',isStart());
 safe(keepRun);safe(()=>{if(R){LST=null;runView();keyHint()}else{cardView();if(isStart())startCards()}});
 const t=R?R.title:LST?.title;if(t)main.prepend(h('p',{cls:'ptitle'},t)); // 只有列印時看得到
 if(first&&S.loaded){first=false;const r=ST.tab!=='practice'&&oldRun();if(r)tell('上次的練習還沒做完',()=>goRun(r),'接著做')}
 book=ST.rec||null;tint();focusBack(m);NAV.sync()}
// 考點統計的年度表：底色原本是藍色，換成跟著主色走
function tint(){for(const t of main.querySelectorAll('.pl-table td[style*="rgba("]')){const a=/,\s*([\d.]+)\)/.exec(t.style.background)?.[1]||0;t.style.background=`color-mix(in srgb,var(--fill) ${Math.round(a*100)}%,transparent)`}}
new MutationObserver(()=>{if(ST.tab==='freq')tint();else if(LST)barSync()}).observe(main,{childList:true,subtree:true});
// 在題目上作答、評分、給分之後，答案卡和「寫到一半」跟著更新；練習中選了還沒送出的答案也存著
// 按過的按鈕可能已經被換掉，所以看事件經過的路徑
document.addEventListener('click',e=>{const P=e.composedPath();if(!P.includes(main)&&!P.includes(sheet))return;if(e.isTrusted&&!window.DRAW&&P.some(x=>x.matches?.('.pjb')))asked=true;queueMicrotask(()=>{if(ST.p.run)return keepRun();if(!LST)return;const id=P.find(x=>x.matches?.('article.read'))?.id.slice(2);if(id){paintRow(id);if(e.isTrusted)here(id);if(P.some(x=>x.matches?.('.opts,.fill,.self')))keepLast(id)}})});
// 還在首頁選條件時把選單收起來：換成列題目的版面
main.addEventListener('toggle',()=>setTimeout(()=>{if(root.dataset.view==='start'&&!isStart()&&!picking())studentView()}),true); // 等原本的程式記下開關之後再看
// 網址帶著分頁開進來
if(isTab(hash()))ST.tab=hash();
window.uiReady=true;
})();
