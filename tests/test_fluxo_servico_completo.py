import asyncio,json
from comum import *
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();ctx=await b.new_context(viewport={'width':1280,'height':900});await ctx.add_init_script("if(!localStorage.getItem('labfiv.seeded')){localStorage.setItem('labfiv.seeded','1');localStorage.setItem('labfiv.v2',"+__import__('json').dumps(FX.read_text(encoding='utf-8'))+")}");pg=await ctx.new_page();errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append('c:'+m.text) if m.type=='error' else None)
        await pg.goto(U);await pg.wait_for_timeout(500)
        db=lambda:pg.evaluate("__lab.DB()")
        # novo serviço igual ao print
        await pg.evaluate("location.hash='serv'");await pg.wait_for_timeout(150)
        await pg.click('[data-a=newServ]');await pg.select_option('#ff_clienteId',index=1);await pg.fill('#ff_km','120');await pg.click('[data-a=formSave]');await pg.wait_for_timeout(300)
        await pg.click('[data-a=newAcas]');await pg.wait_for_timeout(150)
        labels=await pg.evaluate("[...document.querySelectorAll('#frm .fl')].map(l=>l.textContent)");print('campos acas:',labels)
        await pg.fill('#ff_doaTxt',await pg.eval_on_selector('#ff_doaTxt_dl','d=>d.options[0].value'));await pg.select_option('#ff_semenId',index=1)
        for k,v in [('g1','10'),('g2','2'),('g3','40'),('sc','2'),('deg','1')]: await pg.fill('#ff_'+k,v)
        await pg.click('[data-a=formSave]');await pg.wait_for_timeout(200)
        print('tabela acas:',(await pg.inner_text('.tbl tbody tr')).replace('\n',' | ')[:160])
        await pg.click('.itb button[data-id=cult]');await pg.wait_for_timeout(150)
        cid=await pg.evaluate("document.querySelector('[data-edit$=\":cult\"]').id");aid=cid.split('_')[1]
        print('cultivados auto:',await pg.input_value('#'+cid))
        await pg.fill(f'#ci_{aid}_cliv','40');print('% cliv ao digitar:',await pg.inner_text(f'#pc_{aid}_cliv'))
        await pg.keyboard.press('Tab');await pg.wait_for_timeout(200)
        d=await db();a=[x for x in d['acas'] if x['id']==aid][0];print('salvo cliv',a['cliv'],'cult',a.get('cult'))
        print('foco depois do Tab:',await pg.evaluate('document.activeElement.id'))
        await pg.fill(f'#ci_{aid}_e7','15');print('% blasto ao digitar:',await pg.inner_text(f'#pc_{aid}_bl'))
        await pg.keyboard.press('Enter');await pg.wait_for_timeout(250)
        print('classificação abriu sozinha:',await pg.inner_text('#dbox .dh'));await pg.click('#dbox [data-a=close]');await pg.wait_for_timeout(150)
        print('rodapé:',(await pg.inner_text('.tbl tfoot')).replace('\n',' | ').replace('\t',' '))
        await pg.fill(f'#ci_{aid}_cliv','60');await pg.keyboard.press('Tab');await pg.wait_for_timeout(200);print('validação:',await pg.inner_text('#toast'))
        await pg.fill(f'#ci_{aid}_cliv','40');await pg.keyboard.press('Tab');await pg.wait_for_timeout(200)
        # datas
        await pg.fill('[data-piv$=":d3Data"]','2026-12-08');await pg.dispatch_event('[data-piv$=":d3Data"]','change');await pg.wait_for_timeout(200)
        print('strip/toast data:',await pg.inner_text('#toast'))
        await pg.click('.itb button[data-id=piv]');await pg.wait_for_timeout(150)
        print('PIV D3:',[r for r in (await pg.inner_text('.tbl tbody')).split('\n') if 'D3' in r][:1])
        await pg.click('[data-a=editPiv]');await pg.wait_for_timeout(150);print('campos data no PIV:',await pg.evaluate("[...document.querySelectorAll('#frm input[type=date]')].map(i=>i.id+'='+i.value).join(', ')"));await pg.click('[data-a=close]')
        # embriões: descarte, congelar, TE digitando números
        await pg.click('.itb button[data-id=emb]');await pg.wait_for_timeout(150)
        await pg.fill(f'#ci_{aid}_desc','2');await pg.keyboard.press('Tab');await pg.wait_for_timeout(200)
        await pg.click(f'[data-a=congelar][data-id="{aid}"]');await pg.fill('#ff_qtd','4');await pg.select_option('#ff_tipo','VT');await pg.click('[data-a=formSave]');await pg.wait_for_timeout(150)
        await pg.click(f'[data-a=congelar][data-id="{aid}"]');await pg.fill('#ff_qtd','3');await pg.select_option('#ff_tipo','DT');await pg.click('[data-a=formSave]');await pg.wait_for_timeout(150)
        await pg.click(f'[data-a=newTE][data-id="A:{aid}"]');await pg.wait_for_timeout(200)
        await pg.screenshot(path=out('m_te_nums.png'))
        await pg.fill('#ff_nums','F-101, F-102 F-103\nF-104');await pg.click('[data-a=formSave]');await pg.wait_for_timeout(250)
        print('TE err:',await pg.evaluate("document.getElementById('ferr')?.textContent"),'| toast:',await pg.inner_text('#toast'))
        d=await db();print('receptoras criadas:',[r['brinco'] for r in d['receptoras'] if r['brinco'].startswith('F-')],'TEs novas:',sum(1 for t in d['tes'] if t.get('acasId')==aid))
        await pg.click(f'[data-a=newTE][data-id="A:{aid}"]');await pg.wait_for_timeout(150);await pg.fill('#ff_nums','F-101');await pg.click('[data-a=formSave]');await pg.wait_for_timeout(150)
        print('receptora ocupada:',await pg.inner_text('#ferr'));await pg.click('[data-a=close]')
        # faturamento
        await pg.evaluate("location.hash='fat'");await pg.wait_for_timeout(200)
        await pg.click('[data-a=precos]');await pg.wait_for_timeout(150)
        for k,v in [('km','2.5'),('descarte','20'),('dt','50'),('vt','80')]: await pg.fill('#ff_'+k,v)
        await pg.click('[data-a=formSave]');await pg.wait_for_timeout(200)
        rows=await pg.query_selector_all('tr.click');await rows[-1].click();await pg.wait_for_timeout(200)
        print('detalhe:',(await pg.inner_text('#dbox')).replace('\n',' | ').replace('\t',' ')[:600])
        await pg.screenshot(path=out('m_fat_det.png'))
        await pg.evaluate("window.print=()=>{window.__printed=true}")
        await pg.click('[data-a=printServ]');await pg.wait_for_timeout(300);print('print chamado:',await pg.evaluate('window.__printed===true'))
        await pg.emulate_media(media='print');await pg.pdf(path=out('relatorio.pdf'),format='A4',print_background=True);await pg.emulate_media(media='screen')
        await pg.click('[data-a=close]')
        # protocolo com números
        await pg.evaluate("location.hash='prot'");await pg.wait_for_timeout(150);await pg.click('[data-a=newProt]');await pg.select_option('#ff_clienteId',index=2);await pg.wait_for_timeout(100)
        await pg.fill('#ff_nums','P-1 P-2 P-3');await pg.click('[data-a=formSave]');await pg.wait_for_timeout(200);print('protocolo:',await pg.inner_text('#toast'))
        for h in ['home','dash','serv','te','diag','emb','sem','rel','doadoras','touros','bkp','nuvem']:
            await pg.evaluate(f"location.hash='{h}'");await pg.wait_for_timeout(120)
        await pg.evaluate("location.hash='home'");await pg.wait_for_timeout(150);print('tile blasto:',(await pg.inner_text('button.tile:nth-child(2)')).replace('\n',' '))
        print('ERR',errs);await b.close()
asyncio.run(main())
