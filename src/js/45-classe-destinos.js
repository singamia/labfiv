// ---------------- classe do embrião nos destinos (TE a fresco e congelamento) ----------------
// TE a fresco guarda t.cls; lote congelado guarda e.cls; TE de estoque herda a classe do lote.
// O que vale por classe: embriões classificados (sem "Não enviar") − TEs a fresco − congelados daquela classe.
// Destinos sem classe (antigos, ou TE ainda sem classe definida) só contam no total do acasalamento.
const clsOk=a=>!!a&&(a.cls||[]).some(x=>!x.ne&&x.c);
function clsDisp(a,exTe){const r={};CLS.forEach(([k])=>r[k]=0);(a.cls||[]).forEach(x=>{if(!x.ne&&x.c)r[x.c]++});
 DB.tes.forEach(t=>{if(t.acasId===a.id&&!t.estoqueId&&t.cls&&!(exTe&&exTe.has(t.id))&&t.cls in r)r[t.cls]--});
 DB.estoque.forEach(e=>{if(e.acasId===a.id&&e.cls&&e.cls in r)r[e.cls]-=e.qtd});return r}
// classificação nova não pode deixar menos embriões de uma classe do que já foi transferido/congelado com ela
function clsConflict(a,cls){const n={};CLS.forEach(([k])=>n[k]=0);(cls||[]).forEach(x=>{if(!x.ne&&x.c)n[x.c]++});const u={};
 DB.tes.forEach(t=>{if(t.acasId===a.id&&!t.estoqueId&&t.cls)u[t.cls]=(u[t.cls]||0)+1});
 DB.estoque.forEach(e=>{if(e.acasId===a.id&&e.cls)u[e.cls]=(u[e.cls]||0)+e.qtd});
 for(const [k,q] of Object.entries(u))if(q>(n[k]||0))return 'Já há '+q+' embrião(ões) '+k+' deste acasalamento transferido(s) ou congelado(s), e a classificação deixa '+(n[k]||0)+'. Ajuste a classe desses destinos antes.';
 return null}
const teCls=t=>t.estoqueId?(get('estoque',t.estoqueId)?.cls||''):(t.cls||t.cla||'');
const teClsPend=t=>!t.estoqueId&&!t.cls&&!t.cla&&clsOk(get('acas',t.acasId));
const freeTxt=a=>{const f=clsDisp(a);return CLS.filter(([k])=>f[k]>0).map(([k])=>k+' '+f[k]).join(' · ')};

// ---- diálogo: embrião e receptora (classe, dia, grau, ovário/CL e observação de cada TE)
// Mesmos campos da manutenção de transferência da NetBovino (Cla., Tipo, Grau, Ová., CL, Obs.).
// TEs importadas da NetBovino já trazem cla/dia/grau/obs.
const GRAUS=['I','II','III'],OVAS=[['E','Esquerdo'],['D','Direito']],CLS_N=['1','2','3'];
const teDiaAuto=t=>{if(t.estoqueId)return '';const a=get('acas',t.acasId);if(!a)return '';const e7=e7Of(a),e8=e8Of(a);return e8==null&&e7!=null?'D7':e7==null&&e8!=null?'D8':''};
const teDia=t=>t.dia||teDiaAuto(t);
const teOva=t=>(t.ova||'')+(t.cl||'');
let TECLS=null;
function openTeCls(ids){const T=(ids||[]).map(i=>get('tes',i)).filter(Boolean);
 if(!T.length){toast('Nenhuma transferência para editar');return}
 TECLS={ids:T.map(t=>t.id),v:Object.fromEntries(T.map(t=>[t.id,{brinco:teRec(t),cls:t.estoqueId?'':(t.cls||t.cla||''),dia:t.dia||teDiaAuto(t),grau:t.grau||'',ova:t.ova||'',cl:t.cl||'',obs:t.obs||''}]))};drawTeCls()}
function teClsFree(a){const r=clsDisp(a,new Set(TECLS.ids));TECLS.ids.forEach(id=>{const t=get('tes',id),k=TECLS.v[id].cls;if(t.acasId===a.id&&!t.estoqueId&&k&&k in r)r[k]--});return r}
function drawTeCls(){const by=new Map();TECLS.ids.forEach(id=>{const t=get('tes',id),k=t.estoqueId?'E:'+t.estoqueId:'A:'+t.acasId;if(!by.has(k))by.set(k,[]);by.get(k).push(t)});
 const sel=(id,f,opts,cur,lbl)=>`<label>${lbl}<select class="inp" data-tcf="${id}:${f}"><option value="">—</option>${opts.map(o=>{const [v,t]=Array.isArray(o)?o:[o,o];return `<option value="${v}"${cur===v?' selected':''}>${esc(t)}</option>`}).join('')}</select></label>`;
 const body=[...by.entries()].map(([k,T])=>{const st=k[0]==='E',e=st?get('estoque',k.slice(2)):null,a=st?get('acas',e?.acasId):get('acas',k.slice(2)),g=st?estGen(e):acasGen(a),s=get('servicos',g.servicoId);
  const ok=!st&&clsOk(a),free=ok?teClsFree(a):null,tot=ok?clsCount(a.cls):null,ks=ok?CLS.filter(([c])=>tot[c]>0):[];
  const sub=st?'Do estoque ('+(e?.tipo==='VT'?'vitrificado':'congelado')+')'+(e?.cls?' · classe '+e.cls:''):ok?'sobram: '+ks.map(([c])=>c+' '+Math.max(0,free[c])).join(' · '):'sem classificação no D7/D8';
  return `<div class="tcg"><h3 class="tch">${esc(embLbl(g))}<small>${s?esc(seq(s))+' · ':''}${esc(sub)}</small></h3>${T.map(t=>{const v=TECLS.v[t.id];
   const chips=st?`<span class="chip on dis">${esc(e?.cls||'—')}</span>`:ok?ks.map(([c,tt])=>{const on=v.cls===c,dis=!on&&free[c]<=0;return `<button type="button" class="chip${on?' on':''}${dis?' dis':''}" data-a="teClsSet" data-id="${t.id}:${c}" title="${tt}${dis?' · sem embriões desta classe':''}"${dis?' disabled':''} aria-pressed="${on}">${c}</button>`}).join(''):
    sel(t.id,'cls',CLS.map(([c,tt])=>[c,c+' · '+tt.toLowerCase()]),v.cls,'Classe');
   return `<div class="emr tcr"><span class="eml">${esc(teRecL(t))}<small>TE ${br(t.data)}</small></span><div class="tcb"><div class="chips">${chips}</div><div class="tcf">
    <label class="tcbr">Brinco<input class="inp" data-tcf="${t.id}:brinco" value="${esc(v.brinco)}" maxlength="20"></label>${sel(t.id,'dia',['D7','D8'],v.dia,'Tipo')}${sel(t.id,'grau',GRAUS,v.grau,'Grau')}${sel(t.id,'ova',OVAS,v.ova,'Ovário')}${sel(t.id,'cl',CLS_N,v.cl,'CL')}
    <label class="tco">Observação<input class="inp" data-tcf="${t.id}:obs" value="${esc(v.obs)}" maxlength="60" placeholder="Ex.: CIDR dentro"></label></div></div></div>`}).join('')}</div>`}).join('');
 openDlg('Embrião e receptora',`<p class="muted" style="margin:0 0 10px">Para cada receptora: o brinco, a classe do embrião (só ficam liberadas as classes que sobram na classificação do D7/D8), o tipo (D7 ou D8), o grau, o ovário com o corpo lúteo (CL) e uma observação. Esses dados saem nos relatórios de transferência.</p>${body}<div class="err" id="tcerr"></div>`,
  `<button class="btn em" data-a="teClsSave">Salvar</button><button class="btn tr" data-a="close">Fechar</button>`,1)}
function teClsSet(arg){if(!TECLS)return;const [id,k]=String(arg).split(':');const v=TECLS.v[id];if(!v)return;v.cls=v.cls===k?'':k;drawTeCls()}
document.addEventListener('input',e=>{const el=e.target.closest&&e.target.closest('[data-tcf]');if(!el||!TECLS)return;const [id,f]=el.dataset.tcf.split(':');if(TECLS.v[id])TECLS.v[id][f]=el.value});
document.addEventListener('change',e=>{const el=e.target.closest&&e.target.closest('[data-tcf]');if(!el||!TECLS)return;const [id,f]=el.dataset.tcf.split(':');if(TECLS.v[id])TECLS.v[id][f]=el.value});
function teClsSave(){if(!TECLS)return;
 for(const aid of new Set(TECLS.ids.map(id=>get('tes',id)).filter(t=>!t.estoqueId).map(t=>t.acasId))){const a=get('acas',aid);if(!clsOk(a))continue;const bad=Object.entries(teClsFree(a)).find(([,q])=>q<0);
  if(bad){$('#tcerr').textContent='Há mais receptoras com '+bad[0]+' do que embriões '+bad[0]+' de '+N.doaN(a.doadoraId)+'.';return}}
 let n=0;TECLS.ids.forEach(id=>{const t=get('tes',id),v=TECLS.v[id];const F=t.estoqueId?['brinco','dia','grau','ova','cl','obs']:['brinco','cls','dia','grau','ova','cl','obs'];
  F.forEach(f=>{const nv=String(v[f]||'').trim(),ov=f==='cls'?(t.cls||t.cla||''):f==='dia'?teDia(t):f==='brinco'?teRec(t):(t[f]||'');if(nv===ov)return;n++;if(f==='brinco'){t.brinco=nv;delete t.receptoraId}else if(nv)t[f]=nv;else delete t[f];if(f==='cls'&&t.cla&&t.cla!==nv)delete t.cla})});
 const pend=TECLS.ids.filter(id=>{const t=get('tes',id);return teClsPend(t)}).length;closeDlg();if(n)save();render();toast(pend?'Dados salvos · '+pend+' receptora(s) ainda sem classe':'Dados das receptoras salvos')}
// depois de uma TE a fresco: com uma classe só sobrando, já aplica; senão pergunta
// ---- Nova TE a fresco: escolher no próprio formulário qual embrião (classe) vai para cada receptora
let TEFC={o:'',sel:{}};
// uma chave por brinco digitado, na ordem em que as TEs são gravadas
const teKeys=v=>parseNums(v.nums||'').map(n=>'n:'+n);
const teKeyLbl=k=>k.slice(2);
// embriões ainda sem classificação que sobram (podem ir sem classe)
const teFreeU=(a,f)=>Math.max(0,dispAcas(a)-CLS.reduce((s,[k])=>s+Math.max(0,f[k]),0));
function teFClsHtml(v){const o=v.origem||'',[t,id]=o.split(':');
 if(t==='E'){const e=get('estoque',id);return e&&e.cls?`<p class="muted tefn">Classe do lote: <b>${esc(e.cls)}</b> (vale para todas as receptoras).</p>`:''}
 const a=t==='A'?get('acas',id):null;if(!a||!clsOk(a))return '';
 if(TEFC.o!==o)TEFC={o,sel:{}};
 const f=clsDisp(a),U=teFreeU(a,f),keys=teKeys(v);
 const kinds=[...CLS.map(([k])=>k).filter(k=>f[k]>0),...(U>0?['U']:[])];
 if(kinds.length===1)keys.forEach(k=>{if(!TEFC.sel[k])TEFC.sel[k]=kinds[0]});
 const used={};keys.forEach(k=>{const c=TEFC.sel[k];if(c)used[c]=(used[c]||0)+1});
 const tot=c=>c==='U'?U:f[c],left=c=>tot(c)-(used[c]||0),nome=c=>c==='U'?'Sem classif.':c;
 const disp=kinds.map(c=>`<span>${nome(c)}: <b>${left(c)}</b> de ${tot(c)}</span>`).join('');
 const head=`<div class="tefh"><b>Qual embrião vai para cada receptora</b><div class="clsum">${disp}</div></div>`;
 if(!keys.length)return head+'<p class="muted tefn">Digite os brincos acima para escolher o embrião de cada receptora.</p>';
 const rows=keys.map((k,i)=>{const cur=TEFC.sel[k]||'';
  const ch=kinds.map(c=>{const on=cur===c,dis=!on&&left(c)<=0;return `<button type="button" class="chip${on?' on':''}" data-a="teFCls" data-id="${i}|${c}"${dis?' disabled':''} aria-pressed="${on}">${nome(c)}</button>`}).join('');
  return `<div class="emr"><span class="eml">Receptora ${esc(teKeyLbl(k))}</span><div class="chips">${ch}</div></div>`}).join('');
 return head+`<div class="emlist">${rows}</div>`}
function teFCls(arg){if(!FORM||!FORM.live)return;const [i,c]=String(arg).split('|');const k=teKeys(rawVals())[+i];if(!k)return;TEFC.sel[k]=TEFC.sel[k]===c?'':c;FORM.live()}
function afterTeFresh(a,ids){if(!clsOk(a)||!ids.length)return '';const f=clsDisp(a),ks=CLS.map(([k])=>k).filter(k=>f[k]>0);
 if(ks.length===1&&f[ks[0]]>=ids.length){ids.forEach(i=>{get('tes',i).cls=ks[0]});return ks[0]}
 setTimeout(()=>openTeCls(ids),0);return ''}

// ---- congelamento por classe
function congClsFields(a,d){const f=clsDisp(a),ks=CLS.filter(([k])=>f[k]>0);const sc=Math.max(0,d-sum(ks,([k])=>f[k]));
 return {f,sc,fields:[...ks.map(([k,t])=>({k:'q_'+k,l:k+' · '+t.toLowerCase()+' ('+f[k]+')',t:'number',w:2})),...(sc?[{k:'q_SC',l:'Sem classificação ('+sc+')',t:'number',w:2}]:[])]}}
