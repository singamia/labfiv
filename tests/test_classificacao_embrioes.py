"""Embriões D7/D8 e classificação de cada embrião (BE, BN, BX, BL, BI, MO, Não enviar).

- registro antigo (só "Embriões D7" e "Não env." digitados) abre a classificação mantendo os não enviados
- D7: classificar cada embrião; "aplicar a todos"
- D8 = embriões novos do D8: somam com os do D7; a tela do D8 mostra só os novos
- D7 + D8 maior que cultivados é recusado; dá para trocar entre D7 e D8 no diálogo
- registro gravado na 1.5 (D8 = total acumulado) é convertido uma vez para "novos do D8"
- sem avaliação no D7: vai direto ao D8 e classifica lá
- aba Embriões mostra a classificação e os não enviados vindos dela
"""
import asyncio
import json
from comum import *
from playwright.async_api import async_playwright

D = json.loads(FX.read_text(encoding='utf-8'))
A0 = D['acas'][0]                     # registro antigo: emb 6, naoEnv 2
SID = A0['servicoId']
NOVO = {'id': 'anovo', 'servicoId': SID, 'ordem': 9, 'doadoraId': A0['doadoraId'], 'semenId': A0['semenId'],
        'g1': 5, 'g2': 3, 'g3': 0, 'sc': 0, 'deg': 0, 'cult': None, 'cliv': 6}
D['acas'].append(NOVO)
# gravado na 1.5: D7 4 (classificados), D8 6 = total acumulado (2 novos sem classificação)
VELHO = {**NOVO, 'id': 'avelho', 'ordem': 10, 'g1': 8, 'cliv': 8, 'e7': 4, 'e8': 6, 'emb': 6, 'naoEnv': 0,
         'cls': [{'c': 'BX', 'ne': 0, 'd': 7}] * 4 + [{'c': '', 'ne': 0, 'd': 8}] * 2}
D['acas'].append(VELHO)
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

        async def acas(i):
            return await pg.evaluate(f"__lab.DB().acas.find(a=>a.id==={json.dumps(i)})")

        async def resumo():
            return (await pg.inner_text('#dbox .clsum')).replace('\n', ' ')

        async def linhas():
            return await pg.evaluate("[...document.querySelectorAll('#dbox .emr')].map(r=>r.innerText.replace(/\\s+/g,' ').trim())")

        a0 = A0['id']
        await pg.evaluate(f"location.hash='servico-{SID}'")
        await pg.wait_for_timeout(200)
        await pg.click('.itb button[data-id=cult]')
        await pg.wait_for_timeout(150)
        print('colunas do cultivo:', await pg.evaluate("[...document.querySelectorAll('.tbl thead th')].map(t=>t.textContent)"))
        print('datas no topo:', await pg.evaluate("[...document.querySelectorAll('.dtin')].map(l=>l.textContent.trim())"))
        print('registro antigo D7/D8:', await pg.input_value(f'#ci_{a0}_e7'), '/', await pg.input_value(f'#ci_{a0}_e8'),
              '| atalho:', await pg.inner_text(f'[data-a=clsOpen][data-id="{a0}:7"]'))

        # --- registro antigo: abre a classificação do D7
        await pg.click(f'[data-a=clsOpen][data-id="{a0}:7"]')
        await pg.wait_for_timeout(150)
        print('título:', await pg.inner_text('#dbox .dh'))
        print('linhas D7:', await linhas())
        print('resumo:', await resumo())
        await pg.click('#dbox [data-a=clsAll][data-id=BL]')
        await pg.click('#dbox [data-a=clsSet][data-id="0:BX"]')
        await pg.click('#dbox [data-a=clsSet][data-id="1:BN"]')
        print('resumo depois:', await resumo())
        await pg.screenshot(path=out('classificacao_d7.png'))
        await pg.click('#dbox [data-a=clsSave]')
        await pg.wait_for_timeout(200)
        print('toast:', await pg.inner_text('#toast'))
        a = await acas(a0)
        print('salvo:', {k: a.get(k) for k in ['e7', 'e8', 'emb', 'naoEnv']}, [x['c'] or ('NE' if x['ne'] else '?') for x in a['cls']])

        # --- D8 = 2 embriões novos: a tela do D8 mostra só eles
        await pg.fill(f'#ci_{a0}_e8', '2')
        await pg.keyboard.press('Tab')
        await pg.wait_for_timeout(300)
        print('D8 abriu sozinho:', await pg.inner_text('#dbox .dh'))
        print('troca de dia:', await pg.evaluate("[...document.querySelectorAll('#dbox [data-a=clsDay]')].map(b=>b.textContent+(b.classList.contains('on')?' (atual)':''))"))
        print('linhas D8:', await linhas())
        await pg.click('#dbox [data-a=clsSet][data-id="6:MO"]')
        await pg.click('#dbox [data-a=clsSet][data-id="7:NE"]')
        print('resumo D8:', await resumo())
        await pg.click('#dbox [data-a=clsSave]')
        await pg.wait_for_timeout(200)
        a = await acas(a0)
        print('salvo D8:', {k: a.get(k) for k in ['e7', 'e8', 'emb', 'naoEnv', 'dv']}, [x['c'] or ('NE' if x['ne'] else '?') for x in a['cls']])
        print('% blasto:', await pg.inner_text(f'#pc_{a0}_bl'), '| rodapé:', (await pg.inner_text('.tbl tfoot')).replace('\n', ' | ').replace('\t', ' '))
        print('atalhos:', await pg.inner_text(f'[data-a=clsOpen][data-id="{a0}:7"]'), '/', await pg.inner_text(f'[data-a=clsOpen][data-id="{a0}:8"]'))
        await pg.screenshot(path=out('cultivo_d7_d8.png'))

        # --- D7 + D8 maior que cultivados (19) é recusado
        await pg.fill(f'#ci_{a0}_e8', '14')
        await pg.keyboard.press('Tab')
        await pg.wait_for_timeout(200)
        print('soma demais:', await pg.inner_text('#toast'), '| diálogo aberto:', not await pg.is_hidden('#dlg'), '| D8 continua:', (await acas(a0)).get('e8'))
        await pg.fill(f'#ci_{a0}_e8', '2')
        await pg.keyboard.press('Tab')
        await pg.wait_for_timeout(200)

        # --- do D8 para o D7 dentro do diálogo
        await pg.click(f'[data-a=clsOpen][data-id="{a0}:8"]')
        await pg.wait_for_timeout(150)
        await pg.click('#dbox [data-a=clsDay][data-id="7"]')
        await pg.wait_for_timeout(100)
        print('trocou para:', await pg.inner_text('#dbox .dh'), '| embriões:', len(await linhas()))
        await pg.click('#dbox [data-a=close]')

        # --- registro gravado na 1.5 com D8 acumulado: vira 2 novos
        a = await acas('avelho')
        print('convertido:', {k: a.get(k) for k in ['e7', 'e8', 'emb', 'dv']}, '| na tela:', await pg.input_value('#ci_avelho_e7'), '/', await pg.input_value('#ci_avelho_e8'),
              '| D8:', await pg.inner_text('[data-a=clsOpen][data-id="avelho:8"]'))
        await pg.click('[data-a=clsOpen][data-id="avelho:8"]')
        await pg.wait_for_timeout(150)
        print('D8 do convertido:', await linhas())
        await pg.click('#dbox [data-a=close]')

        # --- sem D7: direto ao D8
        await pg.fill('#ci_anovo_e8', '4')
        await pg.keyboard.press('Tab')
        await pg.wait_for_timeout(300)
        print('direto no D8:', await linhas())
        for i, c in enumerate(['BL', 'BL', 'BX', 'NE']):
            await pg.click(f'#dbox [data-a=clsSet][data-id="{i}:{c}"]')
        await pg.click('#dbox [data-a=clsSave]')
        await pg.wait_for_timeout(200)
        a = await acas('anovo')
        print('salvo direto D8:', {k: a.get(k) for k in ['e7', 'e8', 'emb', 'naoEnv']}, [x['c'] or 'NE' for x in a['cls']])

        # --- aba Embriões
        await pg.click('.itb button[data-id=emb]')
        await pg.wait_for_timeout(150)
        rows = await pg.evaluate("[...document.querySelectorAll('.tbl')[0].querySelectorAll('tbody tr')].map(r=>[...r.cells].slice(0,9).map(c=>c.innerText.trim()).join(' | '))")
        print('embriões (linha 1):', rows[0])
        print('embriões (direto no D8, convertido):', rows[-2:])

        # --- Etapas PIV
        await pg.click('.itb button[data-id=piv]')
        await pg.wait_for_timeout(150)
        print('etapas:', [r.split('\t')[0] for r in (await pg.inner_text('.tbl tbody')).split('\n') if r.strip()])

        # --- celular: o diálogo cabe na tela
        await pg.set_viewport_size({'width': 390, 'height': 844})
        await pg.click('.itb button[data-id=cult]')
        await pg.wait_for_timeout(150)
        await pg.click(f'[data-a=clsOpen][data-id="{a0}:7"]')
        await pg.wait_for_timeout(200)
        print('celular, largura do diálogo:', await pg.evaluate("document.querySelector('#dbox').scrollWidth<=window.innerWidth"))
        await pg.screenshot(path=out('classificacao_celular.png'))
        await pg.click('#dbox [data-a=close]')
        print('ERR', errs)
        await b.close()

asyncio.run(main())
