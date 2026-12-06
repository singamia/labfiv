// ---------------- dados ----------------
const RACAS=['Aberdeen Angus','Angus','Braford','Brangus','Gir','Gir Leiteiro','Girolando','Hereford','Holandês','Holandês Vermelho','Jersey','Nelore','Nelore Pintado','Polled Hereford','Senepol','Tabapuã','Outra'];
const centralOpts=()=>[...new Set([...DB.centrais.map(c=>c.nome),...DB.touros.map(t=>t.central),...DB.semen.map(l=>l.central)].filter(Boolean))].sort((a,b)=>a.localeCompare(b)).map(c=>[c,c]);
const racaOpts=()=>[...new Set([...RACAS,...['touros','doadoras','receptoras'].flatMap(c=>DB[c].map(x=>x.raca).filter(Boolean))])].sort((a,b)=>a.localeCompare(b)).map(r=>[r,r]);
const CATS=['Novilha','Primípara','Multípara','Vaca'];
const FUNC=['Veterinário OPU','Técnico de laboratório','Embriologista','Responsável TE'];
function cfg0(){return {lab:'Lab FIV',d30:23,d60:53,precos:{opu:0,km:0,embriao:0,descarte:0,dt:0,vt:0,prenhez:0,congModo:'taxa'}}}
function empty(){return {clientes:[],centrais:[],equipe:[],locais:[],touros:[],doadoras:[],receptoras:[],semen:[],semMov:[],servicos:[],acas:[],estoque:[],tes:[],protocolos:[],pub:[],fotos:[],campo:[],config:cfg0(),meta:{}}}
let DB=empty();
function load(){try{const r=localStorage.getItem(KEY);if(r){DB=Object.assign(empty(),JSON.parse(r));DB.config=Object.assign(cfg0(),DB.config);return true}}catch(e){}return false}
function saveLocal(){const s=JSON.stringify(DB);if(USE_IDB){IDB.set('db',s).catch(e=>{console.error(e);toast('Não foi possível salvar neste aparelho')});return}try{localStorage.setItem(KEY,s)}catch(e){toast('Não foi possível salvar neste navegador')}}
function save(){pubRefresh();saveLocal();if(CL.cfg){track();if(pend()&&['ok','err',''].includes(CL.st))CL.st='pend';cloudUI();schedSync()}}
