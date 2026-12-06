import asyncio,json
from comum import *
from playwright.async_api import async_playwright
FX=json.load(open(FX,encoding='utf-8'))
async def novo_cliente(pg,nome):
    await pg.evaluate("location.hash='clientes'");await pg.wait_for_timeout(300)
    await pg.click('[data-a=newEnt][data-id=clientes]');await pg.fill('#ff_nome',nome);await pg.click('[data-a=formSave]');await pg.wait_for_timeout(400)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();errs=[]
        # 1) migração de uma versão anterior (dados no localStorage)
        c=await b.new_context();pg=await c.new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(U);await pg.evaluate("([d])=>{localStorage.clear();localStorage.setItem('labfiv.v2',JSON.stringify(d));localStorage.setItem('labfiv.outbox',JSON.stringify({'clientes#x1':{c:'clientes',id:'x1',d:{id:'x1',nome:'Pendente'},u:1}}))}",[FX])
        await pg.reload();await pg.wait_for_timeout(800)
        print('1 usa IndexedDB:',await pg.evaluate("__lab.idb()"),'| clientes:',await pg.evaluate("__lab.DB().clientes.length"),'de',len(FX['clientes']),'| fila:',await pg.evaluate("Object.keys(__lab.out())"),'| saiu do localStorage:',await pg.evaluate("localStorage.getItem('labfiv.v2')===null&&localStorage.getItem('labfiv.outbox')===null"))
        # 2) lançamento novo sobrevive ao recarregar
        await novo_cliente(pg,'Cliente IDB');await pg.reload();await pg.wait_for_timeout(800)
        print('2 após recarregar:',await pg.evaluate("__lab.DB().clientes.some(c=>c.nome==='Cliente IDB')"))
        # 3) mais de 5 MB (estouraria o localStorage)
        await pg.evaluate("__lab.DB().clientes.push({id:'big',nome:'Grande',obs:'x'.repeat(9e6)})");await novo_cliente(pg,'Depois do grande');await pg.wait_for_timeout(800)
        await pg.reload();await pg.wait_for_timeout(1500)
        print('3 com',round(await pg.evaluate("JSON.stringify(__lab.DB()).length")/1048576,1),'MB salvos:',await pg.evaluate("__lab.DB().clientes.some(c=>c.id==='big')&&__lab.DB().clientes.some(c=>c.nome==='Depois do grande')"),'| aviso de erro:',await pg.inner_text('#toast'))
        await pg.evaluate("location.hash='nuvem'");await pg.wait_for_timeout(400);t=await pg.inner_text('main');i=t.find('Dados guardados');print('  tela:',t[i:i+90].replace('\n',' ') if i>=0 else '(sem nuvem configurada)')
        await c.close()
        # 4) navegador sem IndexedDB continua funcionando como antes
        c=await b.new_context();await c.add_init_script("try{Object.defineProperty(window,'indexedDB',{value:undefined})}catch(e){}");pg=await c.new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(U);await pg.evaluate("([d])=>{localStorage.clear();localStorage.setItem('labfiv.v2',JSON.stringify(d))}",[FX]);await pg.reload();await pg.wait_for_timeout(600)
        await novo_cliente(pg,'Sem IDB');await pg.reload();await pg.wait_for_timeout(600)
        print('4 sem IndexedDB: usa IDB?',await pg.evaluate("__lab.idb()"),'| salvo:',await pg.evaluate("__lab.DB().clientes.some(c=>c.nome==='Sem IDB')"),'| no localStorage:',await pg.evaluate("!!localStorage.getItem('labfiv.v2')"))
        print('ERR',errs);await b.close()
asyncio.run(main())
