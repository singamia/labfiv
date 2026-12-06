// ---------------- extrato de sêmen em PDF ----------------
function semMovs(l){const M=DB.semMov.filter(m=>m.loteId===l.id).map(m=>({data:m.data,q:m.tipo==='E'?Number(m.qtd)||0:-(Number(m.qtd)||0),txt:(m.tipo==='E'?'Entrada':(m.dest||'Saída'))+(m.obs?' · '+m.obs:'')}));
 DB.acas.filter(a=>a.semenId===l.id).forEach(a=>{const sv=get('servicos',a.servicoId);M.push({data:sv?.data||'',q:-(Number(a.doses)||0),txt:'Uso em FIV · '+(sv?'Serviço '+seq(sv)+' · ':'')+N.doaN(a.doadoraId)})});
 return M.sort((a,b)=>String(a.data).localeCompare(String(b.data)))}
function wrapPdf(v,size,bold,max){const out=[];let cur='';String(v||'').split(/\s+/).filter(Boolean).forEach(w=>{const t=cur?cur+' '+w:w;if(cur&&tw(pdfTxt(t),size,bold)>max){out.push(cur);cur=w}else cur=t});if(cur)out.push(cur);return out.length?out:['']}
function semPdfForm(){const com=new Set(DB.semen.filter(l=>l.clienteId).map(l=>l.clienteId));
 const o=[['*','Todos os clientes'],...DB.clientes.filter(c=>com.has(c.id)).sort((a,b)=>a.nome.localeCompare(b.nome)).map(c=>[c.id,c.nome]),...(DB.semen.some(l=>!l.clienteId)?[['_lab','Laboratório (sem proprietário)']]:[])];
 if(!DB.semen.length){toast('Nenhum sêmen cadastrado');return}
 openForm({title:'Extrato de sêmen em PDF',ok:'Gerar PDF',data:{cli:S.f.sem.cli&&com.has(S.f.sem.cli)?S.f.sem.cli:'*',mov:'N',zer:'N'},fields:[{k:'cli',l:'Cliente',t:'select',o,req:1},
  {k:'mov',l:'Detalhar movimentações',t:'select',req:1,w:2,o:[['N','Não, só o saldo'],['S','Sim: entradas, uso em FIV e saídas']]},{k:'zer',l:'Partidas com saldo zero',t:'select',req:1,w:2,o:[['N','Não mostrar'],['S','Mostrar']]}],
  save:v=>{setTimeout(()=>semGerar(v),30)}})}
async function semBlob(v){const cfg=DB.config,E=EMP(),cor=corRel(),d=Pdf(true),L=24,RR=d.W-24,LIM=808,n2=x=>Number(x||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
 const logo=logoOk()?await logoJpeg(cfg.logo):null,unid=splitUF(E.cidade||'')[0];
 const lots=DB.semen.filter(l=>v.cli==='*'||(v.cli==='_lab'?!l.clienteId:l.clienteId===v.cli)).map(l=>({l,s:semSaldo(l)})).filter(x=>v.zer==='S'||x.s>0.0001);
 const gm=new Map();lots.forEach(x=>{const k=x.l.clienteId||'';if(!gm.has(k))gm.set(k,[]);gm.get(k).push(x)});
 const G=[...gm.entries()].map(([k,a])=>({nome:k?N.cli(k):'Laboratório',a:a.sort((p,q)=>N.tou(p.l.touroId).localeCompare(N.tou(q.l.touroId))||String(p.l.partida).localeCompare(String(q.l.partida)))})).sort((a,b)=>a.nome.localeCompare(b.nome));
 const X={t:L,r:210,p:288,a:392,c:400};
 const top=()=>{d.page();if(logo){const bw=118,bh=50,k=Math.min(bw/logo.w,bh/logo.h);d.image(logo,L,14+(bh-logo.h*k)/2,logo.w*k,logo.h*k)}
  d.text(d.W/2,30,E.razao||cfg.lab||'Lab FIV',{bold:1,size:11,align:'c',max:290});
  d.text(d.W/2,47,'ESTOQUE DE SÊMEN'+(unid?' - '+unid:''),{bold:1,size:10,align:'c',max:290});
  if(v.cli!=='*')d.text(d.W/2,60,'Extrato do cliente: '+(v.cli==='_lab'?'Laboratório':N.cli(v.cli)),{size:8,align:'c',color:'#444444',max:300});
  d.text(RR,30,'Emissão: '+br(today()),{size:8,align:'r'});
  d.line(L,72,RR,72,{w:1.2,color:cor});
  [['TOURO',X.t],['RAÇA',X.r],['PARTIDA',X.p],['CENTRAL',X.c]].forEach(([t,x])=>d.text(x,85,t,{bold:1,size:7.5}));d.text(X.a,85,'ATUAL',{bold:1,size:7.5,align:'r'});
  d.line(L,90,RR,90,{w:.5,color:'#999999'});return 100};
 let y=top(),tot=0;
 if(!G.length){d.text(L,y+12,'Nenhuma partida com saldo para este filtro.',{size:9,color:'#555555'})}
 for(const g of G){if(y+42>LIM)y=top();d.text(L,y+9,'Cliente: '+g.nome,{bold:1,size:9});y+=17;
  for(const x of g.a){const l=x.l,t=get('touros',l.touroId)||{};const fl=(l.modalidade==='Sexado'?(l.sexo==='Macho'?'(M)':'(F)'):'')+(t.beta?'('+t.beta+')':'');
   const ln=wrapPdf((t.nome||'—')+(t.rgd?' - '+t.rgd:'')+(fl?' '+fl:''),7.5,false,X.r-X.t-8).slice(0,3);const mv=v.mov==='S'?semMovs(l):[];
   const h=ln.length*9+4+(mv.length?mv.length*8.5+4:0);
   if(y+h>LIM){y=top();d.text(L,y+9,'Cliente: '+g.nome+' (continuação)',{bold:1,size:9});y+=17}
   ln.forEach((s,i)=>d.text(X.t,y+8+i*9,s,{size:7.5}));
   d.text(X.r,y+8,t.raca||'',{size:7.5,max:X.p-X.r-6});d.text(X.p,y+8,l.partida||'',{size:7.5,max:X.a-X.p-34});
   d.text(X.a,y+8,n2(x.s),{size:7.5,align:'r'});d.text(X.c,y+8,l.central||t.central||'',{size:7.5,max:RR-X.c});y+=ln.length*9+4;
   if(mv.length){mv.forEach((m,i)=>{d.text(X.t+12,y+6+i*8.5,(m.data?br(m.data):'—')+'   '+m.txt,{size:6.5,color:'#555555',max:X.a-X.t-60});d.text(X.a,y+6+i*8.5,(m.q>=0?'+':'-')+n2(Math.abs(m.q)),{size:6.5,align:'r',color:m.q<0?'#a1361b':'#555555'})});y+=0;
    y+=mv.length*8.5+4;d.line(X.t+12,y-2,X.a,y-2,{w:.3,color:'#e0e0e0'})}}
  const st=sum(g.a,x=>x.s);tot+=st;d.line(L,y+1,X.a,y+1,{w:.5,color:'#bbbbbb'});d.text(L,y+11,'Total',{bold:1,size:8});d.text(X.a,y+11,n2(st),{bold:1,size:8,align:'r'});y+=26}
 if(G.length>1){if(y+26>LIM)y=top();d.line(L,y,RR,y,{w:1,color:cor});d.text(L,y+13,'Total geral · '+pl(G.length,'cliente','clientes')+', '+pl(lots.length,'partida','partidas'),{bold:1,size:8.5});d.text(X.a,y+13,n2(tot),{bold:1,size:8.5,align:'r'})}
 const nP=d.pages.length,em=new Date().toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'});
 for(let i=0;i<nP;i++){d.go(i);d.text(RR,44,'Página: '+(i+1)+' de '+nP,{size:8,align:'r'});d.text(L,828,'Gerado pelo Lab FIV em '+em,{size:6.5,color:'#777777'})}
 const nm=v.cli==='*'?'Todos':v.cli==='_lab'?'Laboratorio':(N.cli(v.cli).normalize('NFD').replace(/[^A-Za-z0-9 ]/g,'').trim().split(/\s+/).slice(0,3).join('_')||'Cliente');
 return {blob:d.blob('Estoque de sêmen'+(v.cli==='*'?'':' - '+N.cli(v.cli))),name:`Estoque_Semen_${nm}_${today().slice(8,10)}-${today().slice(5,7)}.pdf`,total:tot,pages:nP,clientes:G.length,partidas:lots.length}}
async function semGerar(v){let o;try{o=await semBlob(v)}catch(e){console.error(e);toast('Não consegui gerar o PDF');return}
 pdfShow(o,'Extrato de sêmen pronto',[['Cliente',v.cli==='*'?'Todos ('+o.clientes+')':v.cli==='_lab'?'Laboratório':N.cli(v.cli)],['Partidas',o.partidas],['Doses em estoque',nf1(o.total)],['Arquivo',o.name],['Páginas',o.pages]])}
function pdfShow(o,title,info){if(PDF_OUT?.url)URL.revokeObjectURL(PDF_OUT.url);PDF_OUT=Object.assign(o,{url:URL.createObjectURL(o.blob)});FORM=null;
 const share=!!(navigator.canShare&&navigator.share&&(()=>{try{return navigator.canShare({files:[new File([o.blob],o.name,{type:'application/pdf'})]})}catch(e){return false}})());
 openDlg(title,`<div class="form">${info.map(([l,v])=>`<div><span>${esc(l)}</span><b>${esc(v)}</b></div>`).join('')}</div>${logoOk()?'':'<div class="strip" style="margin-top:12px"><span>O PDF saiu sem logotipo. Cadastre em Configurações → Empresa e logotipo.</span></div>'}`,
  (share?btn('Compartilhar','pdfShare','','em'):'')+btn('Baixar PDF','pdfDl','',share?'':'em',IC.dl)+btn('Abrir','pdfOpen')+'<button class="btn tr" data-a="close">Fechar</button>')}
async function fatGerar(id,qrOpt){const s=get('servicos',id);if(!s)return;let o;try{o=await fatBlob(s,qrOpt)}catch(e){console.error(e);toast('Não consegui gerar o PDF');return}
 if(PDF_OUT?.url)URL.revokeObjectURL(PDF_OUT.url);PDF_OUT=Object.assign(o,{url:URL.createObjectURL(o.blob)});FORM=null;
 const share=!!(navigator.canShare&&navigator.share&&(()=>{try{return navigator.canShare({files:[new File([o.blob],o.name,{type:'application/pdf'})]})}catch(e){return false}})());
 openDlg('Fatura nº '+s.fat.num+' pronta',`<div class="form"><div><span>Cliente</span><b>${esc(N.cli(s.clienteId))}</b></div><div><span>Total</span><b>${brl(o.total)}</b></div><div><span>Arquivo</span><b>${esc(o.name)}</b></div><div><span>Páginas</span><b>${o.pages}</b></div></div>${logoOk()?'':'<div class="strip" style="margin-top:12px"><span>A fatura saiu sem logotipo. Cadastre em Backup e configurações → Empresa e logotipo.</span></div>'}`,
  (share?btn('Compartilhar','pdfShare','','em'):'')+btn('Baixar PDF','pdfDl','',share?'':'em',IC.dl)+btn('Abrir','pdfOpen')+'<button class="btn tr" data-a="close">Fechar</button>')}
function pdfDeliver(m){const o=PDF_OUT;if(!o)return;
 if(m==='share'){navigator.share({files:[new File([o.blob],o.name,{type:'application/pdf'})],title:o.name}).catch(e=>{if(e&&e.name!=='AbortError')toast('Não deu para compartilhar. Use Baixar PDF.')});return}
 if(inFrame){toast('Para baixar o PDF, use o app publicado (GitHub Pages).');return}
 if(m==='open'){const w=window.open(o.url,'_blank');if(!w)toast('O navegador bloqueou a nova aba. Use Baixar PDF.');return}
 const a=document.createElement('a');a.href=o.url;a.download=o.name;document.body.appendChild(a);a.click();a.remove();toast('PDF baixado: '+o.name)}

// ---------------- impressão ----------------
function printDoc(title,body){if(inFrame){toast('Para imprimir ou salvar em PDF, use o app publicado (GitHub Pages).');return}
 $('#print').innerHTML=`<div class="p1">${logoOk()?`<img src="${DB.config.logo}" alt="" style="max-height:44px;max-width:170px;margin-right:12px">`:''}<div style="flex:1"><b>${esc(EMP().razao||DB.config.lab||'Lab FIV')}</b><span>${esc(title)}</span></div><small>Emitido em ${new Date().toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'})}</small></div>${body}<p class="pf">Documento gerado pelo Lab FIV.</p>`;
 const t=document.title;document.title=title;setTimeout(()=>{try{window.print()}catch(e){toast('Impressão indisponível neste navegador')}document.title=t},60)}
const pgrid=a=>`<div class="pg">${a.map(([l,v])=>`<div><span>${esc(l)}</span><b>${esc(v)}</b></div>`).join('')}</div>`;
const ptbl=(h,rows,foot)=>`<table class="pt"><thead><tr>${h.map(x=>`<th${x[1]?' class="n"':''}>${x[0]}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map((v,i)=>`<td${h[i][1]?' class="n"':''}>${v}</td>`).join('')}</tr>`).join('')||`<tr><td colspan="${h.length}">Sem registros</td></tr>`}</tbody>${foot?`<tfoot><tr>${foot.map((v,i)=>`<td${h[i][1]?' class="n"':''}>${v}</td>`).join('')}</tr></tfoot>`:''}</table>`;
function printServ(id){const s=get('servicos',id);if(!s)return;const A=acasOf(id),st=servStats(s),vv=valor(s);
 const info=pgrid([['Cliente',N.cli(s.clienteId)],['Serviço',seq(s)],['Data da OPU',br(s.data)],['Local',N.loc(s.localId)],['Veterinário',N.eq(s.vetId)],['Técnico',N.eq(s.tecId)],...(s.embId?[['Embriologista',N.eq(s.embId)]]:[]),['Modalidade',s.modalidade||'Embrião'],['KM rodados',s.km?nf1(s.km):'—'],['Situação',s.faturado?(s.fatNb?'Faturado na NetBovino':'Faturado em '+br(s.faturado)):'A faturar']]);
 const prod=ptbl([['Doadora'],['Touro'],['Total',1],['Viáveis',1],['Cultiv.',1],['Cliv.',1],['Emb.',1],['Blasto',1],['TE',1],['DT',1],['VT',1],['Desc.',1]],A.map(a=>[esc(N.doa(a.doadoraId)),esc(N.tou(get('semen',a.semenId)?.touroId)),totO(a),viav(a),cultOf(a),a.cliv??'—',a.emb??'—',a.emb!=null?pct(a.emb,cultOf(a)):'—',teFresh(a.id),congQ(a.id,'DT'),congQ(a.id,'VT'),a.desc||0]),['Total','',st.oo,st.vi,st.cult,st.cliv,st.emb,pct(st.emb,st.cult),sum(A,a=>teFresh(a.id)),sum(A,a=>congQ(a.id,'DT')),sum(A,a=>congQ(a.id,'VT')),sum(A,a=>a.desc)]);
 const cob=ptbl([['Item'],['Qtde',1],['Valor unitário',1],['Subtotal',1]],vv.it.map(i=>[esc(i.d),nf1(i.q)+' '+esc(i.un),brl(i.u),brl(i.t)]),['Total','','',brl(vv.v)]);
 printDoc('Relatório do serviço '+seq(s),info+'<h3>Produção de embriões</h3>'+prod+'<h3>Cobrança</h3>'+cob)}
