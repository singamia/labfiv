"""Aba Relatórios do serviço: gera cada relatório (PDF e, quando houver, planilha) sem erro."""
import asyncio
import base64
import json
import re
from comum import *
from playwright.async_api import async_playwright

D = json.loads(FX.read_text(encoding='utf-8'))
A0 = D['acas'][0]
SID = A0['servicoId']
D['config']['empresa'] = {'razao': 'Laboratório Exemplo Ltda', 'mapa': '000000-0', 'cor': '#7a1f1f', 'endereco': 'Rua Exemplo, 100', 'cidade': 'Cidade Exemplo/RS', 'telefone': '(54) 99999-0000'}
D['config']['logo'] = 'data:image/png;base64,' + base64.b64encode((DADOS_GERADOS / 'logo.png').read_bytes()).decode()
D['acas'][0].update({'e7': 6, 'e8': None, 'cls': [{'c': c, 'ne': 0, 'd': 7} for c in ['BX', 'BX', 'BL', 'BL', 'BN', 'MO']]})
D['estoque'].append({'id': 'lx', 'acasId': A0['id'], 'tipo': 'DT', 'qtd': 2, 'data': '2026-06-28', 'botijao': 'B1', 'caneco': '3', 'raque': 'R7', 'lacrador': 'Azul', 'cls': 'BX'})
SEED = ("if(!localStorage.getItem('labfiv.seeded')){localStorage.setItem('labfiv.seeded','1');"
        "localStorage.setItem('labfiv.v2'," + json.dumps(json.dumps(D)) + ")}")


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 1280, 'height': 900}, accept_downloads=True)
        await ctx.add_init_script(SEED)
        pg = await ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: errs.append('c:' + m.text) if m.type == 'error' else None)
        await pg.goto(U)
        await pg.wait_for_timeout(500)
        await pg.evaluate(f"location.hash='servico-{SID}'")
        await pg.wait_for_timeout(200)
        print('abas:', await pg.evaluate("[...document.querySelectorAll('.itb button')].map(b=>b.textContent.trim())"))
        await pg.click('.itb button[data-id=rel]')
        await pg.wait_for_timeout(200)
        grupos = await pg.evaluate("[...document.querySelectorAll('.card .tbar h2')].map(h=>h.textContent.trim())")
        itens = await pg.evaluate("[...document.querySelectorAll('.rrow')].map(r=>r.querySelector('b').textContent+' | '+[...r.querySelectorAll('.racts .btn')].map(b=>b.textContent.trim()).join('+')+([...r.querySelectorAll('select')].length?' | opções '+[...r.querySelectorAll('select')].length:''))")
        print('grupos:', grupos)
        print('relatórios:', len(itens))
        for i in itens:
            print('  ', i)
        await pg.screenshot(path=out('relatorios_aba.png'), full_page=True)
        keys = await pg.evaluate("[...document.querySelectorAll('[data-a=repPdf]')].map(b=>b.dataset.id)")
        for k in keys:
            await pg.click(f'[data-a=repPdf][data-id="{k}"]')
            await pg.wait_for_timeout(700)
            if await pg.is_hidden('#dlg'):
                print('PDF', k.split(':')[1], '-> sem diálogo:', await pg.inner_text('#toast'))
                continue
            async with pg.expect_download() as dl:
                await pg.click('[data-a=pdfDl]')
            dd = await dl.value
            nome = dd.suggested_filename
            await dd.save_as(out('rel_' + k.split(':')[1] + '.pdf'))
            raw = (OUT / ('rel_' + k.split(':')[1] + '.pdf')).read_bytes()
            print('PDF', k.split(':')[1], nome, '| ok' if raw[:5] == b'%PDF-' else '| INVÁLIDO', '| páginas', len(re.findall(rb'/Type /Page /', raw)))
            await pg.click('#dbox [data-a=close]')
        # planilhas num navegador novo (o Chromium limita a quantidade de downloads seguidos por página)
        await ctx.close()
        ctx = await b.new_context(viewport={'width': 1280, 'height': 900}, accept_downloads=True)
        await ctx.add_init_script(SEED)
        pg = await ctx.new_page()
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(U)
        await pg.wait_for_timeout(500)
        await pg.evaluate(f"location.hash='servico-{SID}'")
        await pg.wait_for_timeout(200)
        await pg.click('.itb button[data-id=rel]')
        await pg.wait_for_timeout(200)
        for k in await pg.evaluate("[...document.querySelectorAll('[data-a=repCsv]')].map(b=>b.dataset.id)"):
            async with pg.expect_download() as dl:
                await pg.click(f'[data-a=repCsv][data-id="{k}"]')
            dd = await dl.value
            await dd.save_as(out('rel_' + k.split(':')[1] + '.csv'))
            await pg.wait_for_timeout(1200)
            linhas = (OUT / ('rel_' + k.split(':')[1] + '.csv')).read_text(encoding='utf-8-sig').splitlines()
            print('CSV', k.split(':')[1], dd.suggested_filename, '| linhas', len(linhas), '|', linhas[0][:60])
        # opções: lista de transferência com coluna lacrador e numeração por acasalamento
        await pg.select_option('#ro_lte_col', 'L')
        await pg.select_option('#ro_lte_num', 'R')
        async with pg.expect_download() as dl:
            await pg.click(f'[data-a=repCsv][data-id="{SID}:lte"]')
        dd = await dl.value
        await dd.save_as(out('rel_lte_lacrador.csv'))
        L = (OUT / 'rel_lte_lacrador.csv').read_text(encoding='utf-8-sig').splitlines()
        print('lacrador/numeração:', L[2][:120], '|', [l.split(';')[0] for l in L[3:9]])
        print('ERR', errs)
        await b.close()

asyncio.run(main())
