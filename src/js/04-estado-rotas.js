// ---------------- estado / ui ----------------
const YR=String(new Date().getFullYear());
const S={page:'home',pid:'',f:{serv:{q:'',cli:'',ano:YR,st:''},te:{q:'',cli:'',st:''},diag:{mode:'30',cli:'',dt:''},emb:{cli:'',tipo:''},sem:{cli:'',q:''},prot:{cli:''},fat:{mode:'a',cli:''},rel:{tipo:'touro',ano:YR,cli:''},dash:{ano:YR,cli:'',et:'asp'},cad:{q:'',cli:''}},
 tab:{servico:'acas'},sel:{diag:new Set(),fat:new Set()},dirty:false};
let tT;function toast(m){const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(tT);tT=setTimeout(()=>t.hidden=true,2800)}
const sel=(id,opts,v,ph,attrs='')=>`<select class="inp" id="${id}" ${attrs}>${ph!=null?`<option value="">${esc(ph)}</option>`:''}${opts.map(([a,b])=>`<option value="${esc(a)}"${String(v)===String(a)?' selected':''}>${esc(b)}</option>`).join('')}</select>`;
const fsel=(path,label,opts,ph)=>{const [p,k]=path.split('.');return `<label>${label}${sel('f_'+p+'_'+k,opts,S.f[p][k],ph,`data-f="${path}"`)}</label>`};
const fq=(path,label,ph)=>{const [p,k]=path.split('.');return `<label class="grow">${label}<input class="inp" type="search" id="q_${p}_${k}" data-f="${path}" value="${esc(S.f[p][k])}" placeholder="${esc(ph)}"></label>`};
const anoOpts=()=>anos().map(a=>[a,a]);
const stt=([t,c])=>`<span class="st ${c}">${esc(t)}</span>`;
const tag=([t,c])=>`<span class="tag ${c}">${esc(t)}</span>`;
function tbl({cols,rows,key,act,selName,empty,foot,stack=true}){
 const ss=selName?S.sel[selName]:null;const nc=cols.length+(selName?1:0)+(act?1:0);
 return `<div class="tw"><table class="tbl${stack?' stk':''}"><thead><tr>${selName?`<th class="cb"><input type="checkbox" data-selall="${selName}" aria-label="Selecionar todos"${rows.length&&rows.every(r=>ss.has(key(r)))?' checked':''}></th>`:''}${cols.map(c=>`<th class="${c.n?'n':''}">${c.h}</th>`).join('')}${act?'<th class="nav"></th>':''}</tr></thead><tbody>${rows.length?rows.map(r=>`<tr class="${act?'click':''}${selName?' hascb':''}"${act?` data-a="${act}" data-id="${esc(key(r))}" tabindex="0"`:''}>${selName?`<td class="cb"><input type="checkbox" data-sel="${selName}" value="${esc(key(r))}"${ss.has(key(r))?' checked':''} aria-label="Selecionar"></td>`:''}${cols.map((c,i)=>`<td class="${c.n?'n':''}${i===0?' first':''}" data-l="${esc(c.h.replace(/<[^>]+>/g,''))}">${c.f(r)}</td>`).join('')}${act?`<td class="nav">${IC.chev}</td>`:''}</tr>`).join(''):`<tr class="emptyrow"><td colspan="${nc}">${empty||'Nenhum registro encontrado'}</td></tr>`}</tbody>${foot?`<tfoot><tr>${selName?'<td class="cb"></td>':''}${foot.map((v,i)=>`<td class="${cols[i]?.n?'n':''}${i===0?' first':''}" data-l="${esc((cols[i]?.h||'').replace(/<[^>]+>/g,''))}">${v}</td>`).join('')}${act?'<td class="nav"></td>':''}</tr></tfoot>`:''}</table></div>`;}
const card=(title,count,acts,body)=>`<section class="card"><div class="tbar"><h2>${title}${count!=null?` <em>(${nf(count)})</em>`:''}</h2>${acts||''}</div>${body}</section>`;
const btn=(label,a,id='',cls='',ic='')=>`<button class="btn ${cls}" data-a="${a}" data-id="${esc(id)}">${ic}${label}</button>`;
const head=({crumb,title,sub,status,acts,facets,filters,tabs,pad})=>`<div class="ph${pad||(!tabs&&!filters)?' pad':''}">${crumb?`<div class="crumb">${crumb.map(([l,h])=>`<a data-a="go" data-id="${h}">${esc(l)}</a>`).join(' / ')}</div>`:''}<div class="ttl"><h1>${title}</h1>${acts?`<div class="acts">${acts}</div>`:''}</div>${sub?`<p class="sub">${sub}${status?' &nbsp;'+stt(status):''}</p>`:status?`<p class="sub">${stt(status)}</p>`:''}${facets?`<div class="facets">${facets.map(([l,v,u])=>`<div class="facet"><span>${l}</span><b>${v}${u?`<small>${u}</small>`:''}</b></div>`).join('')}</div>`:''}${filters?`<div class="fbar">${filters}</div>`:''}${tabs||''}</div>`;
const tabsH=(items,cur,a)=>`<div class="itb" role="tablist">${items.map(([k,l,c])=>`<button role="tab" class="${cur===k?'on':''}" data-a="${a}" data-id="${k}">${l}${c!=null?`<em>(${c})</em>`:''}</button>`).join('')}</div>`;
const segH=(items,cur,a)=>`<div class="seg">${items.map(([k,l])=>`<button class="${cur===k?'on':''}" data-a="${a}" data-id="${k}">${l}</button>`).join('')}</div>`;

// ---------------- roteamento ----------------
const TITLES={home:'Página inicial',dash:'Dashboard',serv:'Serviços (OPU/FIV)',servico:'Serviço',te:'Transferências',diag:'Diagnósticos',prot:'Protocolos',emb:'Estoque de embriões',sem:'Estoque de sêmen',fat:'Faturamento',rel:'Relatórios',clientes:'Clientes',doadoras:'Doadoras',receptoras:'Receptoras',touros:'Touros',equipe:'Equipe',locais:'Locais',centrais:'Centrais',bkp:'Configurações',nuvem:'Sincronização'};
function route(){const h=decodeURIComponent(location.hash.slice(1))||'home';const i=h.indexOf('-');S.page=i<0?h:h.slice(0,i);S.pid=i<0?'':h.slice(i+1);if(!TITLES[S.page]){S.page='home'}if(gated()){if(S.page!=='nuvem'||!LOCKNEXT)LOCKNEXT=h;S.page='nuvem'}S.dirty=false;$('#foot').hidden=true;render();window.scrollTo(0,0)}
function go(h){if(location.hash.slice(1)===h)route();else location.hash=h}
function render(){
 const ae=document.activeElement,aid=ae&&ae.id,cs=ae&&ae.selectionStart;
 $('#labName').textContent=DB.config.lab||'Lab FIV';{const im=$('#coLogo'),ok=logoOk();if(ok&&im.getAttribute('src')!==DB.config.logo)im.src=DB.config.logo;im.hidden=!ok;$('#appLogo').style.display=ok?'none':''}
 $('#appTitle').textContent=TITLES[S.page];$('#avatar').textContent=initials();document.body.classList.toggle('gated',gated());
 $('#backBtn').hidden=S.page==='home';
 const pdn=pendDiag();$('#bell').hidden=!pdn;$('#bell').textContent=pdn;
 const v=VIEWS[S.page]||VIEWS.home;
 $('#page').innerHTML=(CL.cfg&&!CL.auth&&linked()&&S.page!=='nuvem'?`<div style="padding:12px var(--px) 0"><div class="strip cri"><span>Sua sessão na AWS expirou. Os dados continuam salvos neste aparelho e serão enviados quando você entrar de novo.</span><span class="sp"></span><button class="btn" data-a="go" data-id="nuvem">Entrar</button></div></div>`:'')+v();cloudUI();
 if(aid){const el=document.getElementById(aid);if(el&&el!==document.body){el.focus();try{if(cs!=null)el.setSelectionRange(cs,cs)}catch(e){}}}
}

