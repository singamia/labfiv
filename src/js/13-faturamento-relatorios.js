// ---------------- faturamento ----------------
VIEWS.fat=()=>{
 const f=S.f.fat;const segF=`<label>Situação${segH([['a','A faturar'],['f','Faturado'],['p','Painéis públicos']],f.mode,'fatMode')}</label>`+fsel('fat.cli','Cliente',cliOpts(),'Todos');
 if(f.mode==='p'){const PR=(DB.pub||[]).filter(p=>p.tipo!=='empresa').map(p=>({p,s:get('servicos',p.servicoId)})).filter(x=>x.s&&(!f.cli||x.s.clienteId===f.cli)).sort((a,b)=>b.s.data.localeCompare(a.s.data));
  return head({title:'Faturamento',sub:'Links públicos com os resultados de cada trabalho. Toque em um serviço para copiar o link, ver o QR code ou desativar.',filters:segF,facets:[['Painéis ativos',PR.filter(x=>x.p.ativo!==false).length],['Desativados',PR.filter(x=>x.p.ativo===false).length]]})+
  `<div class="pc">${pubBase()?'':`<div class="strip cri"><span>Abra o app pelo endereço publicado (GitHub Pages) para os links funcionarem.</span></div>`}${card('Painéis públicos',PR.length,'',tbl({rows:PR,key:x=>x.s.id,act:'fatDet',cols:[{h:'Serviço',f:x=>`<b>${seq(x.s)}</b><span class="sm">${br(x.s.data)}</span>`},{h:'Cliente',f:x=>esc(N.cli(x.s.clienteId))},{h:'Link',f:x=>`<span class="sm" style="overflow-wrap:anywhere">${esc(pubLink(x.p)||'—')}</span>`},{h:'Situação',f:x=>x.p.ativo===false?stt(['Desativado','cri']):stt(['Ativo','pos'])},{h:'Atualizado',f:x=>x.p.atualizado?new Date(x.p.atualizado).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'}):'—'}],empty:'Nenhum painel gerado ainda. Gere pelo botão “Gerar link e QR code” na cobrança de um serviço ou ao emitir a fatura.'}))}</div>`}
 const R=DB.servicos.filter(s=>(f.mode==='a'?!s.faturado&&servStats(s).n:!!s.faturado)&&(!f.cli||s.clienteId===f.cli)).sort((a,b)=>a.data.localeCompare(b.data));
 const tot=sum(R,s=>valor(s).v);const n=S.sel.fat.size;const P=DB.config.precos||{};
 const semPreco=!['opu','embriao','prenhez'].some(k=>Number(P[k]));
 return head({title:'Faturamento',sub:'Toque em um serviço para ver a cobrança detalhada e gerar a fatura em PDF.',filters:segF,
  facets:[['Serviços',R.length],['Valor total',brl(tot)]]})+
 `<div class="pc">${!logoOk()||!EMP().razao?`<div class="strip"><span>Cadastre o logotipo e os dados da empresa para eles saírem na fatura em PDF.</span><span class="sp"></span>${btn('Empresa e logotipo','go','bkp','',IC.gear)}</div>`:''}${semPreco?`<div class="strip cri"><span>A tabela de preços ainda não foi preenchida. Sem ela, os valores saem zerados.</span><span class="sp"></span>${btn('Tabela de preços','precos','','',IC.gear)}</div>`:''}${card(f.mode==='a'?'Serviços a faturar':'Serviços faturados',R.length,`<span class="muted">${n?n+' selecionado(s)':''}</span>`+btn('Tabela de preços','precos','','',IC.gear)+(f.mode==='a'?btn('Faturar selecionados','fatSel','','em'):btn('Estornar selecionados','unfatSel','','neg')),
  tbl({rows:R,key:s=>s.id,selName:'fat',act:'fatDet',cols:[{h:'Serviço',f:s=>`<b>${seq(s)}</b><span class="sm">${br(s.data)}</span>`},{h:'Cliente',f:s=>esc(N.cli(s.clienteId))},{h:'Modalidade',f:s=>esc(s.modalidade||'Embrião')},{h:'Embriões',n:1,f:s=>{const st=servStats(s);return st.embOk?nf(st.emb):'—'}},{h:'KM',n:1,f:s=>s.km?nf1(s.km):'—'},{h:'Valor',n:1,f:s=>`<b>${brl(valor(s).v)}</b>`},{h:'Situação',f:s=>(s.faturado?stt([(s.fat?.num?'Cobrança '+s.fat.num+' · ':'Faturado ')+br(s.faturado),'pos']):(servStats(s).embOk?stt(['Pronto','inf']):stt(['Parcial','cri'])))+(pubOn(s.id)?' <span class="st inf" title="Painel público ativo">Painel</span>':'')}],empty:'Nada aqui.'}))}</div>`;
};

// ---------------- relatórios ----------------
function relData(){
 const f=S.f.rel;const Sv=DB.servicos.filter(s=>inAno(s.data,f.ano)&&(!f.cli||s.clienteId===f.cli));const ids=new Set(Sv.map(s=>s.id));const A=DB.acas.filter(a=>ids.has(a.servicoId));
 const T=DB.tes.filter(t=>inAno(t.data,f.ano)&&(!f.cli||teGen(t).clienteId===f.cli));
 const grp=(keyF,lblF,Arr=A,TT=T,tKey=null)=>{const m=new Map();Arr.forEach(a=>{const k=keyF(a)||'—';if(!m.has(k))m.set(k,{k,l:lblF(k),n:0,oo:0,vi:0,cult:0,emb:0,te:0,d30:0,p30:0});const r=m.get(k);r.n++;r.oo+=totO(a);r.vi+=viav(a);if(a.emb!=null){r.cult+=cultOf(a);r.emb+=a.emb}});
  TT.forEach(t=>{const k=tKey?tKey(t):keyF(get('acas',t.acasId)||{});if(!m.has(k))return;const r=m.get(k);r.te++;if(t.p30==='P'||t.p30==='V'){r.d30++;if(t.p30==='P')r.p30++}});return [...m.values()].sort((a,b)=>b.emb-a.emb)};
 const touroOf=a=>get('semen',a.semenId)?.touroId;
 if(f.tipo==='touro')return {h:'Touro',r:grp(touroOf,N.tou,A,T,t=>teGen(t).touroId)};
 if(f.tipo==='doadora')return {h:'Doadora',r:grp(a=>a.doadoraId,N.doa,A,T,t=>teGen(t).doadoraId)};
 if(f.tipo==='mes')return {h:'Mês',r:grp(a=>get('servicos',a.servicoId).data.slice(0,7),k=>k.slice(5)+'/'+k.slice(0,4),A,T,t=>{const s=get('servicos',teGen(t).servicoId);return s?s.data.slice(0,7):'—'}).sort((a,b)=>a.k.localeCompare(b.k))};
 if(f.tipo==='vet')return {h:'Veterinário OPU',r:grp(a=>get('servicos',a.servicoId).vetId,N.eq,A,T,t=>get('servicos',teGen(t).servicoId)?.vetId)};
 if(f.tipo==='cli')return {h:'Cliente',r:grp(a=>get('servicos',a.servicoId).clienteId,N.cli,A,T,t=>teGen(t).clienteId)};
 return {h:'',r:[]};
}
VIEWS.rel=()=>{
 const {h,r}=relData();
 return head({title:'Relatórios de produção',filters:`<label>Agrupar por${segH([['touro','Touro'],['doadora','Doadora'],['mes','Mês'],['vet','Veterinário'],['cli','Cliente']],S.f.rel.tipo,'relTipo')}</label>`+fsel('rel.ano','Ano',anoOpts(),'Todos')+fsel('rel.cli','Cliente',cliOpts(),'Todos')})+
 `<div class="pc">${card('Produção por '+h.toLowerCase(),r.length,btn('Copiar CSV','csvRel','','',IC.copy),tbl({rows:r,key:x=>x.k,cols:[{h,f:x=>`<b>${esc(x.l)}</b>`},{h:'Aspirações',n:1,f:x=>x.n},{h:'Oócitos',n:1,f:x=>nf(x.oo)},{h:'Viáveis',n:1,f:x=>nf(x.vi)},{h:'Viáv./aspir.',n:1,f:x=>x.n?nf1(x.vi/x.n):'—'},{h:'Embriões',n:1,f:x=>nf(x.emb)},{h:'Blasto',n:1,f:x=>`<b>${pct(x.emb,x.cult)}</b>`},{h:'TEs',n:1,f:x=>x.te},{h:'Prenhez P30',n:1,f:x=>pct(x.p30,x.d30)+(x.d30?` <span class="muted">(${x.d30})</span>`:'')}],
  foot:r.length?['Total',sum(r,x=>x.n),nf(sum(r,x=>x.oo)),nf(sum(r,x=>x.vi)),'',nf(sum(r,x=>x.emb)),pct(sum(r,x=>x.emb),sum(r,x=>x.cult)),sum(r,x=>x.te),pct(sum(r,x=>x.p30),sum(r,x=>x.d30))]:null,empty:'Sem dados no período.'}))}</div>`;
};

