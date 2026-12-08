# mock: THROTTLE=2
import asyncio,json
from comum import *
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();errs=[]
        c=await b.new_context(viewport={'width':1300,'height':900});pg=await c.new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(U);await pg.evaluate("m=>{localStorage.clear();localStorage.setItem('labfiv.cloud',JSON.stringify(m))}",MOCK);await pg.goto(U+'#doadoras');await pg.reload();await pg.wait_for_timeout(600)
        await pg.fill('#cEmail','admin@lab.com');await pg.fill('#cPw','Temp1234');await pg.press('#cPw','Enter');await pg.wait_for_timeout(1200)
        await pg.fill('#cPw1','NovaSenha1');await pg.fill('#cPw2','NovaSenha1');await pg.click('[data-a=cNewPw]');await pg.wait_for_timeout(2500)
        await pg.evaluate("location.hash='doadoras'");await pg.wait_for_timeout(400)
        await pg.click('.card [data-a=importMerge]');await pg.wait_for_timeout(150)
        async with pg.expect_file_chooser() as fc: await pg.click('[data-a=pickMerge]')
        await (await fc.value).set_files(str(CADASTROS));await pg.wait_for_timeout(500);await pg.click('#dbox [data-a=doMerge]')
        st=lambda: pg.evaluate("document.getElementById('cloudBtn').title+' | '+document.getElementById('ctxt').textContent")
        # registra cada estado diferente que aparece (o tempo exato varia de máquina para máquina)
        vistos=[]
        for i in range(40):
            await pg.wait_for_timeout(1500);e=await st()+' | fila: '+str(await pg.evaluate("Object.keys(__lab.out()).length"))
            # "Sincronizando…" é passageiro: aparece ou não conforme a velocidade da máquina
            if not e.startswith('Sincronizando') and (not vistos or vistos[-1]!=e): vistos.append(e)
            if e.startswith('Sincronizado') and e.endswith('fila: 0'): break
        for e in vistos: print('estado:',e)
        await pg.evaluate("location.hash='nuvem'");await pg.wait_for_timeout(500);txt=await pg.inner_text('main');print('erro na tela:', 'Erro' in txt.split('Como funciona')[0], '|', txt[:160].replace('\n',' | '))
        print('ERR',errs);await b.close()
asyncio.run(main())
