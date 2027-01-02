// GitHub 版的開機程式：只有做題功能。題目全部在 data 資料夾，更新題庫只要換掉那個資料夾
const db=null;
function render(){document.body.classList.add('stu');$('nav').replaceChildren();
 if(S.err)return $('main').replaceChildren(h('div',{cls:'empty'},h('h2',null,'讀不到題庫'),h('p',null,S.err),h('p',null,h('button',{type:'button',cls:'btn pri',on:{click:()=>location.reload()}},'重新整理'))));
 if(S.loaded)studentView()}
/* 讀檔案：失敗時隔 0.8、2、4 秒各重試一次，只讀到一半也算失敗；檔案不存在（404）回傳 null */
async function getJ(u,o){for(let i=0;;i++){try{const r=await fetch(u,i?{cache:'reload'}:o);if(r.status===404&&i)return null;if(!r.ok)throw 0;return await r.json()}catch(e){if(i>2||location.protocol==='file:')throw e;
 const t=document.querySelector('#main .sub,main .sub,main p');if(t&&!S.loaded)t.textContent=`網路不穩，重新讀取中（第 ${i+1} 次）…`;await new Promise(f=>setTimeout(f,[800,2000,4000][i]))}}}
async function boot(){S.view='student';
 try{const ix=await getJ('data/index.json',{cache:'no-cache'});window.QV=ix.v;const M={};
  await Promise.all(ix.files.map(async f=>{const j=await getJ(`data/${f}?v=${ix.v}`);if(!j)return;j.questions.forEach(q=>Q.set(q.id,q));j.groups.forEach(g=>G.set(g.id,g));Object.assign(M,j.meta)}));
  if(!Q.size)throw 0;window.META=M;dispatchEvent(new Event('qmeta'));S.loaded=true}
 catch{S.err=location.protocol==='file:'?'這個網頁要放到網站上才能讀題目，直接點開檔案不會顯示。':'已經重試 3 次，題目檔案還是沒有載入。請檢查網路後重新整理。'}
 render();if(S.loaded&&!navigator.connection?.saveData)(window.requestIdleCallback||(f=>setTimeout(f,1500)))(()=>{for(const p of new Set([...Q.values(),...G.values()].map(q=>q.fig?.p).filter(Boolean)))pack(p).t.catch(()=>{})})}
