// ---------------- diálogos ----------------
let FORM=null,CONF=null;
function openDlg(title,body,foot,wide){$('#dbox').className='dbox'+(wide?' wide':'');$('#dbox').innerHTML=`<div class="dh">${esc(title)}</div><div class="dc">${body}</div><div class="df">${foot}</div>`;$('#dlg').hidden=false}
function closeDlg(){$('#dlg').hidden=true;FORM=null;CONF=null}
function optsOf(f,vals){return typeof f.o==='function'?f.o(vals||{}):f.o||[]}
function ctl(f,v,vals){const id='ff_'+f.k;
 if(f.t==='select')return sel(id,optsOf(f,vals),v??'',f.req?'Selecione…':'—');
 if(f.t==='textarea')return `<textarea class="inp" id="${id}">${esc(v)}</textarea>`;
 if(f.t==='multi'){const o=optsOf(f,vals);const set=new Set(v||[]);return `<div class="mhd"><input class="inp" type="search" placeholder="Filtrar" data-mfilter="${id}" aria-label="Filtrar lista"><small id="${id}_c">${set.size} selecionada(s)</small><button type="button" class="btn tr" data-a="mAll" data-id="${id}">Todas</button></div><div class="mlist" id="${id}">${o.length?o.map(([a,b,c])=>`<label><input type="checkbox" value="${esc(a)}"${set.has(a)?' checked':''}><span>${esc(b)}${c?`<br><small>${esc(c)}</small>`:''}</span></label>`).join(''):'<span class="muted" style="padding:10px">Nenhuma opção disponível.</span>'}</div>`}
 return `<input class="inp" id="${id}" type="${f.t||'text'}" ${f.t==='number'?'inputmode="decimal" min="0" step="any"':''} value="${esc(v)}" ${f.list?`list="${id}_dl"`:''}>${f.list?`<datalist id="${id}_dl">${f.list.map(x=>`<option value="${esc(x)}">`).join('')}</datalist>`:''}`}
function openForm(o){FORM=o;const vals=Object.assign({},...o.fields.filter(f=>f.k).map(f=>({[f.k]:o.data?.[f.k]??f.d??''})));
 const body=`<form id="frm" novalidate><div class="fg">${o.fields.map(f=>f.sec?`<div class="sec">${esc(f.sec)}</div>`:`<div class="f${f.w?' w'+f.w:''}" data-fk="${f.k}"><label class="fl" for="ff_${f.k}">${esc(f.l)}${f.req?' <i>*</i>':''}</label>${ctl(f,vals[f.k],vals)}${f.h?`<span class="fh">${f.h}</span>`:''}</div>`).join('')}</div>${o.note?`<p class="muted">${o.note}</p>`:''}<div class="err" id="ferr"></div><button type="submit" hidden></button></form>`;
 openDlg(o.title,body,`${o.remove?'<button class="btn neg l" data-a="formDel">Excluir</button>':''}<button class="btn em" data-a="formSave">${o.ok||'Salvar'}</button><button class="btn tr" data-a="close">Cancelar</button>`,o.wide);
 const first=$('#dbox').querySelector('.inp');if(first&&!o.noFocus)first.focus();}
function rawVals(){const v={};FORM.fields.forEach(f=>{if(!f.k)return;const el=document.getElementById('ff_'+f.k);if(!el)return;v[f.k]=f.t==='multi'?[...el.querySelectorAll('input:checked')].map(i=>i.value):el.value.trim()});return v}
function refreshDeps(changed){if(!FORM)return;const v=rawVals();FORM.fields.forEach(f=>{if(typeof f.o!=='function'||f.k===changed)return;const lab=$('#dbox').querySelector(`[data-fk="${f.k}"]`);if(!lab)return;lab.innerHTML=`<label class="fl" for="ff_${f.k}">${esc(f.l)}${f.req?' <i>*</i>':''}</label>`+ctl(f,v[f.k],v)+(f.h?`<span class="fh">${f.h}</span>`:'')});FORM.onChange&&FORM.onChange(v,changed)}
function readForm(){const v=rawVals();for(const f of FORM.fields){if(!f.k)continue;const x=v[f.k];
 if(f.req&&(f.t==='multi'?!x.length:x===''))return [null,f.t==='multi'?'Selecione ao menos um item em “'+f.l+'”.':'Preencha “'+f.l+'”.'];
 if(f.t==='number'){const n=num(x);if(n!=null&&(isNaN(n)||n<0))return [null,'“'+f.l+'” deve ser um número positivo.'];v[f.k]=n}}return [v,null]}
function confirmDlg(msg,yes,label='Confirmar',cls='em'){FORM=null;CONF=yes;openDlg('Confirmar',`<p style="margin:0">${msg}</p>`,`<button class="btn ${cls}" data-a="confYes">${esc(label)}</button><button class="btn tr" data-a="close">Cancelar</button>`)}

// ---- serviço
function servForm(s){
 openForm({title:s?'Editar serviço '+seq(s):'Novo serviço (OPU)',data:s||{data:today(),modalidade:'Embrião'},fields:[
  {k:'data',l:'Data da OPU',t:'date',req:1,w:2},{k:'modalidade',l:'Modalidade de cobrança',t:'select',o:[['Embrião','Embrião'],['Prenhez','Prenhez']],req:1,w:2},
  {k:'clienteId',l:'Cliente',t:'select',o:cliOpts(),req:1},{k:'localId',l:'Local da OPU',t:'select',o:v=>DB.locais.filter(l=>!v.clienteId||!l.clienteId||l.clienteId===v.clienteId).sort((a,b)=>(b.clienteId===v.clienteId)-(a.clienteId===v.clienteId)||a.nome.localeCompare(b.nome)).map(l=>[l.id,l.nome])},
  {k:'vetId',l:'Veterinário OPU',t:'select',o:eqOpts('Veterinário OPU'),w:2},{k:'tecId',l:'Técnico de laboratório',t:'select',o:eqOpts('Técnico de laboratório'),w:2},{k:'embId',l:'Embriologista',t:'select',o:eqOpts('Embriologista'),w:2},
  {k:'respId',l:'Responsável TE',t:'select',o:eqOpts('Responsável TE'),w:2},{k:'centralId',l:'Central de TE',t:'select',o:DB.centrais.slice().sort((a,b)=>a.nome.localeCompare(b.nome)).map(c=>[c.id,c.nome]),w:2},{k:'km',l:'KM rodados (cobrança)',t:'number',w:2},{k:'manip',l:'Nº manipulação',w:2},{k:'seqNum',l:'Nº sequência do serviço (proc.)',w:2},{k:'hIni',l:'Hora início',t:'time',w:2},{k:'hFim',l:'Hora término',t:'time',w:2},{k:'obs',l:'Observação geral',t:'textarea'}],
  save:v=>{if(s){Object.assign(s,v);save();toast('Serviço atualizado');return}
   const n={id:uid(),num:Math.max(0,...DB.servicos.map(x=>x.num||0))+1,piv:{},...v};DB.servicos.push(n);save();toast('Serviço '+seq(n)+' criado');S.tab.servico='acas';go('servico-'+n.id);return 'nav'},
  remove:null});
}
const normDoa=t=>normTxt(t).replace(/\s*([-/·.])\s*/g,'$1').replace(/\s+/g,' ');
const lblDoa=d=>d?d.nome+(d.rgd&&normDoa(d.rgd)!==normDoa(d.nome)?' · '+d.rgd:''):'';
function findDoa(txt,cli){const t=normDoa(txt);if(!t)return {st:'vazio'};const pool=DB.doadoras.filter(d=>(d.clienteId||'')===(cli||''));
 let m=pool.filter(d=>normDoa(lblDoa(d))===t||normDoa(d.nome)===t);if(!m.length)m=pool.filter(d=>[d.rgd,d.cod].some(v=>v&&normDoa(v)===t));
 if(!m.length)m=pool.filter(d=>(normDoa(d.nome).match(/^[^ \-/]+/)||[''])[0]===t);
 if(m.length===1)return {st:'ok',d:m[0]};if(m.length>1)return {st:'multi',m};
 return {st:'novo',outro:DB.doadoras.find(d=>(d.clienteId||'')!==(cli||'')&&(normDoa(d.nome)===t||normDoa(lblDoa(d))===t))}}
function doaHint(){const el=$('#doaHint'),inp=$('#ff_doaTxt');if(!el||!inp||!FORM)return;const r=findDoa(inp.value,FORM.cli);
 el.innerHTML=r.st==='vazio'?'Digite o nome, o número ou o RGD da doadora.':r.st==='ok'?`<b class="pos">✓ Cadastrada</b> · ${esc([r.d.rgd,r.d.raca,r.d.situacao==='Inativo'?'inativa':''].filter(Boolean).join(' · ')||N.cli(r.d.clienteId))}`:
  r.st==='multi'?`<b class="neg">${r.m.length} doadoras com esse número.</b> Escolha uma da lista.`:
  `<b class="neg">Doadora não cadastrada</b> para ${esc(N.cli(FORM.cli))}.<button type="button" class="btn em" data-a="qdOpen">Cadastrar agora</button>${r.outro?`<br><span class="muted">Existe “${esc(r.outro.nome)}” em outro proprietário (${esc(r.outro.clienteId?N.cli(r.outro.clienteId):'sem proprietário')}).</span>`:''}`}
let QD=null;
function qdOpen(nome,fromSave){if(!FORM)return;const cli=FORM.cli,D=DB.doadoras.filter(d=>d.clienteId===cli);const rc={};D.forEach(d=>{if(d.raca)rc[d.raca]=(rc[d.raca]||0)+1});const raca=Object.entries(rc).sort((a,b)=>b[1]-a[1])[0]?.[0]||'';
 QD={cli,fromSave:!!fromSave};nome=nome??$('#ff_doaTxt')?.value??'';
 $('#dbox2').innerHTML=`<div class="dh">Cadastrar doadora</div><div class="dc"><div class="strip cri" style="margin-bottom:12px"><span>A doadora <b>${esc(nome||'digitada')}</b> não está cadastrada para <b>${esc(N.cli(cli))}</b>. Cadastre agora sem sair do serviço.</span></div>
 <div class="fg"><div class="f w2"><label class="fl" for="qd_nome">Nome <i>*</i></label><input class="inp" id="qd_nome" value="${esc(nome)}"></div><div class="f w2"><label class="fl" for="qd_rgd">RGD / registro</label><input class="inp" id="qd_rgd"></div>
 <div class="f w2"><label class="fl" for="qd_raca">Raça</label>${sel('qd_raca',racaOpts(),raca,'—')}</div><div class="f w2"><label class="fl" for="qd_cat">Categoria</label>${sel('qd_cat',CATS.map(x=>[x,x]),'','—')}</div>
 <div class="f w2"><label class="fl" for="qd_cod">Código interno</label><input class="inp" id="qd_cod"></div><div class="f w2"><label class="fl">Proprietário</label><input class="inp" value="${esc(N.cli(cli))}" disabled></div></div><div class="err" id="qdErr"></div></div>
 <div class="df"><button class="btn em" data-a="qdSave">Cadastrar doadora</button><button class="btn tr" data-a="qdClose">Cancelar</button></div>`;
 $('#dlg2').hidden=false;setTimeout(()=>{const i=$('#qd_rgd');(nome?i:$('#qd_nome'))?.focus()},30)}
function qdClose(){$('#dlg2').hidden=true;QD=null}
function qdSave(){if(!QD)return;const g=id=>($('#'+id)?.value||'').trim(),nome=g('qd_nome');if(!nome){$('#qdErr').textContent='Informe o nome da doadora.';return}
 const ex=findDoa(nome,QD.cli);let d;if(ex.st==='ok')d=ex.d;else{d={id:uid(),clienteId:QD.cli,nome,rgd:g('qd_rgd'),raca:g('qd_raca'),categoria:g('qd_cat'),cod:g('qd_cod'),situacao:'Ativo'};DB.doadoras.push(d);save()}
 const fs=QD.fromSave;qdClose();const inp=$('#ff_doaTxt');if(inp){inp.value=lblDoa(d);const dl=$('#ff_doaTxt_dl');if(dl&&![...dl.options].some(o=>o.value===inp.value))dl.insertAdjacentHTML('beforeend',`<option value="${esc(inp.value)}">`);doaHint()}
 $('#ferr')&&($('#ferr').textContent='');toast(ex.st==='ok'?'Doadora já estava cadastrada':'Doadora cadastrada');if(fs)setTimeout(()=>submitForm(),50)}
function acasForm(sid,a){
 const s=get('servicos',sid);const DS=DB.doadoras.filter(d=>d.situacao!=='Inativo'&&d.clienteId===s.clienteId);
 openForm({title:a?'Editar acasalamento':'Adicionar doadora',cli:s.clienteId,data:a?{...a,doaTxt:lblDoa(get('doadoras',a.doadoraId))}:{doses:1},wide:1,fields:[
  {k:'doaTxt',l:'Doadora',req:1,w:2,list:DS.map(lblDoa).sort((x,y)=>x.localeCompare(y,'pt-BR',{numeric:true})),h:'<span class="dhint" id="doaHint">Digite o nome, o número ou o RGD da doadora.</span>'},
  {k:'semenId',l:'Touro · partida (saldo)',t:'select',o:DB.semen.filter(l=>!l.hist||l.id===a?.semenId).map(l=>[l.id,semLbl(l)+' ('+nf1(semSaldo(l))+')']),req:1,w:2},
  {sec:'Classificação dos oócitos'},{k:'g1',l:'G1',t:'number',w:1},{k:'g2',l:'G2',t:'number',w:1},{k:'g3',l:'G3',t:'number',w:1},{k:'sc',l:'Desnudo (S/C)',t:'number',w:1},{k:'deg',l:'Degenerados',t:'number',w:1},
  {k:'doses',l:'Doses de sêmen',t:'number',w:1},{k:'obs',l:'Observação',t:'text',w:2},
  {sec:'Envase à distância'},{k:'tubo',l:'Nº do tubo',w:1},{k:'corTubo',l:'Cor do tubo',w:1},{k:'estrut',l:'Estruturas enviadas',t:'number',w:2},
  {sec:'Comunicação à associação'},{k:'cdc',l:'CDC-FIV (nº da comunicação)',w:2},{k:'motivoCom',l:'Motivo de não comunicação',w:2}],
  note:'Viáveis = G1 + G2 + G3. Cultivados = G1 + G2 + G3 + desnudo (calculado sozinho; ajuste na aba Cultivo se precisar). Total = cultivados + degenerados.',
  save:v=>{const fd=findDoa(v.doaTxt,s.clienteId);if(fd.st==='multi')return 'Há mais de uma doadora com “'+v.doaTxt+'”. Escolha uma da lista.';
   if(fd.st!=='ok'){qdOpen(v.doaTxt,true);return 'A doadora “'+v.doaTxt+'” não está cadastrada. Cadastre na janela aberta.'}
   v.doadoraId=fd.d.id;delete v.doaTxt;
   ['g1','g2','g3','sc','deg'].forEach(k=>v[k]=v[k]||0);const vi=v.g1+v.g2+v.g3;if(!vi&&!(v.sc||v.deg))return 'Informe a contagem de oócitos.';
   if(DB.acas.some(x=>x!==a&&x.servicoId===sid&&x.doadoraId===v.doadoraId))return 'Esta doadora já está neste serviço.';
   if(a){const nc=cultOf(Object.assign({},a,v));if(a.cliv!=null&&a.cliv>nc)return 'Clivados já lançados ('+a.cliv+') maiores que os cultivados ('+nc+'). Ajuste a clivagem antes.';Object.assign(a,v)}else DB.acas.push({id:uid(),servicoId:sid,ordem:acasOf(sid).length+1,cliv:null,emb:null,desc:0,naoEnv:0,...v});save();toast(a?'Acasalamento atualizado':'Doadora adicionada')}});doaHint();
}
function pivForm(s){const p=s.piv||{};const ks=['miv','fiv','civ','d3','d7','d8'];
 // técnicos de laboratório e embriologistas (quem já estava escolhido continua na lista)
 const tec=eqOpts(['Técnico de laboratório','Embriologista'],[...ks.map(k=>p[k+'Tec']),p.tecEnvase,p.auxEnvase].filter(Boolean));
 openForm({title:'Etapas PIV · '+seq(s),data:Object.assign({},p,...ks.map(k=>({[k+'Data']:etapa(s,k)}))),wide:1,fields:[{sec:'Datas das etapas'},...[['miv','MIV'],['fiv','FIV'],['civ','CIV'],['d3','D3 · clivagem'],['d7','D7 · blastocisto / TE'],['d8','D8']].map(([k,l])=>({k:k+'Data',l,t:'date',w:2})),{sec:'Técnico por etapa'},...[['miv','MIV'],['fiv','FIV'],['civ','CIV'],['d3','D3'],['d7','D7 / envase'],['d8','D8']].map(([k,l])=>({k:k+'Tec',l,t:'select',o:tec,w:2})),
  {sec:'Lotes de meios e envase'},{k:'loteMiv',l:'Meio MIV',w:2},{k:'loteFiv',l:'Meio FIV',w:2},{k:'loteCiv',l:'Meio CIV',w:2},{k:'lotePercoll',l:'Percoll',w:2},{k:'loteOleo',l:'Óleo',w:2},{k:'incubadora',l:'Incubadora',w:2},
  {k:'tecEnvase',l:'Técnico do envase',t:'select',o:tec,w:2},{k:'auxEnvase',l:'Auxiliar do envase',t:'select',o:tec,w:2},{k:'diaEnvase',l:'Dia do envase',t:'select',o:[['D6','Dia 6'],['D7','Dia 7'],['D8','Dia 8']],w:2},{k:'horaEntrega',l:'Horário de entrega',t:'time',w:2},{k:'envio',l:'Forma de envio',t:'select',o:['Isopor','Transportador veterinário','Transportador laboratório'].map(x=>[x,x]),w:2}],
  save:v=>{ks.forEach(k=>{if(!v[k+'Data']||v[k+'Data']===addD(s.data,OFFS[k]))v[k+'Data']=''});s.piv=Object.assign({},p,v);save();toast('Etapas atualizadas')}});}
function congForm(aid){const a=get('acas',aid),d=dispAcas(a),s=get('servicos',a.servicoId),dt=etapa(s,'d7')>today()?today():etapa(s,'d7');
 // com classificação: uma quantidade por classe, e cada classe vira um lote no estoque
 const C=clsOk(a)?congClsFields(a,d):null,pre={};if(C){const ks=CLS.map(([k])=>k).filter(k=>C.f[k]>0);if(ks.length===1&&!C.sc)pre['q_'+ks[0]]=Math.min(d,C.f[ks[0]])}
 openForm({title:'Congelar embriões · '+N.doaN(a.doadoraId),data:{...(C?pre:{qtd:d}),tipo:'VT',data:dt,modalidade:'Convencional'},note:C?d+' embriões disponíveis. Informe quantos de cada classe serão congelados; cada classe vira um lote no estoque.':d+' embriões disponíveis neste acasalamento.',fields:[
  ...(C?[{sec:'Quantidade por classe (disponíveis)'},...C.fields,{sec:'Congelamento'}]:[]),
  {k:'tipo',l:'Método',t:'select',o:[['VT','Vitrificação (VT)'],['DT','Congelamento lento (DT)']],req:1,w:2},...(C?[]:[{k:'qtd',l:'Quantidade',t:'number',req:1,w:2}]),{k:'data',l:'Data',t:'date',req:1,w:2},{k:'modalidade',l:'Modalidade',t:'select',o:[['Convencional','Convencional'],['Sexado','Sexado']],w:2},
  {k:'botijao',l:'Botijão',w:1},{k:'caneco',l:'Caneco',w:1},{k:'raque',l:'Raque',w:1},{k:'lacrador',l:'Cor do lacrador',w:1}],
  save:v=>{if(!C){if(!v.qtd)return 'Informe a quantidade.';if(v.qtd>d)return 'Só há '+d+' embriões disponíveis.';DB.estoque.push({id:uid(),acasId:aid,...v});save();toast(pl(v.qtd,'embrião congelado','embriões congelados'));return}
   const q=[];let tot=0;for(const f of C.fields){const k=f.k.slice(2),n=v[f.k]||0,mx=k==='SC'?C.sc:C.f[k];delete v[f.k];if(n>mx)return 'Só há '+mx+' embrião(ões) '+(k==='SC'?'sem classificação':k)+' disponível(is).';if(n){q.push([k,n]);tot+=n}}
   if(!tot)return 'Informe quantos embriões de cada classe serão congelados.';if(tot>d)return 'Só há '+d+' embriões disponíveis.';
   q.forEach(([k,n])=>DB.estoque.push({id:uid(),acasId:aid,...v,qtd:n,...(k==='SC'?{}:{cls:k})}));save();toast(pl(tot,'embrião congelado','embriões congelados')+(q.length>1?' em '+q.length+' lotes (um por classe)':''))}});}
function estForm(){openForm({title:'Entrada manual de embriões',data:{data:today(),tipo:'VT',modalidade:'Convencional'},note:'Para embriões recebidos de outro laboratório ou cadastrados antes do sistema.',fields:[
 {k:'clienteId',l:'Cliente',t:'select',o:cliOpts(),req:1},{k:'doadoraId',l:'Doadora',t:'select',o:v=>DB.doadoras.filter(d=>!v.clienteId||d.clienteId===v.clienteId).map(d=>[d.id,d.nome]),req:1,w:2},{k:'touroId',l:'Touro',t:'select',o:DB.touros.map(t=>[t.id,t.nome]),req:1,w:2},
 {k:'tipo',l:'Tipo',t:'select',o:[['VT','Vitrificado'],['DT','Congelado DT']],w:2},{k:'cls',l:'Classe do embrião',t:'select',o:CLS.map(([k,t])=>[k,k+' · '+t]),w:2},{k:'qtd',l:'Quantidade',t:'number',req:1,w:2},{k:'data',l:'Data',t:'date',w:2},{k:'modalidade',l:'Modalidade',t:'select',o:[['Convencional','Convencional'],['Sexado','Sexado']],w:2},{k:'botijao',l:'Botijão',w:1},{k:'caneco',l:'Caneco',w:1},{k:'raque',l:'Raque',w:2}],
 save:v=>{if(!v.qtd)return 'Informe a quantidade.';if(!v.cls)delete v.cls;DB.estoque.push({id:uid(),acasId:null,...v});save();toast('Entrada registrada')}})}
// ---- TE
function origens(){const o=[];
 DB.acas.filter(a=>a.emb!=null&&dispAcas(a)>0).forEach(a=>{const g=acasGen(a),s=get('servicos',a.servicoId);const ft=clsOk(a)?freeTxt(a):'';o.push(['A:'+a.id,'Fresco · '+seq(s)+' · '+embLbl(g)+' — '+dispAcas(a)+' disp.'+(ft?' ('+ft+')':'')])});
 DB.estoque.filter(e=>estSaldo(e)>0).forEach(e=>o.push(['E:'+e.id,(e.tipo==='VT'?'Vitrificado':'Congelado')+(e.cls?' '+e.cls:'')+' · '+embLbl(estGen(e))+' · '+([e.botijao,e.caneco].filter(Boolean).join('/')||'s/ local')+' — '+estSaldo(e)+' disp.']));return o}
const origCli=v=>{if(!v)return '';const [t,id]=v.split(':');return t==='A'?acasGen(get('acas',id)).clienteId:estGen(get('estoque',id)).clienteId};
const origDisp=v=>{const [t,id]=v.split(':');return t==='A'?dispAcas(get('acas',id)):estSaldo(get('estoque',id))};
const parseNums=t=>[...new Set(String(t||'').split(/[\s,;]+/).map(x=>x.trim()).filter(Boolean))];
const findRec=(cli,b)=>DB.receptoras.find(x=>x.clienteId===cli&&String(x.brinco).toLowerCase()===String(b).toLowerCase());
function resolveRecs(nums,selIds,cli){// valida e devolve ids (cria receptoras novas); erro como string
 const sel=(selIds||[]).filter(id=>!nums.some(n=>String(get('receptoras',id)?.brinco).toLowerCase()===n.toLowerCase()));
 for(const n of nums){const r=findRec(cli,n);if(r&&!recLivre(r))return [null,'A receptora '+n+' está '+recSt(r)[0].toLowerCase()+' e não pode receber agora.']}
 return [()=>[...nums.map(n=>{const r=findRec(cli,n);if(r)return r.id;const x={id:uid(),clienteId:cli,brinco:n,raca:'',categoria:''};DB.receptoras.push(x);return x.id}),...sel],nums.length+sel.length]}
function teForm(pre){const O=origens();if(!O.length){toast('Não há embriões disponíveis para transferir');return}
 const preV=pre&&pre.length>2&&O.some(x=>x[0]===pre)?pre:'';
 openForm({title:'Nova transferência (TE)',wide:1,data:{origem:preV,data:today()},note:'Uma receptora por embrião. Receptoras que ainda não existem no cadastro são criadas sozinhas com o número digitado, no cliente do embrião.',fields:[
  {k:'origem',l:'Embriões de origem',t:'select',o:O,req:1},{k:'data',l:'Data da TE',t:'date',req:1,w:2},{k:'respId',l:'Responsável TE',t:'select',o:eqOpts('Responsável TE'),w:2},
  {k:'nums',l:'Números das receptoras (brinco da fazenda)',t:'textarea',h:'Digite separando por espaço, vírgula ou Enter. Ex.: 1023 1045 1102'},
  {k:'rec',l:'Ou marque receptoras já cadastradas (opcional)',t:'multi',o:v=>{const c=origCli(v.origem);return DB.receptoras.filter(r=>(!c||r.clienteId===c)&&recLivre(r)).sort((a,b)=>String(a.brinco).localeCompare(String(b.brinco),undefined,{numeric:true})).map(r=>{const st=recSt(r);return [r.id,r.brinco,st[0]+(st[2]?' · '+(st[2].modelo||'protocolo')+' '+br(st[2].data):'')]})}}],
  save:v=>{const disp=origDisp(v.origem),cli=origCli(v.origem);const [mk,n]=resolveRecs(parseNums(v.nums),v.rec,cli);if(!mk)return n;
   if(!n)return 'Digite o número de pelo menos uma receptora ou marque na lista.';if(n>disp)return n+' receptoras informadas, mas só há '+disp+' embrião(ões) disponível(is).';
   const ids=mk();const [t,id]=v.origem.split(':');const ec=t==='E'?get('estoque',id).cls:'';const novos=[];
   ids.forEach(r=>{const x={id:uid(),data:v.data,respId:v.respId,receptoraId:r,acasId:t==='A'?id:(get('estoque',id).acasId||null),estoqueId:t==='E'?id:null,p30:'',p60:'',sexo:''};if(ec)x.cls=ec;DB.tes.push(x);novos.push(x.id)});
   const auto=t==='A'?afterTeFresh(get('acas',id),novos):'';save();toast(pl(ids.length,'transferência registrada','transferências registradas')+(auto?' · classe '+auto:''))}});}
function teDetail(id){const t=get('tes',id);if(!t)return;const g=teGen(t);FORM=null;
 openDlg('Receptora '+N.rec(t.receptoraId),`<div class="form" style="padding:0">${[['Situação',stt(teSt(t))],['Cliente',esc(N.cli(g.clienteId))],['Embrião',esc(embLbl(g))],['Origem',t.estoqueId?'Descongelado':'Fresco'],['Classe do embrião',teCls(t)?esc(teCls(t)):teClsPend(t)?'<span class="st cri">a definir</span>':'—'],['Tipo · grau',[teDia(t),t.grau].filter(Boolean).join(' · ')||'—'],['Ovário · CL',teOva(t)||'—'],['Observação',t.obs?esc(t.obs):'—'],['Serviço',g.servicoId?esc(seq(get('servicos',g.servicoId))):'—'],['Data da TE',br(t.data)],['Responsável',esc(N.eq(t.respId))],['Gestação',gest(t)+' dias (se prenhe)'],['P30',t.p30?({P:'Prenhe',V:'Vazia',R:'Retoque'}[t.p30])+' em '+br(t.p30d):'—'],['P60',t.p60?({P:'Prenhe',A:'Absorção'}[t.p60])+(t.sexo?' · '+(t.sexo==='F'?'fêmea':'macho'):'')+' em '+br(t.p60d):'—'],['Previsão de parto',t.p30==='P'&&t.p60!=='A'?br(addD(t.data,276)):'—']].map(([l,v])=>`<div><span>${l}</span><b>${v}</b></div>`).join('')}</div>`,
 `<button class="btn neg l" data-a="delTE" data-id="${id}">Excluir</button>${t.p30?`<button class="btn" data-a="undoDg" data-id="${id}">Desfazer diagnóstico</button>`:''}${!t.lib&&t.p60==='P'?`<button class="btn" data-a="liberar" data-id="${id}">Registrar parto / liberar</button>`:''}<button class="btn" data-a="teCls" data-id="${id}">Editar dados</button>${g.servicoId?`<button class="btn" data-a="goServ" data-id="${g.servicoId}">Abrir serviço</button>`:''}<button class="btn em" data-a="close">Fechar</button>`);}
// ---- protocolo
function protForm(p){
 openForm({title:p?'Protocolo de '+br(p.data):'Novo protocolo',wide:1,data:p||{data:today(),modelo:'IATF 3 manejos'},fields:[
  {k:'data',l:'Data (D0)',t:'date',req:1,w:2},{k:'modelo',l:'Protocolo',list:['IATF 3 manejos','IATF 4 manejos','Implante 8 dias','Implante 9 dias','Prostaglandina dupla'],w:2},
  {k:'clienteId',l:'Cliente',t:'select',o:cliOpts(),req:1,w:2},{k:'localId',l:'Local',t:'select',o:v=>DB.locais.filter(l=>!v.clienteId||l.clienteId===v.clienteId).map(l=>[l.id,l.nome]),w:2},
  {k:'vetId',l:'Veterinário',t:'select',o:eqOpts('Veterinário OPU'),w:2},{k:'servicoId',l:'Vincular a serviço (OPU)',t:'select',o:v=>DB.servicos.filter(s=>!v.clienteId||s.clienteId===v.clienteId).sort((a,b)=>b.data.localeCompare(a.data)).map(s=>[s.id,seq(s)+' · '+br(s.data)]),w:2},
  {k:'nums',l:'Números das receptoras (brinco da fazenda)',t:'textarea',h:'Digite separando por espaço, vírgula ou Enter. Novas receptoras são cadastradas sozinhas no cliente escolhido.'},
  {k:'receptoras',l:'Ou marque receptoras já cadastradas',t:'multi',o:v=>DB.receptoras.filter(r=>(!v.clienteId||r.clienteId===v.clienteId)&&(recLivre(r)||(p&&p.receptoras.includes(r.id)))).sort((a,b)=>a.brinco.localeCompare(b.brinco,undefined,{numeric:true})).map(r=>[r.id,r.brinco,recSt(r)[0]])},{k:'obs',l:'Observação',t:'textarea'}],
  save:v=>{const nums=parseNums(v.nums);const okNums=nums.filter(n=>!(p&&p.receptoras.some(id=>String(get('receptoras',id)?.brinco).toLowerCase()===n.toLowerCase())));const [mk,n]=resolveRecs(okNums,v.receptoras,v.clienteId);if(!mk)return n;if(!n)return 'Digite os números das receptoras ou marque na lista.';
   const ids=mk();delete v.nums;v.receptoras=ids;if(p)Object.assign(p,v);else DB.protocolos.push({id:uid(),...v});save();toast(p?'Protocolo atualizado':'Protocolo criado com '+pl(ids.length,'receptora','receptoras'))},
  remove:p?()=>{DB.protocolos=DB.protocolos.filter(x=>x!==p);save();toast('Protocolo excluído')}:null});
 if(p){const el=document.getElementById('ff_receptoras');p.receptoras.forEach(r=>{const i=el?.querySelector(`input[value="${r}"]`);if(i)i.checked=true});const c=document.getElementById('ff_receptoras_c');if(c)c.textContent=p.receptoras.length+' selecionada(s)'}}
// ---- sêmen
function semForm(){openForm({title:'Novo sêmen (entrada)',wide:1,data:{data:today(),tipo:'0,25',modalidade:'Convencional'},fields:[
 {k:'touroId',l:'Touro',t:'select',o:DB.touros.map(t=>[t.id,t.nome]),req:1,w:2},{k:'partida',l:'Partida',req:1,w:2},{k:'clienteId',l:'Proprietário (vazio = laboratório)',t:'select',o:cliOpts(),w:2},{k:'central',l:'Central de coleta',t:'select',o:centralOpts(),w:2},
 {k:'tipo',l:'Tipo de palheta',t:'select',o:['0,25','0,50','Ampola','Pelet','Mini tubo'].map(x=>[x,x]),w:1},{k:'modalidade',l:'Modalidade',t:'select',o:['Convencional','Sexado','Revertido'].map(x=>[x,x]),w:1},{k:'sexo',l:'Sexo (se sexado)',t:'select',o:[['Fêmea','Fêmea'],['Macho','Macho']],w:2},
 {k:'botijao',l:'Botijão',w:1},{k:'caneco',l:'Caneco',w:1},{k:'raque',l:'Raque',w:2},{k:'qtd',l:'Doses recebidas',t:'number',req:1,w:2},{k:'data',l:'Data de entrada',t:'date',req:1,w:2}],
 save:v=>{const {qtd,data,...l}=v;const id=uid();DB.semen.push({id,...l});DB.semMov.push({id:uid(),loteId:id,tipo:'E',qtd,data,dest:'Entrada'});save();toast('Sêmen cadastrado')}})}
function movForm(lid,tipo){const l=get('semen',lid);openForm({title:(tipo==='E'?'Entrada · ':'Saída · ')+semLbl(l),data:{data:today(),dest:tipo==='E'?'Entrada':'Venda'},fields:[
 {k:'data',l:'Data',t:'date',req:1,w:2},{k:'qtd',l:'Doses',t:'number',req:1,w:2},...(tipo==='S'?[{k:'dest',l:'Destino',t:'select',o:['Venda','Empréstimo','Perda','Retirada pelo cliente','Transferência'].map(x=>[x,x]),req:1}]:[]),{k:'obs',l:'Observação'}],
 save:v=>{if(!v.qtd)return 'Informe a quantidade.';if(tipo==='S'&&v.qtd>semSaldo(l))return 'Saldo insuficiente ('+nf1(semSaldo(l))+' doses).';DB.semMov.push({id:uid(),loteId:lid,tipo,...v,dest:tipo==='E'?'Entrada':v.dest});save();toast('Movimento registrado')}})}
function extrato(lid){const l=get('semen',lid);FORM=null;
 const mv=[...DB.semMov.filter(m=>m.loteId===lid).map(m=>({d:m.data,h:m.dest+(m.obs?' · '+m.obs:''),q:m.tipo==='E'?m.qtd:-m.qtd,id:m.id})),...DB.acas.filter(a=>a.semenId===lid&&a.doses).map(a=>{const s=get('servicos',a.servicoId);return {d:s.data,h:'FIV '+seq(s)+' · '+N.doaN(a.doadoraId),q:-a.doses}})].sort((a,b)=>a.d.localeCompare(b.d));
 let bal=0;const rows=mv.map(m=>({...m,b:(bal+=m.q)}));
 openDlg('Extrato · '+semLbl(l),tbl({rows:rows.reverse(),key:r=>r.d+r.h,cols:[{h:'Data',f:r=>br(r.d)},{h:'Histórico',f:r=>esc(r.h)},{h:'Doses',n:1,f:r=>`<span class="${r.q<0?'st neg':''}" style="${r.q<0?'':'color:var(--pos);font-weight:700'}">${r.q>0?'+':''}${nf1(r.q)}</span>`},{h:'Saldo',n:1,f:r=>`<b>${nf1(r.b)}</b>`},{h:'',f:r=>r.id?`<button class="ibtn neg" data-a="delMov" data-id="${r.id}" aria-label="Excluir movimento">${IC.del}</button>`:''}],empty:'Sem movimentos.'}),
 `<button class="btn neg l" data-a="delSem" data-id="${lid}">Excluir partida</button>${btn('Entrada','movE',lid,'',IC.plus)}${btn('Saída','movS',lid,'')}<button class="btn em" data-a="close">Fechar</button>`,1)}
// ---- texto / backup
function download(name,text,type){try{const b=new Blob([text],{type});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;document.body.appendChild(a);a.click();a.remove()}catch(e){}}
function showText(title,text,name,type){download(name,text,type);FORM=null;openDlg(title,`<p class="muted" style="margin-top:0">Se o download não começar, copie o conteúdo e salve como <b>${esc(name)}</b>.</p><textarea class="inp code" id="expTxt" readonly>${esc(text)}</textarea>`,`<button class="btn em" data-a="copy">${IC.copy}Copiar</button><button class="btn tr" data-a="close">Fechar</button>`,1)}
const csvq=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
function csvTE(){const h=['data_te','cliente','receptora','doadora','touro','servico','origem','classe','p30','data_p30','p60','sexo','data_p60'];return [h.join(';'),...DB.tes.map(t=>{const g=teGen(t);return [t.data,N.cli(g.clienteId),N.rec(t.receptoraId),N.doaN(g.doadoraId),N.tou(g.touroId),g.servicoId?seq(get('servicos',g.servicoId)):'',t.estoqueId?'descongelado':'fresco',teCls(t),t.p30,t.p30d,t.p60,t.sexo,t.p60d].map(csvq).join(';')})].join('\n')}

