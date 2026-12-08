// ---------------- transferências ----------------
VIEWS.te=()=>{
 const f=S.f.te,q=f.q.trim().toLowerCase();
 const F={'':()=>true,ag:t=>!t.lib&&(!t.p30||t.p30==='R'),pr:t=>t.p30==='P'&&t.p60!=='A',vz:t=>t.p30==='V'||t.p60==='A',sx:t=>!!t.sexo};
 const R=DB.tes.filter(t=>(!f.cli||teGen(t).clienteId===f.cli)&&F[f.st](t)&&(!q||[N.rec(t.receptoraId),embLbl(teGen(t))].join(' ').toLowerCase().includes(q)));
 return head({title:'Transferências de embriões',filters:fq('te.q','Pesquisar','Receptora, doadora ou touro')+fsel('te.cli','Cliente',cliOpts(),'Todos')+fsel('te.st','Situação',[['ag','Aguardando diagnóstico'],['pr','Prenhes'],['vz','Vazias / absorção'],['sx','Sexadas']],'Todas')})+
 `<div class="pc">${card('Transferências',R.length,btn('Nova TE','newTE','','em',IC.plus),teTable(R))}</div>`;
};

// ---------------- diagnósticos (worklist) ----------------
VIEWS.diag=()=>{
 const f=S.f.diag,d30=DB.config.d30,d60=DB.config.d60;
 const base=DB.tes.filter(t=>!t.lib&&(!f.cli||teGen(t).clienteId===f.cli));
 const L30=base.filter(t=>!t.p30||t.p30==='R'),L60=base.filter(t=>t.p30==='P'&&!t.p60);
 const L=(f.mode==='30'?L30:L60).filter(t=>!f.dt||t.data===f.dt).sort((a,b)=>a.data.localeCompare(b.data));
 const due=f.mode==='30'?d30:d60;const n=S.sel.diag.size;
 const dates=[...new Set((f.mode==='30'?L30:L60).map(t=>t.data))].sort().map(d=>[d,br(d)]);
 const acts=f.mode==='30'?btn('Prenhe','dg','P30:P','pos')+btn('Retoque','dg','P30:R','cri')+btn('Vazia','dg','P30:V','neg'):btn('Fêmea','dg','P60:F','pos')+btn('Macho','dg','P60:M','pos')+btn('Prenhe s/ sexagem','dg','P60:P','')+btn('Absorção','dg','P60:A','neg');
 return head({title:'Diagnósticos de gestação',sub:'Idade gestacional = dias desde a TE + 7. Selecione as receptoras e aplique o resultado em lote.',filters:`<label>Etapa${segH([['30','P30 · prenhez ('+L30.length+')'],['60','P60 · sexagem ('+L60.length+')']],f.mode,'dgMode')}</label>`+fsel('diag.cli','Cliente',cliOpts(),'Todos')+fsel('diag.dt','Data da TE',dates,'Todas')+`<label>Data do diagnóstico<input class="inp" type="date" id="dgData" value="${today()}"></label>`})+
 `<div class="pc">${card(f.mode==='30'?'Receptoras para P30':'Receptoras para P60 e sexagem',L.length,`<span class="muted">${n?n+' selecionada(s)':''}</span>`+acts,tbl({rows:L,key:t=>t.id,selName:'diag',cols:[{h:'Receptora',f:t=>`<b>${esc(N.rec(t.receptoraId))}</b>`},{h:'Cliente',f:t=>esc(N.cli(teGen(t).clienteId))},{h:'Embrião',f:t=>esc(embLbl(teGen(t)))},{h:'Data TE',f:t=>br(t.data)},
  {h:'Gestação',n:1,f:t=>{const g=gest(t);return `<span class="tag ${diff(t.data,today())>=due?'cri':'non'}">${g} dias</span>`}},{h:'Resultado atual',f:t=>stt(teSt(t))}],empty:'Nenhuma receptora aguardando este diagnóstico.'}))}</div>`;
};

// ---------------- protocolos ----------------
VIEWS.prot=()=>{
 const f=S.f.prot;const R=DB.protocolos.filter(p=>!f.cli||p.clienteId===f.cli).sort((a,b)=>b.data.localeCompare(a.data));
 return head({title:'Protocolos de receptoras',sub:'Sincronização das receptoras para receber embriões',filters:fsel('prot.cli','Cliente',cliOpts(),'Todos')})+
 `<div class="pc">${card('Protocolos',R.length,btn('Criar','newProt','','em',IC.plus),tbl({rows:R,key:p=>p.id,act:'editProt',cols:[{h:'Data D0',f:p=>`<b>${br(p.data)}</b>`},{h:'Protocolo',f:p=>esc(p.modelo||'—')},{h:'Cliente',f:p=>`${esc(N.cli(p.clienteId))}<span class="sm">${esc(N.loc(p.localId))}</span>`},{h:'Veterinário',f:p=>esc(N.eq(p.vetId))},
  {h:'Serviço',f:p=>p.servicoId?esc(seq(get('servicos',p.servicoId)||{num:0})):'—'},{h:'Receptoras',n:1,f:p=>p.receptoras.length},{h:'Transferidas',n:1,f:p=>p.receptoras.filter(r=>DB.tes.some(t=>t.receptoraId===r&&t.data>=p.data)).length},{h:'Aproveitamento',n:1,f:p=>pct(p.receptoras.filter(r=>DB.tes.some(t=>t.receptoraId===r&&t.data>=p.data)).length,p.receptoras.length)}],empty:'Nenhum protocolo.'}))}</div>`;
};

// ---------------- estoque de embriões ----------------
VIEWS.emb=()=>{
 const f=S.f.emb;const R=DB.estoque.filter(e=>estSaldo(e)>0&&(!f.cli||estGen(e).clienteId===f.cli)&&(!f.tipo||e.tipo===f.tipo)).sort((a,b)=>b.data.localeCompare(a.data));
 return head({title:'Estoque de embriões',filters:fsel('emb.cli','Cliente',cliOpts(),'Todos')+fsel('emb.tipo','Tipo',[['DT','Congelado (DT)'],['VT','Vitrificado (VT)']],'Todos')})+
 `<div class="pc">${card('Embriões em estoque',sum(R,estSaldo),btn('Entrada manual','newEst','','',IC.plus)+btn('Transferir','newTE','E:','em',IC.te),tbl({rows:R,key:e=>e.id,cols:[{h:'Doadora × touro',f:e=>`<b>${esc(embLbl(estGen(e)))}</b><span class="sm">${e.acasId?esc(seq(get('servicos',acasGen(get('acas',e.acasId)).servicoId)||{num:0})):'Entrada manual'}</span>`},{h:'Cliente',f:e=>esc(N.cli(estGen(e).clienteId))},
  {h:'Tipo',f:e=>tag(e.tipo==='VT'?['Vitrificado','inf']:['Congelado DT','non'])},{h:'Classe',f:e=>esc(e.cls||'—')},{h:'Modalidade',f:e=>esc(e.modalidade||'Convencional')},{h:'Congelamento',f:e=>br(e.data)},{h:'Botijão / caneco / raque',f:e=>esc([e.botijao,e.caneco,e.raque].filter(Boolean).join(' / ')||'—')},{h:'Entrada',n:1,f:e=>e.qtd},{h:'Saldo',n:1,f:e=>`<b>${estSaldo(e)}</b>`},
  {h:'',f:e=>`<span class="nw"><button class="btn tr" data-a="newTE" data-id="E:${e.id}">${IC.te}TE</button><button class="btn tr" data-a="baixaEst" data-id="${e.id}">Baixa</button></span>`}],empty:'Nenhum embrião em estoque.'}))}</div>`;
};

// ---------------- estoque de sêmen ----------------
VIEWS.sem=()=>{
 const f=S.f.sem,q=f.q.trim().toLowerCase();
 const R=DB.semen.filter(l=>!(l.hist&&semSaldo(l)<=0)).filter(l=>(!f.cli||l.clienteId===f.cli)&&(!q||[N.tou(l.touroId),l.partida,l.central].join(' ').toLowerCase().includes(q))).sort((a,b)=>N.tou(a.touroId).localeCompare(N.tou(b.touroId)));
 return head({title:'Estoque de sêmen',filters:fq('sem.q','Pesquisar','Touro, partida ou central')+fsel('sem.cli','Proprietário',[['','—'],...cliOpts()].slice(1),'Todos'),facets:[['Partidas',R.length],['Doses em estoque',nf1(sum(R,l=>Math.max(0,semSaldo(l))))]]})+
 `<div class="pc">${card('Partidas',R.length,btn('Importar','importMerge','','',IC.up)+btn('Extrato em PDF','semPdf','','',IC.dl)+btn('Novo sêmen','newSem','','em',IC.plus),tbl({rows:R,key:l=>l.id,act:'extrato',cols:[{h:'Touro',f:l=>`<b>${esc(N.tou(l.touroId))}</b><span class="sm">Partida ${esc(l.partida)}${l.central?' · '+esc(l.central):''}</span>`},{h:'Proprietário',f:l=>esc(l.clienteId?N.cli(l.clienteId):'Laboratório')},
  {h:'Tipo',f:l=>esc((l.tipo?l.tipo+' · ':'')+(l.modalidade||'Convencional')+(l.sexo?' '+l.sexo:''))},{h:'Botijão / caneco',f:l=>esc([l.botijao,l.caneco].filter(Boolean).join(' / ')||'—')},{h:'Entradas',n:1,f:l=>nf1(semE(l.id))},{h:'Uso FIV',n:1,f:l=>nf1(semFIV(l.id))},{h:'Outras saídas',n:1,f:l=>nf1(semS(l.id))},
  {h:'Saldo',n:1,f:l=>{const v=semSaldo(l);return tag([nf1(v),v<=0?'neg':v<=5?'cri':'pos'])}}],empty:'Nenhum sêmen cadastrado.'}))}</div>`;
};

