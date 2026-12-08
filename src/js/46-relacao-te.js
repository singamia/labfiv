// ---------------- relação de transferência (PDF, A4 retrato) ----------------
// Mesmo modelo da NetBovino: cabeçalho do serviço, uma linha por receptora com a classe do embrião,
// colunas em branco para anotar no campo (OVA, P30, P60, SX, OBS) e o resumo de diagnósticos no fim.
// linhas da relação: filtros de P30/P60, ordem (acasalamento ou receptora) e numeração (padrão, reinicia por acasalamento, campo ordem, sequencial)
function lteRows(s,o={}){const A=acasOf(s.id),ord=new Map(A.map((a,i)=>[a.id,i]));const fil=(v,m)=>!m||m==='N'||(m==='S'?v==='P':(v==='P'||!v));
 let T=tesOfServ(s.id).map((t,i)=>({t,i:DB.tes.indexOf(t)})).filter(x=>fil(x.t.p30,o.p30)&&fil(x.t.p60,o.p60)&&(!o.dia||o.dia==='T'||teDia(x.t)===o.dia));
 const rec=t=>String(N.rec(t.receptoraId));
 T.sort(o.ord==='rec'?(p,q)=>rec(p.t).localeCompare(rec(q.t),'pt-BR',{numeric:true}):o.num==='S'?(p,q)=>p.i-q.i:(p,q)=>(ord.get(p.t.acasId)??999)-(ord.get(q.t.acasId)??999)||String(p.t.data).localeCompare(String(q.t.data))||p.i-q.i);
 const cnt={};return T.map((x,k)=>{const t=x.t,a=get('acas',t.acasId);let n=k+1;if(o.num==='R'){cnt[t.acasId]=(cnt[t.acasId]||0)+1;n=cnt[t.acasId]}else if(o.num==='O')n=a?.ordem??((ord.get(t.acasId)??-1)+1);
  return {t,n,e:t.estoqueId?get('estoque',t.estoqueId):null}})}
function lteCsv(s,o={}){const L=o.col==='L';const h=['SEQ.','CLASSE','DOADORA','RAÇA DOADORA','RGD DOADORA','TOURO','RAÇA TOURO','RGD TOURO','RECEPTORA','OVA',...(L?['LACRADOR']:['P30','P60','SX']),o.last==='parto'?'PREV. PARTO':'OBS.'];
 const rows=lteRows(s,o).map(({t,n,e})=>{const g=teGen(t),dd=get('doadoras',g.doadoraId)||{},to=get('touros',g.touroId)||{};
  return [n,teCls(t),N.doaN(g.doadoraId),dd.raca||'',dd.rgd||'',to.nome||'',to.raca||'',to.rgd||'',N.rec(t.receptoraId),teOva(t),...(L?[e?.lacrador||'']:[t.p30||'',t.p60||'',t.sexo||'']),o.last==='parto'?(t.p30==='P'&&t.p60!=='A'?br(addD(t.data,276)):''):[e?'EMBRIÃO '+e.tipo:'',t.obs||''].filter(Boolean).join(' · ')]});
 return '\ufeff'+['Relação de transferência · '+seq(s)+' · '+N.cli(s.clienteId),'',h.join(';'),...rows.map(r=>r.map(csvq).join(';'))].join('\r\n')}
async function relTEBlob(s,o={}){const cfg=DB.config,E=EMP(),cor=corRel(),d=Pdf(true),L=24,RR=d.W-24,LIM=716,n2=x=>Number(x||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
 const logo=logoOk()?await logoJpeg(cfg.logo):null,base=etapa(s,'d7'),LR=lteRows(s,o),T=LR.map(r=>r.t);
 const resp=[...new Set(T.map(t=>t.respId).filter(Boolean))].map(N.eq).join(', ')||(s.respId?N.eq(s.respId):'');
 const nm=id=>id?N.eq(id):'',per=(a,b)=>br(addD(base,a))+' a '+br(addD(base,b));
 const LAC=o.col==='L',PARTO=o.last==='parto';
 const C=[{h:'SEQ.',w:22,c:1},{h:'',w:18,c:1},{h:'DOADORA / RAÇA',w:110},{h:'RGD',w:52},{h:'TOURO / RAÇA',w:92},{h:'RGD',w:62},{h:'RECEPTORA',w:50},{h:'OVA',w:24,c:1},...(LAC?[{h:'LACRADOR',w:68}]:[{h:'P30',w:18,c:1},{h:'P60',w:18,c:1},{h:'SX',w:16,c:1}]),{h:PARTO?'PREV. PARTO':'OBS.',w:0}];
 let x=L;C.forEach((k,i)=>{k.x=x;if(i===C.length-1)k.w=RR-x;x+=k.w});
 const put=(k,y,t,o={})=>k.c?d.text(k.x+k.w/2,y,t,Object.assign({align:'c',max:k.w-2},o)):d.text(k.x+3,y,t,Object.assign({max:k.w-5},o));
 const top=()=>{d.page();
  if(logo){const bw=110,bh=46,k=Math.min(bw/logo.w,bh/logo.h);d.image(logo,L+2,14+(bh-logo.h*k)/2,logo.w*k,logo.h*k)}
  d.text(d.W/2,32,E.razao||cfg.lab||'Lab FIV',{size:11,align:'c',max:260});d.text(d.W/2,54,'RELAÇÃO DE TRANSFERÊNCIA',{size:11,align:'c',bold:1});
  d.text(RR,24,'Emissão: '+br(today()),{size:9,align:'r'});if(E.mapa)d.text(RR,54,'REG.MAPA  '+E.mapa,{size:7.5,align:'r'});
  d.line(L,64,RR,64,{w:1.2,color:cor});
  const lb=(xx,y,l,v,mx)=>{d.text(xx,y,l,{size:7.5,color:'#333333'});d.text(xx+tw(pdfTxt(l),7.5)+4,y,v||'',{size:7.5,max:mx})};
  const X2=300,X3=410;let y=76;
  lb(L+2,y,'CLIENTE:',N.cli(s.clienteId),X2-L-60);lb(X2,y,'DATA OPU:',br(s.data),100);lb(X3,y,'MANIP.:',s.manip||'',RR-X3-40);y+=12;
  lb(L+2,y,'LOCAL OPU:',N.loc(s.localId),X3-L-60);lb(X3,y,'DATA BASE TE:',br(base),90);y+=12;
  lb(L+2,y,'RESP. OPU:',nm(s.vetId),X3-L-60);lb(X3,y,'RESP. TE:',resp,RR-X3-44);y+=12;
  lb(L+2,y,'TÉC. ENVASE:',RP.tecEnv(s),X3-L-70);lb(X3,y,'AUX. ENVASE:',RP.auxEnv(s),RR-X3-60);y+=12;
  lb(L+2,y,'PREV. PARTO:',br(addD(base,276)),90);lb(L+150,y,'PREV. DG:',per(cfg.d30,cfg.d30+10),130);lb(X3,y,'PREV. SX:',per(cfg.d60,cfg.d60+10),130);y+=6;
  d.line(L,y,RR,y,{w:.6,color:cor});y+=11;lb(L+2,y,'LOCAL DE TE:',N.loc(s.localId),RR-L-80);y+=6;
  d.rect(L,y,RR-L,13,tint(cor,.16));C.forEach(k=>put(k,y+9,k.h,{bold:1,size:6.8}));return y+13};
 let y=top();const H=22;
 if(!T.length){d.text(L+3,y+14,'Nenhuma transferência lançada neste serviço.',{size:8,color:'#555555'});y+=24}
 LR.forEach(({t,n:sq,e},i)=>{if(y+H>LIM)y=top();const g=teGen(t),dd=get('doadoras',g.doadoraId)||{},to=get('touros',g.touroId)||{};
  if(i%2)d.rect(L,y,RR-L,H,'#f3f3f3');
  const obs=[e?'EMBRIÃO '+(e.tipo==='VT'?'VT':'DT'):'',t.obs||''].filter(Boolean).join(' · ');
  put(C[0],y+9,String(sq),{size:7});put(C[1],y+9,teCls(t),{size:7,bold:1});
  put(C[2],y+9,N.doaN(g.doadoraId)+(dd.raca?' ('+dd.raca+')':''),{size:6.5});put(C[3],y+9,dd.rgd||'',{size:6.5});
  put(C[4],y+9,to.nome||N.tou(g.touroId),{size:6.5});if(to.raca)put(C[4],y+17,'('+to.raca+')',{size:6.3,color:'#555555'});put(C[5],y+9,to.rgd||'',{size:6.5});
  put(C[6],y+9,N.rec(t.receptoraId),{size:7.5});put(C[7],y+9,teOva(t),{size:7.5});
  const last=C[C.length-1];if(LAC)put(C[8],y+9,e?.lacrador||'',{size:6.8});else{put(C[8],y+9,t.p30||'',{size:7.5,bold:1});put(C[9],y+9,t.p60||'',{size:7.5,bold:1});put(C[10],y+9,t.sexo||'',{size:7.5,bold:1})}
  put(last,y+9,PARTO?(t.p30==='P'&&t.p60!=='A'?br(addD(t.data,276)):''):obs,{size:PARTO?7:6.3});
  C.slice(1).forEach(k=>d.line(k.x,y,k.x,y+H,{w:.4,color:'#9a9a9a'}));d.line(L,y,L,y+H,{w:.4,color:'#9a9a9a'});d.line(RR,y,RR,y+H,{w:.4,color:'#9a9a9a'});d.line(L,y+H,RR,y+H,{w:.4,color:'#9a9a9a'});y+=H});
 // resumo (diagnósticos já lançados; antes do P30 sai tudo zerado, como na ficha de campo)
 const n=T.length,p30=T.filter(t=>t.p30),pr=T.filter(t=>t.p30==='P').length,ret=T.filter(t=>t.p30==='R').length,p60=T.filter(t=>t.p60),sx=T.filter(t=>t.sexo),fe=T.filter(t=>t.sexo==='F').length,ma=T.filter(t=>t.sexo==='M').length,ab=T.filter(t=>t.p60==='A').length;
 const pc=(a,b)=>n2(b?a*100/b:0);
 if(y+124>812)y=top();y+=14;const cw=(RR-L)/5;
 [[['Nº embriões:',n],['Nº receptoras:',new Set(T.map(t=>t.receptoraId)).size],['Nº fêmea:',fe],['Nº macho:',ma],['Nº absorção:',ab]],
  [['Palpadas P30:',p30.length],['Nº prenhez:',pr],['Nº retoque:',ret],['Não avaliadas:',n-p30.length],['(%) Prenhez:',pc(pr,p30.length)]],
  [['Palpadas P60:',p60.length],['Nº sexagem:',sx.length],['Nº retoque:',T.filter(t=>t.p60==='R').length],['Não avaliadas:',n-p60.length],['(%) Sexagem:',pc(sx.length,p60.length)]]].forEach(r=>{
  r.forEach(([l,v],j)=>{const xx=L+2+j*cw;d.text(xx,y,l,{size:8,color:'#333333'});d.text(xx+cw-12,y,String(v),{size:8,align:'r',bold:1})});y+=13});
 d.line(L,y-6,RR,y-6,{w:.6,color:cor});y+=8;
 d.text(L+2,y,'Embriões levados a campo:',{size:8});d.line(L+112,y+2,L+200,y+2,{w:.4,color:'#555555'});y+=18;
 d.text(L+2,y,'Embriões transferidos:',{size:8});d.line(L+100,y+2,L+150,y+2,{w:.4,color:'#555555'});d.text(L+160,y,'Data: ___/___/_____',{size:8});
 d.text(L+262,y,'Ass.:',{size:8});d.line(L+284,y+2,RR,y+2,{w:.4,color:'#555555'});y+=24;d.text(L+262,y,'Ass.:',{size:8});d.line(L+284,y+2,RR,y+2,{w:.4,color:'#555555'});
 const nP=d.pages.length,em=new Date().toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'});
 for(let i=0;i<nP;i++){d.go(i);d.text(RR,39,'Página: '+(i+1)+' de '+nP,{size:9,align:'r'});d.text(L,828,'Gerado pelo Lab FIV em '+em,{size:6.5,color:'#777777'})}
 const c=(N.cli(s.clienteId).normalize('NFD').replace(/[^A-Za-z0-9 ]/g,'').trim().split(/\s+/).slice(0,3).join('_'))||'Cliente';
 return {blob:d.blob('Relação de transferência '+seq(s)),name:`Relacao_TE_${c}_${String(s.num??'').padStart(4,'0')}.pdf`,pages:nP,n,pend:T.filter(t=>teClsPend(t)).length}}
async function relTE(id){const s=get('servicos',id);if(!s)return;if(!tesOfServ(s.id).length){toast('Ainda não há transferências neste serviço');return}
 let o;try{o=await relTEBlob(s)}catch(e){console.error(e);toast('Não consegui gerar o PDF');return}
 pdfShow(o,'Relação de transferência pronta',[['Serviço',seq(s)+' · '+N.cli(s.clienteId)],['Receptoras',o.n],...(o.pend?[['Sem classe definida',o.pend+' (saem em branco)']]:[]),['Arquivo',o.name],['Páginas',o.pages]])}
