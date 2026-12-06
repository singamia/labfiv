import asyncio,json,sys,urllib.request
from comum import *
sys.argv=[sys.argv[0]];exec(open(T/'test_fatura_pdf.py',encoding='utf-8').read().split('async def main')[0])
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();errs=[]
        A=await b.new_context(viewport={'width':1300,'height':900});pg=await A.new_page();pg.on('pageerror',lambda e:errs.append('app:'+str(e)))
        d=db();d['receptoras']=[{'id':'r1','clienteId':'c1','brinco':'11'}];d['tes']=[{'id':'t1','data':'2026-11-24','receptoraId':'r1','acasId':'a0','estoqueId':None}]
        d['equipe']=[{'id':'eq1','nome':'Carlos Técnico Exemplo','funcao':'Responsável TE'}];d['servicos'][0]['respId']='eq1'
        await pg.goto(U);await pg.evaluate("([d,m])=>{localStorage.clear();localStorage.setItem('labfiv.v2',JSON.stringify(d));localStorage.setItem('labfiv.cloud',JSON.stringify(m))}",[d,MOCK]);await pg.reload();await pg.wait_for_timeout(400)
        await pg.fill('#cEmail','vet@lab.com');await pg.fill('#cPw','Senha123');await pg.press('#cPw','Enter');await pg.wait_for_timeout(2500)
        await pg.evaluate("location.hash='servico-s1'");await pg.wait_for_timeout(300)
        await pg.click('[data-a=servTab][data-id=te]')
        await pg.wait_for_timeout(300);await pg.screenshot(path=out('campo_tab0.png'))
        await pg.click('[data-a=campoLink]');await pg.wait_for_timeout(200);await pg.click('#dbox [data-a=campoOn]');await pg.wait_for_timeout(400)
        link=await pg.input_value('#campoUrl');print('link campo:',link);print('botões:',await pg.eval_on_selector_all('#dbox .df .btn','b=>b.map(x=>x.innerText)'))
        await pg.screenshot(path=out('campo_dlg.png'));await pg.click('#dbox [data-a=close]')
        await pg.wait_for_timeout(4500)
        # técnico no celular
        M=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True);pm=await M.new_page();pm.on('pageerror',lambda e:errs.append('campo:'+str(e)))
        await pm.goto(link+'&api=http://localhost:4600');await pm.wait_for_timeout(1500)
        print('campo:',(await pm.inner_text('main'))[:260].replace('\n',' | '))
        print('campos editáveis na página:',await pm.evaluate("[...document.querySelectorAll('input:not([type=file]),textarea,select,[contenteditable]')].length"))
        await pm.screenshot(path=out('campo_m0.png'),full_page=True)
        async with pm.expect_file_chooser() as fc: await pm.click('#pick')
        ch=await fc.value;print('seletor aceita:',await pm.eval_on_selector('#file','f=>[f.accept,f.multiple,f.getAttribute("capture")]'))
        await ch.set_files(str(DADOS_GERADOS/'ficha.jpg'));await pm.wait_for_timeout(4000)
        print('após envio:',(await pm.inner_text('#ok')) if await pm.is_visible('#ok') else 'sem ok', '| erro:',(await pm.inner_text('#er')) if await pm.is_visible('#er') else '')
        await pm.screenshot(path=out('campo_m1.png'),full_page=True)
        pm.on('dialog',lambda dlg: asyncio.ensure_future(dlg.accept()))
        # falha de internet no envio e "tentar de novo"
        await M.set_offline(True)
        async with pm.expect_file_chooser() as fc: await pm.click('#pick')
        await (await fc.value).set_files(str(DADOS_GERADOS/'ficha2.png'));await pm.wait_for_timeout(6000)
        print('sem internet:',(await pm.inner_text('#er')).replace('\n',' | ')[:160] if await pm.is_visible('#er') else 'sem erro visível')
        await M.set_offline(False);await pm.click('#retry2');await pm.wait_for_timeout(3000)
        print('tentar de novo:',(await pm.inner_text('#ok')) if await pm.is_visible('#ok') else 'nada','| fotos na página:',await pm.eval_on_selector_all('.gal figure','x=>x.length'),'| lixeiras:',await pm.eval_on_selector_all('.gal .del','x=>x.length'))
        # técnico exclui a segunda foto
        await pm.click('.gal figure:last-child .del');await pm.wait_for_timeout(2500)
        print('após excluir:',(await pm.inner_text('#ok')) if await pm.is_visible('#ok') else 'nada','| fotos na página:',await pm.eval_on_selector_all('.gal figure','x=>x.length'))
        await pm.screenshot(path=out('campo_m2.png'),full_page=True)
        # laboratório recebe
        await pg.evaluate("window.dispatchEvent(new Event('online'))");await pg.wait_for_timeout(2500)
        await pg.evaluate("location.hash='home'");await pg.wait_for_timeout(100);await pg.evaluate("location.hash='servico-s1'");await pg.wait_for_timeout(300)
        n=await pg.eval_on_selector_all('[data-a=fotoVer]','x=>x.length');print('fichas no app após sync (esperado 1):',n)
        # lab importa outra
        async with pg.expect_file_chooser() as fc: await pg.click('[data-a=fichaUp]')
        await (await fc.value).set_files(str(DADOS_GERADOS/'ficha2.png'));await pg.wait_for_timeout(2500)
        print('fichas após importar no app:',await pg.eval_on_selector_all('[data-a=fotoVer]','x=>x.length'))
        await pg.screenshot(path=out('campo_tab1.png'))
        await pg.click('[data-a=fotoVer]');await pg.wait_for_timeout(1500)
        print('foto grande carregada:',await pg.evaluate("(()=>{const i=document.querySelector('#fview img');return i?[i.src.slice(0,5),i.naturalWidth,i.naturalHeight]:null})()"))
        await pg.screenshot(path=out('campo_view.png'));await pg.click('#dbox [data-a=close]')
        # segurança: envio que não é JPEG e link inválido
        req=urllib.request.Request('http://localhost:4600/campo/'+link.split('k=')[1],data=json.dumps({'img':'aGVsbG8=','thumb':''}).encode(),headers={'Content-Type':'application/json'})
        try: urllib.request.urlopen(req)
        except urllib.error.HTTPError as e: print('envio não-JPEG:',e.code,e.read().decode())
        try: urllib.request.urlopen('http://localhost:4600/fotos/'+'a'*32)
        except urllib.error.HTTPError as e: print('foto sem login:',e.code)
        # desativar
        await pg.click('[data-a=campoLink]');await pg.wait_for_timeout(200);await pg.click('#dbox [data-a=campoOff]');await pg.wait_for_timeout(200);await pg.click('#dbox .btn.neg');await pg.wait_for_timeout(4000)
        await pm.reload();await pm.wait_for_timeout(1200);print('após desativar:',(await pm.inner_text('main'))[:90].replace('\n',' | '))
        print('ERR',errs);await b.close()
asyncio.run(main())
