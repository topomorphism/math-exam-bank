// 共用：資料、數學式、題目顯示、計分
const MODE=document.body.dataset.mode;
const UNITS={高一:['數與式','直線與圓','多項式函數','數列與級數','排列組合','機率','數據分析','三角比'],
 高二:['三角函數','指數與對數函數','平面向量','空間向量','空間中的平面與直線','圓錐截痕','矩陣'],
 高三:['數列極限與無窮級數','函數與極限','微分','積分','離散型隨機變數','二次曲線','複數','線性規劃']};
const ALLU=Object.values(UNITS).flat();
// 三個分區：大考、段考、競賽。題目、圖包、作答紀錄都分開存，一次只載入目前這一區，彼此不能互選
const ZONES={
 exam:{n:'大考',q:'questions',g:'groups',f:'figq',kinds:['學測試題','指考分科','學測模擬','分科模擬'],units:{...UNITS}},
 school:{n:'段考',q:'school_q',g:'school_g',f:'school_figq',kinds:['高一','高二數A','高二數B','高三數甲','高三數乙'],units:{...UNITS}},
 contest:{n:'競賽',q:'contest_q',g:'contest_g',f:'contest_figq',kinds:['複賽','決賽','IMO'],units:{領域:['代數','幾何','數論','組合']}}};
let Z='exam';
const KINDS=[];
function zoneLists(){const z=ZONES[Z];for(const k in UNITS)delete UNITS[k];Object.assign(UNITS,z.units);ALLU.splice(0,ALLU.length,...Object.values(z.units).flat());KINDS.splice(0,KINDS.length,...z.kinds)}
zoneLists();
const TYPES={single:'單選',multi:'多選',fill:'選填',essay:'非選'};
const STATUS={live:'已上架',pending:'已下架'};
const Q=new Map(),G=new Map();           // 題目、題組
// 題目有增刪改時才重新排序
let qv=0,av=-1,sorted=[];for(const m of['set','delete','clear']){const f=Q[m];Q[m]=function(...a){qv++;return f.apply(this,a)}}
// meta.js（標籤、提示）不擋畫面，載入完成時會送出事件；draw.js（畫圖，較大）等畫面閒下來才先載，手機則第一次投影時才載
const ready=(has,ev)=>new Promise(r=>{if(has())return r();addEventListener(ev,r,{once:true});setTimeout(r,20000)});
const metaReady=ready(()=>typeof META==='object','qmeta');
let drawP=null;const drawReady=()=>drawP||(drawP=new Promise(r=>{const s=document.createElement('script');s.src='draw.js';s.onload=()=>r();s.onerror=()=>{drawP=null;s.remove();r()};document.body.append(s)}));
addEventListener('load',()=>setTimeout(()=>{if(innerWidth>=900&&!navigator.connection?.saveData)(window.requestIdleCallback||setTimeout)(drawReady)},4000));
const S={view:'',loaded:false,err:''};
// 題目的附加資料（標籤、提示、素養、第二解法、動態圖、答對率）：meta.js 為整批整理的結果，題目自己的 meta 欄位優先
const _mc=new WeakMap(),metaOf=q=>{let m=_mc.get(q);if(!m){m={...(typeof META==='object'&&META[q.id]||{}),...(q.meta||{})};_mc.set(q,m)}return m};
const $=id=>document.getElementById(id);
function h(tag,at,...kids){const e=document.createElement(tag);
 for(const k in at||{}){const v=at[k];if(v==null||v===false)continue;
  if(k==='on')for(const n in v)e.addEventListener(n,v[n]);else if(k==='value')e.value=v;else if(k in e&&typeof v==='boolean')e[k]=v;else e.setAttribute(k==='cls'?'class':k,v)}
 e.append(...kids.flat(9).filter(x=>x!=null&&x!==false));return e}
const btn=(t,fn,cls,at)=>h('button',{type:'button',cls:'btn '+(cls||''),on:{click:fn},...at},t);
const chip=(t,on,fn,n)=>h('button',{type:'button',cls:'chip','aria-pressed':String(!!on),on:{click:fn}},t,n!=null&&h('small',null,n));
const field=(t,el)=>h('label',{cls:'f'},t,el);
const sel=(id,opts,val,fn)=>{const e=h('select',{id,on:{change:()=>fn(e.value)}},opts.map(([v,t])=>Array.isArray(t)?h('optgroup',{label:v},t.map(([a,b])=>h('option',{value:a},b))):h('option',{value:v},t)));e.value=val;return e};
// 比畫面寬的長數學式自動縮小，手機上才不會被切掉（最小縮到 55%）
const longs=new Set(),longOf=new WeakMap(),longRO=window.ResizeObserver&&new ResizeObserver(L=>{for(const{target:b}of L)shrink(b)});
function shrink(b){const o=longOf.get(b);if(!o||!b.clientWidth)return;const c=getComputedStyle(b),w=b.clientWidth-parseFloat(c.paddingLeft)-parseFloat(c.paddingRight),key=(w|0)+c.fontSize;if(o.key===key)return;o.key=key;
 for(const e of o.L){e.style.fontSize='';const m=Math.max(0,...[...e.querySelectorAll('.base')].map(x=>x.offsetWidth));if(m>w+1)e.style.fontSize=Math.max(.55,Math.floor(w/m*98)/100)+'em'}}
function fitLong(e){if(!longRO)return;if(!longs.size)requestAnimationFrame(()=>{for(const e of longs){let b=e.parentElement;while(b&&getComputedStyle(b).display==='inline')b=b.parentElement;if(!b||!e.isConnected)continue;const o=longOf.get(b);if(o){o.L=o.L.filter(x=>x.isConnected);o.L.push(e);o.key=''}else longOf.set(b,{L:[e],key:''});longRO.observe(b)}longs.clear()});longs.add(e)}
function tex(s){const f=document.createDocumentFragment();
 for(const p of String(s??'').split(/(\$\$[\s\S]+?\$\$|\$[^$]+\$)/)){if(!p)continue;
  const d=p.startsWith('$$')&&p.length>4,i=!d&&p.length>2&&p[0]==='$'&&p.at(-1)==='$';
  if(d||i){const e=document.createElement('span');const src=segFix(p.slice(d?2:1,d?-2:-1)).replace(/\\(?:my)?vec(?![a-zA-Z])|\\overrightarrow(?![a-zA-Z])/g,'\\overrightharpoon');
   try{katex.render(src,e,{displayMode:d,throwOnError:false,strict:'ignore'})}catch{e.textContent=p}f.append(e);if(src.length>40)fitLong(e)}
  else p.split('\n').forEach((t,k)=>{if(k)f.append(document.createElement('br'));f.append(t)})}
 return f}
// 附圖有三種：直接存在題目裡（svg、src、asset），或放在「圖包」裡（p：圖包位置、k：圖的代號、w、h：尺寸），用到時才載入
const PK=new Map();let pkOn=0;const pkQ=[];
const pkNext=()=>{while(pkOn<4&&pkQ.length){pkOn++;pkQ.shift()().finally(()=>{pkOn--;pkNext()})}};
async function pkGet(p){if(typeof db==='undefined'||!db){return(await getJ(p+'.json?v='+(window.QV||''))).m}
 for(let i=0;;i++)try{const s=await db.doc(p).get();if(!s.exists)throw{code:'none'};return s.data().m}catch(e){if(i>3||!['resource_exhausted','unavailable'].includes(e?.code))throw e;await new Promise(r=>setTimeout(r,500*2**i+Math.random()*300))}}
function pack(p){let x=PK.get(p);if(!x){x={m:null};x.t=new Promise((ok,no)=>{pkQ.push(()=>pkGet(p).then(m=>{x.m=m;ok(m)},e=>{PK.delete(p);no(e)}))});PK.set(p,x);pkNext()}return x}
// 題目附圖先在背景整批載入，出題時不用等
async function warmFigs(){const F=ZONES[Z].f;try{(await db.collection(ZONES[Z].f).get()).docs.forEach(d=>{const p=F+'/'+d.id,m=d.data().m,x=PK.get(p);if(x)x.m??=m;else PK.set(p,{m,t:Promise.resolve(m)})})}catch{}}
const svgUrl=s=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s);
function figure(fig){if(!fig||!(fig.svg||fig.asset||fig.src||fig.p))return null;
 const wh=/^<svg[^>]*? width="([\d.]+)" height="([\d.]+)"/.exec(fig.svg||'')||(fig.p&&[0,fig.w,fig.h]);
 const im=h('img',{cls:'fig'+(wh&&wh[2]/wh[1]>1.25?' tall':wh&&wh[1]>430&&wh[2]/wh[1]<.75?' wide':''),alt:fig.alt||'題目附圖'});
 if(!fig.p||fig.svg)im.src=fig.svg?svgUrl(fig.svg):fig.asset?'/_blob/'+encodeURIComponent(fig.asset):fig.src;
 else{const box=t=>svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="${+fig.w||300}" height="${+fig.h||200}">${t?`<text x="50%" y="50%" fill="#5a6070" font-size="15" text-anchor="middle" font-family="sans-serif">${t}</text>`:''}</svg>`);
  const go=()=>{const x=pack(fig.p),put=m=>{if(m[fig.k]){im.src=svgUrl(m[fig.k]);im.onclick=null}else im.src=box('找不到這張圖')};if(x.m)return put(x.m);im.src=box('');x.t.then(put,()=>{im.src=box('圖沒有載入，點這裡再試');im.onclick=go})};go()}
 return im}
const srcName=q=>`${q.year?q.year+(q.exam&&isMock(q)?'':' '):''}${q.exam||'未填來源'}`;
// 試卷四大類，依考試名稱自動判斷：有模擬、全模、全國、北北基、新北基、新竹、中區等字樣是模擬考；其中有「分科」或以甲、乙結尾的是分科模擬，其餘是學測模擬
const kindOf=q=>{const s=String(q.exam||''),adv=/分科|指考|指定科目/.test(s);
 if(Z==='school')return KINDS[/甲/.test(s)?3:/乙/.test(s)?4:/[Aa]/.test(s)?1:/[Bb]/.test(s)?2:0];
 if(Z==='contest')return KINDS[/IMO|奧林匹/.test(s)?2:/決賽/.test(s)?1:0];
 if(/模|全國|公私立|北北基|新北基|新竹|[縣市]|[北中南東]區|聯合|聯考/.test(s))return KINDS[adv||/[甲乙]\s*$/.test(s)?3:2];
 return adv?KINDS[1]:/學測|學科能力/.test(s)?KINDS[0]:KINDS[/[甲乙]\s*$/.test(s)?3:2]};
const isMock=q=>Z==='exam'&&KINDS.indexOf(kindOf(q))>1;
// 依類別分組的試卷：[[類別,[[試卷,題數],…]],…]
const srcKinds=qs=>{const m=new Map(KINDS.map(k=>[k,new Map()]));for(const q of qs){const g=m.get(kindOf(q)),s=srcName(q);g.set(s,(g.get(s)||0)+1)}return[...m].map(([k,g])=>[k,[...g]])};
const label=q=>`${srcName(q)}${q.no?' 第 '+q.no+' 題':''}`;
const exKey=q=>String(q.exam||'').replace(/甲/g,'1').replace(/乙/g,'2');
const cmp=(a,b)=>KINDS.indexOf(kindOf(a))-KINDS.indexOf(kindOf(b))||String(b.year||'').localeCompare(String(a.year||''),'en',{numeric:true})||exKey(a).localeCompare(exKey(b))||(+a.order||9999)-(+b.order||9999)||a.id.localeCompare(b.id);
const all=()=>{if(av!==qv){sorted=[...Q.values()].sort(cmp);av=qv}return sorted.slice()};
// 計分：依學測規則。多選答錯 k 個選項得 (n-2k)/n，選填須全對
function score(q,a){const p=+q.points||0;
 if(q.type==='essay')return Math.min(p,Math.max(0,+a||0));
 if(!a||!a.length)return 0;
 if(q.type==='fill')return q.answer.length===a.length&&q.answer.every((x,i)=>String(x)===String(a[i]))?p:0;
 const A=new Set(q.answer.map(Number)),B=new Set(a.map(Number));let k=0;for(let i=1;i<=q.options.length;i++)if(A.has(i)!==B.has(i))k++;
 if(q.type==='single')return k?0:p;
 const n=q.options.length;return Math.max(0,(n-2*k)/n*p)}
const full=(q,a)=>q.type==='essay'?(+a||0)>=(+q.points||0)&&(+q.points||0)>0:score(q,a)>0&&Math.abs(score(q,a)-(+q.points||0))<1e-9;
const blank=(q,a)=>q.type==='fill'?!a||!a.length||a.some(x=>x==null||x===''):q.type==='essay'?false:!a||!a.length;
const num=x=>String(Math.round(x*10)/10);
function fillTex(q,vals,show){let i=0;const t=(q.fillTpl||q.answer.map((_,k)=>'#'+(k+1)).join('\\;'));
 return '$'+t.replace(/#(\d+)/g,(_,k)=>{const v=vals?.[k-1];return v?(show?v:`\\boxed{${v}}`):`\\boxed{\\scriptsize ${k}}`})+'$'}
const ansText=q=>q.type==='essay'?q.answer:q.type==='fill'?fillTex(q,q.answer,true):q.answer.map(x=>`(${x})`).join('');
// 難度與答對率：預設隱藏，按鈕一按全部題目一起顯示或隱藏；重新開啟網頁會回到隱藏
const drOn=()=>document.body.classList.contains('drs');
function drSync(){document.querySelectorAll('.drb').forEach(b=>{b.setAttribute('aria-pressed',String(drOn()))})}
function drToggle(){document.body.classList.toggle('drs');drSync()}
// 題目卡。mode：do 作答、show 題目＋答案、rev 作答後檢討、read 只有題目（reveal：在選項或空格上直接顯示答案）、hold 答錯後先不給正解、mark 評分後在原處標出對錯（tap：選填的按鍵點了才展開）。fav：題號那一排最後面放收藏按鈕
// 能力五等分答對率（大考中心把考生依成績分五組，各 20%）：跟著「難度」一起顯示
const P5=['最高','次高','中間','次低','最低'];
function five(q){const p=metaOf(q).p5;return Array.isArray(p)&&p.length===5?h('div',{cls:'p5 dr',role:'group','aria-label':'依成績分五組的答對率',title:'大考中心把考生依成績由高到低分成五組，每組 20%'},h('b',null,'五組'),p.map((x,i)=>h('span',{cls:i===2?'mid':null,style:`--p:${x}%`},h('small',null,P5[i]),x+'%'))):null}
function card(q,{mode='show',a=null,onA,head=true,grp=true,src=true,reveal=false,tap=false,fav=true,extra}={}){
 const g=q.group&&G.get(q.group),box=h('div',{cls:'q t-'+q.type}),mine=head&&fav&&typeof favRow==='function'?favRow(q):null;
 if(head)box.append(h('div',{cls:'head'},h('span',{cls:'hi'},h('span',{cls:'no'},q.no||'·'),h('b',null,TYPES[q.type]),h('span',null,`${num(+q.points||0)} 分`),h('span',{cls:'dr'},'難度 '+q.diff),metaOf(q).r!=null&&h('span',{cls:'dr',title:metaOf(q).rs==='北北基'?'北北基模擬考官方統計，不是全國數字':metaOf(q).rs?'全國數字，取自御藍教育整理的大考中心資料':'大考中心公布的全國數字'},`${metaOf(q).rs==='北北基'?'北北基':''}${metaOf(q).rk?'得分率':'答對率'} ${Math.round(metaOf(q).r*100)}%`),h('span',null,(q.units||[]).join('、')),src&&h('span',{cls:'sub'},srcName(q))),mine?.btns),five(q)||'',mine?.pn||'');
 if(g&&grp)box.append(h('div',{cls:'grp'},h('div',{cls:'sub',style:'font-family:"Noto Sans TC",sans-serif'},'題組：'+(g.label||'')),tex(g.stem),figure(g.fig)));
 box.append(h('div',null,tex(q.stem)));const f=figure(q.fig);if(f)box.append(f);
 const A=new Set((q.type==='single'||q.type==='multi')?(q.answer||[]).map(Number):[]);
 if(q.type==='single'||q.type==='multi'){
  const list=h('div',{cls:'opts',role:q.type==='single'?'radiogroup':'group','aria-label':'選項'});
  const draw=()=>{const B=new Set((a||[]).map(Number));list.replaceChildren(...(q.options||[]).map((t,i)=>{const n=i+1,on=B.has(n);
   if(mode==='do'){const e=h('button',{type:'button',cls:'opt',role:q.type==='single'?'radio':'checkbox','aria-checked':String(on),on:{click:()=>{
     a=q.type==='single'?(on?[]:[n]):on?[...B].filter(x=>x!==n):[...B,n].sort();onA(a);const was=n;draw();list.children[was-1].focus()}}},h('span',{cls:'bub'+(on?' on':'')},n),h('span',null,tex(t)));return e}
   if(mode==='mark'){const r=A.has(n);return h('div',{cls:'opt'+(r?' r':on?' w':'')},h('span',{cls:'bub'+(r?(on?' ok':' miss'):on?' no':''),'aria-label':n+(r?(on?'，你選對了':'，正解，你沒選'):on?'，你選錯了':'')},n),h('span',null,tex(t)))}
   const r=(mode!=='read'&&mode!=='hold'||reveal)&&A.has(n),w=mode==='rev'&&on&&!r,miss=mode==='rev'&&r&&!on;
   return h('div',{cls:'opt'+(r?' r':w?' w':'')},h('span',{cls:'bub'+(mode==='rev'||mode==='hold'?(on?' on':''):r?(reveal?' ok':' on'):''),'aria-label':reveal&&r?n+'，正解':null},n),h('span',null,tex(t)),(r||w)&&!reveal&&h('em',null,r?(miss?'正解，你沒選':'正解'):'你選的'))}))};
  draw();box.append(list)}
 if(q.type==='fill'){
  const w=h('div',{cls:'fill'+(reveal?' lit':'')});if(mode==='mark')w.classList.add(full(q,a)?'lit':'bad');let cur=0,open=!tap;const boxes=f=>tex(fillTex({...q,fillTpl:(q.fillTpl||q.answer.map((_,k)=>'#'+(k+1)).join('\\;')).replace(/#(\d+)/g,(_,k)=>f(k-1)||`\\boxed{\\scriptsize\\text{${String(q.no||'').replace(/[^\w-]/g,'')}-${k}}}`)}));
  const draw=()=>{const v=a||[];
   if(mode==='do'&&!open)w.replaceChildren(h('button',{type:'button',cls:'tapf','aria-expanded':'false',on:{click:()=>{open=true;draw();w.querySelector('.cell.cur')?.focus({preventScroll:true})}}},boxes(i=>v[i]&&`\\boxed{\\textcolor{royalblue}{${v[i]}}}`),h('small',null,v.some(x=>x)?'點這裡修改答案':'點這裡填答案')));
   else if(mode==='do'){
    const put=x=>{const z=q.answer.map((_,i)=>v[i]||'');z[cur]=x;a=z;onA(z);if(x&&cur<z.length-1)cur++;draw()};
    w.replaceChildren(h('div',null,tap?boxes(i=>v[i]&&`\\boxed{\\textcolor{royalblue}{${v[i]}}}`):tex(fillTex(q,v))),h('div',{cls:'cells'},q.answer.map((_,i)=>h('button',{type:'button',cls:'cell'+(i===cur?' cur':''),'aria-label':`第 ${i+1} 格`,on:{click:()=>{cur=i;draw()}}},h('small',null,`${q.no||''}-${i+1}`),v[i]||'　'))),
     h('div',{cls:'pad'},[...'1234567890'].concat('-','±').map(x=>h('button',{type:'button',on:{click:()=>put(x)}},x==='-'?'−':x)),h('button',{type:'button',style:'grid-column:span 2',on:{click:()=>put('')}},'清除'),tap&&h('button',{type:'button',style:'grid-column:1/-1;min-height:38px',on:{click:()=>{open=false;draw()}}},'收起')))}
   else if(mode==='read')w.replaceChildren(h('div',null,boxes(i=>reveal&&`\\boxed{\\textcolor{darkgreen}{${q.answer[i]??''}}}`)));
   else if(mode==='hold')w.replaceChildren(h('div',null,h('span',{cls:'sub'},'你的答案 '),tex(fillTex(q,v))));
   else w.replaceChildren(h('div',null,(mode==='rev'||mode==='mark')&&h('span',{cls:'sub'},'你的答案 '),mode==='rev'||mode==='mark'?tex(fillTex(q,v)):null),h('div',null,h('span',{cls:'sub'},'正解 '),tex(fillTex(q,q.answer,true))))};
  draw();box.append(w)}
 if(q.type==='essay'&&mode==='do')box.append(h('p',{cls:'note',style:'margin-top:12px;font-family:"Noto Sans TC",sans-serif'},'請在紙上寫出計算過程，交卷後對照詳解自己給分。'));
 if(q.type==='essay'&&(mode==='show'||mode==='rev'))box.append(h('p',{cls:'opt r',style:'grid-template-columns:auto 1fr;margin-top:12px'},h('em',null,'參考答案'),h('span',null,tex(q.answer))));
 if(extra)box.append(extra);
 if((mode==='show'||mode==='rev')&&q.solution)box.append(h('div',{cls:'sol'},h('h3',{style:'font-family:"Noto Sans TC",sans-serif'},'詳解'),solution(q)));
 return box}
function solution(q){return h('div',null,figure(q.solFig),h('ol',null,q.solution.split('\n').filter(x=>x.trim()).map(x=>h('li',null,tex(x)))),alt(q),typeof tagRow==='function'&&tagRow(q))}
// 另解放在詳解的最後面，點開才看
function alt(q){const s=metaOf(q).s2;return s?.s?h('details',{cls:'alt'},h('summary',null,'另解'+(s.t?'：'+s.t:'')),h('ol',null,s.s.split('\n').filter(x=>x.trim()).map(x=>h('li',null,tex(x))))):null}
let toastT;function toast(t,undo){clearTimeout(toastT);$('toast').replaceChildren(h('div',{cls:'toast'},h('span',null,t),undo&&h('button',{type:'button',on:{click:()=>{$('toast').replaceChildren();undo()}}},'復原')));toastT=setTimeout(()=>$('toast').replaceChildren(),undo?7000:3200)}
// 兩段式確認：第一次按變成「確定…？」
function sure(t,t2,fn,cls){let on=false,tm;const b=btn(t,()=>{if(on){clearTimeout(tm);on=false;b.textContent=t;fn()}else{on=true;b.textContent=t2;tm=setTimeout(()=>{on=false;b.textContent=t},4000)}},cls);return b}
// 作答紀錄、作答中的答案：段考和競賽各存一份，大考沿用原來的
const skey=k=>'qbank.'+MODE+'.'+(Z!=='exam'&&['rec','read'].includes(k)?Z+'.':'')+k;
const store={get(k){try{return JSON.parse(localStorage.getItem(skey(k)))}catch{return null}},set(k,v){try{v==null?localStorage.removeItem(skey(k)):localStorage.setItem(skey(k),JSON.stringify(v))}catch{}}};
function ago(t){const d=new Date(t);return `${d.getMonth()+1}/${d.getDate()} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`}
/* 線段 AB 上方的橫線與字母留一點距離（和公式小書相同）；純數字的循環小數不變 */
function segFix(t){let out='',i=0,k;while((k=t.indexOf('\\overline{',i))>=0){const a=k+10;let d=1,j=a;while(j<t.length&&d){if(t[j]==='{')d++;else if(t[j]==='}')d--;j++}const inner=t.slice(a,j-1);out+=t.slice(i,a)+(/[A-Za-z]/.test(inner.replace(/\\[A-Za-z]+/g,''))?'\\rule{0pt}{0.82em}':'')+segFix(inner)+'}';i=j}return out+t.slice(i)}
