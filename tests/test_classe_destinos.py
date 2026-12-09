"""Classe do embrião (BE…MO) nos destinos: congelamento por classe, TE a fresco, TE do estoque.

- congelar: uma quantidade por classe disponível; cada classe vira um lote com a classe
- TE a fresco: no próprio formulário escolhe qual embrião (classe) vai para cada receptora; com uma classe só, já vem marcada
- TE vinda de fora (ficha de campo) aparece "definir" e o botão "Definir classe (n)"
- reclassificar não pode deixar menos embriões de uma classe do que já foi usado
- TE do estoque herda a classe do lote
"""
import asyncio
import json
from comum import *
from playwright.async_api import async_playwright

D = json.loads(FX.read_text(encoding='utf-8'))
A0 = D['acas'][0]
SID = A0['servicoId']


def emb(cs):
    return [{'c': '' if c == 'NE' else c, 'ne': 7 if c == 'NE' else 0, 'd': 7} for c in cs]


base = {'servicoId': SID, 'doadoraId': A0['doadoraId'], 'semenId': A0['semenId'], 'g1': 10, 'g2': 0, 'g3': 0, 'sc': 0, 'deg': 0, 'cult': None, 'cliv': 8, 'desc': 0}
D['acas'] += [
    {**base, 'id': 'ac1', 'ordem': 11, 'e7': 5, 'e8': None, 'emb': 5, 'naoEnv': 1, 'cls': emb(['BX', 'BX', 'BL', 'BL', 'NE'])},
    {**base, 'id': 'ac2', 'ordem': 12, 'e7': 3, 'e8': None, 'emb': 3, 'naoEnv': 0, 'cls': emb(['BL', 'BL', 'BL'])},
]
cli = next(s for s in D['servicos'] if s['id'] == SID)['clienteId']
D['receptoras'].append({'id': 'rx', 'clienteId': cli, 'brinco': '900', 'raca': '', 'categoria': ''})
D['tes'].append({'id': 'tx', 'data': '2026-12-05', 'receptoraId': 'rx', 'acasId': 'ac2', 'estoqueId': None, 'p30': '', 'p60': '', 'sexo': ''})
SEED = ("if(!localStorage.getItem('labfiv.seeded')){localStorage.setItem('labfiv.seeded','1');"
        "localStorage.setItem('labfiv.v2'," + json.dumps(json.dumps(D)) + ")}")


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 1280, 'height': 900})
        await ctx.add_init_script(SEED)
        pg = await ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: errs.append('c:' + m.text) if m.type == 'error' else None)
        await pg.goto(U)
        await pg.wait_for_timeout(500)
        db = lambda js: pg.evaluate(js)

        async def tab(t):
            await pg.click(f'.itb button[data-id={t}]')
            await pg.wait_for_timeout(150)

        async def linha(aid):
            return await pg.evaluate(f"(()=>{{const b=document.querySelector('[data-a=congelar][data-id={aid}]')||document.querySelector('[data-a=clsOpen][data-id^=\"{aid}:\"]');const r=b&&b.closest('tr');return r?[...r.cells].slice(1,9).map(c=>c.innerText.trim()).join(' | '):'?'}})()")

        await pg.evaluate(f"location.hash='servico-{SID}'")
        await pg.wait_for_timeout(200)
        await tab('emb')
        print('ac1 antes:', await linha('ac1'))

        # --- congelar por classe
        await pg.click('[data-a=congelar][data-id=ac1]')
        await pg.wait_for_timeout(150)
        print('campos de classe:', await pg.evaluate("[...document.querySelectorAll('#frm [data-fk^=q_] label')].map(l=>l.textContent)"))
        await pg.fill('#ff_q_BX', '1')
        await pg.fill('#ff_q_BL', '1')
        await pg.fill('#ff_botijao', 'B1')
        await pg.screenshot(path=out('congelar_por_classe.png'))
        await pg.click('[data-a=formSave]')
        await pg.wait_for_timeout(200)
        print('toast:', await pg.inner_text('#toast'))
        print('lotes:', await db("__lab.DB().estoque.filter(e=>e.acasId==='ac1').map(e=>e.cls+':'+e.qtd+':'+e.botijao)"))
        await pg.click('[data-a=congelar][data-id=ac1]')
        await pg.wait_for_timeout(150)
        await pg.fill('#ff_q_BX', '2')
        await pg.click('[data-a=formSave]')
        await pg.wait_for_timeout(150)
        print('BX demais:', await pg.inner_text('#ferr'))
        await pg.click('#dbox [data-a=close]')

        # --- TE a fresco com duas classes sobrando: pergunta
        await pg.click('[data-a=newTE][data-id="A:ac1"]')
        await pg.wait_for_timeout(150)
        print('origem:', await pg.evaluate("document.querySelector('#ff_origem').selectedOptions[0].textContent"))
        print('sem receptora:', (await pg.inner_text('#ff_tecls')).replace('\n', ' '))
        await pg.fill('#ff_nums', '501 502')
        await pg.wait_for_timeout(100)
        print('linhas:', await pg.evaluate("[...document.querySelectorAll('#ff_tecls .emr')].map(r=>r.innerText.replace(/\\s+/g,' '))"))
        await pg.click('[data-a=formSave]')
        await pg.wait_for_timeout(150)
        print('sem escolher:', await pg.inner_text('#ferr'))
        await pg.click('#dbox [data-a=teFCls][data-id="0|BX"]')
        print('BX esgotado para a 2ª:', await pg.evaluate("document.querySelector('#dbox [data-a=teFCls][data-id=\"1|BX\"]').disabled"))
        await pg.click('#dbox [data-a=teFCls][data-id="1|BL"]')
        print('disponíveis:', (await pg.inner_text('#ff_tecls .clsum')).replace('\n', ' '))
        await pg.screenshot(path=out('te_classe_receptoras.png'))
        await pg.click('[data-a=formSave]')
        await pg.wait_for_timeout(200)
        print('toast:', await pg.inner_text('#toast'), '| diálogo aberto:', not await pg.is_hidden('#dlg'))
        ids = await db("__lab.DB().tes.filter(t=>t.acasId==='ac1').map(t=>t.id)")
        print('TEs ac1:', await db("__lab.DB().tes.filter(t=>t.acasId==='ac1').map(t=>t.cls)"))

        # --- TE a fresco com uma classe só: aplica sozinho
        await pg.click('[data-a=newTE][data-id="A:ac2"]')
        await pg.wait_for_timeout(150)
        await pg.fill('#ff_nums', '601')
        await pg.wait_for_timeout(100)
        print('uma classe só:', await pg.evaluate("[...document.querySelectorAll('#ff_tecls .chip.on')].map(b=>b.textContent)"))
        await pg.click('[data-a=formSave]')
        await pg.wait_for_timeout(300)
        print('auto:', await pg.inner_text('#toast'), '| diálogo aberto:', not await pg.is_hidden('#dlg'))

        # --- Transferências: TE de fora sem classe
        await tab('te')
        print('botão:', await pg.evaluate("document.querySelector('[data-a=teClsServ]')?.textContent"))
        print('coluna classe:', await pg.evaluate("[...document.querySelectorAll('.tbl tbody tr')].map(r=>r.cells[0].innerText.split('\\n')[0]+'='+r.cells[2].innerText).sort()"))
        await pg.click('[data-a=teClsServ]')
        await pg.wait_for_timeout(150)
        await pg.click('#dbox [data-a=teClsSet][data-id="tx:BL"]')
        await pg.click('#dbox [data-a=teClsSave]')
        await pg.wait_for_timeout(200)
        print('depois:', await pg.inner_text('#toast'), '| botão:', await pg.evaluate("document.querySelector('[data-a=teClsServ]')?.textContent"))

        # --- detalhe da TE
        await pg.click(f'tr[data-id="{ids[0]}"]')
        await pg.wait_for_timeout(150)
        print('detalhe:', [l for l in (await pg.inner_text('#dbox')).split('\n') if 'Classe' in l or 'classe' in l or 'Editar dados' in l or 'Tipo' in l or 'Ovário' in l])
        await pg.click('#dbox [data-a=close]')

        # --- reclassificar não pode tirar BX já usado
        await tab('cult')
        await pg.click('[data-a=clsOpen][data-id="ac1:7"]')
        await pg.wait_for_timeout(150)
        await pg.click('#dbox [data-a=clsSet][data-id="0:BL"]')
        await pg.click('#dbox [data-a=clsSave]')
        await pg.wait_for_timeout(150)
        print('reclassificar:', await pg.inner_text('#clserr'))
        await pg.click('#dbox [data-a=close]')

        # --- TE do estoque herda a classe
        lote = await db("__lab.DB().estoque.find(e=>e.acasId==='ac1'&&e.cls==='BX').id")
        await pg.evaluate("location.hash='emb'")
        await pg.wait_for_timeout(200)
        print('estoque:', await pg.evaluate("[...document.querySelectorAll('.tbl thead th')].map(t=>t.textContent).slice(0,4)"))
        await pg.click(f'[data-a=newTE][data-id="E:{lote}"]')
        await pg.wait_for_timeout(150)
        print('origem estoque:', await pg.evaluate("document.querySelector('#ff_origem').selectedOptions[0].textContent"))
        await pg.fill('#ff_nums', '701')
        await pg.click('[data-a=formSave]')
        await pg.wait_for_timeout(250)
        print('TE do estoque:', await db(f"__lab.DB().tes.filter(t=>t.estoqueId==='{lote}').map(t=>t.cls)"), '| diálogo aberto:', not await pg.is_hidden('#dlg'))
        print('disponível ac1/ac2:', await db("['ac1','ac2'].map(i=>{const a=__lab.DB().acas.find(x=>x.id===i);return a.emb-__lab.DB().tes.filter(t=>t.acasId===i&&!t.estoqueId).length-__lab.DB().estoque.filter(e=>e.acasId===i).reduce((s,e)=>s+e.qtd,0)-a.naoEnv})"))
        print('ERR', errs)
        await b.close()

asyncio.run(main())
