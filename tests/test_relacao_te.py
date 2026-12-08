"""Relação de transferência em PDF (aba Transferências do serviço), no modelo da NetBovino."""
import asyncio
import base64
import json
import re
from comum import *
from playwright.async_api import async_playwright

D = json.loads(FX.read_text(encoding='utf-8'))
A0 = D['acas'][0]
SID = A0['servicoId']
D['config']['empresa'] = {'razao': 'Laboratório Exemplo Ltda', 'mapa': '000000-0', 'cor': '#7a1f1f'}
D['config']['logo'] = 'data:image/png;base64,' + base64.b64encode((DADOS_GERADOS / 'logo.png').read_bytes()).decode()
base = {'servicoId': SID, 'doadoraId': A0['doadoraId'], 'semenId': A0['semenId'], 'g1': 10, 'g2': 0, 'g3': 0, 'sc': 0, 'deg': 0, 'cult': None, 'cliv': 8, 'desc': 0}
D['acas'].append({**base, 'id': 'ac1', 'ordem': 11, 'e7': 3, 'e8': None, 'emb': 3, 'naoEnv': 0,
                  'cls': [{'c': c, 'ne': 0, 'd': 7} for c in ['BX', 'BL', 'BN']]})
cli = next(s for s in D['servicos'] if s['id'] == SID)['clienteId']
for i, c in enumerate(['BX', 'BL']):
    D['receptoras'].append({'id': f'r{i}', 'clienteId': cli, 'brinco': str(1500 + i), 'raca': '', 'categoria': ''})
    D['tes'].append({'id': f't{i}', 'data': '2026-12-05', 'receptoraId': f'r{i}', 'acasId': 'ac1', 'estoqueId': None, 'cls': c, 'p30': '', 'p60': '', 'sexo': ''})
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
        await pg.click('.itb button[data-id=te]')
        await pg.wait_for_timeout(150)
        print('botões:', await pg.evaluate("[...document.querySelectorAll('.card .tbar .btn')].map(b=>b.textContent.trim()).slice(0,5)"))
        await pg.click('[data-a=relTE]')
        await pg.wait_for_timeout(1200)
        print('pronta:', (await pg.inner_text('#dbox')).replace('\n', ' | '))
        async with pg.expect_download() as dl:
            await pg.click('[data-a=pdfDl]')
        dd = await dl.value
        await dd.save_as(out('relacao_te.pdf'))
        raw = (OUT / 'relacao_te.pdf').read_bytes()
        print('arquivo:', dd.suggested_filename, '| PDF:', raw[:5] == b'%PDF-', '| páginas:', len(re.findall(rb'/Type /Page /', raw)),
              '| logo:', b'/Im1 Do' in raw, '| título:', b'RELA\xc7\xc3O DE TRANSFER\xcaNCIA' in raw)
        # sem transferências: o botão não aparece
        sem = next(s['id'] for s in D['servicos'] if not any(t for t in D['tes'] if any(a['id'] == t.get('acasId') and a['servicoId'] == s['id'] for a in D['acas'])))
        await pg.click('[data-a=close]')
        await pg.evaluate(f"location.hash='servico-{sem}'")
        await pg.wait_for_timeout(200)
        await pg.click('.itb button[data-id=te]')
        await pg.wait_for_timeout(150)
        print('serviço sem TE, botão:', await pg.evaluate("!!document.querySelector('[data-a=relTE]')"))
        print('ERR', errs)
        await b.close()

asyncio.run(main())
