import asyncio,json,sys
from comum import *
from playwright.async_api import async_playwright
D=[('1459',3,1-1+0),('1439',5,1),('1441',4,0),('1451',2,0),('1464',4,1),('1436',0,0),('1431',2,2),('1433',2,2),('1453',2,1),('1466',1,1),('1465',0,0),('1467',0,0),('1428',0,0),('1424',0,0),('512',0,0),('1371',3,1),('1329',1,1),('1238',2,1),('1379',0,0)]
EXTRA=int(sys.argv[1]) if len(sys.argv)>1 else 0
def db():
    d={k:[] for k in ['clientes','centrais','equipe','locais','touros','doadoras','receptoras','semen','semMov','servicos','acas','estoque','tes','protocolos']}
    d['config']={'lab':'Lab FIV','d30':23,'d60':53,'precos':{'opu':0,'km':1.8,'embriao':350,'descarte':2,'dt':350,'vt':0,'prenhez':420}}
    d['clientes'].append({'id':'c1','nome':'João Exemplo da Silva','cidade':'Cidade Exemplo/RS'})
    d['touros'].append({'id':'t1','nome':'MYSTIQUE AUBURN-RED','rgd':'HO13321','raca':'Holandês Vermelho'})
    d['semen'].append({'id':'l1','touroId':'t1','partida':'P1','data':'2026-01-01','tipo':'0,25','modalidade':'Convencional'})
    d['servicos'].append({'id':'s1','num':70,'data':'2026-11-16','clienteId':'c1','modalidade':'Embrião','km':648})
    for i,(n,e,ds) in enumerate(D*(1+EXTRA)):
        did=f'd{i}';d['doadoras'].append({'id':did,'clienteId':'c1','nome':f'{n} - Exemplo','rgd':n+'B','raca':'Holandês'})
        d['acas'].append({'id':f'a{i}','servicoId':'s1','ordem':i+1,'doadoraId':did,'semenId':'l1','doses':1,'g1':2,'g2':2,'g3':1,'sc':0,'cult':None,'cliv':e,'emb':e,'desc':ds,'naoEnv':0})
    return d
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();errs=[]
        c=await b.new_context(viewport={'width':1300,'height':850},accept_downloads=True);pg=await c.new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(U);await pg.evaluate("d=>{localStorage.clear();localStorage.setItem('labfiv.v2',JSON.stringify(d))}",db());await pg.goto(U+'#bkp');await pg.reload();await pg.wait_for_timeout(500)
        async with pg.expect_file_chooser() as fc: await pg.click('[data-a=pickLogo]')
        await (await fc.value).set_files(str(DADOS_GERADOS/'logo.png'));await pg.wait_for_timeout(700);print('logo:',await pg.inner_text('#toast'))
        await pg.click('[data-a=editEmp]');await pg.wait_for_timeout(150)
        for k,v in {'razao':'Laboratório Exemplo Ltda','mapa':'000000-0','cnpj':'12.345.678/0001-90','cidade':'Cidade Exemplo/RS','telefone':'(54) 99999-0000'}.items(): await pg.fill('#ff_'+k,v)
        print('cor sugerida:',await pg.input_value('#ff_cor'));await pg.click('[data-a=formSave]');await pg.wait_for_timeout(200)
        await pg.screenshot(path=out('emp.png'),full_page=True)
        await pg.evaluate("location.hash='fat'");await pg.wait_for_timeout(300);await pg.screenshot(path=out('fat_list.png'))
        await pg.click('tr.click');await pg.wait_for_timeout(200);print('det:',(await pg.inner_text('#dbox')).replace('\n',' | ')[:400])
        await pg.click('[data-a=fatPdf]');await pg.wait_for_timeout(200);await pg.fill('#ff_num','76');await pg.fill('#ff_emissao','2026-12-03')
        await pg.screenshot(path=out('fat_form.png'));await pg.click('[data-a=formSave]');await pg.wait_for_timeout(1200)
        print('pronta:',(await pg.inner_text('#dbox')).replace('\n',' | '))
        async with pg.expect_download() as dl: await pg.click('[data-a=pdfDl]')
        dd=await dl.value;await dd.save_as(out('fatura.pdf'));print('arquivo:',dd.suggested_filename)
        await pg.click('#dbox [data-a=close]');await pg.wait_for_timeout(200);await pg.screenshot(path=out('fat_after.png'))
        print('ERR',errs);await b.close()
asyncio.run(main())
