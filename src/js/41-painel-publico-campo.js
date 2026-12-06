// ---------------- painel público (link + QR code) ----------------
const curBase=()=>{if(inFrame)return '';const u=location.origin+location.pathname.replace(/[^/]*$/,'');return /^https:\/\/|^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(u)?u:''};
const pubBase=()=>{const c=curBase();if(/^http:/.test(c))return c;return HOMEOK||c===HOME?HOME:(DB.config.pubBase||c)};
const oldAddr=()=>!inFrame&&/\.github\.io$/.test(location.hostname)&&curBase()!==HOME;
function moveIfReady(){if(MOVING||!HOMEOK||!oldAddr()||pend()||CL.busy||S.dirty)return;MOVING=true;const f=location.pathname.split('/').pop()||'';location.replace(HOME+(f==='index.html'?'':f)+location.hash)}
function homeCheck(){if(inFrame||!/^https:/.test(location.origin)||!navigator.onLine)return;
 if(curBase()===HOME){if(!HOMEOK){HOMEOK=true;LS.set('labfiv.homeOk',true)}return}
 if(!oldAddr())return;
 fetch(HOME+'manifest.json',{cache:'no-store'}).then(r=>{if(!r.ok)return;const was=HOMEOK;HOMEOK=true;LS.set('labfiv.homeOk',true);
  if(pend()){if(!gated()&&!was)toast('O app mudou para '+HOMEDISP+'. Enviando as alterações pendentes…');if(gated())render();else schedSync()}else moveIfReady()}).catch(()=>{})}
function afterSync(){if(CL.st!=='ok'||!CL.cur)return;if(curBase()===HOME&&DB.config.pubBase!==HOME&&!gated()){DB.config.pubBase=HOME;save()}moveIfReady()}
const movedNote=()=>HOMEOK&&oldAddr()&&pend()?`<div class="strip" style="margin-top:16px;text-align:left"><span>O Lab FIV mudou para <b>${esc(HOMEDISP)}</b>. Entre para enviar ${pend()===1?'1 alteração que ficou':pend()+' alterações que ficaram'} neste aparelho. Depois disso, você vai direto para o novo endereço.</span></div>`:'';
const rnd64=n=>btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(n)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const pubOf=sid=>(DB.pub||[]).find(p=>p.servicoId===sid&&p.tipo!=='empresa');
const pubOn=sid=>{const p=pubOf(sid);return p&&p.ativo!==false?p:null};
const pubLink=p=>p&&pubBase()?pubBase()+'painel.html?k='+p.id:'';
function pubIdx(){const fr={},cg={},ab={},es={},tesS={};DB.acas.forEach(a=>ab[a.id]=a);DB.estoque.forEach(e=>{es[e.id]=e;if(e.acasId){const c=cg[e.acasId]=cg[e.acasId]||{DT:0,VT:0};c[e.tipo==='VT'?'VT':'DT']+=Number(e.qtd)||0}});
 DB.tes.forEach(t=>{if(t.acasId&&!t.estoqueId)fr[t.acasId]=(fr[t.acasId]||0)+1;const a=t.estoqueId?ab[es[t.estoqueId]?.acasId]:ab[t.acasId];if(a)(tesS[a.servicoId]=tesS[a.servicoId]||[]).push(t)});return {fr,cg,tesS}}
function pubSnap(s,I){const T=I.tesS[s.id]||[],d30=T.filter(t=>t.p30==='P'||t.p30==='V');
 return {tipo:'servico',ativo:true,emp:DB.config.pubEmp||'',serv:{num:seq(s),data:s.data,cliente:N.cli(s.clienteId),local:s.localId?N.loc(s.localId):'',modalidade:s.modalidade||'Embrião',vet:s.vetId?N.eq(s.vetId):'',embr:s.embId?N.eq(s.embId):'',d7:etapa(s,'d7')},
  doadoras:acasOf(s.id).map(a=>{const t=get('touros',get('semen',a.semenId)?.touroId);return {n:N.doaN(a.doadoraId),t:t?t.nome:'—',oo:totO(a),vi:viav(a),cu:cultOf(a),cl:a.cliv??null,em:a.emb??null,te:I.fr[a.id]||0,dt:I.cg[a.id]?.DT||0,vt:I.cg[a.id]?.VT||0,de:Number(a.desc)||0,ne:Number(a.naoEnv)||0}}),
  diag:{te:T.length,d30:d30.length,p30:d30.filter(t=>t.p30==='P').length}}}
const pubEmp=()=>{const E=EMP();return {tipo:'empresa',ativo:true,razao:E.razao||DB.config.lab||'Lab FIV',logo:logoOk()?DB.config.logo:'',cor:corRel(),mapa:E.mapa||'',cidade:E.cidade||'',telefone:E.telefone||'',email:E.email||''}};
let PUBBUSY=false;
function pubRefresh(){if(PUBBUSY)return;campoRefresh();if(!DB.pub||!DB.pub.length)return;PUBBUSY=true;try{let I=null;const now=Date.now();
 for(const p of DB.pub){let nd;if(p.tipo==='empresa')nd=pubEmp();else{if(p.ativo===false)continue;const sv=get('servicos',p.servicoId);if(!sv){p.ativo=false;p.atualizado=now;continue}I=I||pubIdx();nd=pubSnap(sv,I)}
  const cur={};Object.keys(nd).forEach(k=>cur[k]=p[k]);if(JSON.stringify(cur)!==JSON.stringify(nd)){Object.assign(p,nd);p.atualizado=now}}}finally{PUBBUSY=false}}
function pubCreate(sid){const now=Date.now();DB.pub=DB.pub||[];
 if(!DB.config.pubEmp)DB.config.pubEmp='e'+rnd64(15);if(!DB.pub.some(p=>p.id===DB.config.pubEmp))DB.pub.push({id:DB.config.pubEmp,tipo:'empresa',criado:now});
 {const pb=pubBase();if(/^https:/.test(pb)&&DB.config.pubBase!==pb)DB.config.pubBase=pb}
 let p=pubOf(sid);if(p){p.ativo=true;p.atualizado=now}else{p={id:rnd64(16),servicoId:sid,criado:now};DB.pub.push(p)}save();return p}
function qrM(t){const q=qrcode(0,'M');q.addData(t);q.make();const n=q.getModuleCount();return {n,dark:(r,c)=>q.isDark(r,c)}}
function qrSvg(t,px){const {n,dark}=qrM(t);let d='';for(let r=0;r<n;r++){let c=0;while(c<n){if(!dark(r,c)){c++;continue}let e=c;while(e<n&&dark(r,e))e++;d+=`M${c+4} ${r+4}h${e-c}v1h-${e-c}z`;c=e}}
 return `<svg viewBox="0 0 ${n+8} ${n+8}" width="${px}" height="${px}" shape-rendering="crispEdges" role="img" aria-label="QR code"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#000"/></svg>`}
function painelBox(s){const p=pubOf(s.id),on=p&&p.ativo!==false,L=pubLink(p);
 if(!on)return `<div class="pnl"><div class="pnt"><b>Painel público do trabalho</b><small>${p?'O link está desativado. ':''}Gere um link com QR code para o cliente acompanhar os resultados desta OPU pelo celular.</small></div><div class="pbt">${btn(p?'Reativar link':'Gerar link e QR code','pubOn',s.id,'em',IC.plus)}</div></div>`;
 return `<div class="pnl"><div class="pnt"><b>Painel público do trabalho</b><small>Quem tiver o link ou o QR code vê os resultados desta OPU. Valores de cobrança não aparecem.</small>${L?`<input class="inp" id="pubUrl" readonly value="${esc(L)}">`:'<span class="neg" style="font-size:13px">Abra o app pelo endereço publicado (GitHub Pages) para gerar o endereço do link.</span>'}</div>
 <div class="pbt">${L?btn('Copiar link','pubCopy',s.id,'em',IC.copy)+btn('Abrir','pubOpen',s.id)+btn('QR code','pubQr',s.id):''}${btn('Desativar','pubOff',s.id,'neg')}</div></div>`}
function pubAfter(id){if(!$('#dlg').hidden&&$('#dbox').dataset.fat===id)ACT.fatDet(id);else render()}

// ---------------- fichas de campo (fotos) e link do técnico ----------------
const thumbOk=t=>typeof t==='string'&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(t);
const campoOf=sid=>(DB.campo||[]).find(c=>c.servicoId===sid);
const campoOn=sid=>{const c=campoOf(sid);return c&&c.ativo!==false&&(!c.expira||c.expira>Date.now())?c:null};
const campoLink=c=>c&&pubBase()?pubBase()+'campo.html?k='+c.id:'';
function campoSnap(s){const T=tesOfServ(s.id);
 return {tipo:'campo',emp:DB.config.pubEmp||'',serv:{num:seq(s),data:s.data,cliente:N.cli(s.clienteId),local:s.localId?N.loc(s.localId):'',modalidade:s.modalidade||'Embrião',vet:s.vetId?N.eq(s.vetId):'',resp:s.respId?N.eq(s.respId):'',d7:etapa(s,'d7')},
  embrioes:acasOf(s.id).map(a=>{const t=get('touros',get('semen',a.semenId)?.touroId);return {doa:N.doaN(a.doadoraId),tou:t?t.nome:'—',emb:a.emb??null,disp:Math.max(0,dispAcas(a))}}),
  tes:T.map(t=>({rec:get('receptoras',t.receptoraId)?.brinco||'—',emb:embLbl(teGen(t)),data:t.data})).sort((a,b)=>String(a.rec).localeCompare(String(b.rec),'pt-BR',{numeric:true}))}}
let CAMPOBUSY=false;
function campoRefresh(){if(CAMPOBUSY||!DB.campo||!DB.campo.length)return;CAMPOBUSY=true;try{const now=Date.now();
 for(const c of DB.campo){if(c.ativo===false||(c.expira&&c.expira<now))continue;const sv=get('servicos',c.servicoId);if(!sv){c.ativo=false;c.atualizado=now;continue}
  const nd=campoSnap(sv),cur={};Object.keys(nd).forEach(k=>cur[k]=c[k]);if(JSON.stringify(cur)!==JSON.stringify(nd)){Object.assign(c,nd);c.atualizado=now}}}finally{CAMPOBUSY=false}}
function campoCreate(sid){const now=Date.now(),D30=30*864e5;DB.campo=DB.campo||[];DB.pub=DB.pub||[];
 if(!DB.config.pubEmp)DB.config.pubEmp='e'+rnd64(15);if(!DB.pub.some(p=>p.id===DB.config.pubEmp))DB.pub.push({id:DB.config.pubEmp,tipo:'empresa',criado:now});
 {const pb=pubBase();if(/^https:/.test(pb)&&DB.config.pubBase!==pb)DB.config.pubBase=pb}
 let c=campoOf(sid);if(c){c.ativo=true;c.expira=now+D30;c.atualizado=now}else{c={id:rnd64(16),servicoId:sid,ativo:true,criado:now,expira:now+D30};DB.campo.push(c)}save();return c}
function campoDlg(sid){const s=get('servicos',sid);if(!s)return;const c=campoOf(sid),on=campoOn(sid),L=campoLink(on);FORM=null;
 const venc=c&&c.expira&&c.expira<Date.now();
 const body=!on?`<p style="margin-top:0">Gere um link para o técnico de campo enviar a <b>foto da ficha</b> deste serviço pelo celular, sem login.</p><ul class="muted" style="margin:0;padding-left:18px;line-height:1.6"><li>Ele vê os dados do serviço, mas não consegue alterar nada.</li><li>Só pode enviar fotos, que chegam aqui na aba Transferências.</li><li>O link vale por 30 dias e pode ser desativado a qualquer momento.</li></ul>${c?`<div class="strip" style="margin-top:12px"><span>${venc?'O link anterior venceu.':'O link anterior foi desativado.'} Ao gerar de novo, o mesmo endereço volta a funcionar por mais 30 dias.</span></div>`:''}`
  :`<p style="margin-top:0">Envie este link para o técnico. Ele abre no celular, vê os dados do serviço e envia a foto da ficha pela galeria.</p>${L?`<input class="inp" id="campoUrl" readonly value="${esc(L)}">`:'<div class="strip cri"><span>Abra o app pelo endereço publicado (GitHub Pages) para gerar o endereço do link.</span></div>'}<p class="muted" style="margin:8px 0 0">Válido até ${new Date(on.expira).toLocaleDateString('pt-BR')} · ${pl((DB.fotos||[]).filter(f=>f.servicoId===sid&&f.origem==='campo').length,'foto recebida','fotos recebidas')} pelo link</p>`;
 const foot=!on?btn(c?'Reativar link':'Gerar link','campoOn',sid,'em',IC.plus)+'<button class="btn tr" data-a="close">Fechar</button>'
  :(L?btn('Enviar pelo WhatsApp','campoWa',sid,'em')+btn('Copiar link','campoCopy',sid,'',IC.copy)+btn('QR code','campoQr',sid):'')+btn('Desativar','campoOff',sid,'neg')+'<button class="btn tr" data-a="close">Fechar</button>';
 openDlg('Link do técnico de campo · '+seq(s),body,foot)}
let FICHA_SID=null;const FOTOCACHE=new Map();
function imgPrep(f,maxL=2200,maxB=1800000){return new Promise((res,rej)=>{const fr=new FileReader();fr.onerror=()=>rej(new Error('Não consegui ler a imagem'));fr.onload=()=>{const im=new Image();im.onerror=()=>rej(new Error('Formato de imagem não suportado. Use foto JPG ou PNG.'));
 im.onload=()=>{let w=im.naturalWidth,h=im.naturalHeight;const k=Math.min(1,maxL/Math.max(w,h));w=Math.max(1,Math.round(w*k));h=Math.max(1,Math.round(h*k));const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,w,h);x.drawImage(im,0,0,w,h);
  let q=.82,u=c.toDataURL('image/jpeg',q);while(u.length>maxB*1.37&&q>.45){q-=.08;u=c.toDataURL('image/jpeg',q)}const tk=Math.min(1,220/Math.max(w,h)),t=document.createElement('canvas');t.width=Math.max(1,Math.round(w*tk));t.height=Math.max(1,Math.round(h*tk));t.getContext('2d').drawImage(c,0,0,t.width,t.height);
  res({img:u.split(',')[1],thumb:t.toDataURL('image/jpeg',.6),w,h,nome:f.name||'foto.jpg'})};im.src=fr.result};fr.readAsDataURL(f)})}
async function fichaUpload(files){const sid=FICHA_SID;if(!sid||!files.length)return;
 if(!CL.cfg||inFrame){toast('O envio de fichas precisa da AWS conectada (use o app publicado).');return}
 if(!CL.auth||!navigator.onLine){toast('Para enviar a ficha é preciso internet. Entre novamente se a sessão expirou.');return}
 let ok=0;for(let i=0;i<files.length;i++){toast(`Enviando ficha ${i+1} de ${files.length}…`);
  try{const p=await imgPrep(files[i]);const d=await api('POST','/fotos',{servicoId:sid,...p});applyRemote([{c:'fotos',id:d.id,d}]);ok++}catch(e){toast('Não foi possível enviar '+(files[i].name||'a foto')+': '+e.message);await new Promise(r=>setTimeout(r,2500))}}
 render();if(ok)toast(ok===1?'Ficha enviada':ok+' fichas enviadas')}
$('#fileFicha').addEventListener('change',e=>{const f=[...e.target.files];e.target.value='';fichaUpload(f)});
async function fotoBlob(id){if(FOTOCACHE.has(id))return FOTOCACHE.get(id);const tk=await token();const r=await fetch(CL.cfg.api+'/fotos/'+encodeURIComponent(id),{headers:{Authorization:'Bearer '+tk}});if(!r.ok)throw new Error(r.status===404?'Foto não encontrada':'Erro '+r.status);const u=URL.createObjectURL(await r.blob());FOTOCACHE.set(id,u);return u}
async function fotoVer(id){const f=(DB.fotos||[]).find(x=>x.id===id);if(!f)return;const s=get('servicos',f.servicoId);FORM=null;
 openDlg('Ficha de campo · '+(s?seq(s):''),`<p class="muted" style="margin-top:0">${f.origem==='campo'?'Enviada pelo técnico (link de campo)':'Enviada por '+esc(f.by||'usuário do laboratório')} em ${new Date(f.em).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'})}</p><div class="fview" id="fview">${thumbOk(f.thumb)?`<img src="${f.thumb}" alt="" class="blur">`:''}<span class="muted" id="fmsg">Carregando a foto…</span></div>`,
  btn('Abrir em tela cheia','fotoFull',id)+btn('Baixar','fotoDl',id,'',IC.dl)+btn('Excluir','fotoDel',id,'neg')+'<button class="btn tr" data-a="close">Fechar</button>',1);
 try{const u=await fotoBlob(id);const v=$('#fview');if(v)v.innerHTML=`<img src="${u}" alt="Ficha de campo">`}catch(e){const m=$('#fmsg');if(m)m.textContent=navigator.onLine?'Não foi possível carregar a foto: '+e.message:'Sem internet: mostrando só a miniatura.'}}

