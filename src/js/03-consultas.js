// ---------------- consultas ----------------
const get=(c,id)=>id?DB[c].find(x=>x.id===id):undefined;
const N={cli:id=>get('clientes',id)?.nome||'—',eq:id=>get('equipe',id)?.nome||'—',loc:id=>get('locais',id)?.nome||'—',
 tou:id=>get('touros',id)?.nome||'—',doa:id=>{const d=get('doadoras',id);return d?d.nome+(d.rgd?' · '+d.rgd:''):'—'},doaN:id=>get('doadoras',id)?.nome||'—',rec:id=>id?(get('receptoras',id)?.brinco||'—'):'s/ nº'};
const semLbl=l=>l?N.tou(l.touroId)+' · '+l.partida:'—';
const acasOf=sid=>DB.acas.filter(a=>a.servicoId===sid).sort((a,b)=>(a.ordem||0)-(b.ordem||0));
const viav=a=>(a.g1||0)+(a.g2||0)+(a.g3||0);
const totO=a=>viav(a)+(a.sc||0)+(a.deg||0);
const cultAuto=a=>viav(a)+(a.sc||0);
const cultOf=a=>a.cult!=null&&a.cult!==''?Number(a.cult):cultAuto(a);
const OFFS={miv:0,fiv:1,civ:2,d3:4,d6:7,d7:8,d8:9};
const etapa=(s,k)=>(s&&s.piv&&s.piv[k+'Data'])||addD(s.data,OFFS[k]);
const teFresh=id=>DB.tes.filter(t=>t.acasId===id&&!t.estoqueId).length;
const congQ=(id,tipo)=>sum(DB.estoque.filter(e=>e.acasId===id&&(!tipo||e.tipo===tipo)),e=>e.qtd);
const dispAcas=a=>(a.emb||0)-teFresh(a.id)-congQ(a.id)-(a.desc||0)-(a.naoEnv||0);
const estSaldo=e=>e.qtd-DB.tes.filter(t=>t.estoqueId===e.id).length-(e.baixa||0);
const semFIV=id=>sum(DB.acas.filter(a=>a.semenId===id),a=>a.doses);
const semE=id=>sum(DB.semMov.filter(m=>m.loteId===id&&m.tipo==='E'),m=>m.qtd);
const semS=id=>sum(DB.semMov.filter(m=>m.loteId===id&&m.tipo==='S'),m=>m.qtd);
const semSaldo=l=>semE(l.id)-semS(l.id)-semFIV(l.id);
function acasGen(a){const s=get('servicos',a?.servicoId);const l=get('semen',a?.semenId);return {servicoId:s?.id,clienteId:s?.clienteId,doadoraId:a?.doadoraId,touroId:l?.touroId}}
function estGen(e){return e?.acasId?acasGen(get('acas',e.acasId)):{clienteId:e?.clienteId,doadoraId:e?.doadoraId,touroId:e?.touroId}}
function teGen(t){return t.estoqueId?estGen(get('estoque',t.estoqueId)):acasGen(get('acas',t.acasId))}
const tesOfServ=sid=>DB.tes.filter(t=>teGen(t).servicoId===sid);
const embLbl=g=>N.doaN(g.doadoraId)+' × '+N.tou(g.touroId);
function servStats(s){const A=acasOf(s.id);const T=tesOfServ(s.id);const d30=T.filter(t=>t.p30==='P'||t.p30==='V');
 return {n:A.length,oo:sum(A,totO),vi:sum(A,viav),cult:sum(A,cultOf),cliv:sum(A,a=>a.cliv),emb:sum(A,a=>a.emb),embOk:A.length&&A.every(a=>a.emb!=null),
  disp:sum(A,a=>Math.max(0,dispAcas(a))),te:T.length,d30:d30.length,p30:d30.filter(t=>t.p30==='P').length,pend:T.filter(t=>!t.lib&&(!t.p30||t.p30==='R'||(t.p30==='P'&&!t.p60))).length}}
function servStatus(s){const st=servStats(s);
 if(!st.n)return ['Sem acasalamentos','non'];
 if(!st.embOk)return today()>=etapa(s,'d7')?['D7 a lançar','neg']:['Em cultivo','inf'];
 if(st.disp>0)return ['Embriões a destinar','cri'];
 if(st.pend>0)return ['Aguardando diagnóstico','inf'];
 return ['Concluído','pos'];}
function teSt(t){
 if(t.lib)return ['Liberada','non'];
 if(!t.p30)return diff(t.data,today())>=DB.config.d30?['P30 a realizar','cri']:['Aguardando P30','inf'];
 if(t.p30==='R')return ['Retoque','cri'];
 if(t.p30==='V')return ['Vazia','neg'];
 if(!t.p60)return diff(t.data,today())>=DB.config.d60?['P60 a realizar','cri']:['Prenhe P30','pos'];
 if(t.p60==='A')return ['Absorção','neg'];
 return ['Prenhe P60'+(t.sexo?' · '+(t.sexo==='F'?'fêmea':'macho'):''),'pos'];}
const gest=t=>diff(t.data,today())+7;
function lastTE(rid){return DB.tes.filter(t=>t.receptoraId===rid).sort((a,b)=>b.data.localeCompare(a.data))[0]}
function recSt(r){const t=lastTE(r.id);
 if(t&&!t.lib){if(!t.p30||t.p30==='R')return ['Servida','inf'];if(t.p30==='P'&&!t.p60)return ['Prenhe','pos'];if(t.p60==='P')return [t.sexo?'Sexada':'Prenhe','pos']}
 const p=DB.protocolos.filter(p=>p.receptoras.includes(r.id)&&diff(p.data,today())<=25&&(!t||p.data>t.data)).sort((a,b)=>b.data.localeCompare(a.data))[0];
 if(p)return ['Em protocolo','cri',p];
 return ['Vazia','non'];}
const recLivre=r=>['Vazia','Em protocolo'].includes(recSt(r)[0]);
const inAno=(d,ano)=>!ano||String(d).startsWith(ano);
function fatRows(s){const p=DB.config.precos||{},P=k=>Number(p[k])||0,own=p.congModo==='proprio',pr=s.modalidade==='Prenhez';
 return acasOf(s.id).map(a=>{const emb=Number(a.emb)||0,desc=Number(a.desc)||0,dt=congQ(a.id,'DT'),vt=congQ(a.id,'VT');
  const T=DB.tes.filter(t=>t.estoqueId?get('estoque',t.estoqueId)?.acasId===a.id:t.acasId===a.id);
  const r={a,emb,desc,dt,vt,fat:Math.max(0,emb-desc-(own?dt+vt:0)),te:T.length,p30:T.filter(t=>t.p30==='P').length};
  r.vFat=r.fat*P('embriao');r.vP30=r.p30*P('prenhez');r.vDt=dt*P('dt');r.vVt=vt*P('vt');r.vDesc=desc*P('descarte');
  r.tot=(pr?r.vP30:r.vFat)+r.vDt+r.vVt+r.vDesc;return r})}
function cobranca(s){const p=DB.config.precos||{},P=k=>Number(p[k])||0,R=fatRows(s),own=p.congModo==='proprio';
 const desc=sum(R,r=>r.desc),dt=sum(R,r=>r.dt),vt=sum(R,r=>r.vt);
 const it=[['Taxa de serviço (OPU)',1,P('opu'),'serviço']];
 if(Number(s.km))it.push(['Quilometragem',Number(s.km),P('km'),'km']);
 if(s.modalidade==='Prenhez')it.push(['Prenhezes P30',sum(R,r=>r.p30),P('prenhez'),'prenhez(es)']);
 else it.push([own?'Embriões a fresco (exceto descartados e congelados)':'Embriões produzidos (exceto descartados)',sum(R,r=>r.fat),P('embriao'),'embrião(ões)']);
 if(desc)it.push(['Embriões descartados',desc,P('descarte'),'embrião(ões)']);
 if(dt)it.push([own?'Embriões congelados DT':'Congelamento DT',dt,P('dt'),'embrião(ões)']);
 if(vt)it.push([own?'Embriões vitrificados':'Vitrificação',vt,P('vt'),'embrião(ões)']);
 const out=it.map(([d,q,u,un])=>({d,q,u,un,t:q*u}));const dc=Number(s.fat?.desconto)||0;
 if(dc)out.push({d:'Desconto',q:1,u:-dc,un:'',t:-dc});return out}
const valor=s=>{const it=cobranca(s),st=servStats(s);return {it,v:sum(it,i=>i.t),base:s.modalidade==='Prenhez'?st.p30:st.emb}};
function pendDiag(){return DB.tes.filter(t=>!t.lib&&(((!t.p30||t.p30==='R')&&diff(t.data,today())>=DB.config.d30)||(t.p30==='P'&&!t.p60&&diff(t.data,today())>=DB.config.d60))).length}
const anos=()=>{const s=new Set([String(new Date().getFullYear())]);DB.servicos.forEach(x=>s.add(x.data.slice(0,4)));DB.tes.forEach(x=>s.add(x.data.slice(0,4)));return [...s].sort().reverse()};
const cliOpts=()=>DB.clientes.slice().sort((a,b)=>a.nome.localeCompare(b.nome)).map(c=>[c.id,c.nome]);
// pessoas da equipe com uma (ou mais) funções, em ordem alfabética; keep: ids já escolhidos que precisam continuar na lista
const eqOpts=(f,keep)=>{const F=[].concat(f||[]),K=keep||[];return DB.equipe.filter(e=>!F.length||F.includes(e.funcao)||K.includes(e.id)).sort((a,b)=>String(a.nome).localeCompare(String(b.nome),'pt-BR')).map(e=>[e.id,e.nome])};
const seq=s=>'Nº '+String(s.num).padStart(4,'0');

