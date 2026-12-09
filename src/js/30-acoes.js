// ---------------- ações ----------------
const ACT={
 go:id=>{$('#pop').hidden=true;go(id)},back:()=>{if(history.length>1)history.back();else go('home')},
 menu:()=>{const p=$('#pop');if(!p.hidden){p.hidden=true;return}const [t]=CST[CL.st]||CST[''];
  p.innerHTML=`<div class="who"><b>${esc(CL.auth?.email||(CL.cfg?'Não conectado':'Este aparelho'))}</b><small>${esc(EMP().razao||DB.config.lab||'Lab FIV')}${CL.auth?' · '+esc(t):''}</small></div><button data-a="go" data-id="bkp">${IC.gear}Configurações</button><button data-a="precos">${IC.copy}Tabela de preços</button><button data-a="go" data-id="nuvem">${IC.db}Sincronização</button>${CL.auth?`<button data-a="cLogout">${IC.chev}Sair</button>`:''}`;p.hidden=false},
 close:()=>closeDlg(),confYes:()=>{const f=CONF;closeDlg();f&&f();render()},
 dashEt:id=>{S.f.dash.et=id;render()},dgMode:id=>{S.f.diag.mode=id;S.f.diag.dt='';S.sel.diag.clear();render()},fatMode:id=>{S.f.fat.mode=id;S.sel.fat.clear();render()},relTipo:id=>{S.f.rel.tipo=id;render()},
 servTab:id=>{if(S.dirty&&!saveEdits())return;S.tab.servico=id;render()},
 newServ:()=>{if(!DB.clientes.length){toast('Cadastre um cliente primeiro');go('clientes');return}servForm(null)},openServ:id=>{S.tab.servico='acas';go('servico-'+id)},goServ:id=>{closeDlg();S.tab.servico='te';go('servico-'+id)},
 editServ:id=>servForm(get('servicos',id)),
 delServ:id=>{const A=acasOf(id);if(A.some(a=>teFresh(a.id)||congQ(a.id))){toast('Serviço com embriões transferidos ou congelados não pode ser excluído');return}confirmDlg('Excluir o serviço e seus acasalamentos?',()=>{DB.acas=DB.acas.filter(a=>a.servicoId!==id);DB.servicos=DB.servicos.filter(s=>s.id!==id);save();toast('Serviço excluído');history.length>1?history.back():go('serv')},'Excluir','neg')},
 qdOpen:()=>qdOpen(),qdSave:()=>qdSave(),qdClose:()=>qdClose(),
 newAcas:id=>{if(!DB.semen.length){toast('Cadastre o sêmen primeiro');go('sem');return}acasForm(id,null)},editAcas:id=>{const a=get('acas',id);acasForm(a.servicoId,a)},
 delAcas:id=>{const a=get('acas',id);if(teFresh(id)||congQ(id)){toast('Acasalamento com embriões destinados não pode ser excluído');return}confirmDlg('Excluir o acasalamento de '+esc(N.doaN(a.doadoraId))+'?',()=>{DB.acas=DB.acas.filter(x=>x!==a);save()},'Excluir','neg')},
 editPiv:id=>pivForm(get('servicos',id)),congelar:id=>congForm(id),newEst:()=>estForm(),
 delEst:id=>{const e=get('estoque',id);if(DB.tes.some(t=>t.estoqueId===id)){toast('Já há TEs com embriões deste lote');return}confirmDlg('Excluir este lote de embriões congelados?',()=>{DB.estoque=DB.estoque.filter(x=>x!==e);save()},'Excluir','neg')},
 baixaEst:id=>{const e=get('estoque',id);openForm({title:'Baixa de embriões',data:{qtd:1},note:'Use para descarte, morte no descongelamento ou envio a terceiros.',fields:[{k:'qtd',l:'Quantidade',t:'number',req:1}],save:v=>{if(!v.qtd||v.qtd>estSaldo(e))return 'Quantidade inválida (saldo '+estSaldo(e)+').';e.baixa=(e.baixa||0)+v.qtd;save();toast('Baixa registrada')}})},
 newTE:id=>teForm(id),
 fichaUp:id=>{FICHA_SID=id;$('#fileFicha').click()},campoLink:id=>campoDlg(id),fotoVer:id=>fotoVer(id),
 campoOn:id=>{if(!curBase()&&!DB.config.pubBase){toast('Abra o app pelo endereço publicado para gerar o link');return}campoCreate(id);campoDlg(id);render();toast('Link do técnico pronto')},
 campoOff:id=>confirmDlg('Desativar o link do técnico? Ele deixa de abrir e não aceita mais fotos. Dá para reativar depois.',()=>{const c=campoOf(id);if(c){c.ativo=false;c.atualizado=Date.now();save()}render();toast('Link desativado')},'Desativar','neg'),
 campoCopy:id=>{const L=campoLink(campoOn(id));const ok=()=>toast('Link copiado');const fb=()=>{const i=$('#campoUrl');if(i){i.select();document.execCommand('copy');ok()}};if(navigator.clipboard)navigator.clipboard.writeText(L).then(ok).catch(fb);else fb()},
 campoWa:id=>{const s=get('servicos',id),L=campoLink(campoOn(id));const t=`Olá! Segue o link do serviço ${seq(s)} – ${N.cli(s.clienteId)} (OPU de ${br(s.data)}) para enviar a foto da ficha de campo:\n${L}`;window.open('https://wa.me/?text='+encodeURIComponent(t),'_blank','noopener')},
 campoQr:id=>{const s=get('servicos',id),L=campoLink(campoOn(id));openDlg('QR code do link do técnico · '+seq(s),`<div style="text-align:center">${qrSvg(L,240)}<p class="muted" style="margin:10px 0 0;word-break:break-all;font-size:12.5px">${esc(L)}</p></div>`,btn('Voltar','campoLink',id)+'<button class="btn tr" data-a="close">Fechar</button>')},
 fotoFull:async id=>{try{window.open(await fotoBlob(id),'_blank')}catch(e){toast(e.message)}},
 fotoDl:async id=>{try{const u=await fotoBlob(id);const f=(DB.fotos||[]).find(x=>x.id===id);const s=get('servicos',f?.servicoId);const a=document.createElement('a');a.href=u;a.download='Ficha_campo_'+(s?String(s.num).padStart(4,'0'):'')+'_'+id.slice(0,6)+'.jpg';document.body.appendChild(a);a.click();a.remove()}catch(e){toast(e.message)}},
 fotoDel:id=>confirmDlg('Excluir esta foto da ficha de campo?',()=>{DB.fotos=(DB.fotos||[]).filter(f=>f.id!==id);save();closeDlg();render();toast('Foto excluída')},'Excluir','neg'),openTE:id=>teDetail(id),
 delTE:id=>confirmDlg('Excluir esta transferência? O embrião volta a ficar disponível.',()=>{DB.tes=DB.tes.filter(t=>t.id!==id);save();toast('Transferência excluída')},'Excluir','neg'),
 undoDg:id=>{Object.assign(get('tes',id),{p30:'',p30d:'',p60:'',p60d:'',sexo:''});save();closeDlg();render();toast('Diagnóstico desfeito')},
 liberar:id=>{get('tes',id).lib=true;save();closeDlg();render();toast('Parto registrado')},
 dg:id=>{const [et,v]=id.split(':');const ids=[...S.sel.diag];if(!ids.length){toast('Selecione ao menos uma receptora');return}const dt=$('#dgData')?.value||today();
  ids.forEach(i=>{const t=get('tes',i);if(!t)return;if(et==='P30'){t.p30=v;t.p30d=dt}else{t.p60=v==='A'?'A':'P';t.sexo=v==='F'||v==='M'?v:'';t.p60d=dt}});S.sel.diag.clear();save();render();
  toast(pl(ids.length,'diagnóstico lançado','diagnósticos lançados'))},

 semPdf:()=>semPdfForm(),
 newSem:()=>{if(!DB.touros.length){toast('Cadastre o touro primeiro');go('touros');return}semForm()},extrato:id=>extrato(id),movE:id=>movForm(id,'E'),movS:id=>movForm(id,'S'),
 delMov:id=>{const m=get('semMov',id);DB.semMov=DB.semMov.filter(x=>x!==m);save();extrato(m.loteId);render()},
 delSem:id=>{if(DB.acas.some(a=>a.semenId===id)){toast('Partida usada em FIV não pode ser excluída');return}confirmDlg('Excluir esta partida e seu extrato?',()=>{DB.semen=DB.semen.filter(l=>l.id!==id);DB.semMov=DB.semMov.filter(m=>m.loteId!==id);save()},'Excluir','neg')},
 fatOne:id=>{get('servicos',id).faturado=today();save();closeDlg();render();toast('Serviço faturado')},unfat:id=>{Object.assign(get('servicos',id),{faturado:'',fatNb:false});save();closeDlg();render();toast('Faturamento estornado')},
 fatDet:id=>{const s=get('servicos',id);if(!s)return;const vv=valor(s);FORM=null;openDlg('Serviço '+seq(s)+' · '+N.cli(s.clienteId),`<p class="muted" style="margin-top:0">${br(s.data)} · ${esc(N.loc(s.localId))} · ${esc(s.modalidade||'Embrião')}${s.faturado?' · faturado em '+br(s.faturado):''}</p>`+cobTbl(vv)+painelBox(s),`${btn('Fatura em PDF','fatPdf',id,'em',IC.dl)}${btn('Relatório do serviço','printServ',id,'',IC.print)}${btn('Abrir serviço','goServCob',id)}${s.faturado?btn('Estornar','unfat',id,'neg'):btn('Marcar como faturado','fatOne',id)}<button class="btn tr" data-a="close">Fechar</button>`,1);$('#dbox').dataset.fat=id},
 pubOn:id=>{if(!curBase()&&!DB.config.pubBase){toast('Abra o app pelo endereço publicado para gerar o link');return}pubCreate(id);pubAfter(id);toast('Link do painel criado')},
 pubOff:id=>confirmDlg('Desativar o link do painel? Quem tiver o link ou o QR code deixa de ver os resultados. Dá para reativar depois.',()=>{const p=pubOf(id);if(p){p.ativo=false;p.atualizado=Date.now();save()}render();toast('Link desativado')},'Desativar','neg'),
 pubCopy:id=>{const L=pubLink(pubOf(id));const ok=()=>toast('Link copiado');if(navigator.clipboard)navigator.clipboard.writeText(L).then(ok).catch(()=>{const i=$('#pubUrl');if(i){i.select();document.execCommand('copy');ok()}});else{const i=$('#pubUrl');if(i){i.select();document.execCommand('copy');ok()}}},
 pubOpen:id=>{const L=pubLink(pubOf(id));if(inFrame){toast('Abra pelo app publicado');return}window.open(L,'_blank','noopener')},
 pubQr:id=>{const s=get('servicos',id),L=pubLink(pubOf(id));if(!L)return;openDlg('QR code do painel · '+seq(s),`<div style="text-align:center">${qrSvg(L,240)}<p class="muted" style="margin:10px 0 0;word-break:break-all;font-size:12.5px">${esc(L)}</p><p class="muted" style="margin:6px 0 0">Aponte a câmera do celular para abrir os resultados de ${esc(N.cli(s.clienteId))}.</p></div>`,(navigator.share?btn('Compartilhar link','pubShare',id,'em'):'')+btn('Voltar','fatDet',id)+'<button class="btn tr" data-a="close">Fechar</button>')},
 pubShare:id=>{const s=get('servicos',id),L=pubLink(pubOf(id));navigator.share({title:'Resultados da OPU · '+N.cli(s.clienteId),text:'Resultados da OPU de '+br(s.data),url:L}).catch(()=>{})},
 goServCob:id=>{closeDlg();S.tab.servico='cob';go('servico-'+id)},
 printServ:id=>printServ(id),setupHide:()=>{LS.set('labfiv.setupHide',true);render()},
 fatPdf:id=>fatForm(id),pdfDl:()=>pdfDeliver('dl'),pdfShare:()=>pdfDeliver('share'),pdfOpen:()=>pdfDeliver('open'),
 pickLogo:()=>$('#fileLogo').click(),rmLogo:()=>confirmDlg('Remover o logotipo do app e das faturas?',()=>{DB.config.logo='';save();render();toast('Logotipo removido')},'Remover','neg'),
 editEmp:()=>openForm({title:'Dados da empresa',data:Object.assign({razao:DB.config.lab},EMP(),{cor:corRel()}),note:'Esses dados saem no cabeçalho da fatura em PDF.',fields:[{k:'razao',l:'Razão social',req:1},{k:'cnpj',l:'CNPJ',w:2},{k:'mapa',l:'Registro MAPA',w:2},{k:'endereco',l:'Endereço'},{k:'cidade',l:'Cidade / UF',w:2},{k:'telefone',l:'Telefone',w:2},{k:'email',l:'E-mail',w:2},{k:'cor',l:'Cor da fatura',t:'color',w:2,h:'Escolhida a partir do logotipo. Pode trocar.'}],save:v=>{if(v.cor&&!/^#[0-9a-f]{6}$/i.test(v.cor))v.cor='';v.corManual=!!EMP().corManual||(v.cor||'')!==corRel();DB.config.empresa=v;save();toast('Dados da empresa salvos')}}),
 fatSel:()=>{const ids=[...S.sel.fat];if(!ids.length){toast('Selecione os serviços');return}ids.forEach(i=>get('servicos',i).faturado=today());S.sel.fat.clear();save();render();toast(pl(ids.length,'serviço faturado','serviços faturados'))},
 unfatSel:()=>{const ids=[...S.sel.fat];if(!ids.length){toast('Selecione os serviços');return}ids.forEach(i=>get('servicos',i).faturado='');S.sel.fat.clear();save();render();toast('Estornado')},
 precos:()=>{$('#pop').hidden=true;const p=Object.assign({km:0,descarte:0,dt:0,vt:0},DB.config.precos);openForm({title:'Tabela de preços',data:p,note:'Use 0 para itens que não são cobrados. A quilometragem multiplica o campo “KM rodados” de cada serviço.',fields:[{k:'opu',l:'Taxa de serviço por OPU (R$)',t:'number',req:1,w:2},{k:'km',l:'Preço por km rodado (R$)',t:'number',req:1,w:2},{k:'embriao',l:'Preço por embrião produzido (R$)',t:'number',req:1,w:2},{k:'descarte',l:'Preço por embrião descartado (R$)',t:'number',req:1,w:2},{k:'dt',l:'Congelado DT, por embrião (R$)',t:'number',req:1,w:2},{k:'vt',l:'Vitrificado, por embrião (R$)',t:'number',req:1,w:2},{k:'congModo',l:'Como cobrar o embrião congelado ou vitrificado',t:'select',o:[['taxa','Preço do embrião + valor do congelamento'],['proprio','Só o valor do congelado, no lugar do preço do embrião (como no NetBovino)']],d:'taxa'},{k:'prenhez',l:'Por prenhez P30, modalidade Prenhez (R$)',t:'number',req:1}],save:v=>{DB.config.precos=v;save();toast('Preços atualizados')}})},
 editCfg:()=>openForm({title:'Configurações',data:DB.config,fields:[{k:'lab',l:'Nome do laboratório',req:1},{k:'d30',l:'P30: dias após a TE',t:'number',req:1,w:2},{k:'d60',l:'P60: dias após a TE',t:'number',req:1,w:2}],note:'Gestação = dias após a TE + 7. Padrão: P30 aos 23 dias e P60 aos 53 dias após a TE.',save:v=>{Object.assign(DB.config,v);save();toast('Configurações salvas')}}),
 newEnt:k=>entForm(k,null),editEnt:key=>{const [k,id]=key.split(':');entForm(k,get(ENT[k].col,id))},
 formSave:()=>submitForm(),formDel:()=>{const f=FORM;confirmDlg('Excluir este registro? Esta ação não pode ser desfeita.',()=>{const e=f.remove();if(e)toast(e)},'Excluir','neg')},
 mAll:id=>{const el=document.getElementById(id);const vis=[...el.querySelectorAll('label')].filter(l=>l.style.display!=='none').map(l=>l.querySelector('input'));const all=vis.every(i=>i.checked);vis.forEach(i=>i.checked=!all);updM(id);FORM&&FORM.live&&FORM.live()},

 bkpRec:()=>{const B=DB.meta&&DB.meta.bkpRec;if(!B){toast('Não há backup de receptoras');return}showText('Receptoras e protocolos removidos',JSON.stringify(B),'labfiv-receptoras-removidas-'+today()+'.json','application/json')},
 export:()=>showText('Backup',JSON.stringify(DB),'labfiv-backup-'+today()+'.json','application/json'),
 csvTE:()=>showText('Transferências (CSV)',csvTE(),'labfiv-tes-'+today()+'.csv','text/csv'),
 csvRel:()=>{const {h,r}=relData();showText('Relatório (CSV)',[[h,'aspiracoes','oocitos','viaveis','embrioes','blasto','tes','prenhez_p30'].join(';'),...r.map(x=>[x.l,x.n,x.oo,x.vi,x.emb,pct(x.emb,x.cult),x.te,pct(x.p30,x.d30)].map(csvq).join(';'))].join('\n'),'labfiv-relatorio.csv','text/csv')},
 copy:async()=>{const t=$('#expTxt');try{await navigator.clipboard.writeText(t.value);toast('Copiado')}catch(e){t.select();toast('Texto selecionado — use Copiar do sistema')}},
 importMerge:()=>openDlg('Importar cadastros',`<p style="margin-top:0">Escolha o arquivo <b>.json</b> de cadastros (ex.: <i>Cadastros Singamia (LabFIV).json</i>).</p><div class="tbar" style="padding:0 0 12px">${btn('Escolher arquivo','pickMerge','','em',IC.up)}</div><p class="muted" style="margin:0 0 6px">Ou abra o arquivo no Bloco de Notas, copie tudo (Ctrl+A, Ctrl+C) e cole aqui:</p><textarea id="pasteJson" rows="5" style="width:100%;font-family:monospace;font-size:12px" placeholder='{"tipo":"labfiv-cadastros", ...}'></textarea><p class="muted" style="margin:6px 0 0;font-size:12px">Versão do app: ${APP_VER}</p>`,btn('Importar texto colado','pasteMerge')+'<button class="btn tr" data-a="close">Cancelar</button>'),
 pickMerge:()=>$('#fileMerge').click(),
 pasteMerge:()=>{const v=$('#pasteJson').value;const d=parseJsonText(v,'',v.length);if(d)askMerge(d)},
 doMerge:mode=>{const d=PEND_IMPORT;PEND_IMPORT=null;closeDlg();if(!d)return;if(mode==='wipe'){DB=empty();snapNow()}const r=mergeImport(d);migRec();if(DB.meta)DB.meta.exemplo=false;save();render();toast(r.txt)},
 import:()=>{if(CL.cfg&&linked()){confirmDlg('Importar um backup substitui os dados na AWS para todos os usuários do laboratório. Continuar?',()=>$('#fileIn').click(),'Escolher arquivo','neg');return}$('#fileIn').click()},
 wipe:()=>{if(CL.cfg&&linked()){if(pend()){toast('Ainda há '+pend()+' alterações a enviar. Sincronize antes.');return}confirmDlg('Apagar os dados deste aparelho e baixar tudo de novo da AWS? Nada é apagado na AWS.',()=>{DB=empty();saveLocal();saveOut({});CL.cur=0;LS.set('labfiv.cursor',0);snapNow();sync();go('home')},'Apagar e baixar de novo','neg');return}
  confirmDlg('Apagar todos os dados deste aparelho? Exporte um backup antes, se precisar.',()=>{DB=empty();save();go('home');toast('Dados apagados')},'Apagar tudo','neg')},
 cConnect:()=>{const e=connect($('#cCode').value);if(e){$('#cErr').textContent=e;return}render();toast('Código aceito. Agora entre com seu usuário.')},
 cLogin:async()=>{const em=$('#cEmail').value.trim(),pw=$('#cPw').value;if(!em||!pw){$('#cErr').textContent='Informe e-mail e senha.';return}$('#cErr').textContent='Entrando…';
  if(!navigator.onLine){await offLogin(em,pw);return}
  try{const j=await cog('InitiateAuth',{AuthFlow:'USER_PASSWORD_AUTH',ClientId:CL.cfg.client,AuthParameters:{USERNAME:em,PASSWORD:pw}});
   if(j.ChallengeName==='NEW_PASSWORD_REQUIRED'){CL.ui={mode:'newpw',email:em,session:j.Session,msg:'Primeiro acesso: crie a sua senha definitiva.'};render();return}
   if(!j.AuthenticationResult)throw new Error('Etapa de login não suportada: '+(j.ChallengeName||'?'));setTok(j.AuthenticationResult,em);await saveVerifier(em,pw);await loggedIn()}catch(x){if(x.net){await offLogin(em,pw);return}$('#cErr').textContent=x.message}},
 cNewPw:async()=>{const a=$('#cPw1').value,b=$('#cPw2').value;if(a!==b){$('#cErr').textContent='As senhas não conferem.';return}$('#cErr').textContent='Salvando…';
  try{const j=await cog('RespondToAuthChallenge',{ChallengeName:'NEW_PASSWORD_REQUIRED',ClientId:CL.cfg.client,Session:CL.ui.session,ChallengeResponses:{USERNAME:CL.ui.email,NEW_PASSWORD:a}});setTok(j.AuthenticationResult,CL.ui.email);await saveVerifier(CL.ui.email,a);await loggedIn()}catch(x){$('#cErr').textContent=x.message}},
 cForgot:async()=>{const em=($('#cEmail')?.value||CL.ui.email||'').trim();if(!em){$('#cErr').textContent='Digite seu e-mail primeiro.';return}try{await cog('ForgotPassword',{ClientId:CL.cfg.client,Username:em});CL.ui={mode:'reset',email:em,session:'',msg:'Enviamos um código para '+em+'.'};render()}catch(x){$('#cErr').textContent=x.message}},
 cReset:async()=>{const c=$('#cCodeR').value.trim(),a=$('#cPw1').value;try{await cog('ConfirmForgotPassword',{ClientId:CL.cfg.client,Username:CL.ui.email,ConfirmationCode:c,Password:a});CL.ui={mode:'login',email:CL.ui.email,session:'',msg:'Senha alterada. Entre com a nova senha.'};render()}catch(x){$('#cErr').textContent=x.message}},
 cBackLogin:()=>{CL.ui={mode:'login',email:CL.ui.email,session:'',msg:''};render()},
 cSync:async()=>{await sync();toast(CL.st==='ok'?'Tudo sincronizado':CST[CL.st]?.[0]||'')},
 cLogout:()=>confirmDlg('Sair do Lab FIV neste aparelho? Os dados continuam salvos aqui'+(pend()?' e as '+pend()+' alterações pendentes serão enviadas quando você entrar de novo':'')+'.',()=>{CL.auth=null;LS.set('labfiv.auth',null);UNLOCKED=false;LOCKNEXT='';CL.ui={mode:'login',email:'',session:'',msg:''};go('home')},'Sair'),
 cLogoutWipe:()=>{if(pend()){toast('Há '+pend()+' alterações não enviadas. Sincronize antes de apagar.');return}confirmDlg('Sair e apagar todos os dados deste aparelho? Os dados continuam na AWS.',()=>{CL.auth=null;LS.set('labfiv.auth',null);UNLOCKED=false;LOCKNEXT='';LS.set('labfiv.offauth',[]);DB=empty();saveLocal();saveOut({});CL.cur=0;LS.set('labfiv.cursor',0);snapNow();go('nuvem')},'Sair e apagar','neg')},
 cDisconnect:()=>confirmDlg('Desconectar este aparelho da AWS?'+(pend()?' <b>Atenção: '+pend()+' alterações ainda não foram enviadas e ficarão só neste aparelho.</b>':'')+' Os dados locais são mantidos.',()=>{['labfiv.cloud','labfiv.auth','labfiv.outbox','labfiv.cursor','labfiv.linked','labfiv.last'].forEach(k=>LS.set(k,null));CL.cfg=null;CL.auth=null;saveOut({});CL.cur=0;CL.st='';go('nuvem')},'Desconectar','neg'),
 relTE:id=>relTE(id),repPdf:id=>{const [s,k]=String(id).split(':');repGerar(s,k,'pdf')},repCsv:id=>{const [s,k]=String(id).split(':');repGerar(s,k,'csv')},
 teCls:id=>openTeCls([id]),teClsServ:id=>openTeCls(tesOfServ(id).sort((a,b)=>String(teRecL(a)).localeCompare(String(teRecL(b)),'pt-BR',{numeric:true})).map(t=>t.id)),teClsSet:id=>teClsSet(id),teClsSave:()=>teClsSave(),
 clsOpen:id=>{const [a,d]=String(id).split(':');openCls(a,d)},clsSet:id=>clsSet(id),clsDay:id=>clsDay(id),teFCls:id=>teFCls(id),clsAll:id=>clsAll(id),clsSave:()=>clsSave(),
 saveEdits:()=>{if(saveEdits())render()},discard:()=>{S.dirty=false;$('#foot').hidden=true;render()}
};
function entForm(k,x){const E=ENT[k];
 openForm({title:(x?'Editar ':'Novo(a) ')+E.n,data:x||(E.byCli&&S.f.cad.cli?{clienteId:S.f.cad.cli}:{}),fields:E.fields(),
  save:v=>{if(x)Object.assign(x,v);else DB[E.col].push({id:uid(),...v});save();toast('Salvo')},
  remove:x?()=>{if(E.use(x))return 'Registro em uso — não pode ser excluído.';DB[E.col]=DB[E.col].filter(y=>y!==x);save();toast('Excluído')}:null})}
function submitForm(){if(!FORM)return;const [v,err]=readForm();if(err){$('#ferr').textContent=err;return}const r=FORM.save(v);if(r&&r!=='nav'){$('#ferr').textContent=r;return}closeDlg();if(r!=='nav')render()}
function updM(id){const c=document.getElementById(id+'_c');if(c)c.textContent=document.querySelectorAll('#'+id+' input:checked').length+' selecionada(s)'}
function saveEdits(){
 const ins=[...document.querySelectorAll('[data-edit]')];const ch={};let bad=null;
 ins.forEach(i=>{i.classList.remove('bad');const [id,k]=i.dataset.edit.split(':');(ch[id]=ch[id]||{})[k]=num(i.value)});
 for(const [id,c] of Object.entries(ch)){const a=get('acas',id);const n=Object.assign({},a,c);
  const fail=(k,m)=>{bad=m;document.querySelector(`[data-edit="${id}:${k}"]`)?.classList.add('bad')};
  if(n.cult!=null&&n.cult>totO(n))fail('cult','Cultivados maior que o total de oócitos ('+N.doaN(a.doadoraId)+').');
  else if(n.cliv!=null&&n.cult!=null&&n.cliv>n.cult)fail('cliv','Clivados maior que cultivados ('+N.doaN(a.doadoraId)+').');
  else if(n.emb!=null&&n.cult!=null&&n.emb>n.cult)fail('emb','Embriões maior que cultivados ('+N.doaN(a.doadoraId)+').');
  else if(n.emb!=null&&(n.desc||0)+(n.naoEnv||0)+teFresh(id)+congQ(id)>n.emb)fail('desc','Destinos somam mais que os embriões de '+N.doaN(a.doadoraId)+'.');
  else if(n.emb==null&&(teFresh(id)||congQ(id)))fail('emb','Há embriões destinados — informe o total de D7.');
  if(!bad&&('e7' in c||'e8' in c)){const m=errDias(a,'e7' in c?c.e7:e7Of(a),'e8' in c?c.e8:e8Of(a));if(m)fail('e7' in c?'e7':'e8',m+' ('+N.doaN(a.doadoraId)+').')}
  if(bad)break}
 if(bad){toast(bad);$('#foot span').textContent=bad;return false}
 for(const [id,c] of Object.entries(ch)){const a=get('acas',id);const d7=('e7' in c),d8=('e8' in c),v7=d7?c.e7:e7Of(a),v8=d8?c.e8:e8Of(a);delete c.e7;delete c.e8;Object.assign(a,c);if(d7||d8)setDias(a,v7,v8);a.desc=a.desc||0;a.naoEnv=a.naoEnv||0}
 save();S.dirty=false;$('#foot').hidden=true;toast('Alterações salvas');return true}

