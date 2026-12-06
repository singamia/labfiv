import asyncio,os,mimetypes
from comum import *
from playwright.async_api import async_playwright
D=str(ROOT)
OLD='https://fulano.github.io/LabFIV/';HOME='https://singamia.github.io/labfiv/'
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();errs=[]
    async def ctx(home_ok=True):
      c=await b.new_context(service_workers='block',viewport={'width':390,'height':800})
      c.on('page',lambda pg:pg.on('pageerror',lambda e:errs.append(str(e))))
      async def serve(route):
        u=route.request.url
        if u.startswith(HOME) and not home_ok: return await route.fulfill(status=404,body='nada')
        base=OLD if u.startswith(OLD) else HOME
        f=u[len(base):].split('?')[0].split('#')[0] or 'index.html'
        fp=os.path.join(D,f)
        if not os.path.exists(fp): return await route.fulfill(status=404,body='x')
        body=open(fp,'rb').read()
        if f=='index.html': body=body.replace(b"homeCheck();window.addEventListener('online',homeCheck);",b"homeCheck();window.addEventListener('online',homeCheck);window.__t={pubBase,campoLink,pubLink,moveIfReady,CL,LS,DB:()=>DB,HOMEOK:()=>HOMEOK};")
        await route.fulfill(status=200,body=body,headers={'content-type':mimetypes.guess_type(fp)[0] or 'text/plain','access-control-allow-origin':'*'})
      await c.route('https://fulano.github.io/**',serve);await c.route('https://singamia.github.io/**',serve)
      await c.route('**/*amazonaws.com/**',lambda r:r.abort())
      return c
    c=await ctx();pg=await c.new_page()
    await pg.goto(OLD+'campo.html?k=AbC123');await pg.wait_for_timeout(1500);print('1 campo antigo ->',pg.url)
    await pg.goto(OLD+'painel.html?k=XyZ');await pg.wait_for_timeout(1500);print('2 painel antigo ->',pg.url)
    await pg.goto(OLD);await pg.wait_for_timeout(2000);print('3 app antigo sem pendências ->',pg.url)
    await c.close()
    c=await ctx();pg=await c.new_page()
    await pg.add_init_script("if(location.hostname==='fulano.github.io'&&!sessionStorage.getItem('x')){sessionStorage.setItem('x',1);localStorage.setItem('labfiv.outbox',JSON.stringify({'clientes#a1':{c:'clientes',id:'a1',d:{id:'a1',nome:'Teste'},u:1},'tes#t1':{c:'tes',id:'t1',d:{id:'t1'},u:1}}))}")
    await pg.goto(OLD);await pg.wait_for_timeout(2500)
    txt=await pg.inner_text('body');i=txt.find('mudou')
    print('4 com pendências fica no antigo:',pg.url==OLD,'| aviso:',txt[max(0,i-12):i+170].replace('\n',' '))
    await pg.evaluate("()=>{__t.CL.out={};__t.LS.set('labfiv.outbox',{});__t.moveIfReady()}");await pg.wait_for_timeout(1500)
    print('4b após enviar pendências ->',pg.url)
    print('6 no novo endereço pubBase:',await pg.evaluate("()=>__t.pubBase()"),'| homeOk:',await pg.evaluate("()=>__t.HOMEOK()"))
    await pg.evaluate("()=>{__t.DB().config.pubBase='https://fulano.github.io/LabFIV/'}")
    print('6b com config antiga, link campo:',await pg.evaluate("()=>__t.campoLink({id:'K1'})"),'| painel:',await pg.evaluate("()=>__t.pubLink({id:'P1'})"))
    await c.close()
    c=await ctx(home_ok=False);pg=await c.new_page()
    await pg.goto(OLD+'campo.html?k=AbC123');await pg.wait_for_timeout(1500);print('5 novo ainda não publicado, campo fica:',pg.url)
    await pg.goto(OLD);await pg.wait_for_timeout(2000);print('5b app fica:',pg.url,'| pubBase:',await pg.evaluate("()=>__t.pubBase()"))
    await c.close();print('ERR',errs);await b.close()
asyncio.run(main())
