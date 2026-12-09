// ---------------- serviços (list report) ----------------
VIEWS.serv=()=>{
 const f=S.f.serv,q=f.q.trim().toLowerCase();
 let R=DB.servicos.filter(s=>inAno(s.data,f.ano)&&(!f.cli||s.clienteId===f.cli)&&(!f.st||servStatus(s)[0]===f.st));
 if(q)R=R.filter(s=>[seq(s),N.cli(s.clienteId),N.loc(s.localId),...acasOf(s.id).map(a=>N.doa(a.doadoraId))].join(' ').toLowerCase().includes(q));
 R.sort((a,b)=>b.data.localeCompare(a.data));
 const sts=['Sem acasalamentos','Em cultivo','D7 a lançar','Embriões a destinar','Aguardando diagnóstico','Concluído'].map(x=>[x,x]);
 return head({title:'Serviços (OPU/FIV)',filters:fq('serv.q','Pesquisar','Nº, cliente, local ou doadora')+fsel('serv.cli','Cliente',cliOpts(),'Todos')+fsel('serv.ano','Ano',anoOpts(),'Todos')+fsel('serv.st','Status',sts,'Todos')})+
 `<div class="pc">${card('Serviços',R.length,btn('Criar','newServ','','em',IC.plus),tbl({rows:R,key:s=>s.id,act:'openServ',cols:[
  {h:'Serviço',f:s=>`<b>${seq(s)}</b><span class="sm">${br(s.data)}</span>`},{h:'Cliente',f:s=>`${esc(N.cli(s.clienteId))}<span class="sm">${esc(N.loc(s.localId))}</span>`},
  {h:'Modalidade',f:s=>esc(s.modalidade||'Embrião')},{h:'Doadoras',n:1,f:s=>servStats(s).n},{h:'Viáveis',n:1,f:s=>nf(servStats(s).vi)},
  {h:'Embriões',n:1,f:s=>{const st=servStats(s);return st.embOk?nf(st.emb):'—'}},{h:'Blasto',n:1,f:s=>{const st=servStats(s);return st.embOk?pct(st.emb,st.cult):'—'}},{h:'Status',f:s=>stt(servStatus(s))}],empty:'Nenhum serviço. Use “Criar” para registrar uma OPU.'}))}</div>`;
};

// ---------------- serviço (object page) ----------------
VIEWS.servico=()=>{
 const s=get('servicos',S.pid);if(!s)return head({title:'Serviço não encontrado',crumb:[['Serviços','serv']]});
 const st=servStats(s),A=acasOf(s.id),tab=S.tab.servico,T=tesOfServ(s.id);
 const tabs=tabsH([['acas','Acasalamentos',A.length],['cult','Cultivo'],['emb','Embriões'],['te','Transferências',T.length],['piv','Etapas PIV'],['dados','Dados gerais'],['cob','Cobrança'],['rel','Relatórios']],tab,'servTab');
 const h=head({crumb:[['Serviços','serv']],title:`Serviço ${seq(s)} · ${esc(N.cli(s.clienteId))}`,sub:`${br(s.data)} · ${esc(N.loc(s.localId))} · ${esc(s.modalidade||'Embrião')}`,status:servStatus(s),
  acts:btn('Editar','editServ',s.id,'',IC.edit)+btn('Excluir','delServ',s.id,'tr'),
  facets:[['Doadoras',st.n],['Oócitos viáveis',nf(st.vi),' / '+nf(st.oo)],['Clivagem',A.some(a=>a.cliv!=null)?pct(st.cliv,st.cult):'—'],['Embriões',st.embOk?nf(st.emb):'—'],['Blastocisto',st.embOk?pct(st.emb,st.cult):'—'],['Prenhez P30',pct(st.p30,st.d30)]],tabs});
 let b='';
 if(tab==='acas'){
  b=card('Acasalamentos',A.length,btn('Adicionar doadora','newAcas',s.id,'em',IC.plus),tbl({rows:A,key:a=>a.id,cols:[
   {h:'Doadora',f:a=>`<b>${esc(N.doaN(a.doadoraId))}</b><span class="sm">${esc(get('doadoras',a.doadoraId)?.rgd||'')}</span>`},{h:'Touro · partida',f:a=>`${esc(semLbl(get('semen',a.semenId)))}<span class="sm">${a.doses?nf1(a.doses)+' dose(s)':''}</span>`},
   {h:'G1',n:1,f:a=>a.g1??0},{h:'G2',n:1,f:a=>a.g2??0},{h:'G3',n:1,f:a=>a.g3??0},{h:'Desn.',n:1,f:a=>a.sc??0},{h:'Deg.',n:1,f:a=>a.deg??0},{h:'Total',n:1,f:a=>totO(a)},{h:'Viáv.',n:1,f:a=>`<b>${viav(a)}</b>`},{h:'Cultiv.',n:1,f:a=>cultOf(a)},
   {h:'',f:a=>`<span class="nw"><button class="ibtn" data-a="editAcas" data-id="${a.id}" aria-label="Editar">${IC.edit}</button><button class="ibtn neg" data-a="delAcas" data-id="${a.id}" aria-label="Excluir">${IC.del}</button></span>`}],
   foot:A.length?['Total','',sum(A,a=>a.g1),sum(A,a=>a.g2),sum(A,a=>a.g3),sum(A,a=>a.sc),sum(A,a=>a.deg),st.oo,st.vi,st.cult,'']:null,empty:'Adicione as doadoras aspiradas e o touro de cada acasalamento.'}));
 }else if(tab==='cult'){
  const dIn=k=>`<label class="dtin">${k.toUpperCase()}<input class="inp" type="date" data-piv="${s.id}:${k}Data" value="${etapa(s,k)}" aria-label="Data do ${k.toUpperCase()}"></label>`;
  b=`<div class="strip"><span>Cultivados vêm automáticos de G1 + G2 + G3 + desnudos; altere aqui só se precisar. Clivagem e blastocisto são calculados enquanto você digita, e cada campo é salvo ao sair dele. Ao informar os embriões do D7 ou do D8, abre a classificação de cada embrião. Ajuste as datas do D3, D7 e D8 no topo da tabela.</span></div>`+
  card('Cultivo e clivagem',A.length,dIn('d3')+dIn('d7')+dIn('d8'),tbl({rows:A,key:a=>a.id,cols:[{h:'Doadora × touro',f:a=>`<b>${esc(N.doaN(a.doadoraId))}</b><span class="sm">${esc(N.tou(get('semen',a.semenId)?.touroId))}</span>`},{h:'Viáv.',n:1,f:a=>viav(a)},
   {h:'Cultivados',n:1,f:a=>ci(a,'cult')},{h:'Clivados D3',n:1,f:a=>ci(a,'cliv')},{h:'% Cliv.',n:1,f:a=>`<span id="pc_${a.id}_cliv">${pct(a.cliv,cultOf(a))}</span>`},{h:'Previsão',n:1,f:a=>ci(a,'prev',prevOf(a))},{h:'Embriões D7',n:1,f:a=>emc(a,7)},{h:'Embriões D8',n:1,f:a=>emc(a,8)},{h:'% Blasto',n:1,f:a=>`<span id="pc_${a.id}_bl">${a.emb!=null?pct(a.emb,cultOf(a)):'—'}</span>`}],
   foot:A.length?['Total',st.vi,nf(st.cult),nf(st.cliv),pct(st.cliv,st.cult),A.some(a=>prevOf(a)!=null)?nf(sum(A,prevOf)):'—',A.some(a=>e7Of(a)!=null)?nf(sum(A,e7Of)):'—',A.some(a=>e8Of(a)!=null)?nf(sum(A,e8Of)):'—',pct(st.emb,st.cult)]:null,empty:'Sem acasalamentos neste serviço.'}))+
  `<p class="muted" style="margin:0 4px">% Clivagem = clivados ÷ cultivados · % Blastocisto = embriões (os do D8; sem D8, os do D7) ÷ cultivados.</p>`;
 }else if(tab==='emb'){
  b=card('Destino dos embriões',A.length,btn('Transferir','newTE','A:','em',IC.te),tbl({rows:A,key:a=>a.id,cols:[{h:'Doadora × touro',f:a=>`<b>${esc(N.doaN(a.doadoraId))}</b><span class="sm">${esc(N.tou(get('semen',a.semenId)?.touroId))}</span>`},
   {h:'Emb.',n:1,f:a=>a.emb??'—'},{h:'Classificação',f:a=>a.emb>0?`<button type="button" class="clsl" data-a="clsOpen" data-id="${a.id}:${clsDia(a)}">${esc(clsTxt(a)==='—'?'classificar':clsTxt(a))}</button>`:'—'},{h:'TE fresco',n:1,f:a=>teFresh(a.id)},{h:'DT',n:1,f:a=>congQ(a.id,'DT')},{h:'VT',n:1,f:a=>congQ(a.id,'VT')},{h:'Descart.',n:1,f:a=>ci(a,'desc')},{h:'Não env.',n:1,f:a=>a.cls&&a.cls.length?`<button type="button" class="ci cib" data-a="clsOpen" data-id="${a.id}:${clsDia(a)}" title="Marque “Não enviar” no embrião, na classificação" aria-label="Não enviados: ${a.naoEnv||0}. Alterar na classificação">${a.naoEnv||0}</button>`:ci(a,'naoEnv')},
   {h:'Disponível',n:1,f:a=>{const d=dispAcas(a);return a.emb==null?'—':`<b class="${d<0?'st neg':''}">${d}</b>`}},
   {h:'',f:a=>a.emb!=null&&dispAcas(a)>0?`<span class="nw"><button class="btn tr" data-a="congelar" data-id="${a.id}">${IC.snow}Congelar</button><button class="btn tr" data-a="newTE" data-id="A:${a.id}">${IC.te}TE</button></span>`:''}],
   foot:A.length?['Total',nf(st.emb),'',sum(A,a=>teFresh(a.id)),sum(A,a=>congQ(a.id,'DT')),sum(A,a=>congQ(a.id,'VT')),sum(A,a=>a.desc),sum(A,a=>a.naoEnv),`<b>${st.disp}</b>`,'']:null,empty:'Sem acasalamentos.'}))+
  card('Embriões congelados deste serviço',DB.estoque.filter(e=>A.some(a=>a.id===e.acasId)).length,'',tbl({rows:DB.estoque.filter(e=>A.some(a=>a.id===e.acasId)),key:e=>e.id,cols:[{h:'Doadora × touro',f:e=>esc(embLbl(estGen(e)))},{h:'Tipo',f:e=>e.tipo==='VT'?'Vitrificado':'Congelado (DT)'},{h:'Classe',f:e=>esc(e.cls||'—')},{h:'Botijão / caneco / raque',f:e=>esc([e.botijao,e.caneco,e.raque].filter(Boolean).join(' / ')||'—')},{h:'Qtd.',n:1,f:e=>e.qtd},{h:'Saldo',n:1,f:e=>estSaldo(e)},{h:'',f:e=>`<button class="ibtn neg" data-a="delEst" data-id="${e.id}" aria-label="Excluir">${IC.del}</button>`}],empty:'Nada congelado.'}));
 }else if(tab==='te'){
  const FT=(DB.fotos||[]).filter(f=>f.servicoId===s.id).sort((a,b)=>a.em-b.em),cl=campoOn(s.id);
  b=card('Transferências',T.length,(T.length?btn('Relação de transferência','relTE',s.id,'',IC.dl):'')+btn('Importar ficha de campo','fichaUp',s.id,'',IC.up)+btn(cl?'Link do técnico (ativo)':'Link do técnico','campoLink',s.id,'',IC.copy)+(T.length?btn((()=>{const n=T.filter(teClsPend).length;return n?'Dados das receptoras ('+n+' sem classe)':'Dados das receptoras'})(),'teClsServ',s.id,T.some(teClsPend)?'cri':''):'')+btn('Nova TE','newTE','A:','em',IC.plus),teTable(T))+
  card('Fichas de campo',FT.length,'',FT.length?`<div class="fgal">${FT.map(f=>`<button class="fth" data-a="fotoVer" data-id="${f.id}">${thumbOk(f.thumb)?`<img src="${f.thumb}" alt="">`:'<i></i>'}<span>${f.origem==='campo'?'Técnico':'Laboratório'} · ${new Date(f.em).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})}</span></button>`).join('')}</div>`:`<p class="muted" style="margin:0;padding:4px 16px 16px">Nenhuma ficha ainda. Use “Importar ficha de campo” ou envie o link para o técnico${cl?' (o link está ativo)':''}.</p>`);
 }else if(tab==='piv'){
  const p=s.piv||{};const et=[['MIV · maturação','miv',0],['FIV · fecundação','fiv',1],['CIV · cultivo','civ',2],['D3 · clivagem','d3',4],['D7 · blastocisto / TE','d7',8],['D8','d8',9]];
  b=card('Etapas da produção in vitro',null,btn('Editar','editPiv',s.id,'',IC.edit),tbl({rows:et,key:x=>x[1],stack:true,cols:[{h:'Etapa',f:x=>`<b>${x[0]}</b>`},{h:'Data',f:x=>br(etapa(s,x[1]))+(p[x[1]+'Data']?' <span class="tag inf">ajustada</span>':'')},{h:'Técnico',f:x=>esc(N.eq(p[x[1]+'Tec'])==='—'?(get('equipe',s.tecId)?.nome||'—'):N.eq(p[x[1]+'Tec']))}]}))+
  card('Lotes de meios e envase',null,'',`<div class="form">${[['Meio MIV','loteMiv'],['Meio FIV','loteFiv'],['Meio CIV','loteCiv'],['Percoll','lotePercoll'],['Óleo','loteOleo'],['Incubadora','incubadora'],['Dia do envase','diaEnvase'],['Forma de envio','envio']].map(([l,k])=>`<div><span>${l}</span><b>${esc(p[k]||'—')}</b></div>`).join('')}</div>`);
 }else if(tab==='dados'){
  b=card('Dados gerais',null,btn('Editar','editServ',s.id,'',IC.edit),`<div class="form">${[['Nº do serviço',seq(s)],['Data da OPU',br(s.data)],['Cliente',N.cli(s.clienteId)],['Local da OPU',N.loc(s.localId)],['Veterinário OPU',N.eq(s.vetId)],['Técnico',N.eq(s.tecId)],['Embriologista',N.eq(s.embId)],['Responsável TE',N.eq(s.respId)],['Central de TE',get('centrais',s.centralId)?.nome||'—'],['Modalidade',s.modalidade||'Embrião'],['Hora início / fim',(s.hIni||'—')+' / '+(s.hFim||'—')],['KM rodados',s.km||'—'],['Data FIV',br(etapa(s,'fiv'))],['Data D3',br(etapa(s,'d3'))],['Data D7 / TE',br(etapa(s,'d7'))],['Data prevista P30',br(addD(etapa(s,'d7'),DB.config.d30))],['Data prevista sexagem',br(addD(etapa(s,'d7'),DB.config.d60))],['Previsão de parto',br(addD(etapa(s,'d7'),276))],['Observação',s.obs||'—']].map(([l,v])=>`<div><span>${l}</span><b>${esc(v)}</b></div>`).join('')}</div>`);
 }else if(tab==='rel'){
  b=repTab(s);
 }else if(tab==='cob'){
  const vv=valor(s);
  b=(vv.it.some(i=>i.q&&!i.u)?`<div class="strip cri"><span>Há itens sem preço. Confira a tabela de preços.</span><span class="sp"></span>${btn('Tabela de preços','precos','','',IC.gear)}</div>`:'')+
  card('Cobrança detalhada',null,btn('Fatura em PDF','fatPdf',s.id,'em',IC.dl)+btn('Relatório do serviço','printServ',s.id,'',IC.print)+(s.faturado?btn('Estornar faturamento','unfat',s.id,'neg'):btn('Marcar como faturado','fatOne',s.id)),cobTbl(vv)+`<div class="form"><div><span>Modalidade</span><b>${esc(s.modalidade||'Embrião')}</b></div><div><span>KM rodados</span><b>${s.km?nf1(s.km):'—'}</b></div><div><span>Situação</span><b>${s.faturado?(s.fatNb?'Faturado na NetBovino':'Faturado em '+br(s.faturado)):'A faturar'}</b></div></div><div style="padding:0 16px 16px">${painelBox(s)}</div>`);
 }
 return h+`<div class="pc">${b}</div>`;
};
const ci=(a,k,val)=>`<input class="ci" id="ci_${a.id}_${k}" type="number" inputmode="numeric" min="0" step="1" data-edit="${a.id}:${k}" value="${val!==undefined?(val??''):k==='cult'?cultOf(a):(a[k]??'')}" aria-label="${k}">`;
const cobTbl=vv=>tbl({rows:vv.it,key:i=>i.d,cols:[{h:'Item',f:i=>`<b>${esc(i.d)}</b>`},{h:'Qtde',n:1,f:i=>nf1(i.q)+' '+esc(i.un)},{h:'Valor unitário',n:1,f:i=>i.u?brl(i.u):'<span class="st cri">sem preço</span>'},{h:'Subtotal',n:1,f:i=>`<b>${brl(i.t)}</b>`}],foot:['Total','','',`<b>${brl(vv.v)}</b>`]});
function teTable(T,act='openTE'){
 return tbl({rows:T.slice().sort((a,b)=>b.data.localeCompare(a.data)),key:t=>t.id,act,cols:[{h:'Receptora',f:t=>`<b>${esc(teRecL(t))}</b><span class="sm">${esc(N.cli(teGen(t).clienteId))}</span>`},{h:'Embrião',f:t=>esc(embLbl(teGen(t)))},{h:'Classe',f:t=>teCls(t)?`<b>${esc(teCls(t))}</b>`:teClsPend(t)?'<span class="st cri">definir</span>':'—'},
  {h:'Data TE',f:t=>br(t.data)},{h:'Origem',f:t=>t.estoqueId?(get('estoque',t.estoqueId)?.tipo==='VT'?'Vitrificado':'Congelado'):'Fresco'},{h:'Gestação',n:1,f:t=>t.lib||t.p30==='V'||t.p60==='A'?'—':gest(t)+' d'},{h:'Situação',f:t=>stt(teSt(t))}],empty:'Nenhuma transferência.'});
}

