import asyncio,json
from comum import *
from playwright.async_api import async_playwright
CODE=json.dumps({"api":"http://localhost:4600","region":"sa-east-1","pool":"x","client":"c1","idp":"http://localhost:4600/cognito/"})
U='http://localhost:8765/index.html';F=str(CADASTROS)
async def login(pg,email,pw,newpw=None):
    await pg.goto(U+'#nuvem');await pg.wait_for_timeout(400)
    await pg.fill('#cCode',CODE);await pg.click('[data-a=cConnect]');await pg.wait_for_timeout(200)
    await pg.fill('#cEmail',email);await pg.fill('#cPw',pw);await pg.click('[data-a=cLogin]');await pg.wait_for_timeout(600)
    if newpw:
        await pg.fill('#cPw1',newpw);await pg.fill('#cPw2',newpw);await pg.click('[data-a=cNewPw]');await pg.wait_for_timeout(1200)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();errs=[]
        A=await b.new_context(viewport={'width':1200,'height':800});B=await b.new_context(viewport={'width':390,'height':800})
        pa=await A.new_page();pb=await B.new_page()
        for n,pg in (('A',pa),('B',pb)): pg.on('pageerror',lambda e,n=n:errs.append(n+':'+str(e)))
        await login(pa,'admin@lab.com','Temp1234','NovaSenha1')
        await pa.evaluate("location.hash='clientes'");await pa.wait_for_timeout(200)
        await pa.set_input_files('#fileMerge',F);await pa.wait_for_timeout(300);print('dialogo:',(await pa.inner_text('#dbox')).split('\n')[2][:120])
        await pa.click('[data-a=doMerge][data-id=keep]');await pa.wait_for_timeout(300);print('toast:',await pa.inner_text('#toast'))
        await pa.wait_for_timeout(4000)
        st=await pa.evaluate("({out:Object.keys(__lab.out()).length,srv:localStorage.getItem('labfiv.srv'),t:document.getElementById('cloudBtn').title})");print('A após sync:',st)
        await login(pb,'vet@lab.com','Senha123');await pb.wait_for_timeout(800)
        db=await pb.evaluate("__lab.DB()");print('B recebeu:',{k:len(db[k]) for k in ['clientes','centrais','touros','locais']})
        await pb.evaluate("location.hash='touros'");await pb.wait_for_timeout(200);await pb.click('tr.click');await pb.wait_for_timeout(200)
        print('touro central select:',await pb.evaluate("document.getElementById('ff_central').value"),'| opções:',await pb.evaluate("document.getElementById('ff_central').options.length"))
        await pb.click('[data-a=close]');await pb.evaluate("location.hash='centrais'");await pb.wait_for_timeout(200);await pb.screenshot(path=out('centrais.png'))
        await pb.evaluate("location.hash='serv'");await pb.wait_for_timeout(150);await pb.click('[data-a=newServ]');await pb.wait_for_timeout(150)
        print('campo central TE:',await pb.evaluate("document.getElementById('ff_centralId')?.options.length"))
        print('ERR',errs);await b.close()
asyncio.run(main())
