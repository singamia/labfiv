// ---------------- edição direta na tabela (cultivo / embriões) ----------------
function liveRow(inp){const id=inp.dataset.edit.split(':')[0];const a=get('acas',id);if(!a)return;const g=k=>{const el=document.getElementById('ci_'+id+'_'+k);return el?num(el.value):a[k]};
 const n=Object.assign({},a,{cult:g('cult'),cliv:g('cliv')});const c=cultOf(n);const e7=document.getElementById('ci_'+id+'_e7'),e8=document.getElementById('ci_'+id+'_e8');if(e7||e8)n.emb=embTot(e7?num(e7.value):e7Of(a),e8?num(e8.value):e8Of(a));const pc=document.getElementById('pc_'+id+'_cliv'),pb=document.getElementById('pc_'+id+'_bl');
 if(pc)pc.textContent=pct(n.cliv,c);if(pb)pb.textContent=n.emb!=null?pct(n.emb,c):'—'}
function saveRow(inp){const [id,k]=inp.dataset.edit.split(':');const a=get('acas',id);if(!a)return;
 let v=num(inp.value);if(v!=null&&(isNaN(v)||v<0)){inp.classList.add('bad');toast('Valor inválido');return}
 if(k==='e7'||k==='e8'){saveDia(inp,a,k,v);return}
 if(k==='cult'&&(v==null||v===cultAuto(a)))v=null;
 const n=Object.assign({},a,{[k]:v}),c=cultOf(n),used=(n.desc||0)+(n.naoEnv||0)+teFresh(id)+congQ(id);let bad=null;
 if(c>totO(n))bad='Cultivados ('+c+') maior que o total de oócitos ('+totO(n)+')';
 else if(n.cliv!=null&&n.cliv>c)bad='Clivados maior que cultivados';
 else if(prevOf(n)!=null&&prevOf(n)>c)bad='Previsão maior que cultivados';
 else if(n.emb!=null&&n.emb>c)bad='Embriões maior que cultivados';
 else if(used>0&&used>(n.emb||0))bad='Os destinos (TE, congelados, descartes) somam mais que os embriões';
 if(bad){inp.classList.add('bad');toast(bad+' · '+N.doaN(a.doadoraId));return}
 inp.classList.remove('bad');a[k]=(k==='desc'||k==='naoEnv')?(v||0):v;if(k==='prev')delete a.d6;save();setTimeout(render,0)}
let PEND_IMPORT=null;
const normTxt=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const REFS={clienteId:'clientes',touroId:'touros',localId:'locais',centralId:'centrais',doadoraId:'doadoras',receptoraId:'receptoras',semenId:'semen',loteId:'semen',servicoId:'servicos',acasId:'acas',estoqueId:'estoque',vetId:'equipe',tecId:'equipe',embId:'equipe',respId:'equipe'};
function remapRefs(x,M){if(!x||typeof x!=='object')return x;let y=x;for(const [k,c] of Object.entries(REFS))if(x[k]&&M[c]?.[x[k]]){if(y===x)y={...x};y[k]=M[c][x[k]]}
 if(Array.isArray(x.receptoras)&&M.receptoras){y=y===x?{...x}:y;y.receptoras=x.receptoras.map(i=>M.receptoras[i]||i)}return y}
const CNAME={centrais:['central','centrais'],clientes:['cliente','clientes'],locais:['local','locais'],touros:['touro','touros'],doadoras:['doadora','doadoras'],receptoras:['receptora','receptoras'],equipe:['pessoa da equipe','pessoas da equipe'],semen:['partida de sêmen','partidas de sêmen'],semMov:['movimento de sêmen','movimentos de sêmen'],servicos:['serviço','serviços'],acas:['acasalamento','acasalamentos'],estoque:['lote de embriões','lotes de embriões'],tes:['transferência','transferências'],protocolos:['protocolo','protocolos']};
function mergeImport(d){const MAP={},res={},order=['clientes','centrais','equipe','locais','touros','doadoras','receptoras','semen','semMov','servicos','acas','estoque','tes','protocolos'];
 order.filter(c=>Array.isArray(d[c])).forEach(c=>{let nw=0,up=0;d[c].forEach(x=>{if(!x||typeof x!=='object')return;
  x=remapRefs(x,MAP);let cur=x.id&&DB[c].find(y=>y.id===x.id);const byId=!!cur;
  if(!cur&&x.cod)cur=DB[c].find(y=>y.cod&&String(y.cod)===String(x.cod));
  if(!cur&&x.brinco&&c==='receptoras')cur=DB[c].find(y=>normTxt(y.brinco)===normTxt(x.brinco)&&(y.clienteId||'')===(x.clienteId||''));
  if(!cur&&x.nome&&['clientes','centrais','locais','touros','equipe'].includes(c))cur=DB[c].find(y=>normTxt(y.nome)===normTxt(x.nome));
  if(!cur&&x.nome&&c==='doadoras')cur=DB[c].find(y=>normDoa(y.nome)===normDoa(x.nome)&&(y.clienteId||'')===(x.clienteId||''));
  if(cur){if(x.id&&cur.id!==x.id)(MAP[c]=MAP[c]||{})[x.id]=cur.id;Object.entries(x).forEach(([k,v])=>{if(k!=='id'&&v!==''&&v!=null&&(byId||cur[k]===''||cur[k]==null))cur[k]=v});up++}else{DB[c].push({...x,id:x.id||uid()});nw++}});res[c]={nw,up}});
 const nm=CNAME;
 const parts=Object.entries(res).filter(([c])=>c!=='semMov').map(([c,r])=>pl(r.nw+r.up,(nm[c]||[c,c])[0],(nm[c]||[c,c])[1])+(r.up?' ('+r.nw+' novos, '+r.up+' atualizados)':''));
 return {res,txt:parts.length?'Importado: '+parts.join(', '):'Nenhum cadastro encontrado no arquivo'}}
