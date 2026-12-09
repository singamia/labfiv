// ---------------- eventos ----------------
document.addEventListener('click',e=>{
 if(e.target.id==='dlg2'){qdClose();return}
 if(e.target.id==='dlg'){closeDlg();return}
 if(!e.target.closest('#pop')&&!e.target.closest('[data-a="menu"]'))$('#pop').hidden=true;
 const b=e.target.closest('[data-a]');if(!b)return;
 if(b.tagName==='TR'&&e.target.closest('input,select,textarea,button,.cb'))return;
 const f=ACT[b.dataset.a];if(f){e.preventDefault();f(b.dataset.id,b,e)}});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){if(!$('#dlg2').hidden){qdClose();return}if(!$('#dlg').hidden)closeDlg();$('#pop').hidden=true}
 if(e.key==='Enter'&&e.target.closest&&e.target.closest('#dlg2')&&e.target.tagName==='INPUT'){e.preventDefault();qdSave();return}
 if(e.key==='Enter'&&e.target.tagName==='TR'&&e.target.dataset.a){ACT[e.target.dataset.a]?.(e.target.dataset.id)}
 if(e.key==='Enter'&&e.target.closest('#frm')&&e.target.tagName!=='TEXTAREA'){e.preventDefault();submitForm()}
 if(e.key==='Enter'&&e.target.dataset&&e.target.dataset.edit){e.preventDefault();e.target.blur()}
 if(e.key==='Enter'&&e.target.closest('.lform')&&e.target.tagName==='INPUT'){e.preventDefault();e.target.closest('.lform').querySelector('.btn.em')?.click()}});
document.addEventListener('submit',e=>{e.preventDefault();submitForm()});
document.addEventListener('change',e=>{const t=e.target;
 if(t.dataset.f){const [p,k]=t.dataset.f.split('.');S.f[p][k]=t.value;if(p==='diag')S.sel.diag.clear();render();return}
 if(t.dataset.sel){const s=S.sel[t.dataset.sel];t.checked?s.add(t.value):s.delete(t.value);render();return}
 if(t.dataset.selall){const n=t.dataset.selall;document.querySelectorAll(`[data-sel="${n}"]`).forEach(c=>t.checked?S.sel[n].add(c.value):S.sel[n].delete(c.value));render();return}
 if(t.dataset.edit){saveRow(t);return}
 if(t.dataset.piv){const [sid,k]=t.dataset.piv.split(':');const sv=get('servicos',sid);if(!sv)return;sv.piv=sv.piv||{};const base=k.replace('Data','');sv.piv[k]=t.value&&t.value!==addD(sv.data,OFFS[base])?t.value:'';save();render();toast('Data do '+base.toUpperCase()+' atualizada');return}
 if(t.closest('.mlist')){updM(t.closest('.mlist').id);FORM&&FORM.live&&FORM.live();return}
 if(FORM&&t.id&&t.id.startsWith('ff_'))refreshDeps(t.id.slice(3));});
document.addEventListener('input',e=>{const t=e.target;if(t.id==='ff_doaTxt')doaHint();if(t.id==='ff_nums'&&FORM&&FORM.live)FORM.live();
 if(t.dataset.f&&t.type==='search'){const [p,k]=t.dataset.f.split('.');S.f[p][k]=t.value;render();return}
 if(t.dataset.mfilter){const q=t.value.toLowerCase();document.querySelectorAll('#'+t.dataset.mfilter+' label').forEach(l=>l.style.display=l.textContent.toLowerCase().includes(q)?'':'none');return}
 if(t.dataset.edit){liveRow(t)}});
function badFile(name,size,txt,why){openDlg('Não foi possível importar',`<p style="margin-top:0">${why}</p><div class="form"><div><span>Arquivo</span><b>${esc(name||'texto colado')}</b></div><div><span>Tamanho</span><b>${size!=null?(size/1024).toFixed(1)+' KB':'—'}</b></div><div><span>Começo do conteúdo</span><b style="font-family:monospace;word-break:break-all">${esc(String(txt||'').slice(0,60).replace(/[^\x20-\x7E\u00A0-\u024F]/g,'·'))||'(vazio)'}</b></div><div><span>Versão do app</span><b>${APP_VER}</b></div></div>`,'<button class="btn em" data-a="close">Fechar</button>')}
function parseJsonText(raw,name,size){const txt=String(raw||'').replace(/^﻿/,'').trim();
 if(!txt){badFile(name,size,txt,'O arquivo está vazio.');return}
 if(txt.startsWith('PK')){badFile(name,size,txt,'Esse é um arquivo <b>.zip</b> (o pacote do app para o GitHub). Escolha o arquivo <b>Cadastros Singamia (LabFIV).json</b>.');return}
 if(/^%PDF/.test(txt)){badFile(name,size,txt,'Esse arquivo é um <b>PDF</b>. Escolha o arquivo <b>.json</b> de cadastros.');return}
 if(/^AWSTemplateFormatVersion/m.test(txt.slice(0,200))){badFile(name,size,txt,'Esse é o modelo da AWS (<b>labfiv-aws.yaml</b>). Escolha o arquivo <b>.json</b> de cadastros.');return}
 if(/^<(!doctype|html)/i.test(txt)){badFile(name,size,txt,'Esse arquivo é uma <b>página da web</b>, não os dados. Baixe o arquivo .json de novo.');return}
 if(!txt.startsWith('{')&&!txt.startsWith('[')){badFile(name,size,txt,'Esse arquivo não é um JSON do Lab FIV.');return}
 try{return JSON.parse(txt)}catch(x){badFile(name,size,txt,'O JSON está incompleto ou corrompido ('+esc(x.message)+'). Baixe o arquivo de novo e tente outra vez.')}}
function readJson(e,cb){const f=e.target.files[0];e.target.value='';if(!f)return;if(f.size>50e6){badFile(f.name,f.size,'','Arquivo muito grande.');return}
 const rd=new FileReader();rd.onerror=()=>badFile(f.name,f.size,'','O navegador não conseguiu ler o arquivo.');rd.onload=()=>{const d=parseJsonText(rd.result,f.name,f.size);if(d)cb(d,f.name)};rd.readAsText(f,'utf-8')}
const isCad=d=>d&&COLS.some(c=>Array.isArray(d[c]));
function askMerge(d){if(Array.isArray(d))d={clientes:d};if(!isCad(d)){badFile('',null,JSON.stringify(d),'O arquivo é um JSON, mas não tem clientes, touros, locais ou centrais.');return} const cont=COLS.filter(c=>c!=='semMov'&&Array.isArray(d[c])&&d[c].length).map(c=>pl(d[c].length,...(CNAME[c]||[c,c]))).join(', ')+(Array.isArray(d.semMov)&&d.semMov.length?' · '+nf1(sum(d.semMov.filter(m=>m.tipo==='E'),m=>Number(m.qtd)||0))+' doses':'');PEND_IMPORT=d;FORM=null;
 openDlg('Importar cadastros',`<p style="margin-top:0">O arquivo tem <b>${esc(cont)}</b>${d.origem?'<br><span class="muted">'+esc(d.origem)+'</span>':''}.</p><p>Cadastros que já existem (mesmo código ou nome) são atualizados; os demais são incluídos. Nada é apagado.${CL.cfg&&linked()?' Depois de importar, tudo é enviado para a AWS.':''}</p>`,
  btn('Importar','doMerge','keep','em')+'<button class="btn tr" data-a="close">Cancelar</button>')}
$('#fileMerge').addEventListener('change',e=>readJson(e,askMerge));
$('#fileIn').addEventListener('change',e=>readJson(e,d=>{if(d.tipo==='labfiv-cadastros'||!Array.isArray(d.servicos)||!Array.isArray(d.tes)){askMerge(d);return}DB=Object.assign(empty(),d);DB.config=Object.assign(cfg0(),d.config);migD8();migRec();save();go('home');toast('Backup importado')}));
window.addEventListener('hashchange',route);

(async()=>{
await storeInit();
if(/^(localhost|127\.0\.0\.1)$/.test(location.hostname))window.__lab={DB:()=>DB,out:()=>CL.out,idb:()=>USE_IDB,get,
 // testes: texto de um relatório (planilha) e da relação de transferência (PDF), sem baixar arquivo
 rep:(sid,k,o)=>{const s=get('servicos',sid),rp=REPS.find(r=>r.k===k),sp=rp.f(s,Object.assign(repOpts(rp),o||{}));return sp.lte?lteCsv(s,sp.lte):repCsv(s,sp)},
 relTE:async(sid,o)=>(await relTEBlob(get('servicos',sid),o||{})).blob.text()};
if(LS.get('labfiv.verSync','')!==APP_VER){CL.cur=0;LS.set('labfiv.cursor',0);LS.set('labfiv.verSync',APP_VER)}
if(DB.meta?.exemplo&&!linked()){DB=empty();saveLocal()}
if(/Demonstra/.test(DB.config.lab||''))DB.config.lab='Lab FIV';
if(!CL.cfg&&!inFrame&&!/^(localhost|127\.0\.0\.1)$/.test(location.hostname))connect(LAB_AWS);
snapNow();
if(migD8()|migRec())save();
if(!LS.get('labfiv.mig3',false)){let m=0;DB.acas.forEach(a=>{if(a.cliv==null&&a.emb==null&&a.cult!=null){a.cult=null;m++}});if(m)save();LS.set('labfiv.mig3',true)}
setInterval(()=>sync(),60000);window.addEventListener('online',()=>sync());window.addEventListener('offline',()=>{if(CL.cfg){CL.st='off';cloudUI()}});document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});
setTimeout(()=>sync(),300);
route();
homeCheck();window.addEventListener('online',homeCheck);
try{if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{})}catch(e){}
})();
}
