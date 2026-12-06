import asyncio,json
from comum import *
from playwright.async_api import async_playwright
async def state(pg,tag):
    print(tag,'| bloqueado:',await pg.evaluate("document.body.classList.contains('gated')"),'| shell visível:',await pg.is_visible('.shell'),'| hash:',await pg.evaluate("location.hash"),'| erro:',(await pg.inner_text('#cErr')) if await pg.query_selector('#cErr') else '')
async def login(pg,em,pw):
    await pg.fill('#cEmail',em);await pg.fill('#cPw',pw);await pg.press('#cPw','Enter');await pg.wait_for_timeout(1200)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();errs=[]
        c=await b.new_context(viewport={'width':390,'height':844});pg=await c.new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(U);await pg.evaluate("m=>{localStorage.clear();localStorage.setItem('labfiv.cloud',JSON.stringify(m))}",MOCK);await pg.goto(U+'#sem');await pg.reload();await pg.wait_for_timeout(600)
        await state(pg,'1 abertura');await pg.screenshot(path=out('lock_1.png'))
        await login(pg,'admin@lab.com','Temp1234');await pg.fill('#cPw1','NovaSenha1');await pg.fill('#cPw2','NovaSenha1');await pg.click('[data-a=cNewPw]');await pg.wait_for_timeout(1500)
        await state(pg,'2 primeiro acesso');print('   verificador salvo:',await pg.evaluate("JSON.parse(localStorage.getItem('labfiv.offauth')||'[]').map(x=>x.e)"))
        await pg.reload();await pg.wait_for_timeout(600);await state(pg,'3 reabriu');print('   e-mail pré-preenchido:',await pg.input_value('#cEmail'))
        await login(pg,'admin@lab.com','errada1');await state(pg,'4 senha errada online')
        await login(pg,'admin@lab.com','NovaSenha1');await state(pg,'5 login online')
        # offline
        await pg.reload();await pg.wait_for_timeout(500);await c.set_offline(True);await pg.evaluate("dispatchEvent(new HashChangeEvent('hashchange'))");await pg.wait_for_timeout(300);await state(pg,'6 reabriu sem internet')
        await pg.screenshot(path=out('lock_off.png'))
        await login(pg,'admin@lab.com','errada1');await state(pg,'7 offline senha errada')
        await login(pg,'vet@lab.com','Senha123');await state(pg,'8 offline usuário nunca logado aqui')
        await login(pg,'admin@lab.com','NovaSenha1');await state(pg,'9 offline senha certa');print('   toast:',await pg.inner_text('#toast'))
        # lança algo offline
        await pg.evaluate("location.hash='clientes'");await pg.wait_for_timeout(200);await pg.click('[data-a=newEnt][data-id=clientes]');await pg.fill('#ff_nome','Cliente Offline');await pg.click('[data-a=formSave]');await pg.wait_for_timeout(300)
        await c.set_offline(False);await pg.wait_for_timeout(500);await pg.evaluate("window.dispatchEvent(new Event('online'))");await pg.wait_for_timeout(2500)
        print('10 voltou a internet: pendentes=',await pg.evaluate("Object.keys(__lab.out()).length"),'| status:',await pg.evaluate("document.getElementById('cloudBtn').title"))
        # sair
        await pg.click('[data-a=menu]');await pg.click('#pop [data-a=cLogout]');await pg.wait_for_timeout(200);await pg.click('#dbox .btn.em');await pg.wait_for_timeout(400);await state(pg,'11 sair')
        print('ERR',errs);await b.close()
asyncio.run(main())
