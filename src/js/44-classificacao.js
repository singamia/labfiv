// ---------------- embriões D7 / D8 e classificação ----------------
// Cada acasalamento guarda:
//   e7, e8  quantidade de embriões avaliados no D7 e no D8 (null = não avaliado)
//   cls     um item por embrião: {c: classe, ne: dia em que foi marcado "não enviar" (0 = enviar), d: dia em que apareceu}
//   emb     total de embriões (D8; sem D8, o D7), usado em destinos, cobrança e relatórios
//   naoEnv  quantos foram marcados "não enviar" (descarte), calculado a partir de cls
// Registros antigos (antes da 1.5) só têm "emb": ele vale como o D7.
// previsão de embriões por doadora; registros antigos guardavam a contagem do D6, que faz o mesmo papel
const prevOf=a=>a.prev??a.d6??null;
const CLS=[['BE','Blastocisto eclodido'],['BN','Blastocisto em eclosão'],['BX','Blastocisto expandido'],['BL','Blastocisto'],['BI','Blastocisto inicial'],['MO','Mórula']];
const hasDia=a=>a.e7!==undefined||a.e8!==undefined;
const e7Of=a=>hasDia(a)?(a.e7??null):(a.emb??null);
const e8Of=a=>hasDia(a)?(a.e8??null):null;
function fitCls(old,e7,e8,legNE){old=(old||[]).map(x=>({c:x.c||'',ne:x.ne||0,d:x.d===8?8:7}));
 const n7=e7??0,tot=e8??e7??0;let a7=old.filter(x=>x.d===7),a8=old.filter(x=>x.d===8);
 if(e7==null){a8=[...a7.map(x=>({...x,d:8,ne:x.ne?8:0})),...a8];a7=[]}
 const p7=a7.slice(0,n7);while(p7.length<n7)p7.push({c:'',ne:0,d:7});
 const n8=Math.max(0,tot-n7),p8=a8.slice(0,n8);while(p8.length<n8)p8.push({c:'',ne:0,d:8});
 const r=[...p7,...p8];
 // registro antigo com "não enviados" digitados à mão: mantém a contagem marcando os últimos embriões
 if(!old.length&&legNE>0)for(let i=r.length-1,k=legNE;i>=0&&k>0;i--,k--)r[i].ne=r[i].d;
 return r}
function setDias(a,e7,e8){const leg=a.cls&&a.cls.length?0:(a.naoEnv||0);a.e7=e7;a.e8=e8;a.emb=e8??e7??null;a.cls=fitCls(a.cls,e7,e8,leg);
 if(a.cls.length||a.emb===0)a.naoEnv=a.cls.filter(x=>x.ne).length}
function errDias(a,e7,e8){const c=cultOf(a);
 if(e7!=null&&e7>c)return 'Embriões D7 ('+e7+') maior que cultivados ('+c+')';
 if(e8!=null&&e8>c)return 'Embriões D8 ('+e8+') maior que cultivados ('+c+')';
 if(e7!=null&&e8!=null&&e8<e7)return 'D8 ('+e8+') menor que D7 ('+e7+'): os embriões do D7 continuam no D8; para descartar, use “Não enviar” na classificação';
 const n={...a,cls:(a.cls||[]).map(x=>({...x}))};setDias(n,e7,e8);const te=teFresh(a.id),cg=congQ(a.id);
 if(n.emb==null&&(te||cg))return 'Há embriões destinados (TE ou congelados): informe a quantidade';
 if((n.desc||0)+(n.naoEnv||0)+te+cg>(n.emb||0))return 'Os destinos (TE, congelados, descartes) somam mais que os embriões';
 const cf=clsConflict(a,n.cls);if(cf)return cf;
 return null}
// salva D7/D8 digitado na tabela de cultivo e abre a classificação
function saveDia(inp,a,k,v){const e7=k==='e7'?v:e7Of(a),e8=k==='e8'?v:e8Of(a),prev=k==='e7'?e7Of(a):e8Of(a);
 const bad=errDias(a,e7,e8);if(bad){inp.classList.add('bad');toast(bad+' · '+N.doaN(a.doadoraId));return}
 inp.classList.remove('bad');if(prev===v&&hasDia(a))return;
 setDias(a,e7,e8);save();const day=k==='e7'?7:8;setTimeout(()=>{render();if(v>0)openCls(a.id,day)},0)}
function clsCount(L){const r={pend:0,NE:0};CLS.forEach(([k])=>r[k]=0);(L||[]).forEach(x=>{if(x.ne)r.NE++;else if(x.c)r[x.c]++;else r.pend++});return r}
const clsTxt=a=>{const L=a.cls||[];if(!L.length)return '—';const r=clsCount(L);const p=CLS.filter(([k])=>r[k]).map(([k])=>k+' '+r[k]);if(r.NE)p.push('Não env. '+r.NE);if(r.pend)p.push(r.pend+' sem classif.');return p.join(' · ')};
const clsPend=(a,d)=>(a.cls||[]).filter(x=>(d===8||x.d===7)&&!x.c&&!x.ne).length;
// célula da tabela de cultivo: quantidade + atalho para a classificação
const emc=(a,d)=>{const v=d===7?e7Of(a):e8Of(a);const n=a.cls&&a.cls.length?clsPend(a,d):(v||0);
 return `<span class="emc">${v>0?`<button type="button" class="clsb${n?' pend':''}" data-a="clsOpen" data-id="${a.id}:${d}" title="${n?n+' embrião(ões) sem classificação':'Ver ou alterar a classificação'}">${n?'classificar':'classificado'}</button>`:''}${ci(a,'e'+d,v)}</span>`};

// ---- diálogo de classificação
let CLSED=null;
function clsBase(a){const e7=e7Of(a),e8=e8Of(a),tot=e8??e7??0;
 if(a.cls&&a.cls.length===tot)return a.cls.map(x=>({c:x.c||'',ne:x.ne||0,d:x.d===8?8:7}));
 return fitCls(a.cls,e7,e8,a.cls&&a.cls.length?0:(a.naoEnv||0))}
function openCls(id,day){const a=get('acas',id);if(!a)return;day=Number(day)===8?8:7;
 const v=clsBase(a);if(!v.some(x=>day===8||x.d===7)){toast('Informe primeiro a quantidade de embriões do D'+day);return}
 CLSED={id,day,v};drawCls()}
const clsLock=(x,day)=>day===8&&x.d===7&&!!(x.c||x.ne===7);
function drawCls(){const {id,day,v}=CLSED,a=get('acas',id);const idx=v.map((x,i)=>i).filter(i=>day===8||v[i].d===7);
 const chip=(on,act,data,txt,cls='',tt='')=>`<button type="button" class="chip${on?' on':''}${cls?' '+cls:''}" data-a="${act}" data-id="${data}"${tt?` title="${tt}"`:''} aria-pressed="${on}">${txt}</button>`;
 const rows=idx.map((i,n)=>{const x=v[i];let ch;
  if(clsLock(x,day))ch=x.ne===7?`<span class="chip on ne dis">Não enviado no D7</span>`:`<span class="chip on dis" title="Classificado no D7">${x.c}</span>`+chip(x.ne===8,'clsNe',i,'Não enviar','ne');
  else ch=CLS.map(([k,t])=>chip(x.c===k&&x.ne!==day,'clsSet',i+':'+k,k,'',t)).join('')+chip(x.ne===day,'clsSet',i+':NE','Não enviar','ne')+(day===7&&x.ne===8?'<span class="muted sm">não enviado no D8</span>':'');
  return `<div class="emr"><span class="eml">Embrião ${n+1}${day===8?`<small>${x.d===7?'do D7':'novo no D8'}</small>`:''}</span><div class="chips">${ch}</div></div>`}).join('');
 const free=idx.filter(i=>!clsLock(v[i],day)&&!v[i].c&&!v[i].ne).length;
 const r=clsCount(idx.map(i=>v[i]));
 const sum=CLS.map(([k])=>`<span>${k}: <b>${r[k]}</b></span>`).join('')+`<span>Não env.: <b>${r.NE}</b></span>`+(r.pend?`<span class="pendt">Sem classificação: <b>${r.pend}</b></span>`:'');
 const note=day===7?'Toque na classe de cada embrião. “Não enviar” marca o embrião como descarte.':'A classificação feita no D7 não muda no D8, mas você pode marcar “Não enviar” para descartar. Embriões que aparecem só no D8 (ou se não houve avaliação no D7) são classificados aqui.';
 openDlg(`Classificar embriões · D${day} · ${N.doaN(a.doadoraId)}`,
  `<p class="muted" style="margin:0 0 10px">${note}</p>${free>1?`<div class="clsq"><span>Aplicar aos ${free} sem classificação:</span>${CLS.map(([k,t])=>chip(false,'clsAll',k,k,'',t)).join('')}</div>`:''}<div class="emlist">${rows}</div><div class="clsum">${sum}</div><div class="err" id="clserr"></div>`,
  `<button class="btn em" data-a="clsSave">Salvar</button><button class="btn tr" data-a="close">Cancelar</button>`,1)}
function clsSet(arg){if(!CLSED)return;const [i,k]=String(arg).split(':');const x=CLSED.v[+i],day=CLSED.day;if(!x||clsLock(x,day))return;
 if(k==='NE'){if(x.ne===day)x.ne=0;else{x.ne=day;x.c=''}}else{x.c=k;if(x.ne===day)x.ne=0}drawCls()}
function clsNe(i){if(!CLSED)return;const x=CLSED.v[+i];if(!x||!clsLock(x,CLSED.day)||x.ne===7)return;x.ne=x.ne===8?0:8;drawCls()}
function clsAll(k){if(!CLSED)return;const {v,day}=CLSED;v.forEach(x=>{if((day===8||x.d===7)&&!clsLock(x,day)&&!x.c&&!x.ne)x.c=k});drawCls()}
function clsSave(){if(!CLSED)return;const a=get('acas',CLSED.id);if(!a){closeDlg();return}const v=CLSED.v;
 const ne=v.filter(x=>x.ne).length,tot=e8Of(a)??e7Of(a)??0;
 if((a.desc||0)+ne+teFresh(a.id)+congQ(a.id)>tot){$('#clserr').textContent='Com '+ne+' não enviado(s), os destinos (TE, congelados, descartes) passam dos '+tot+' embriões. Ajuste os destinos antes.';return}
 const cf=clsConflict(a,v);if(cf){$('#clserr').textContent=cf;return}
 if(!hasDia(a)){a.e7=e7Of(a);a.e8=null}
 a.cls=v;a.naoEnv=ne;a.emb=tot;save();const p=clsPend(a,8);closeDlg();render();toast(p?'Classificação salva · '+p+' sem classificação':'Classificação salva')}
