// ---------------- empresa e logotipo ----------------
const EMP=()=>DB.config.empresa||{};
const logoOk=()=>typeof DB.config.logo==='string'&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(DB.config.logo)&&DB.config.logo.length<400000;
const corRel=()=>/^#[0-9a-f]{6}$/i.test(EMP().cor||'')?EMP().cor:'#1d2d3e';
function splitUF(t){t=String(t||'').trim();const m=t.match(/^(.*?)[\s,\/\-–]+([A-Za-z]{2})$/);return m&&m[1]?[m[1].trim(),m[2].toUpperCase()]:[t,'']}
function logoColor(px){const bins=Array.from({length:12},()=>({w:0,r:0,g:0,b:0}));
 for(let i=0;i<px.length;i+=16){const r=px[i],g=px[i+1],b=px[i+2],a=px[i+3];if(a<128)continue;const mx=Math.max(r,g,b),mn=Math.min(r,g,b),c=mx-mn;if(mn>225||c<45)continue;
  let h=mx===r?((g-b)/c)%6:mx===g?(b-r)/c+2:(r-g)/c+4;h=(h*60+360)%360;const B=bins[Math.floor(h/30)];B.w+=c;B.r+=r*c;B.g+=g*c;B.b+=b*c}
 const B=bins.sort((a,b)=>b.w-a.w)[0];if(!B.w)return '';let [r,g,b]=[B.r/B.w,B.g/B.w,B.b/B.w];
 const lum=(.2126*r+.7152*g+.0722*b)/255;if(lum>.38){const k=.38/lum;r*=k;g*=k;b*=k}
 return '#'+[r,g,b].map(v=>Math.round(v).toString(16).padStart(2,'0')).join('')}
function loadLogo(f){if(!f)return;if(f.size>8e6){toast('Imagem muito grande (máx. 8 MB)');return}
 const svg=/svg/i.test(f.type)||/\.svg$/i.test(f.name);const fr=new FileReader();fr.onerror=()=>toast('Não consegui ler a imagem');
 fr.onload=()=>{const im=new Image();im.onerror=()=>toast('Não consegui abrir essa imagem. Use PNG, JPG ou SVG.');im.onload=()=>{
  let w=im.naturalWidth||im.width||600,h=im.naturalHeight||im.height||240;const k=svg?Math.min(1200/w,480/h):Math.min(1,1200/w,480/h);w=Math.max(1,Math.round(w*k));h=Math.max(1,Math.round(h*k));
  const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.drawImage(im,0,0,w,h);let px;try{px=x.getImageData(0,0,w,h).data}catch(e){toast('Não consegui processar essa imagem');return}
  let x0=w,y0=h,x1=-1,y1=-1;for(let y=0;y<h;y++)for(let X=0;X<w;X++){const i=(y*w+X)*4;if(px[i+3]>12&&!(px[i]>246&&px[i+1]>246&&px[i+2]>246)){if(X<x0)x0=X;if(X>x1)x1=X;if(y<y0)y0=y;if(y>y1)y1=y}}
  if(x1<0){toast('A imagem parece estar em branco');return}
  const pad=4;x0=Math.max(0,x0-pad);y0=Math.max(0,y0-pad);x1=Math.min(w-1,x1+pad);y1=Math.min(h-1,y1+pad);
  let cw=x1-x0+1,ch=y1-y0+1;const k2=Math.min(1,600/cw,240/ch);const o=document.createElement('canvas');o.width=Math.max(1,Math.round(cw*k2));o.height=Math.max(1,Math.round(ch*k2));
  const ox=o.getContext('2d');ox.imageSmoothingQuality='high';ox.drawImage(c,x0,y0,cw,ch,0,0,o.width,o.height);
  let url=o.toDataURL('image/png');if(url.length>200000){const j=document.createElement('canvas');j.width=o.width;j.height=o.height;const jx=j.getContext('2d');jx.fillStyle='#fff';jx.fillRect(0,0,j.width,j.height);jx.drawImage(o,0,0);url=j.toDataURL('image/jpeg',.9)}
  DB.config.logo=url;const cor=logoColor(ox.getImageData(0,0,o.width,o.height).data);DB.config.empresa=Object.assign({},EMP());if(cor&&!EMP().corManual)DB.config.empresa.cor=cor;
  save();render();toast('Logotipo salvo')};im.src=fr.result};fr.readAsDataURL(f)}
$('#fileLogo').addEventListener('change',e=>{const f=e.target.files[0];e.target.value='';loadLogo(f)});

// ---------------- PDF (gerador próprio, sem bibliotecas) ----------------
const HW=[278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
const HB=[278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584];
const WMAP={'\u00a0':32,'\u202f':32,'\u2009':32,'\u2007':32,'–':150,'—':151,'‘':145,'’':146,'“':147,'”':148,'•':149,'…':133,'€':128};
function pdfTxt(v){let o='';for(const ch of String(v??'')){const c=ch.charCodeAt(0);if(c>=32&&c<127||c>=160&&c<=255)o+=ch;else if(WMAP[ch])o+=String.fromCharCode(WMAP[ch]);else if(c<32)o+=' ';else{const b=ch.normalize('NFD')[0];o+=b.charCodeAt(0)<127?b:'?'}}return o}
function tw(t,size,bold){const W=bold?HB:HW;let w=0;for(const ch of t){const c=ch.charCodeAt(0);let x;if(c>=32&&c<=126)x=W[c-32];else if(c>=192){const b=ch.normalize('NFD').charCodeAt(0);x=b>=32&&b<=126?W[b-32]:556}else x={128:556,133:1000,145:222,146:222,147:333,148:333,149:350,150:556,151:1000,160:278,170:370,176:400,183:278,186:365}[c]||556;w+=x}return w*size/1000}
function Pdf(port){const W=port?595.28:841.89,H=port?841.89:595.28,pages=[];let cur=null;const f2=n=>(Math.round(n*100)/100).toString();
 const col=h=>{const v=parseInt(String(h).slice(1),16);return [(v>>16)&255,(v>>8)&255,v&255].map(x=>(x/255).toFixed(3)).join(' ')};
 const es=t=>t.replace(/\\/g,'\\\\').replace(/\(/g,'\\(').replace(/\)/g,'\\)');
 const d={W,H,pages,img:null,
  page(){cur=[];pages.push(cur)},go(i){cur=pages[i]},
  fit(v,size,b,max){let t=pdfTxt(v);if(!max||tw(t,size,b)<=max)return t;const e='\x85';while(t.length&&tw(t+e,size,b)>max)t=t.slice(0,-1);return t+e},
  text(x,y,v,o={}){const size=o.size||8,b=!!o.bold,t=d.fit(v,size,b,o.max);if(!t)return;const X=o.align==='r'?x-tw(t,size,b):o.align==='c'?x-tw(t,size,b)/2:x;cur.push(`BT /${b?'F2':'F1'} ${f2(size)} Tf ${col(o.color||'#000000')} rg ${f2(X)} ${f2(H-y)} Td (${es(t)}) Tj ET`)},
  line(x1,y1,x2,y2,o={}){cur.push(`${f2(o.w||.5)} w ${col(o.color||'#000000')} RG ${f2(x1)} ${f2(H-y1)} m ${f2(x2)} ${f2(H-y2)} l S`)},
  rect(x,y,w,h,c){cur.push(`${col(c)} rg ${f2(x)} ${f2(H-y-h)} ${f2(w)} ${f2(h)} re f`)},
  image(im,x,y,w,h){d.img=im;cur.push(`q ${f2(w)} 0 0 ${f2(h)} ${f2(x)} ${f2(H-y-h)} cm /Im1 Do Q`)},
  blob(title){const O=[null,null],add=v=>{O.push(v);return O.length};
   const F1=add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'),F2=add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
   const IM=d.img?add(`<< /Type /XObject /Subtype /Image /Width ${d.img.w} /Height ${d.img.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${d.img.data.length} >>\nstream\n${d.img.data}\nendstream`):0;
   const kids=pages.map(p=>{const c=p.join('\n');const ci=add(`<< /Length ${c.length} >>\nstream\n${c}\nendstream`);return add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 ${F1} 0 R /F2 ${F2} 0 R >>${IM?` /XObject << /Im1 ${IM} 0 R >>`:''} >> /Contents ${ci} 0 R >>`)});
   O[0]='<< /Type /Catalog /Pages 2 0 R >>';O[1]=`<< /Type /Pages /Kids [${kids.map(k=>k+' 0 R').join(' ')}] /Count ${kids.length} >>`;
   const n=new Date(),z=v=>String(v).padStart(2,'0');const INF=add(`<< /Title (${es(pdfTxt(title))}) /Producer (Lab FIV) /Creator (Lab FIV) /CreationDate (D:${n.getFullYear()}${z(n.getMonth()+1)}${z(n.getDate())}${z(n.getHours())}${z(n.getMinutes())}${z(n.getSeconds())}) >>`);
   let out='%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';const off=[];O.forEach((o,i)=>{off.push(out.length);out+=`${i+1} 0 obj\n${o}\nendobj\n`});
   const xr=out.length;out+=`xref\n0 ${O.length+1}\n0000000000 65535 f \n${off.map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')}trailer\n<< /Size ${O.length+1} /Root 1 0 R /Info ${INF} 0 R >>\nstartxref\n${xr}\n%%EOF\n`;
   const u=new Uint8Array(out.length);for(let i=0;i<out.length;i++)u[i]=out.charCodeAt(i)&255;return new Blob([u],{type:'application/pdf'})}};
 return d}
function logoJpeg(src){return new Promise(res=>{const im=new Image();im.onload=()=>{const k=Math.min(1,600/im.width,240/im.height),w=Math.max(1,Math.round(im.width*k)),h=Math.max(1,Math.round(im.height*k));
 const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,w,h);x.drawImage(im,0,0,w,h);try{res({data:atob(c.toDataURL('image/jpeg',.92).split(',')[1]),w,h})}catch(e){res(null)}};im.onerror=()=>res(null);im.src=src})}
const tint=(h,k)=>{const v=parseInt(h.slice(1),16);return '#'+[(v>>16)&255,(v>>8)&255,v&255].map(x=>Math.round(255-(255-x)*k).toString(16).padStart(2,'0')).join('')};
async function fatBlob(s,qrOpt){const cfg=DB.config,E=EMP(),p=cfg.precos||{},P=k=>Number(p[k])||0,F=s.fat||{},pr=s.modalidade==='Prenhez',cor=corRel();
 const R=fatRows(s),vv=valor(s),c=get('clientes',s.clienteId)||{},loc=get('locais',s.localId)||{};const [cid,uf]=splitUF(c.cidade||loc.cidade||'');
 const d=Pdf(),L=20,RR=d.W-20,n2=v=>Number(v||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2}),n0=v=>Number(v||0).toLocaleString('pt-BR');
 const logo=logoOk()?await logoJpeg(cfg.logo):null;
 const lb=(x,y,t,o={})=>d.text(x,y,t,Object.assign({size:6.5,color:'#555555'},o)),vl=(x,y,t,o={})=>d.text(x,y,t,Object.assign({size:9},o));
 const pair=(x,xv,y,l,v,o={})=>{d.text(x,y,l,{size:8.5,color:'#333333'});d.text(xv,y,v,Object.assign({size:9},o))};
 const C=[{h:['DOADORA'],w:118,v:r=>N.doaN(r.a.doadoraId)},{h:['RGD'],w:56,v:r=>get('doadoras',r.a.doadoraId)?.rgd||''},{h:['RAÇA'],w:58,v:r=>get('doadoras',r.a.doadoraId)?.raca||''},
  {h:['TOURO'],w:152,v:r=>{const t=get('touros',get('semen',r.a.semenId)?.touroId);return t?t.nome+(t.rgd?' ('+t.rgd+')':''):'—'},v2:r=>get('touros',get('semen',r.a.semenId)?.touroId)?.raca||''},
  {h:['TOTAL','EMB.'],w:36,n:1,v:r=>n0(r.emb),t:R=>n0(sum(R,r=>r.emb))},
  pr?{h:['PRENH.','P30'],w:34,n:1,v:r=>n2(r.p30),t:R=>n2(sum(R,r=>r.p30))}:{h:['EMB.','FAT.'],w:34,n:1,v:r=>n2(r.fat),t:R=>n2(sum(R,r=>r.fat))},
  {h:['VALOR'],w:50,n:1,v:r=>n2(pr?r.vP30:r.vFat),t:R=>n2(sum(R,r=>pr?r.vP30:r.vFat))},
  {h:['EMB.','CONG.'],w:36,n:1,v:r=>n2(r.dt),t:R=>n2(sum(R,r=>r.dt))},{h:['VALOR'],w:46,n:1,v:r=>n2(r.vDt),t:R=>n2(sum(R,r=>r.vDt))},
  {h:['EMB.','VITR.'],w:32,n:1,v:r=>n2(r.vt),t:R=>n2(sum(R,r=>r.vt))},{h:['VALOR'],w:44,n:1,v:r=>n2(r.vVt),t:R=>n2(sum(R,r=>r.vVt))},
  {h:['EMB.','DESC.'],w:34,n:1,v:r=>n2(r.desc),t:R=>n2(sum(R,r=>r.desc))},{h:['VALOR'],w:44,n:1,v:r=>n2(r.vDesc),t:R=>n2(sum(R,r=>r.vDesc))},
  {h:['TOTAL'],w:0,n:1,b:1,v:r=>n2(r.tot),t:R=>n2(sum(R,r=>r.tot))}];
 let x=L;C.forEach((k,i)=>{k.x=x;if(i===C.length-1)k.w=RR-x;x+=k.w});
 const cell=(k,y,t,o={})=>k.n?d.text(k.x+k.w-3,y,t,Object.assign({align:'r',max:k.w-4},o)):d.text(k.x+3,y,t,Object.assign({max:k.w-6},o));
 const top=()=>{d.page();
  if(logo){const bw=150,bh=62,k=Math.min(bw/logo.w,bh/logo.h);d.image(logo,L+2,14+(bh-logo.h*k)/2,logo.w*k,logo.h*k)}
  const cx=d.W/2;d.text(cx,32,E.razao||cfg.lab||'Lab FIV',{bold:1,size:12,align:'c',max:440});
  const sub=[E.cnpj?'CNPJ '+E.cnpj:'',E.endereco,E.cidade,E.telefone,E.email].filter(Boolean).join('  ·  ');if(sub)d.text(cx,45,sub,{size:7,align:'c',color:'#555555',max:440});
  d.text(cx,64,'Fatura de Compra / Descrição de Serviços Prestados',{bold:1,size:10.5,align:'c'});
  if(E.mapa){d.text(RR,80,E.mapa,{size:9,align:'r'});d.text(RR-tw(pdfTxt(E.mapa),9)-5,80,'Registro MAPA:',{size:7.5,align:'r',color:'#333333'})}
  d.line(L,86,RR,86,{w:1.4,color:cor});
  lb(L+2,94,'Nome / Razão Social');vl(L+8,108,c.nome||N.cli(s.clienteId),{max:430});lb(470,94,'Cidade');vl(476,108,cid||'—',{max:230});lb(718,94,'Estado');vl(724,108,uf||'—');lb(766,94,'Emissão');vl(RR,108,br(F.emissao||today()),{align:'r'});
  d.line(L,114,RR,114,{w:.6,color:cor});
  pair(L+2,95,128,'Data OPU:',br(s.data));pair(190,232,128,'OPU nº:',String(s.num??'—'));pair(385,472,128,'Tipo de cobrança:',pr?'Prenhez':'Embrião');pair(690,RR,128,'Nº da cobrança:',String(F.num||'—'),{align:'r'});
  d.line(L,133,RR,133,{w:.6,color:cor});
  pair(L+2,95,147,'Vencimento:',F.venc?br(F.venc):'');pair(385,472,147,'Parceiro:',F.parceiro||'',{max:200});pair(690,RR,147,'Valor km:',n2(P('km')),{align:'r'});
  d.line(L,152,RR,152,{w:.6,color:cor});
  pr?pair(L+2,95,166,'Valor prenhez:',n2(P('prenhez'))):pair(L+2,95,166,'Valor embrião:',n2(P('embriao')));pair(385,472,166,'Valor congelado:',n2(P('dt')));pair(540,628,166,'Valor vitrificado:',n2(P('vt')));pair(690,RR,166,'Valor descartado:',n2(P('descarte')),{align:'r'});
  d.line(L,171,RR,171,{w:.6,color:cor});
  d.rect(L,176,RR-L,22,tint(cor,.14));C.forEach(k=>{const y=k.h.length>1?185:190;k.h.forEach((t,i)=>cell(k,y+i*8,t,{bold:1,size:6.8}))});
  return 204};
 const foot=(i,nP)=>{d.go(i);d.text(L,584,'Gerado pelo Lab FIV em '+new Date().toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'}),{size:6.5,color:'#777777'});d.text(RR,584,'Página '+(i+1)+' de '+nP,{size:6.5,color:'#777777',align:'r'})};
 let y=top();const LIM=568;
 if(!R.length){d.text(L+3,y+12,'Nenhum acasalamento lançado neste serviço.',{size:8,color:'#555555'});y+=22}
 R.forEach(r=>{if(y+22>LIM)y=top();C.forEach(k=>cell(k,y+9,k.v(r),{size:7.4,bold:!!k.b}));const v2=C[3].v2(r);if(v2)cell(C[3],y+17,v2,{size:6.3,color:'#555555'});d.line(L,y+21,RR,y+21,{w:.3,color:'#dddddd'});y+=22});
 const qrL=qrOpt===false?'':pubLink(pubOn(s.id));if(y+(qrL?124:96)>LIM)y=top();
 d.line(L,y+1,RR,y+1,{w:.8,color:cor});C.forEach(k=>{if(k.t)cell(k,y+12,k.t(R),{bold:1,size:7.6})});y+=20;
 const km=Number(s.km)||0,kx=C[3].x;d.rect(kx,y,C[9].x-kx-4,16,'#e9e9e9');d.rect(C[9].x,y,RR-C[9].x,16,'#e9e9e9');
 d.text(kx+4,y+11,'Quilometragem',{size:8});d.text(C[4].x-4,y+11,'Quantidade:',{size:8,align:'r'});d.text(C[5].x+C[5].w-3,y+11,n2(km),{size:8,align:'r'});d.text(C[7].x+C[7].w-3,y+11,'Unitário:',{size:8,align:'r'});d.text(C[8].x+C[8].w-3,y+11,n2(P('km')),{size:8,align:'r'});
 d.text(C[9].x+4,y+11,'Valor Km:',{size:8,bold:1});d.text(RR-3,y+11,n2(km*P('km')),{size:8,bold:1,align:'r'});y+=30;
 const dc=Number(F.desconto)||0;[['Valor Serviço:',n2(P('opu'))],['Valor Desconto:',n2(dc)],['Total:',n2(vv.v)]].forEach(([l,v],i)=>{const b=i===2;if(b)d.line(C[9].x,y-9,RR,y-9,{w:.8,color:cor});d.text(C[9].x+4,y,l,{size:b?9:8,bold:1});d.text(RR-3,y,v,{size:b?9.5:8,bold:1,align:'r'});y+=b?0:14});
 let yo=y+18;
 if(qrL){const {n,dark}=qrM(qrL),sz=74,m=sz/(n+8),qx=L+2,qy=y-36;d.rect(qx,qy,sz,sz,'#ffffff');
  for(let rr=0;rr<n;rr++){let cc=0;while(cc<n){if(!dark(rr,cc)){cc++;continue}let e=cc;while(e<n&&dark(rr,e))e++;d.rect(qx+(cc+4)*m,qy+(rr+4)*m,(e-cc)*m+.02,m+.02,'#000000');cc=e}}
  const tx=qx+sz+10,mx=C[9].x-tx-12;d.text(tx,qy+18,'Resultados deste trabalho',{bold:1,size:9,max:mx});d.text(tx,qy+31,'Aponte a câmera do celular para o QR code e veja os',{size:7.5,color:'#333333',max:mx});
  d.text(tx,qy+41,'indicadores da OPU: oócitos, embriões, destino e prenhez.',{size:7.5,color:'#333333',max:mx});d.text(tx,qy+56,qrL,{size:6.3,color:'#555555',max:mx});yo=Math.max(yo,qy+sz+14)}
 if(cfg.fatObs)d.text(L+2,yo,cfg.fatObs,{size:7,color:'#555555',max:RR-L-4});
 const nP=d.pages.length;for(let i=0;i<nP;i++)foot(i,nP);
 const nm=(String(c.nome||'Cliente').trim().split(/\s+/).pop()||'Cliente').normalize('NFD').replace(/[^A-Za-z0-9]/g,'')||'Cliente';
 return {blob:d.blob('Fatura '+(F.num||'')+' - '+(c.nome||'')),name:`Fatura_${nm}_${String(s.data).slice(8,10)}-${String(s.data).slice(5,7)}.pdf`,total:vv.v,pages:nP}}
let PDF_OUT=null;
function fatForm(id){const s=get('servicos',id);if(!s)return;const F=s.fat||{};
 const prox=Math.max(0,...DB.servicos.map(x=>Number(x.fat?.num)||0),Number(DB.config.fatNum0||0)-1)+1;
 openForm({title:'Fatura em PDF · '+seq(s),data:{num:F.num||prox,emissao:F.emissao||today(),venc:F.venc||'',parceiro:F.parceiro||'',desconto:F.desconto||'',marcar:s.faturado?'N':'S',qr:pubOf(s.id)&&pubOf(s.id).ativo===false?'N':'S'},ok:'Gerar PDF',
  note:`${esc(N.cli(s.clienteId))} · OPU de ${br(s.data)} · ${esc(s.modalidade||'Embrião')}`,fields:[
  {k:'num',l:'Nº da cobrança',t:'number',req:1,w:2,h:F.num?'':'Próximo número livre. No primeiro uso, ajuste para continuar a numeração do NetBovino.'},{k:'emissao',l:'Emissão',t:'date',req:1,w:2},{k:'venc',l:'Vencimento',t:'date',w:2},{k:'desconto',l:'Desconto (R$)',t:'number',w:2},{k:'parceiro',l:'Parceiro'},
  ...(s.faturado?[]:[{k:'marcar',l:'Marcar o serviço como faturado',t:'select',req:1,w:2,o:[['S','Sim, na data de emissão'],['N','Não, só gerar o PDF']]}]),
  ...((curBase()||DB.config.pubBase)?[{k:'qr',l:'QR code do painel de resultados',t:'select',req:1,w:2,o:[['S','Incluir na fatura'],['N','Não incluir']],h:pubOn(s.id)?'O link do painel já existe e continua o mesmo.':'Cria o link público com os resultados desta OPU.'}]:[])],
  save:v=>{if(v.num&&DB.servicos.some(x=>x.id!==s.id&&String(x.fat?.num)===String(v.num)))return 'A cobrança nº '+v.num+' já foi usada em outro serviço.';
   s.fat={num:v.num,emissao:v.emissao,venc:v.venc,parceiro:v.parceiro,desconto:v.desconto||0};if(v.marcar==='S'&&!s.faturado)s.faturado=v.emissao;if(v.qr==='S'&&!pubOn(s.id))pubCreate(s.id);save();setTimeout(()=>fatGerar(s.id,v.qr==='S'),30)}})}
