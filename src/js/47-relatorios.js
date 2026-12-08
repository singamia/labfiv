// ---------------- relatórios do serviço (aba Relatórios) ----------------
// Mesmos relatórios da aba "Listagem" da NetBovino. Cada relatório é descrito uma vez (cabeçalho +
// blocos de tabela/resumo) e sai em PDF ou em planilha (CSV, abre no Excel).
const RP={doa:a=>get('doadoras',a.doadoraId)||{},tou:a=>get('touros',get('semen',a.semenId)?.touroId)||{},
 touL:a=>{const l=get('semen',a.semenId)||{},t=RP.tou(a);return (t.nome||'—')+(l.modalidade==='Sexado'?' ('+(l.sexo==='Macho'?'M':'F')+')':'')},
 pc:(a,b)=>(b?a*100/b:0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2}),
 tes:a=>DB.tes.filter(t=>t.acasId===a.id&&!t.estoqueId),
 lots:(a,tipo)=>DB.estoque.filter(e=>e.acasId===a.id&&(!tipo||e.tipo===tipo)),
 cid:s=>{const l=get('locais',s.localId)||{},c=get('clientes',s.clienteId)||{};return splitUF(l.cidade||c.cidade||'')},
 central:s=>get('centrais',s.centralId)?.nome||'',
 respTE:s=>[...new Set(tesOfServ(s.id).map(t=>t.respId).filter(Boolean))].map(N.eq).join(', ')||(s.respId?N.eq(s.respId):''),
 eqn:id=>id?N.eq(id):'',tecEnv:s=>RP.eqn(s.piv?.tecEnvase||s.piv?.d7Tec),auxEnv:s=>RP.eqn(s.piv?.auxEnvase)};
const num0=v=>v==null||v===''?'':String(v);
// cabeçalho "OPU" (relatórios de produção, em paisagem)
function repHeadOpu(s){const [cid,uf]=RP.cid(s),E=EMP();return [
 [['CLIENTE',N.cli(s.clienteId)],['OPU / PROC.',String(s.num??'')+(s.seqNum?' / '+s.seqNum:'')],['DATA OPU',br(s.data)]],
 [['LOCAL ASPIRAÇÃO',N.loc(s.localId)],['CIDADE',cid],['ESTADO',uf]],
 [['LOCAL FIV',E.razao||DB.config.lab||''],['VETERINÁRIO',RP.eqn(s.vetId)],['TÉCNICO',RP.eqn(s.tecId)]],
 [['CENTRAL TE',RP.central(s)],['RESP. TE',RP.respTE(s)],['DATA TE',br(etapa(s,'d7'))]],
 [['DATA FIV',br(etapa(s,'fiv'))],['MANIPULAÇÃO',s.manip||''],['MODALIDADE',s.modalidade||'Embrião']]]}
// colunas que se repetem
const RC={ord:{h:'ORD',w:24,a:'c',v:(a,i)=>String(i+1)},doa:{h:'DOADORA',w:92,v:a=>N.doaN(a.doadoraId)},rgd:{h:'RGD',w:52,v:a=>RP.doa(a).rgd||''},raca:{h:'RAÇA',w:50,v:a=>RP.doa(a).raca||''},
 tou:{h:'TOURO',w:110,v:a=>RP.touL(a)},touR:{h:'TOURO / RAÇA',w:110,v:a=>RP.touL(a),v2:a=>RP.tou(a).raca||''},touRgd:{h:'RGD',w:62,v:a=>RP.tou(a).rgd||''},touRaca:{h:'RAÇA',w:48,v:a=>RP.tou(a).raca||''},
 touRR:{h:'TOURO / RGD / RAÇA',w:130,v:a=>RP.touL(a),v2:a=>[RP.tou(a).rgd,RP.tou(a).raca].filter(Boolean).join(' · ')}};
const N_=(h,f,w=36,o={})=>Object.assign({h,w,a:'r',v:f,t:1},o);
const P_=(h,a,b,w=40)=>({h,w,a:'r',v:x=>RP.pc(a(x),b(x)),t:R=>RP.pc(sum(R,a),sum(R,b))});
const cOo=[N_('GI',a=>a.g1||0,24),N_('GII',a=>a.g2||0,24),N_('GIII',a=>a.g3||0,26),N_('S/C',a=>a.sc||0,24),N_('DEG/AT',a=>a.deg||0,32),N_('TOTAL',totO,30),N_('VIÁVEIS',viav,36)];
const fresh=a=>RP.tes(a),palp30=a=>fresh(a).filter(t=>t.p30).length,pr30=a=>fresh(a).filter(t=>t.p30==='P').length,palp60=a=>fresh(a).filter(t=>t.p60).length,pr60=a=>fresh(a).filter(t=>t.p60==='P').length,
 sxM=a=>fresh(a).filter(t=>t.sexo==='M').length,sxF=a=>fresh(a).filter(t=>t.sexo==='F').length,abs=a=>fresh(a).filter(t=>t.p60==='A').length;
// resumo por touro
function resTouro(A,cols){const g=new Map();A.forEach(a=>{const k=RP.touL(a);if(!g.has(k))g.set(k,[]);g.get(k).push(a)});
 return {type:'table',title:'Resumo touro',cols:[{h:'TOURO',w:200,v:r=>r.k},...cols.map(c=>Object.assign({},c,{v:r=>c.t===1?sum(r.A,c.v):typeof c.t==='function'?c.t(r.A):''}))],rows:[...g.entries()].map(([k,A])=>({k,A})),tot:R=>cols.map(c=>c.t===1?sum(R.flatMap(r=>r.A),c.v):typeof c.t==='function'?c.t(R.flatMap(r=>r.A)):'')}}
function resCentral(s,cols){const T=tesOfServ(s.id).filter(t=>!t.estoqueId),c=RP.central(s)||'—';
 return {type:'table',title:'Resumo central de transferência',cols:[{h:'CENTRAL',w:200,v:()=>c},...cols],rows:T.length?[T]:[],tot:null}}
const tAll=(f)=>R=>sum(R,f);

// ---- catálogo
const REPS=[
 {g:'OPU e laboratório',k:'asp',n:'Aspiração folicular',d:'Oócitos por doadora: GI, GII, GIII, desnudos, degenerados e viáveis.',csv:1,
  f:s=>{const A=acasOf(s.id);return {t:'Aspiração folicular',head:repHeadOpu(s),blocks:[{type:'table',cols:[RC.ord,RC.doa,RC.rgd,RC.raca,...cOo,RC.touR,RC.touRgd,{h:'PROPRIETÁRIO',w:0,v:a=>N.cli(RP.doa(a).clienteId||s.clienteId)}],rows:A,tot:1}]}}},
 {g:'OPU e laboratório',k:'cliv',n:'Clivagem de embriões',d:'Viáveis, cultivados e clivados por doadora, com resumo por touro.',csv:1,
  f:s=>{const A=acasOf(s.id),C=[N_('VIÁVEIS',viav,44),N_('CULTIV.',cultOf,44),N_('CLIVAGEM',a=>a.cliv??'',46),P_('(%) CLIVAGEM',a=>a.cliv||0,cultOf,58)];
   return {t:'Clivagem',head:repHeadOpu(s),blocks:[{type:'table',cols:[RC.ord,RC.doa,RC.rgd,RC.raca,RC.touRR,...C],rows:A,tot:1},resTouro(A,C)]}}},
 {g:'OPU e laboratório',k:'clivG',n:'Clivagem c/ grau de oócitos',d:'Clivagem com o grau dos oócitos de cada doadora.',csv:1,
  f:s=>{const A=acasOf(s.id),C=[N_('CULTIV.',cultOf,40),N_('CLIVAGEM',a=>a.cliv??'',44),P_('(%) CLIV.',a=>a.cliv||0,cultOf,46)];
   return {t:'Clivagem com grau de oócitos',head:repHeadOpu(s),blocks:[{type:'table',cols:[RC.ord,RC.doa,RC.rgd,RC.raca,RC.tou,...cOo,...C],rows:A,tot:1},resTouro(A,[cOo[6],...C])]}}},
 {g:'OPU e laboratório',k:'prev',n:'Previsão de embriões',d:'Clivagem e previsão de embriões por doadora.',csv:1,
  f:s=>{const A=acasOf(s.id),C=[N_('VIÁVEIS',viav,42),N_('CULTIV.',cultOf,42),N_('CLIVAGEM',a=>a.cliv??'',44),P_('(%) CLIV.',a=>a.cliv||0,cultOf,44),N_('PREV.',a=>prevOf(a)??'',36),P_('(%) PREV.',a=>prevOf(a)||0,cultOf,44)];
   return {t:'Previsão de embriões',head:repHeadOpu(s),blocks:[{type:'table',cols:[RC.ord,RC.doa,RC.rgd,RC.raca,RC.touRR,...C],rows:A,tot:1},resTouro(A,C)]}}},
 {g:'OPU e laboratório',k:'prevP',n:'Previsão c/ produção',d:'Previsão comparada com os embriões produzidos.',csv:1,
  f:s=>{const A=acasOf(s.id),C=[N_('VIÁVEIS',viav,40),N_('CULTIV.',cultOf,40),N_('CLIVAGEM',a=>a.cliv??'',42),P_('(%) CLIV.',a=>a.cliv||0,cultOf,42),N_('PREV.',a=>prevOf(a)??'',34),P_('(%) PREV.',a=>prevOf(a)||0,cultOf,42),N_('EMB.',a=>a.emb||0,32),P_('(%) EMB.',a=>a.emb||0,cultOf,42)];
   return {t:'Previsão de embriões com produção',head:repHeadOpu(s),blocks:[{type:'table',cols:[RC.ord,RC.doa,RC.rgd,RC.raca,RC.touRR,...C],rows:A,tot:1},resTouro(A,C)]}}},
 {g:'OPU e laboratório',k:'prod',n:'Produção de embriões',d:'D7, D8 e destino dos embriões por doadora, com resumo por touro e central.',csv:1,
  f:s=>{const A=acasOf(s.id),C=prodCols();return {t:'Produção de embriões',head:repHeadOpu(s),qr:1,blocks:[{type:'table',cols:[RC.ord,RC.doa,RC.rgd,RC.raca,RC.tou,RC.touRgd,...C],rows:A,tot:1},resTouro(A,[C[1],C[2],C[10],C[11]]),resCentral(s,[{h:'TRANSFERIDOS',w:70,a:'r',v:T=>T.length}])]}}},
 {g:'OPU e laboratório',k:'extr',n:'Extrato OPU',d:'Resumo da OPU em uma página: produção e transferência.',csv:1,
  f:s=>{const A=acasOf(s.id),E=EMP(),T=tesOfServ(s.id).filter(t=>!t.estoqueId),one=[A];const q=f=>sum(A,f),qT=f=>T.filter(f).length;
   return {t:'Extrato OPU',head:[[['OPU',String(s.num??'')],['DATA OPU',br(s.data)],['UNIDADE',splitUF(E.cidade||'')[0]]],[['CLIENTE',N.cli(s.clienteId)],['LOCAL',N.loc(s.localId)],['VETERINÁRIO',RP.eqn(s.vetId)]]],blocks:[
    {type:'table',title:'Produção',cols:[{h:'DOADORAS',w:60,a:'r',v:()=>A.length},{h:'TOUROS',w:50,a:'r',v:()=>new Set(A.map(RP.touL)).size},{h:'VIÁVEIS',w:54,a:'r',v:()=>q(viav)},{h:'TOTAL',w:50,a:'r',v:()=>q(totO)},{h:'CULTIVADOS',w:66,a:'r',v:()=>q(cultOf)},{h:'CLIVAGEM',w:60,a:'r',v:()=>q(a=>a.cliv||0)},{h:'PREVISÃO',w:60,a:'r',v:()=>q(a=>prevOf(a)||0)},{h:'EMBRIÃO',w:54,a:'r',v:()=>q(a=>a.emb||0)},{h:'(%) EMB.',w:54,a:'r',v:()=>RP.pc(q(a=>a.emb||0),q(cultOf))},{h:'CONGELADOS',w:70,a:'r',v:()=>q(a=>congQ(a.id,'DT'))},{h:'VITRIFICADOS',w:72,a:'r',v:()=>q(a=>congQ(a.id,'VT'))},{h:'DESCARTADOS',w:72,a:'r',v:()=>q(a=>a.desc||0)},{h:'NÃO ENV.',w:0,a:'r',v:()=>q(a=>a.naoEnv||0)}],rows:one},
    {type:'table',title:'Transferência',cols:[{h:'CENTRAL',w:180,v:()=>RP.central(s)||'—'},{h:'T.E.',w:50,a:'r',v:()=>T.length},{h:'PALPADO',w:56,a:'r',v:()=>qT(t=>t.p30)},{h:'P30',w:44,a:'r',v:()=>qT(t=>t.p30==='P')},{h:'(%) P30',w:56,a:'r',v:()=>RP.pc(qT(t=>t.p30==='P'),qT(t=>t.p30))},{h:'PALPADO',w:56,a:'r',v:()=>qT(t=>t.p60)},{h:'P60',w:44,a:'r',v:()=>qT(t=>t.p60==='P')},{h:'(%) P60',w:56,a:'r',v:()=>RP.pc(qT(t=>t.p60==='P'),qT(t=>t.p60))},{h:'MACHO',w:50,a:'r',v:()=>qT(t=>t.sexo==='M')},{h:'FÊMEA',w:50,a:'r',v:()=>qT(t=>t.sexo==='F')},{h:'ABS.',w:0,a:'r',v:()=>qT(t=>t.p60==='A')}],rows:T.length?[T]:[]}]}}},
 {g:'OPU e laboratório',k:'geral',n:'Geral',d:'Produção completa e todas as transferências, agrupadas por doadora.',csv:1,f:s=>repGeral(s)},
 {g:'Envase e congelamento',k:'envase',n:'Envase à distância',d:'Ficha para o envase dos embriões enviados a campo.',port:1,
  f:s=>{const A=acasOf(s.id),p=s.piv||{};return {t:'Embriões à distância',head:[[['CLIENTE',N.cli(s.clienteId)],['DATA OPU',br(s.data)]],[['LOCAL TE',N.loc(s.localId)],['DATA TE',br(etapa(s,'d7'))]],[['TÉCNICO ENVASE',RP.tecEnv(s)],['FORMA ENVIO',p.envio||'']],[['HORÁRIO ENTREGA',p.horaEntrega||''],['VETERINÁRIO',RP.eqn(s.vetId)]]],blocks:[
   {type:'table',grid:1,rowH:20,cols:[{h:'Nº TUBO',w:34,v:a=>a.tubo||''},{h:'COR TUBO',w:38,v:a=>a.corTubo||''},{h:'DOADORA',w:80,v:a=>N.doaN(a.doadoraId)},{h:'RGD',w:46,v:a=>RP.doa(a).rgd||''},{h:'RAÇA',w:42,v:a=>RP.doa(a).raca||''},{h:'TOURO',w:86,v:a=>RP.touL(a)},N_('CLIVADOS',a=>a.cliv??'',40),N_('EMB. PREVISÃO',a=>prevOf(a)??'',44),N_('ESTRUT. ENVIADAS',a=>a.estrut??'',44),N_('EMB. TE',a=>teFresh(a.id),36),N_('EMB. DESCARTE',a=>(a.desc||0)+(a.naoEnv||0),0)],rows:A,tot:1},
   {type:'box',title:'Informações adicionais',h:70}]}}},
 {g:'Envase e congelamento',k:'raque',n:'Ficha de raqueamento',d:'Ficha dos lotes congelados para identificar raques.',port:1,
  f:s=>{const L=DB.estoque.filter(e=>acasOf(s.id).some(a=>a.id===e.acasId)),dt=L.map(e=>e.data).filter(Boolean).sort()[0]||'';
   return {t:'Ficha de raqueamento FIV',head:[[['CLIENTE',N.cli(s.clienteId)],['DATA OPU',br(s.data)]],[['LOCAL DE OPU',N.loc(s.localId)],['DATA CONGELAMENTO',dt?br(dt):'']],[['RESP. CONGELAMENTO',RP.tecEnv(s)],['','']]],blocks:[
    {type:'table',grid:1,rowH:20,cols:[{h:'RGD - DOADORA',w:170,v:e=>{const g=estGen(e),d=get('doadoras',g.doadoraId)||{};return [d.rgd,d.nome].filter(Boolean).join(' - ')}},{h:'RGD - TOURO',w:150,v:e=>{const t=get('touros',estGen(e).touroId)||{};return [t.rgd,t.nome].filter(Boolean).join(' - ')}},{h:'EMBRIÕES',w:60,a:'r',v:e=>e.qtd,t:1},{h:'NÚMERO E TAM. RAKS',w:0,v:e=>[e.tipo,e.cls,e.raque].filter(Boolean).join(' · ')}],rows:L,tot:1,empty:'Nenhum embrião congelado neste serviço.'},
    {type:'line',t:'Entrega dia: ____/____/________'}]}}},
 {g:'Envase e congelamento',k:'dt',n:'Congelamento DT',d:'Protocolo de congelamento direct transfer, com grade para as palhetas.',opts:[['tot','Mostrar total de embriões',[['N','Não'],['S','Sim']]],['cor','Mostrar cor do lacrador',[['S','Sim'],['N','Não']]]],f:(s,o)=>repCong(s,o,'DT')},
 {g:'Envase e congelamento',k:'vt',n:'Congelamento VT',d:'Protocolo de vitrificação, com grade para as palhetas.',opts:[['tot','Mostrar total de embriões',[['N','Não'],['S','Sim']]],['cor','Mostrar cor do lacrador',[['S','Sim'],['N','Não']]]],f:(s,o)=>repCong(s,o,'VT')},
 {g:'Transferência',k:'lte',n:'Relação de transferência',d:'Uma linha por receptora, com a classe do embrião e colunas para anotar no campo.',pdfOnly:0,csv:1,te:1,
  opts:[['num','Numeração dos embriões',[['P','Crescente (padrão)'],['R','Reinicia por acasalamento'],['O','Campo ordem'],['S','Sequencial (ordem de lançamento)']]],['col','Colunas',[['P','Padrão (P30, P60, SX)'],['L','Lacrador']]],['dia','Dia do embrião',[['T','D7 e D8'],['D7','Só D7'],['D8','Só D8']]]],f:(s,o)=>({lte:{ord:'acas',last:'obs',num:o.num,col:o.col,dia:o.dia}})},
 {g:'Transferência',k:'lteP',n:'Lista por receptora c/ parto',d:'Ordenada pela receptora, com a previsão de parto.',csv:1,te:1,
  opts:[['p30','P30 confirmada',[['N','Não'],['S','Sim'],['P','Sim + não palpadas']]],['p60','P60 confirmada',[['N','Não'],['S','Sim'],['P','Sim + não palpadas']]]],f:(s,o)=>({lte:{ord:'rec',last:'parto',p30:o.p30,p60:o.p60}})},
 {g:'Transferência',k:'lteO',n:'Lista por receptora c/ obs.',d:'Ordenada pela receptora, com observações.',csv:1,te:1,f:()=>({lte:{ord:'rec',last:'obs'}})},
 {g:'Transferência',k:'com',n:'Doadoras para comunicação',d:'Oócitos e destino dos embriões de cada doadora, para a comunicação à associação.',csv:1,
  opts:[['sit','Situação',[['T','Todas'],['A','Em aberto (sem CDC-FIV)'],['C','Comunicadas']]]],f:(s,o)=>{const A=acasOf(s.id);return {t:'Relação para comunicação',head:[[['CLIENTE',N.cli(s.clienteId)],['DATA OPU',br(s.data)],['DATA TE',br(etapa(s,'d7'))]]],blocks:[{type:'table',cols:[
   {h:'SEQ.',w:24,a:'c',v:(a,i)=>String(i+1)},{h:'DOADORA',w:96,v:a=>N.doaN(a.doadoraId)},{h:'RGD',w:50,v:a=>RP.doa(a).rgd||''},{h:'TOURO',w:110,v:a=>RP.touL(a)},{h:'RGD',w:62,v:a=>RP.tou(a).rgd||''},
   N_('OÓC. TOT.',totO,38),N_('VIÁV.',viav,28),N_('CUL.',cultOf,28),N_('PER.',a=>Math.max(0,totO(a)-cultOf(a)),28),N_('N.ENV.',a=>a.naoEnv||0,30),N_('DT',a=>congQ(a.id,'DT'),24),N_('VT',a=>congQ(a.id,'VT'),24),N_('DESC.',a=>a.desc||0,28),N_('TE',a=>teFresh(a.id),24),N_('EMB.',a=>a.emb||0,28),N_('P60',pr60,26),{h:'CDC-FIV',w:56,v:a=>a.cdc||''},{h:'MOTIVO NÃO COMUNICAÇÃO',w:0,v:a=>a.motivoCom||''}],rows:A.filter(a=>o.sit==='A'?!a.cdc:o.sit==='C'?!!a.cdc:true),tot:1,empty:'Nenhuma doadora nesta situação.'}]}}},
 {g:'Diagnóstico',k:'sexD',n:'Receptoras sexadas por doadora',d:'Receptoras com sexagem, agrupadas pela doadora.',csv:1,port:1,f:s=>repRecs(s,'sex','doa')},
 {g:'Diagnóstico',k:'sexR',n:'Receptoras sexadas por receptora',d:'Receptoras com sexagem, pela ordem da receptora.',csv:1,port:1,f:s=>repRecs(s,'sex','rec')},
 {g:'Diagnóstico',k:'preD',n:'Receptoras prenhas por doadora',d:'Receptoras prenhes no P30, agrupadas pela doadora.',csv:1,port:1,f:s=>repRecs(s,'p30','doa')},
 {g:'Diagnóstico',k:'diag',n:'Diagnóstico',d:'Embriões, transferências e prenhez P30 por doadora.',csv:1,
  f:s=>{const A=acasOf(s.id),C=[N_('VIÁV.',viav,30),N_('CULT.',cultOf,30),N_('EMB.',a=>a.emb||0,30),P_('%EMB',a=>a.emb||0,cultOf,38),{h:'CENTRAL TE',w:96,v:()=>RP.central(s)},N_('TE',a=>fresh(a).length,26),N_('PALP.',palp30,30),N_('P30',pr30,28),P_('(%)P30',pr30,palp30,0)];
   return {t:'Produção de embriões · Diagnóstico',head:repHeadOpu(s),blocks:[{type:'table',cols:[RC.ord,RC.doa,RC.rgd,RC.raca,RC.tou,RC.touRgd,RC.touRaca,...C],rows:A,tot:1},
    resCentral(s,[{h:'TE',w:50,a:'r',v:T=>T.length},{h:'PALP.',w:50,a:'r',v:T=>T.filter(t=>t.p30).length},{h:'PRENHEZ',w:60,a:'r',v:T=>T.filter(t=>t.p30==='P').length},{h:'(%) PRENHEZ',w:70,a:'r',v:T=>RP.pc(T.filter(t=>t.p30==='P').length,T.filter(t=>t.p30).length)}])]}}},
 {g:'Diagnóstico',k:'sexg',n:'Sexagem',d:'Prenhez P30 e P60, machos, fêmeas e absorções por doadora.',csv:1,
  f:s=>{const A=acasOf(s.id),C=[N_('CULT.',cultOf,28),N_('EMB.',a=>a.emb||0,28),P_('%EMB',a=>a.emb||0,cultOf,34),{h:'CENTRAL TE',w:84,v:()=>RP.central(s)},N_('TE',a=>fresh(a).length,22),N_('PALP.',palp30,28),N_('P30',pr30,24),P_('(%)P30',pr30,palp30,36),N_('PALP.',palp60,28),N_('P60',pr60,24),P_('(%)P60',pr60,palp60,36),N_('M.',sxM,20),N_('F.',sxF,20),N_('ABS.',abs,0)];
   const T6=T=>({p:T.filter(t=>t.p30).length,q:T.filter(t=>t.p30==='P').length,p6:T.filter(t=>t.p60).length,q6:T.filter(t=>t.p60==='P').length});
   return {t:'Produção de embriões · Sexagem',head:repHeadOpu(s),blocks:[{type:'table',cols:[RC.ord,RC.doa,RC.rgd,RC.raca,RC.tou,RC.touRgd,...C],rows:A,tot:1},
    resCentral(s,[{h:'TE',w:40,a:'r',v:T=>T.length},{h:'PALP.',w:40,a:'r',v:T=>T6(T).p},{h:'P30',w:36,a:'r',v:T=>T6(T).q},{h:'(%)P30',w:44,a:'r',v:T=>RP.pc(T6(T).q,T6(T).p)},{h:'PALP.',w:40,a:'r',v:T=>T6(T).p6},{h:'P60',w:36,a:'r',v:T=>T6(T).q6},{h:'(%)P60',w:44,a:'r',v:T=>RP.pc(T6(T).q6,T6(T).p6)},{h:'M.',w:30,a:'r',v:T=>T.filter(t=>t.sexo==='M').length},{h:'F.',w:30,a:'r',v:T=>T.filter(t=>t.sexo==='F').length},{h:'ABS.',w:34,a:'r',v:T=>T.filter(t=>t.p60==='A').length}])]}}}];
function prodCols(){return [N_('TOTAL',totO,30),N_('VIÁV.',viav,30),N_('CULT.',cultOf,30),N_('D7',a=>e7Of(a)??'',24),N_('D8',a=>e8Of(a)??'',24),N_('TE',a=>teFresh(a.id),22),N_('N.ENV',a=>a.naoEnv||0,30),N_('CONG.',a=>congQ(a.id,'DT'),30),N_('VITRIF.',a=>congQ(a.id,'VT'),34),N_('DESC.',a=>a.desc||0,30),N_('EMB.',a=>a.emb||0,30),P_('%EMB.',a=>a.emb||0,cultOf,36)]}
function repGeral(s){const A=acasOf(s.id),C=prodCols(),T=tesOfServ(s.id);
 const st=L=>{const p=L.filter(t=>t.p30==='P').length,x=L.filter(t=>t.sexo).length;return [['Nº transferidos',L.length],['Nº prenhez',p],['(%) prenhez',RP.pc(p,L.filter(t=>t.p30).length)],['Nº sexagem',x],['(%) sexagem',RP.pc(x,L.filter(t=>t.p60).length)],['Nº fêmea',L.filter(t=>t.sexo==='F').length],['Nº macho',L.filter(t=>t.sexo==='M').length],['Nº absorção',L.filter(t=>t.p60==='A').length]]};
 const gcols=[{h:'ORD.',w:26,a:'c',v:r=>String(r.i+1)},{h:'DOADORA',w:110,v:r=>N.doaN(teGen(r.t).doadoraId)},{h:'TOURO',w:130,v:r=>N.tou(teGen(r.t).touroId)},{h:'CLASSE',w:44,a:'c',v:r=>teCls(r.t)},{h:'TIPO',w:34,a:'c',v:r=>teDia(r.t)||(r.t.estoqueId?get('estoque',r.t.estoqueId)?.tipo||'':'')},{h:'GRAU',w:34,a:'c',v:r=>r.t.grau||''},{h:'RECEPTORA',w:70,v:r=>N.rec(r.t.receptoraId)},{h:'OVA',w:30,a:'c',v:r=>teOva(r.t)},{h:'CENTRAL',w:110,v:()=>RP.central(s)},{h:'P30',w:30,a:'c',v:r=>r.t.p30||''},{h:'P60',w:30,a:'c',v:r=>r.t.p60||''},{h:'SEXO',w:34,a:'c',v:r=>r.t.sexo||''},{h:'PREV. PARTO',w:0,v:r=>r.t.p30==='P'&&r.t.p60!=='A'?br(addD(r.t.data,276)):''}];
 const byA=[];A.forEach(a=>{const L=T.filter(t=>t.acasId===a.id);if(L.length)byA.push(L)});const outros=T.filter(t=>!A.some(a=>a.id===t.acasId));if(outros.length)byA.push(outros);
 let i=0;const blocks=[{type:'table',cols:[RC.ord,RC.doa,RC.rgd,RC.raca,RC.tou,RC.touRgd,...C],rows:A,tot:1},resTouro(A,[C[1],C[2],C[10],C[11]]),resCentral(s,[{h:'TRANSFERIDOS',w:70,a:'r',v:T=>T.length}])];
 byA.forEach((L,j)=>{blocks.push({type:'table',title:j?'':'Transferência',newPage:j===0,cols:gcols,rows:L.map(t=>({t,i:i++}))});blocks.push({type:'kv',items:st(L),n:8})});
 if(byA.length)blocks.push({type:'kv',title:'Total geral',items:st(T),n:8});
 return {t:'Produção de embriões · Geral',head:repHeadOpu(s),qr:1,blocks}}
function repCong(s,o,tipo){const A=acasOf(s.id),L=a=>RP.lots(a,tipo),dt=DB.estoque.filter(e=>e.tipo===tipo&&A.some(a=>a.id===e.acasId)).map(e=>e.data).filter(Boolean).sort()[0];const k=tipo==='DT'?'DT':'VIT';
 const cols=[{h:'DOADORA',w:96,v:a=>N.doaN(a.doadoraId)},RC.rgd,RC.raca,{h:'TOURO',w:110,v:a=>RP.touL(a)},RC.touRgd,RC.touRaca,...[0,1,2].map(i=>({h:k+' '+(i+1),w:40,a:'r',v:a=>L(a)[i]?.qtd??''})),
  ...(o.tot==='S'?[{h:'TOTAL',w:40,a:'r',v:a=>sum(L(a),e=>e.qtd)||'',t:R=>sum(R,a=>sum(L(a),e=>e.qtd))}]:[]),...(o.cor!=='N'?[{h:'COR DO LACRADOR',w:66,v:a=>[...new Set(L(a).map(e=>e.lacrador).filter(Boolean))].join(', ')}]:[]),
  {h:'ID. RAQUE',w:70,v:a=>[...new Set(L(a).map(e=>e.raque).filter(Boolean))].join(', ')},{h:'BOT. / CAN.',w:0,v:a=>[...new Set(L(a).map(e=>[e.botijao,e.caneco].filter(Boolean).join(' / ')).filter(Boolean))].join(', ')}];
 return {t:tipo==='DT'?'Protocolo de congelamento direct transfer (DT)':'Protocolo de vitrificação de embriões',head:[[['CLIENTE',N.cli(s.clienteId)],['TÉCNICO',RP.tecEnv(s)]],[['DATA OPU',br(s.data)],['AUXILIAR',RP.auxEnv(s)]],[['DATA CONGELAMENTO',br(dt||etapa(s,'d7'))],['','']]],blocks:[
  {type:'table',grid:1,rowH:18,cols,rows:A,tot:o.tot==='S'?1:0},{type:'palhetas',k},...(tipo==='DT'?[{type:'line',t:'Embriões provisoriamente armazenados no BOT: ______   CAN: ______   ID. RAQUE: ____________________'}]:[])]}}
function repRecs(s,modo,ord){const T=tesOfServ(s.id).filter(t=>modo==='sex'?t.sexo:(t.p30==='P'||t.p30==='R'));
 const key=t=>modo==='sex'||ord==='doa'?N.doaN(teGen(t).doadoraId):'';const R=T.slice().sort((a,b)=>ord==='rec'?String(N.rec(a.receptoraId)).localeCompare(String(N.rec(b.receptoraId)),'pt-BR',{numeric:true}):key(a).localeCompare(key(b),'pt-BR',{numeric:true})||String(N.rec(a.receptoraId)).localeCompare(String(N.rec(b.receptoraId)),'pt-BR',{numeric:true}));
 return {t:modo==='sex'?'Relação de receptoras sexadas':'Relação de receptoras prenhas',head:[[['CLIENTE',N.cli(s.clienteId)],['DATA OPU',br(s.data)]],[['LOCAL',N.loc(s.localId)],['DATA BASE TE',br(etapa(s,'d7'))]],[['RESP. OPU',RP.eqn(s.vetId)],['PREVISÃO PARTO',br(addD(etapa(s,'d7'),276))]],[['RESP. TE',RP.respTE(s)],['','']]],blocks:[
  {type:'table',cols:[{h:'SEQ.',w:26,a:'c',v:(t,i)=>String(i+1)},{h:'DOADORA',w:96,v:t=>N.doaN(teGen(t).doadoraId)},{h:'RGD',w:52,v:t=>get('doadoras',teGen(t).doadoraId)?.rgd||''},{h:'TOURO',w:110,v:t=>N.tou(teGen(t).touroId)},{h:'RGD',w:60,v:t=>get('touros',teGen(t).touroId)?.rgd||''},{h:'RECEPTORA',w:64,v:t=>N.rec(t.receptoraId)},{h:'CLASSE',w:40,a:'c',v:t=>teCls(t)},
   ...(modo==='sex'?[{h:'P60',w:30,a:'c',v:t=>t.p60||''},{h:'SX',w:0,a:'c',v:t=>t.sexo||''}]:[{h:'P30',w:0,a:'c',v:t=>t.p30==='R'?'P (*)':t.p30}])],rows:R,empty:modo==='sex'?'Nenhuma receptora sexada neste serviço.':'Nenhuma receptora prenhe neste serviço.'},
  {type:'line',t:'(*) -> Retoque',small:1}]}}

// ---- desenho do PDF a partir da descrição
async function repPdf(s,spec,port){const cfg=DB.config,E=EMP(),cor=corRel(),d=Pdf(!!port),L=20,RR=d.W-20,LIM=d.H-30;const logo=logoOk()?await logoJpeg(cfg.logo):null;let y=0;
 const top=()=>{d.page();if(logo){const bw=110,bh=42,k=Math.min(bw/logo.w,bh/logo.h);d.image(logo,L,12+(bh-logo.h*k)/2,logo.w*k,logo.h*k)}
  d.text(d.W/2,26,E.razao||cfg.lab||'Lab FIV',{size:10,align:'c',max:d.W-320});d.text(d.W/2,44,spec.t.toUpperCase(),{size:11.5,bold:1,align:'c',max:d.W-300});
  d.text(RR,22,'Emissão: '+br(today()),{size:8,align:'r'});if(E.mapa)d.text(RR,46,'REG. MAPA '+E.mapa,{size:7.5,align:'r'});d.line(L,56,RR,56,{w:1.2,color:cor});y=56;
  if(spec.head){const n=Math.max(...spec.head.map(r=>r.length)),cw=(RR-L)/n;y+=4;spec.head.forEach(r=>{y+=11;r.forEach(([l,v],j)=>{if(!l)return;const x=L+2+j*cw;d.text(x,y,l+':',{size:6.8,color:'#555555'});d.text(x+tw(pdfTxt(l+':'),6.8)+4,y,v||'',{size:7.6,bold:1,max:cw-tw(pdfTxt(l+':'),6.8)-10})})});y+=6;d.line(L,y,RR,y,{w:.5,color:cor})}
  y+=8};
 top();
 for(const b of spec.blocks){
  if(b.newPage&&y>140)top();
  if(b.title){if(y+40>LIM)top();d.text(L+2,y+10,b.title,{bold:1,size:9});y+=16}
  if(b.type==='table'){const C=b.cols.map(c=>Object.assign({},c));let x=L;const free=RR-L-sum(C,c=>c.w||0);C.forEach(c=>{c.x=x;c.W=c.w||Math.max(30,free/Math.max(1,C.filter(k=>!k.w).length));x+=c.W});
   const cell=(c,yy,t,o={})=>{t=t==null?'':String(t);if(c.a==='r')d.text(c.x+c.W-3,yy,t,Object.assign({align:'r',max:c.W-4},o));else if(c.a==='c')d.text(c.x+c.W/2,yy,t,Object.assign({align:'c',max:c.W-2},o));else d.text(c.x+3,yy,t,Object.assign({max:c.W-5},o))};
   const hdr=()=>{const two=C.some(c=>tw(pdfTxt(c.h),6.6,1)>c.W-4);const H=two?18:13;d.rect(L,y,RR-L,H,tint(cor,.16));C.forEach(c=>{if(!two||tw(pdfTxt(c.h),6.6,1)<=c.W-4){cell(c,y+(two?11:9),c.h,{bold:1,size:6.6})}else{const w=c.h.split(' ');let a='',bb='';w.forEach(p=>{if(!bb&&tw(pdfTxt((a?a+' ':'')+p),6.6,1)<=c.W-4)a=(a?a+' ':'')+p;else bb=(bb?bb+' ':'')+p});cell(c,y+8,a,{bold:1,size:6.6});cell(c,y+15,bb,{bold:1,size:6.6})}});y+=H};
   if(y+30>LIM)top();hdr();
   if(!b.rows.length){d.text(L+4,y+11,b.empty||'Sem dados para este relatório.',{size:7.5,color:'#666666'});y+=18}
   b.rows.forEach((r,i)=>{const two=C.some(c=>c.v2&&c.v2(r,i));const H=b.rowH||(two?19:13);if(y+H>LIM){top();if(b.title)d.text(L+2,y+10,b.title+' (continuação)',{bold:1,size:9}),y+=16;hdr()}
    if(i%2&&!b.grid)d.rect(L,y,RR-L,H,'#f3f3f3');C.forEach(c=>{cell(c,y+9,c.v(r,i),{size:7});if(c.v2){const t=c.v2(r,i);if(t)cell(c,y+16,t,{size:6,color:'#555555'})}});
    if(b.grid){C.forEach(c=>d.line(c.x,y,c.x,y+H,{w:.4,color:'#999999'}));d.line(RR,y,RR,y+H,{w:.4,color:'#999999'});d.line(L,y+H,RR,y+H,{w:.4,color:'#999999'})}else d.line(L,y+H,RR,y+H,{w:.3,color:'#dddddd'});y+=H});
   if(b.tot&&b.rows.length){if(y+16>LIM)top();d.line(L,y,RR,y,{w:.8,color:cor});const tv=typeof b.tot==='function'?b.tot(b.rows):null;
    C.forEach((c,j)=>{const v=tv?(j===0?'':tv[j-1]):c.t===1?sum(b.rows,(r)=>Number(c.v(r))||0):typeof c.t==='function'?c.t(b.rows):'';if(v!==''&&v!=null)cell(c,y+10,v,{bold:1,size:7.2})});cell(C[0].a?C[1]:C[0],y+10,'TOTAIS',{bold:1,size:7.2});y+=16}
   y+=8}
  else if(b.type==='kv'){const n=b.n||5,cw=(RR-L)/Math.min(n,4),rows=Math.ceil(b.items.length/Math.min(n,4));if(y+rows*12+6>LIM)top();
   b.items.forEach(([l,v],j)=>{const r=Math.floor(j/Math.min(n,4)),c=j%Math.min(n,4),xx=L+2+c*cw,yy=y+9+r*12;d.text(xx,yy,l+':',{size:7.5,color:'#333333'});d.text(xx+cw-14,yy,String(v),{size:7.5,bold:1,align:'r'})});y+=rows*12+10}
  else if(b.type==='box'){if(y+b.h+6>LIM)top();d.line(L,y,RR,y,{w:.5,color:'#999999'});d.line(L,y+b.h,RR,y+b.h,{w:.5,color:'#999999'});d.line(L,y,L,y+b.h,{w:.5,color:'#999999'});d.line(RR,y,RR,y+b.h,{w:.5,color:'#999999'});y+=b.h+10}
  else if(b.type==='line'){if(y+18>LIM)top();d.text(L+2,y+10,b.t,{size:b.small?7:8.5,color:b.small?'#555555':'#000000'});y+=18}
  else if(b.type==='palhetas'){const bw=22,blk=6*bw+12,H=16;if(y+4*H+20>LIM)top();d.text(L+2,y+10,'Palhetas',{bold:1,size:8.5});y+=16;
   for(let g=0;g<3;g++){const x0=L+70+g*blk;['1','2','3','4','5','N.EMB'].forEach((t,i)=>d.text(x0+i*bw+bw/2,y+10,t,{size:7,align:'c',bold:1}))}y+=H;
   for(let r=0;r<3;r++){d.text(L+4,y+11,b.k+' '+(r+1),{size:8,bold:1});for(let g=0;g<3;g++){const x0=L+70+g*blk;for(let i=0;i<6;i++){d.line(x0+i*bw,y,x0+i*bw+bw,y,{w:.4,color:'#999999'});d.line(x0+i*bw,y+H,x0+i*bw+bw,y+H,{w:.4,color:'#999999'});d.line(x0+i*bw,y,x0+i*bw,y+H,{w:.4,color:'#999999'})}d.line(x0+6*bw,y,x0+6*bw,y+H,{w:.4,color:'#999999'})}y+=H}
   d.text(L+4,y+11,'TOTAL',{size:8,bold:1});y+=22}}
 // painel público do serviço (só se o link já estiver ativo)
 const pl=spec.qr?pubLink(pubOn(s.id)):'';if(pl){if(y+70>LIM)top();const {n,dark}=qrM(pl),sz=60,m=sz/(n+8),qx=L+2,qy=y;for(let rr=0;rr<n;rr++){let cc=0;while(cc<n){if(!dark(rr,cc)){cc++;continue}let e=cc;while(e<n&&dark(rr,e))e++;d.rect(qx+(cc+4)*m,qy+(rr+4)*m,(e-cc)*m+.02,m+.02,'#000000');cc=e}}
  d.text(qx+sz+8,qy+20,'Dashboard do serviço',{bold:1,size:8.5});d.text(qx+sz+8,qy+32,'Aponte a câmera do celular para ver os resultados atualizados.',{size:7,color:'#333333'});d.text(qx+sz+8,qy+43,pl,{size:6.3,color:'#555555'});y+=70}
 const nP=d.pages.length,em=new Date().toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'}),rod=[E.razao,E.endereco,E.cidade,E.telefone?'Fone: '+E.telefone:''].filter(Boolean).join(' · ');
 for(let i=0;i<nP;i++){d.go(i);d.text(RR,34,'Página: '+(i+1)+' de '+nP,{size:8,align:'r'});if(rod)d.text(d.W/2,d.H-18,rod,{size:6.5,align:'c',color:'#555555',max:d.W-80});d.text(L,d.H-8,'Gerado pelo Lab FIV em '+em,{size:6,color:'#888888'})}
 return {blob:d.blob(spec.t+' '+seq(s)),pages:nP}}
// ---- planilha (CSV para Excel) a partir da mesma descrição
function repCsv(s,spec){const out=[[spec.t],[seq(s)+' · '+N.cli(s.clienteId)+' · '+br(s.data)],[]];
 (spec.head||[]).forEach(r=>out.push(r.filter(([l])=>l).flatMap(([l,v])=>[l,v])));out.push([]);
 spec.blocks.forEach(b=>{if(b.title)out.push([b.title]);if(b.type==='table'){out.push(b.cols.map(c=>c.h));b.rows.forEach((r,i)=>out.push(b.cols.map(c=>{const v=c.v(r,i),v2=c.v2?c.v2(r,i):'';return v2?v+' ('+v2+')':v})));
   if(b.tot&&b.rows.length){const tv=typeof b.tot==='function'?b.tot(b.rows):null;out.push(b.cols.map((c,j)=>tv?(j===0?'TOTAIS':tv[j-1]):j===0?'TOTAIS':c.t===1?sum(b.rows,r=>Number(c.v(r))||0):typeof c.t==='function'?c.t(b.rows):''))}out.push([])}
  else if(b.type==='kv'){out.push(b.items.flatMap(([l,v])=>[l,v]));out.push([])}});
 return '﻿'+out.map(r=>r.map(csvq).join(';')).join('\r\n')}
const repFile=(s,rp,ext)=>{const c=(N.cli(s.clienteId).normalize('NFD').replace(/[^A-Za-z0-9 ]/g,'').trim().split(/\s+/).slice(0,2).join('_'))||'Cliente';
 return rp.n.normalize('NFD').replace(/[^A-Za-z0-9 ]/g,'').trim().replace(/\s+/g,'_')+'_'+c+'_'+String(s.num??'').padStart(4,'0')+'.'+ext};
function repOpts(rp){const o={};(rp.opts||[]).forEach(([k,,op])=>{o[k]=document.getElementById('ro_'+rp.k+'_'+k)?.value||op[0][0]});return o}
async function repGerar(sid,k,fmt){const s=get('servicos',sid),rp=REPS.find(r=>r.k===k);if(!s||!rp)return;const o=repOpts(rp);
 if(rp.te&&!tesOfServ(s.id).length){toast('Ainda não há transferências neste serviço');return}
 let spec;try{spec=rp.f(s,o)}catch(e){console.error(e);toast('Não consegui montar o relatório');return}
 if(spec.lte){if(fmt==='csv'){const name=repFile(s,rp,'csv');download(name,lteCsv(s,spec.lte),'text/csv;charset=utf-8');toast('Planilha baixada: '+name);return}
  let x;try{x=await relTEBlob(s,spec.lte)}catch(e){console.error(e);toast('Não consegui gerar o PDF');return}x.name=repFile(s,rp,'pdf');
  pdfShow(x,rp.n+' pronta',[['Serviço',seq(s)+' · '+N.cli(s.clienteId)],['Receptoras',x.n],['Arquivo',x.name],['Páginas',x.pages]]);return}
 if(fmt==='csv'){if(inFrame){toast('Para baixar a planilha, use o app publicado (GitHub Pages).');return}const name=repFile(s,rp,'csv');download(name,repCsv(s,spec),'text/csv;charset=utf-8');toast('Planilha baixada: '+name);return}
 let x;try{x=await repPdf(s,spec,rp.port)}catch(e){console.error(e);toast('Não consegui gerar o PDF');return}x.name=repFile(s,rp,'pdf');
 pdfShow(x,rp.n+' pronto',[['Serviço',seq(s)+' · '+N.cli(s.clienteId)],['Arquivo',x.name],['Páginas',x.pages]])}
// ---- aba Relatórios do serviço
function repTab(s){const G=[...new Set(REPS.map(r=>r.g))],nT=tesOfServ(s.id).length;
 return G.map(g=>card(g,null,'',`<div class="rlist">${REPS.filter(r=>r.g===g).map(r=>{const off=r.te&&!nT;
  return `<div class="rrow"><div class="rtx"><b>${esc(r.n)}</b><span>${esc(r.d)}${off?' <i>Sem transferências ainda.</i>':''}</span>${(r.opts||[]).length?`<div class="ropts">${r.opts.map(([k,l,op])=>`<label>${esc(l)}<select class="inp" id="ro_${r.k}_${k}">${op.map(([v,t])=>`<option value="${v}">${esc(t)}</option>`).join('')}</select></label>`).join('')}</div>`:''}</div>
   <div class="racts">${btn('PDF','repPdf',s.id+':'+r.k,off?'':'em',IC.dl)}${r.csv?btn('Planilha','repCsv',s.id+':'+r.k,''):''}</div></div>`}).join('')}</div>`)).join('')}
