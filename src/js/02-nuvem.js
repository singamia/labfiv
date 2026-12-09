// ---------------- nuvem (AWS) ----------------
const COLS=['clientes','centrais','equipe','locais','touros','doadoras','receptoras','semen','semMov','servicos','acas','estoque','tes','protocolos','pub','fotos','campo'];
const LS={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
// Banco do aparelho: IndexedDB (centenas de MB). O localStorage fica só para ajustes pequenos; sem IndexedDB, volta a usá-lo como antes.
const IDB={db:null,open(){return new Promise((ok,no)=>{try{const q=indexedDB.open('labfiv',1);q.onupgradeneeded=()=>q.result.createObjectStore('kv');q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error);q.onblocked=()=>no(new Error('IndexedDB bloqueado'))}catch(e){no(e)}})},
 get(k){return new Promise((ok,no)=>{try{const q=this.db.transaction('kv').objectStore('kv').get(k);q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)}catch(e){no(e)}})},
 set(k,v){return new Promise((ok,no)=>{try{const t=this.db.transaction('kv','readwrite');t.objectStore('kv').put(v,k);t.oncomplete=()=>ok();t.onerror=t.onabort=()=>no(t.error||new Error('falha ao gravar'))}catch(e){no(e)}})}};
let USE_IDB=false;
async function storeInit(){let ok=false;
 try{if(window.indexedDB){IDB.db=await IDB.open();USE_IDB=true}}catch(e){USE_IDB=false}
 if(USE_IDB){try{
   // dados gravados por versão anterior (no localStorage) passam para o IndexedDB e saem do localStorage
   const ls=localStorage.getItem(KEY),lo=localStorage.getItem('labfiv.outbox');
   if(ls){await IDB.set('db',ls);localStorage.removeItem(KEY)}
   if(lo){await IDB.set('outbox',lo);localStorage.removeItem('labfiv.outbox')}
   const d=await IDB.get('db');if(d){DB=Object.assign(empty(),JSON.parse(d));DB.config=Object.assign(cfg0(),DB.config);ok=true}
   const o=await IDB.get('outbox');CL.out=o?JSON.parse(o):{};
  }catch(e){console.error(e);USE_IDB=false}}
 if(!USE_IDB){ok=load();CL.out=LS.get('labfiv.outbox',{})}
 try{if(USE_IDB&&navigator.storage?.persist&&!/Firefox/.test(navigator.userAgent))navigator.storage.persisted().then(p=>p||navigator.storage.persist()).catch(()=>{})}catch(e){}
 return ok}
function saveOut(o){if(o)CL.out=o;if(USE_IDB){IDB.set('outbox',JSON.stringify(CL.out)).catch(e=>console.error(e));return}LS.set('labfiv.outbox',CL.out)}
const OLDC=new Set(['config','clientes','equipe','locais','touros','doadoras','receptoras','semen','semMov','servicos','acas','estoque','tes','protocolos']);
const CL={srv:LS.get('labfiv.srv',1),cfg:LS.get('labfiv.cloud',null),auth:LS.get('labfiv.auth',null),out:LS.get('labfiv.outbox',{}),cur:LS.get('labfiv.cursor',0),last:LS.get('labfiv.last',0),st:'',err:'',busy:false,timer:0,ui:{mode:'login',email:'',session:'',msg:''}};
let SNAP=new Map();
const skey=k=>{const i=k.indexOf('#');return [k.slice(0,i),k.slice(i+1)]};
function recs(){const m=new Map();COLS.forEach(c=>(DB[c]||[]).forEach(x=>{if(x&&x.id)m.set(c+'#'+x.id,JSON.stringify(x))}));m.set('config#main',JSON.stringify(DB.config));return m}
function snapNow(){SNAP=recs()}
function track(){if(!CL.cfg)return;const now=recs(),u=Date.now();now.forEach((v,k)=>{if(SNAP.get(k)!==v){const [c,id]=skey(k);CL.out[k]={c,id,d:JSON.parse(v),u}}});SNAP.forEach((v,k)=>{if(!now.has(k)){const [c,id]=skey(k);CL.out[k]={c,id,del:true,u}}});SNAP=now;saveOut()}
const pend=()=>Object.keys(CL.out).length;
const linked=()=>!!(CL.cfg&&LS.get('labfiv.linked',false));
let UNLOCKED=false,LOCKNEXT='',OFFFAIL=0,OFFWAIT=0;
const gated=()=>!!(CL.cfg&&!UNLOCKED&&!inFrame);
const hexb=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
async function pwHash(pw,salt,it){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveBits']);
 return hexb(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new Uint8Array(salt.match(/../g).map(h=>parseInt(h,16))),iterations:it},k,256))}
async function saveVerifier(em,pw){try{if(!crypto.subtle)return;const e=em.trim().toLowerCase(),sl=hexb(crypto.getRandomValues(new Uint8Array(16))),it=150000,h=await pwHash(pw,sl,it);
 const V=(LS.get('labfiv.offauth',[])||[]).filter(x=>x.e!==e);V.unshift({e,s:sl,i:it,h,t:Date.now()});LS.set('labfiv.offauth',V.slice(0,10))}catch(x){}}
async function checkVerifier(em,pw){const e=em.trim().toLowerCase(),v=(LS.get('labfiv.offauth',[])||[]).find(x=>x.e===e);if(!v)return null;try{return (await pwHash(pw,v.s,v.i))===v.h}catch(x){return false}}
function unlock(em,msg){UNLOCKED=true;LS.set('labfiv.lastEmail',em);CL.ui={mode:'login',email:'',session:'',msg:''};OFFFAIL=0;const h=LOCKNEXT&&!/^nuvem/.test(LOCKNEXT)?LOCKNEXT:'home';LOCKNEXT='';
 if(location.hash.slice(1)===h)route();else location.hash=h;if(msg)toast(msg)}
async function offLogin(em,pw){const err=t=>{const e=$('#cErr');if(e)e.textContent=t};
 if(Date.now()<OFFWAIT){err('Muitas tentativas. Aguarde alguns segundos.');return}
 const ok=await checkVerifier(em,pw);
 if(ok===null){err('Sem internet. O primeiro acesso com este e-mail neste aparelho precisa de internet.');return}
 if(!ok){OFFFAIL++;if(OFFFAIL>=5){OFFWAIT=Date.now()+30000;OFFFAIL=0}err('Senha incorreta.');return}
 if(CL.auth&&String(CL.auth.email||'').toLowerCase()!==em.toLowerCase()){CL.auth=null;LS.set('labfiv.auth',null)}
 CL.st='off';unlock(em,'Entrou sem internet. O que você lançar é enviado quando a conexão voltar.')}
function initials(){const e=CL.auth?.email||'';if(e){const p=e.split('@')[0].split(/[._\-+]/).filter(Boolean);return ((p.length>1?p[0][0]+p[1][0]:p[0].slice(0,2))||'?').toUpperCase()}
 const n=(EMP().razao||DB.config.lab||'Lab FIV').replace(/[^A-Za-zÀ-ú ]/g,' ').split(/\s+/).filter(w=>w.length>2);return ((n[0]?.[0]||'L')+(n[1]?.[0]||'F')).toUpperCase()}
const COGMSG={NotAuthorizedException:'E-mail ou senha incorretos.',UserNotFoundException:'E-mail ou senha incorretos.',InvalidPasswordException:'A senha precisa ter pelo menos 8 caracteres, com pelo menos um número.',InvalidParameterException:'Confira os dados informados.',CodeMismatchException:'Código incorreto.',ExpiredCodeException:'Código expirado. Peça outro.',LimitExceededException:'Muitas tentativas. Aguarde alguns minutos.',TooManyRequestsException:'Muitas tentativas. Aguarde alguns minutos.',PasswordResetRequiredException:'É preciso redefinir a senha. Use “Esqueci a senha”.',ResourceNotFoundException:'Código de conexão não confere com a AWS.'};
async function cog(target,body){let r;try{r=await fetch(CL.cfg.idp||`https://cognito-idp.${CL.cfg.region}.amazonaws.com/`,{method:'POST',headers:{'Content-Type':'application/x-amz-json-1.1','X-Amz-Target':'AWSCognitoIdentityProviderService.'+target},body:JSON.stringify(body)})}catch(e){throw Object.assign(new Error('Sem conexão com a AWS.'),{net:1})}
 const j=await r.json().catch(()=>({}));if(!r.ok){const code=String(j.__type||'').split('#').pop();throw Object.assign(new Error(COGMSG[code]||j.message||'Erro '+r.status),{code})}return j}
function setTok(a,email){CL.auth={id:a.IdToken,refresh:a.RefreshToken||CL.auth?.refresh,exp:Date.now()+((a.ExpiresIn||3600)-120)*1000,email:email||CL.auth?.email||''};LS.set('labfiv.auth',CL.auth)}
async function token(force){if(!CL.auth)throw Object.assign(new Error('Entre com seu usuário para sincronizar.'),{login:1});if(!force&&Date.now()<CL.auth.exp)return CL.auth.id;
 try{const j=await cog('InitiateAuth',{AuthFlow:'REFRESH_TOKEN_AUTH',ClientId:CL.cfg.client,AuthParameters:{REFRESH_TOKEN:CL.auth.refresh}});setTok(j.AuthenticationResult);return CL.auth.id}
 catch(e){if(e.code==='NotAuthorizedException'){CL.auth=null;LS.set('labfiv.auth',null);e.login=1;e.message='Sua sessão expirou. Entre novamente.'}throw e}}
async function api(method,path,body,retry=true){const tk=await token();let r;
 try{r=await fetch(CL.cfg.api+path,{method,headers:{Authorization:'Bearer '+tk,...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined})}catch(e){throw Object.assign(new Error('Sem conexão com a AWS.'),{net:1})}
 if(r.status===401&&retry){CL.auth.exp=0;return api(method,path,body,false)}
 const j=await r.json().catch(()=>({}));if(!r.ok){const m=j.erro||j.message||'Erro '+r.status;throw Object.assign(new Error(m),{status:r.status,busy:r.status===503||r.status===429||!!j.busy||/Throughput|Throttl|ocupado/i.test(m)})}return j}
function applyRemote(items){let n=0;
 for(const it of items){const k=it.c+'#'+it.id;if(CL.out[k])continue;
  if(it.c==='config'){if(it.d&&JSON.stringify(it.d)!==JSON.stringify(DB.config)){DB.config=Object.assign(cfg0(),it.d);n++}continue}
  if(!COLS.includes(it.c))continue;const arr=DB[it.c],i=arr.findIndex(x=>x.id===it.id);
  if(it.del){if(i>=0){arr.splice(i,1);n++}}else{const s=JSON.stringify(it.d);if(i>=0){if(JSON.stringify(arr[i])!==s){arr[i]=it.d;n++}}else{arr.push(it.d);n++}}}
 if(n){if(DB.meta)DB.meta.exemplo=false;saveLocal();snapNow();if(migD8()|migRec())setTimeout(save,0)}return n}
async function sync(){if(!CL.cfg||!CL.auth||CL.busy||gated())return;if(!navigator.onLine){CL.st='off';cloudUI();return}
 CL.busy=true;CL.st='sync';cloudUI();let changed=0;
 try{let keys=Object.keys(CL.out).filter(k=>CL.srv>=2||OLDC.has(k.split('#')[0]));
  while(keys.length){const b=keys.splice(0,50),snap=b.map(k=>CL.out[k]);await api('POST','/sync',{changes:snap});b.forEach((k,i)=>{if(CL.out[k]===snap[i])delete CL.out[k]});saveOut()}
  if($('#dlg').hidden&&!S.dirty&&!document.activeElement?.dataset?.edit){let since=Math.max(0,CL.cur-120e6),mx=CL.cur,next=null;const all=[];
   do{const j=await api('GET','/sync?since='+since+(next?'&next='+encodeURIComponent(next):''));if((j.v||1)!==CL.srv){CL.srv=j.v||1;LS.set('labfiv.srv',CL.srv)}all.push(...j.items);j.items.forEach(i=>{if(i.ts>mx)mx=i.ts});next=j.next}while(next);
   changed=applyRemote(all);CL.cur=mx;LS.set('labfiv.cursor',mx);if(CL.srv>=3)purgeRec()}
  CL.last=Date.now();LS.set('labfiv.last',CL.last);CL.err='';CL.st=pend()?'pend':'ok'}
 catch(e){if(e.busy){CL.st='busy';CL.err='';clearTimeout(CL.busyT);CL.busyT=setTimeout(sync,15000)}else{CL.st=e.net?'off':e.login?'login':'err';CL.err=e.message}}
 finally{CL.busy=false;cloudUI();if(changed||S.page==='nuvem')render();afterSync()}}
function schedSync(){if(!CL.cfg)return;clearTimeout(CL.timer);CL.timer=setTimeout(sync,1500)}
const CST={ok:['Sincronizado','pos'],pend:['Alterações a enviar','inf'],busy:['Enviando aos poucos…','inf'],sync:['Sincronizando…','inf'],off:['Sem internet · salvando no aparelho','non'],err:['Erro na sincronização','neg'],login:['Entre novamente para sincronizar','neg'],'':['Conectando…','inf']};
function cloudUI(){const b=$('#cdot');if(!b)return;if(!CL.cfg){b.className='cdot';b.hidden=true;$('#cloudBtn').title='Conectar à AWS';return}
 if(!CL.auth&&CL.st!=='login')CL.st='login';const [t,c]=CST[CL.st]||CST[''];b.hidden=false;b.className='cdot '+c+(CL.st==='sync'?' spin':'');const n=pend();$('#cloudBtn').title=t+(n?' ('+n+')':'');$('#ctxt').textContent=CL.st==='busy'?'Enviando aos poucos'+(n?' · '+n:''):n&&CL.st!=='sync'?n+' a enviar':t}
function connect(code){let c;try{c=JSON.parse(String(code).trim())}catch(e){return 'Código inválido. Copie o texto inteiro da aba Saídas, do { até o }.'}
 if(!c.api||!c.pool||!c.client||!c.region)return 'Código incompleto: faltam api, pool, client ou region.';
 CL.cfg={api:String(c.api).replace(/\/$/,''),pool:c.pool,client:c.client,region:c.region,...(c.idp&&/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(c.idp)?{idp:c.idp}:{})};LS.set('labfiv.cloud',CL.cfg);CL.ui={mode:'login',email:'',session:'',msg:''};return null}
async function firstLink(){if(LS.get('labfiv.linked',false))return;
 if(DB.meta?.exemplo){DB=empty();saveLocal();CL.out={}}
 else{CL.out={};const R=recs();if(R.size>1)R.forEach((v,k)=>{const [c,id]=skey(k);CL.out[k]={c,id,d:JSON.parse(v),u:Date.now()}})}
 saveOut();snapNow();CL.cur=0;LS.set('labfiv.cursor',0);LS.set('labfiv.linked',true)}
const APP_VER='1.6 · 08/12/2026';
const LAB_AWS='{"api":"https://b9oey9ea62.execute-api.sa-east-1.amazonaws.com","region":"sa-east-1","pool":"sa-east-1_SA1hHQtqB","client":"50lnvr8ce87vkeesuc4av6dse9"}'; // código de conexão da AWS do laboratório (pilha labfiv, sa-east-1)
const inFrame=(()=>{try{return window.self!==window.top}catch(e){return true}})();
const HOME='https://singamia.github.io/labfiv/'; // endereço oficial do app (links do técnico, painéis e QR code)
const HOMEDISP=HOME.replace(/^https:\/\//,'').replace(/\/$/,'');
let HOMEOK=LS.get('labfiv.homeOk',false),MOVING=false;


