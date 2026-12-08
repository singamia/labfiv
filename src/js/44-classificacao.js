// ---------------- embriões D7 / D8 e classificação ----------------
// Cada acasalamento guarda:
//   e7, e8  embriões do D7 e embriões NOVOS do D8: os dois somam (null = não avaliado)
//   cls     um item por embrião: {c: classe, ne: dia em que foi marcado "não enviar" (0 = enviar), d: dia em que apareceu}
//   emb     total de embriões = D7 + D8, usado em destinos, cobrança e relatórios
//   naoEnv  quantos foram marcados "não enviar" (descarte), calculado a partir de cls
//   dv      2 = D8 já guardado como "embriões novos" (antes da 1.5.1 o D8 era o total acumulado)
// Registros antigos (antes da 1.5) só têm "emb": ele vale como o D7.
// previsão de embriões por doadora; registros antigos guardavam a contagem do D6, que faz o mesmo papel
const prevOf=a=>a.prev??a.d6??null;
const CLS=[['BE','Blastocisto eclodido'],['BN','Blastocisto em eclosão'],['BX','Blastocisto expandido'],['BL','Blastocisto'],['BI','Blastocisto inicial'],['MO','Mórula']];
const hasDia=a=>a.e7!==undefined||a.e8!==undefined;
const e7Of=a=>hasDia(a)?(a.e7??null):(a.emb??null);
const e8Of=a=>hasDia(a)?(a.e8??null):null;
const embTot=(e7,e8)=>e7==null&&e8==null?null:(e7||0)+(e8||0);
// na 1.5 o D8 era o total (D7 + novos); passa a ser só os novos. Marca dv=2 para não converter de novo.
function migD8(){let m=0;DB.acas.forEach(a=>{if(a.dv!==2&&a.e7!=null&&a.e8!=null){a.e8=Math.max(0,a.e8-a.e7);a.dv=2;m++}});return m}
function fitCls(old,e7,e8,legNE){old=(old||[]).map(x=>{const d=x.d===8?8:7;return {c:x.c||'',ne:x.ne?d:0,d}});
 const n7=e7??0,n8=e8??0,p7=old.filter(x=>x.d===7).slice(0,n7),p8=old.filter(x=>x.d===8).slice(0,n8);
 while(p7.length<n7)p7.push({c:'',ne:0,d:7});while(p8.length<n8)p8.push({c:'',ne:0,d:8});
 const r=[...p7,...p8];
 // registro antigo com "não enviados" digitados à mão: mantém a contagem marcando os últimos embriões
 if(!old.length&&legNE>0)for(let i=r.length-1,k=legNE;i>=0&&k>0;i--,k--)r[i].ne=r[i].d;
 return r}
function setDias(a,e7,e8){const leg=a.cls&&a.cls.length?0:(a.naoEnv||0);a.e7=e7;a.e8=e8;a.dv=2;a.emb=embTot(e7,e8);a.cls=fitCls(a.cls,e7,e8,leg);
 if(a.cls.length||a.emb===0)a.naoEnv=a.cls.filter(x=>x.ne).length}
function errDias(a,e7,e8){const c=cultOf(a),t=embTot(e7,e8);
 if(e7!=null&&e7>c)return 'Embriões D7 ('+e7+') maior que cultivados ('+c+')';
 if(e8!=null&&e8>c)return 'Embriões D8 ('+e8+') maior que cultivados ('+c+')';
 if(e7!=null&&e8!=null&&t>c)return 'D7 + D8 ('+t+') maior que cultivados ('+c+')';
 const n={...a,cls:(a.cls||[]).map(x=>({...x}))};setDias(n,e7,e8);const te=teFresh(a.id),cg=congQ(a.id);
 if(n.emb==null&&(te||cg))return 'Há embriões destinados (TE ou congelados): informe a quantidade';
 if((n.desc||0)+(n.naoEnv||0)+te+cg>(n.emb||0))return 'Os destinos (TE, congelados, descartes) somam mais que os embriões';
 const cf=clsConflict(a,n.cls);if(cf)return cf;
 return null}
// salva D7/D8 digitado na tabela de cultivo e abre a classificação daquele dia
function saveDia(inp,a,k,v){const e7=k==='e7'?v:e7Of(a),e8=k==='e8'?v:e8Of(a),prev=k==='e7'?e7Of(a):e8Of(a);
 const bad=errDias(a,e7,e8);if(bad){inp.classList.add('bad');toast(bad+' · '+N.doaN(a.doadoraId));return}
 inp.classList.remove('bad');if(prev===v&&hasDia(a))return;
 setDias(a,e7,e8);save();const day=k==='e7'?7:8;setTimeout(()=>{render();if(v>0)openCls(a.id,day)},0)}
function clsCount(L){const r={pend:0,NE:0};CLS.forEach(([k])=>r[k]=0);(L||[]).forEach(x=>{if(x.ne)r.NE++;else if(x.c)r[x.c]++;else r.pend++});return r}
const clsTxt=a=>{const L=a.cls||[];if(!L.length)return '—';const r=clsCount(L);const p=CLS.filter(([k])=>r[k]).map(([k])=>k+' '+r[k]);if(r.NE)p.push('Não env. '+r.NE);if(r.pend)p.push(r.pend+' sem classif.');return p.join(' · ')};
// sem classificação: de um dia (7 ou 8) ou de todos
const clsPend=(a,d)=>(a.cls||[]).filter(x=>(!d||(x.d===8?8:7)===d)&&!x.c&&!x.ne).length;
// dia a abrir pela aba Embriões: o que tem embrião sem classificação; senão o D7 (ou o D8, se não houve D7)
const clsDia=a=>clsPend(a,7)?7:clsPend(a,8)?8:(e7Of(a)||0)>0?7:8;
// célula da tabela de cultivo: quantidade + atalho para a classificação
const emc=(a,d)=>{const v=d===7?e7Of(a):e8Of(a);const n=a.cls&&a.cls.length?clsPend(a,d):(v||0);
 return `<span class="emc">${v>0?`<button type="button" class="clsb${n?' pend':''}" data-a="clsOpen" data-id="${a.id}:${d}" title="${n?n+' embrião(ões) sem classificação':'Ver ou alterar a classificação'}">${n?'classificar':'classificado'}</button>`:''}${ci(a,'e'+d,v)}</span>`};

// ---- diálogo de classificação
let CLSED=null;
function clsBase(a){const e7=e7Of(a),e8=e8Of(a),tot=embTot(e7,e8)??0;
 if(a.cls&&a.cls.length===tot&&a.cls.filter(x=>x.d!==8).length===(e7??0))return a.cls.map(x=>{const d=x.d===8?8:7;return {c:x.c||'',ne:x.ne?d:0,d}});
 return fitCls(a.cls,e7,e8,a.cls&&a.cls.length?0:(a.naoEnv||0))}
function openCls(id,day){const a=get('acas',id);if(!a)return;day=Number(day)===8?8:7;
 const v=clsBase(a);if(!v.some(x=>x.d===day)){toast('Informe primeiro a quantidade de embriões do D'+day);return}
 CLSED={id,day,v};drawCls()}
// cada dia mostra só os seus embriões: o D8 classifica os que apareceram no D8 (somam com os do D7)
function drawCls(){const {id,day,v}=CLSED,a=get('acas',id);const idx=v.map((x,i)=>i).filter(i=>v[i].d===day),oth=day===7?8:7,nOth=v.filter(x=>x.d===oth).length;
 const chip=(on,act,data,txt,cls='',tt='')=>`<button type="button" class="chip${on?' on':''}${cls?' '+cls:''}" data-a="${act}" data-id="${data}"${tt?` title="${tt}"`:''} aria-pressed="${on}">${txt}</button>`;
 const rows=idx.map((i,n)=>{const x=v[i];
  const ch=CLS.map(([k,t])=>chip(x.c===k&&!x.ne,'clsSet',i+':'+k,k,'',t)).join('')+chip(!!x.ne,'clsSet',i+':NE','Não enviar','ne');
  return `<div class="emr"><span class="eml">Embrião ${n+1}</span><div class="chips">${ch}</div></div>`}).join('');
 const free=idx.filter(i=>!v[i].c&&!v[i].ne).length;
 const r=clsCount(idx.map(i=>v[i]));
 const sum=CLS.map(([k])=>`<span>${k}: <b>${r[k]}</b></span>`).join('')+`<span>Não env.: <b>${r.NE}</b></span>`+(r.pend?`<span class="pendt">Sem classificação: <b>${r.pend}</b></span>`:'')+(nOth?`<span>Total D7 + D8: <b>${v.length}</b></span>`:'');
 const dias=nOth?`<div class="chips clsdias">${[7,8].map(d=>chip(d===day,'clsDay',d,'D'+d+' · '+v.filter(x=>x.d===d).length)).join('')}</div>`:'';
 const note=day===7?'Toque na classe de cada embrião. “Não enviar” marca o embrião como descarte.':'Classifique os embriões que apareceram no D8. Eles somam com os do D7.';
 openDlg(`Classificar embriões · D${day} · ${N.doaN(a.doadoraId)}`,
  `${dias}<p class="muted" style="margin:0 0 10px">${note}</p>${free>1?`<div class="clsq"><span>Aplicar aos ${free} sem classificação:</span>${CLS.map(([k,t])=>chip(false,'clsAll',k,k,'',t)).join('')}</div>`:''}<div class="emlist">${rows}</div><div class="clsum">${sum}</div><div class="err" id="clserr"></div>`,
  `<button class="btn em" data-a="clsSave">Salvar</button><button class="btn tr" data-a="close">Cancelar</button>`,1)}
function clsDay(d){if(!CLSED)return;d=Number(d)===8?8:7;if(!CLSED.v.some(x=>x.d===d))return;CLSED.day=d;drawCls()}
function clsSet(arg){if(!CLSED)return;const [i,k]=String(arg).split(':');const x=CLSED.v[+i];if(!x)return;
 if(k==='NE'){if(x.ne)x.ne=0;else{x.ne=x.d;x.c=''}}else{x.c=k;x.ne=0}drawCls()}
function clsAll(k){if(!CLSED)return;const {v,day}=CLSED;v.forEach(x=>{if(x.d===day&&!x.c&&!x.ne)x.c=k});drawCls()}
function clsSave(){if(!CLSED)return;const a=get('acas',CLSED.id);if(!a){closeDlg();return}const v=CLSED.v;
 const ne=v.filter(x=>x.ne).length,tot=embTot(e7Of(a),e8Of(a))??0;
 if((a.desc||0)+ne+teFresh(a.id)+congQ(a.id)>tot){$('#clserr').textContent='Com '+ne+' não enviado(s), os destinos (TE, congelados, descartes) passam dos '+tot+' embriões. Ajuste os destinos antes.';return}
 const cf=clsConflict(a,v);if(cf){$('#clserr').textContent=cf;return}
 if(!hasDia(a)){a.e7=e7Of(a);a.e8=null}
 a.dv=2;a.cls=v;a.naoEnv=ne;a.emb=tot;save();const p=clsPend(a);closeDlg();render();toast(p?'Classificação salva · '+p+' sem classificação':'Classificação salva')}
