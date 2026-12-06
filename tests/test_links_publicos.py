import asyncio,json,sys,urllib.request
from comum import *
sys.argv=[sys.argv[0]];exec(open(T/'test_fatura_pdf.py',encoding='utf-8').read().split('async def main')[0])
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();errs=[]
        A=await b.new_context(viewport={'width':1300,'height':900});pg=await A.new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
        d=db();d['clientes'].append({'id':'c2','nome':'Agropecuária Horizonte'})
        d['doadoras'].append({'id':'dx','clienteId':'c2','nome':'1915 - Horizonte'})
        d['servicos'].append({'id':'s2','num':71,'data':'2026-11-20','clienteId':'c2','modalidade':'Embrião','km':10})
        d['servicos'].append({'id':'s3','num':72,'data':'2026-11-25','clienteId':'c1','modalidade':'Embrião','km':10})
        d['acas'].append({'id':'ax','servicoId':'s2','doadoraId':'dx','semenId':'l1','g1':9,'g2':1,'emb':4,'desc':0})
        d['acas'].append({'id':'ay','servicoId':'s3','doadoraId':'d0','semenId':'l1','g1':2,'emb':1,'desc':0})
        await pg.goto(U);await pg.evaluate("([d,m])=>{localStorage.clear();localStorage.setItem('labfiv.v2',JSON.stringify(d));localStorage.setItem('labfiv.cloud',JSON.stringify(m))}",[d,MOCK]);await pg.reload();await pg.wait_for_timeout(400)
        await pg.fill('#cEmail','vet@lab.com');await pg.fill('#cPw','Senha123');await pg.press('#cPw','Enter');await pg.wait_for_timeout(2500)
        links={}
        for sid in ['s1','s2','s3']:
            await pg.evaluate("location.hash='servico-"+sid+"'");await pg.wait_for_timeout(200)
            await pg.evaluate("location.hash='fat'");await pg.wait_for_timeout(200)
            rows=await pg.query_selector_all('tr.click')
            for r in rows:
                t=await r.inner_text()
                if {'s1':'0070','s2':'0071','s3':'0072'}[sid] in t: await r.click();break
            await pg.wait_for_timeout(200);await pg.click('#dbox [data-a=pubOn]');await pg.wait_for_timeout(300);links[sid]=await pg.input_value('#pubUrl');await pg.click('#dbox [data-a=close]')
        # gerar de novo no mesmo serviço não cria outro link
        await pg.evaluate("location.hash='fat'");await pg.wait_for_timeout(200);await (await pg.query_selector_all('tr.click'))[0].click();await pg.wait_for_timeout(200)
        again=await pg.input_value('#pubUrl') if await pg.query_selector('#pubUrl') else None
        await pg.wait_for_timeout(4500)
        print('links distintos:',len(set(links.values()))==3,{k:v.split('k=')[1] for k,v in links.items()})
        print('reabrir s1 mantém o mesmo link:',again in links.values())
        for sid,L in links.items():
            k=L.split('k=')[1];j=json.load(urllib.request.urlopen('http://localhost:4600/pub/'+k))
            print(sid,'->',j['serv']['num'],j['serv']['cliente'],'| doadoras:',sorted(set(x['n'].split(' - ')[-1] for x in j['doadoras'])),len(j['doadoras']))
        print('registros pub no aparelho:',await pg.evaluate("__lab.DB().pub.map(p=>p.tipo==='empresa'?'empresa':p.servicoId)"))
        print('ERR',errs);await b.close()
asyncio.run(main())
