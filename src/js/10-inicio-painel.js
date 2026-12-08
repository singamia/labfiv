// ---------------- launchpad ----------------
function setupCard(){if(LS.get('labfiv.setupHide',false))return '';const P=DB.config.precos||{};
 const st=[['Dados da empresa e logotipo','Saem na fatura e no topo do app',!!(EMP().razao&&logoOk()),'go','bkp'],['Tabela de preços','Taxa de serviço, embrião, km, descarte e prenhez',['opu','embriao','prenhez'].some(k=>Number(P[k])>0),'precos',''],
  ['Equipe','Veterinários, técnicos e responsáveis pela TE',DB.equipe.length>0,'go','equipe'],['Cadastros','Clientes, touros, locais e centrais',DB.clientes.length>0&&DB.touros.length>0,'go','clientes']];
 const ok=st.filter(x=>x[2]).length;if(ok===st.length)return '';
 return `<section class="card setup"><div class="tbar"><h2>Primeiros passos <em>${ok}/${st.length}</em></h2>${btn('Ocultar','setupHide','','tr')}</div><div class="sbar"><i style="width:${ok/st.length*100}%"></i></div>
 ${st.map(([t,d,done,a,id])=>`<div class="srow${done?' done':''}"><span class="sck">${done?'<svg viewBox="0 0 16 16"><path d="M3.5 8.5l3 3 6-7"/></svg>':''}</span><div><b>${t}</b><small>${d}</small></div>${done?'<span class="st pos">Feito</span>':btn('Abrir',a,id)}</div>`).join('')}</section>`}
function hero(nServ){const E=EMP(),nome=E.razao||DB.config.lab||'Lab FIV',h=new Date().getHours();
 const sd=(h<12?'Bom dia':h<18?'Boa tarde':'Boa noite')+' · '+new Date().toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'}).replace(/^./,c=>c.toUpperCase());
 const info=[E.mapa?'Registro MAPA '+E.mapa:'',E.cnpj?'CNPJ '+E.cnpj:'',E.cidade].filter(Boolean);
 return `<section class="hero" style="--brand:${corRel()}"><div class="hlogo">${logoOk()?`<img src="${DB.config.logo}" alt="${esc(nome)}">`:`<button class="hadd" data-a="go" data-id="bkp">${IC.up}<span>Adicionar o logotipo da empresa</span></button>`}</div>
 <div class="htx"><p class="hk">${esc(sd)}</p><h1>${esc(nome)}</h1><p>Gestão de reprodução in vitro · ${pl(nServ,'serviço','serviços')} em ${YR}</p>${info.length?`<p class="hs">${info.map(x=>`<span>${esc(x)}</span>`).join('')}</p>`:''}</div></section>`}
function tile({t,s,v,u,c,f,h,ic,wide,mini}){return `<button class="tile${wide?' wide':''}" data-a="go" data-id="${h}"><h3>${t}</h3>${s?`<p>${s}</p>`:''}${mini?`<div class="mini">${mini}</div>`:`<div class="tc">${ic?`<span class="ti"><svg viewBox="${ic==='doa'?'0 0 54 32':'0 0 32 32'}">${TI[ic]}</svg></span>`:'<span></span>'}${v!=null?`<span class="kv ${c||''}">${v}${u?`<small>${u}</small>`:''}</span>`:''}</div>`}${f?`<div class="tf">${f}</div>`:''}</button>`}
const VIEWS={};
VIEWS.home=()=>{
 const Sv=DB.servicos.filter(s=>inAno(s.data,YR));const A=DB.acas.filter(a=>Sv.some(s=>s.id===a.servicoId));
 const vi=sum(A,viav),emb=sum(A,a=>a.emb),cult=sum(A,cultOf);
 const T=DB.tes.filter(t=>inAno(t.data,YR));const d30=T.filter(t=>t.p30==='P'||t.p30==='V');const p30=d30.filter(t=>t.p30==='P').length;
 const pd=pendDiag();const cult_=DB.servicos.filter(s=>['Em cultivo','D7 a lançar','Embriões a destinar'].includes(servStatus(s)[0])).length;
 const estE=sum(DB.estoque,e=>Math.max(0,estSaldo(e))),estS=sum(DB.semen,l=>Math.max(0,semSaldo(l)));
 const aF=DB.servicos.filter(s=>!s.faturado&&servStats(s).embOk);const vaF=sum(aF,s=>valor(s).v);
 const recL=DB.receptoras.filter(recLivre).length;
 const funnel=[['Viáveis',vi,vi],['Cultivados',cult,vi],['Embriões',emb,vi]];
 const mx=Math.max(vi,1);
 return `
 <div class="lp">${hero(Sv.length)}${setupCard()}
 <h2>Visão geral ${YR}</h2><div class="tiles">
  ${tile({t:'Produção de embriões',s:'Oócitos viáveis → embriões',h:'dash',wide:1,mini:funnel.map(([l,v])=>`<div class="mr"><span>${l}</span><span class="mb"><i style="width:${(v/mx*100).toFixed(1)}%"></i></span><b>${nf(v)}</b></div>`).join('')+`<div class="mr"><span>Blastocistos</span><span></span><b>${pct(emb,cult)}</b></div>`})}
  ${tile({t:'Taxa de blastocisto',s:'Embriões / cultivados',v:cult?Math.round(emb/cult*100):'—',u:'%',c:'inf',f:nf(emb)+' embriões',h:'dash'})}
  ${tile({t:'Prenhez P30',s:'Sobre palpadas',v:d30.length?Math.round(p30/d30.length*100):'—',u:'%',c:'pos',f:p30+' de '+d30.length+' palpadas',h:'rel'})}
  ${tile({t:'Viáveis por doadora',s:'Média por aspiração',v:A.length?nf1(vi/A.length):'—',f:pl(A.length,'aspiração','aspirações'),h:'dash'})}
 </div>
 <h2>Operação</h2><div class="tiles">
  ${tile({t:'Serviços',s:'OPU, FIV e cultivo',v:cult_,c:cult_?'inf':'',f:'em andamento',ic:'serv',h:'serv'})}
  ${tile({t:'Transferências',s:'TE a fresco e descongelados',v:nf(T.length),f:'em '+YR,ic:'te',h:'te'})}
  ${tile({t:'Diagnósticos',s:'P30, P60 e sexagem',v:pd,c:pd?'cri':'pos',f:pd?'no prazo para palpar':'nada pendente',ic:'diag',h:'diag'})}
  ${tile({t:'Protocolos',s:'Sincronização de receptoras',v:recL,f:'receptoras livres',ic:'prot',h:'prot'})}
 </div>
 <h2>Estoque</h2><div class="tiles">
  ${tile({t:'Embriões',s:'Congelados e vitrificados',v:nf(estE),f:'em botijão',ic:'emb',h:'emb'})}
  ${tile({t:'Sêmen',s:'Doses por partida',v:nf1(estS),u:'doses',f:pl(DB.semen.filter(l=>semSaldo(l)<=5).length,'partida baixa','partidas baixas'),ic:'sem',h:'sem'})}
 </div>
 <h2>Gestão e análise</h2><div class="tiles">
  ${tile({t:'Dashboard',s:'Aspiração, embrião e TE',ic:'dash',h:'dash'})}
  ${tile({t:'Relatórios',s:'Por touro, doadora, mês, equipe',ic:'rel',h:'rel'})}
  ${tile({t:'Conexão AWS',s:CL.cfg?(CL.auth?(CST[CL.st]||CST[''])[0]:'Entre para sincronizar'):'Dados na nuvem e em vários aparelhos',v:CL.cfg&&pend()?pend():null,c:'inf',f:CL.cfg?(pend()?'alterações a enviar':(CL.last?'última: '+new Date(CL.last).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}):'')):'não conectado',ic:'cloud',h:'nuvem'})}
  ${tile({t:'Faturamento',s:'Serviços a faturar',v:vaF>=1000?nf1(vaF/1000):nf(vaF),u:vaF>=1000?'k':'',c:'inf',f:'R$ · '+pl(aF.length,'serviço','serviços'),ic:'fat',h:'fat'})}
 </div>
 <h2>Cadastros</h2><div class="tiles">
  ${tile({t:'Clientes',v:DB.clientes.length,ic:'cli',h:'clientes'})}
  ${tile({t:'Doadoras',v:DB.doadoras.length,ic:'doa',h:'doadoras'})}
  ${tile({t:'Receptoras',v:DB.receptoras.length,f:recL+' livres',ic:'rec',h:'receptoras'})}
  ${tile({t:'Touros',v:DB.touros.length,ic:'tou',h:'touros'})}
  ${tile({t:'Equipe',s:'Veterinários, técnicos, TE',v:DB.equipe.length,ic:'eq',h:'equipe'})}
  ${tile({t:'Locais',s:'Fazendas de OPU e TE',v:DB.locais.length,ic:'loc',h:'locais'})}
  ${tile({t:'Centrais',s:'Coleta de sêmen e TE',v:DB.centrais.length,ic:'cen',h:'centrais'})}
  ${tile({t:'Backup e configurações',s:'Preços, prazos, dados',ic:'bkp',h:'bkp'})}
 </div></div>`;
};

// ---------------- dashboard ----------------
VIEWS.dash=()=>{
 const f=S.f.dash;const Sv=DB.servicos.filter(s=>inAno(s.data,f.ano)&&(!f.cli||s.clienteId===f.cli));const ids=new Set(Sv.map(s=>s.id));
 const A=DB.acas.filter(a=>ids.has(a.servicoId));const doad=A.length;
 const oo=sum(A,totO),vi=sum(A,viav),cult=sum(A,cultOf),cliv=sum(A,a=>a.cliv),emb=sum(A,a=>a.emb);
 const teF=sum(A,a=>teFresh(a.id)),cg=sum(A,a=>congQ(a.id)),desc=sum(A,a=>a.desc),ne=sum(A,a=>a.naoEnv);
 const T=DB.tes.filter(t=>inAno(t.data,f.ano)&&(!f.cli||teGen(t).clienteId===f.cli));
 const pal30=T.filter(t=>t.p30==='P'||t.p30==='V'),p30=pal30.filter(t=>t.p30==='P');const pal60=p30.filter(t=>t.p60),p60=pal60.filter(t=>t.p60==='P');
 const fe=p60.filter(t=>t.sexo==='F').length,ma=p60.filter(t=>t.sexo==='M').length,ab=pal60.length-p60.length;
 const K={asp:[['Serviços',nf(Sv.length)],['Doadoras aspiradas',nf(doad)],['Doadoras por serviço',Sv.length?nf1(doad/Sv.length):'—'],['Oócitos totais',nf(oo)],['Oócitos viáveis',nf(vi)],['Viáveis',pct(vi,oo)],['Oócitos cultivados',nf(cult)],['Totais por serviço',Sv.length?nf1(oo/Sv.length):'—'],['Totais por doadora',doad?nf1(oo/doad):'—'],['Viáveis por serviço',Sv.length?nf1(vi/Sv.length):'—'],['Viáveis por doadora',doad?nf1(vi/doad):'—']],
  emb:[['Embriões (D7/D8)',nf(emb)],['Blastocisto (s/ cultivados)',pct(emb,cult)],['Clivagem (s/ cultivados)',pct(cliv,cult)],['Transferidos a fresco',nf(teF)],['Congelados / vitrificados',nf(cg)],['Descartados',nf(desc)],['Não envasados',nf(ne)],['Estoque de embriões',nf(sum(DB.estoque.filter(e=>!f.cli||estGen(e).clienteId===f.cli),e=>Math.max(0,estSaldo(e))))],['Estoque de sêmen',nf1(sum(DB.semen.filter(l=>!f.cli||l.clienteId===f.cli||!l.clienteId),l=>Math.max(0,semSaldo(l))))+' doses']],
  te:[['Transferências',nf(T.length)],['Palpadas P30',nf(pal30.length)],['Prenhez P30',nf(p30.length)],['Taxa de prenhez P30',pct(p30.length,pal30.length)],['Palpadas P60',nf(pal60.length)],['Prenhez P60',nf(p60.length)],['Fêmeas',nf(fe)],['Machos',nf(ma)],['Absorção',nf(ab)],['Taxa de absorção',pct(ab,pal60.length)]]}[f.et];
 const rows=[['Oócitos totais',oo,null],['Oócitos viáveis',vi,pct(vi,oo)],['Cultivados',cult,pct(cult,vi)],['Clivados D3',cliv,pct(cliv,cult)],['Embriões (D7/D8)',emb,pct(emb,cult)],['Transferidos',T.length,null,1],['Prenhes P30',p30.length,pct(p30.length,pal30.length),1],['Prenhes P60',p60.length,pct(p60.length,pal60.length),1]];const mx=Math.max(oo,1);
 const meses=Array.from({length:12},(_,i)=>{const m=pad(i+1);const ss=Sv.filter(s=>s.data.slice(5,7)===m);const aa=A.filter(a=>ss.some(s=>s.id===a.servicoId));return {m:['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'][i],e:sum(aa,a=>a.emb),v:sum(aa,viav)}});const mm=Math.max(1,...meses.map(x=>x.e));
 return head({title:'Dashboard de produção',sub:'Indicadores por etapa, no formato do laboratório',filters:fsel('dash.ano','Ano',anoOpts(),'Todos')+fsel('dash.cli','Cliente',cliOpts(),'Todos')+`<label>Etapa${segH([['asp','Aspiração'],['emb','Embrião'],['te','Transferência']],f.et,'dashEt')}</label>`})+
 `<div class="pc"><div class="kg">${K.map(([l,v])=>`<div class="kc"><span>${l}</span><b>${v}</b></div>`).join('')}</div>
 <div class="cols"><section class="card"><div class="tbar"><h2>Cascata do oócito à prenhez</h2></div><div class="bars">${rows.map(([l,v,p,c])=>`<div class="brow"><span class="lb">${l}</span><span class="bt"><i class="${c?'p':''}" style="width:${Math.min(100,v/mx*100).toFixed(1)}%"></i></span><span class="vl">${nf(v)}${p?`<small>${p}</small>`:''}</span></div>`).join('')}</div></section>
 <section class="card"><div class="tbar"><h2>Embriões por mês</h2></div><div class="vbars">${meses.map(x=>`<div class="vb">${x.e?`<b>${x.e}</b>`:''}<i style="height:${(x.e/mm*130).toFixed(0)}px"></i></div>`).join('')}</div><div class="vlab">${meses.map(x=>`<span>${x.m}</span>`).join('')}</div></section></div></div>`;
};

