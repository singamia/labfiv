"""Campos que alimentam os relatórios: onde se digita cada um e onde ele aparece.

- Cultivo: Previsão (registro antigo mostra o D6 como previsão)
- Editar serviço: Nº manipulação e Nº sequência
- Etapas PIV: técnico e auxiliar do envase, horário de entrega
- Acasalamento: tubo, cor, estruturas enviadas, CDC-FIV, motivo
- Transferências → Dados das receptoras: tipo (D7/D8), grau, ovário, CL, observação
"""
import asyncio
import json
from comum import *
from playwright.async_api import async_playwright

D = json.loads(FX.read_text(encoding='utf-8'))
A0 = D['acas'][0]
SID = A0['servicoId']
T0 = next(t for t in D['tes'] if t['acasId'] == A0['id'])['id']
# lista de técnicos das etapas: técnicos de laboratório e embriologistas; quem já estava escolhido continua
D['equipe'].append({'id': 'eqemb1', 'nome': 'Ana Moraes', 'funcao': 'Embriologista'})
RESP = next(e for e in D['equipe'] if e['funcao'] == 'Responsável TE')
next(x for x in D['servicos'] if x['id'] == SID).setdefault('piv', {})['d3Tec'] = RESP['id']
SEED = ("if(!localStorage.getItem('labfiv.seeded')){localStorage.setItem('labfiv.seeded','1');"
        "localStorage.setItem('labfiv.v2'," + json.dumps(json.dumps(D)) + ")}")

# monta o relatório na página e devolve as linhas da planilha que contêm algum dos termos
REP = """([k,o,termos])=>__lab.rep(SID_,k,o).split('\\r\\n').filter(l=>termos.some(t=>l.includes(t))).map(l=>l.replace(/^\\ufeff/,''))""".replace('SID_', json.dumps(SID))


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
        await pg.evaluate(f"location.hash='servico-{SID}'")
        await pg.wait_for_timeout(200)

        async def tab(t):
            await pg.click(f'.itb button[data-id={t}]')
            await pg.wait_for_timeout(150)

        async def rep(k, termos, o=None):
            return await pg.evaluate(REP, [k, o or {}, termos])

        # --- Cultivo: previsão
        await tab('cult')
        pid = f'#ci_{A0["id"]}_prev'
        print('previsão antiga (D6):', await pg.input_value(pid))
        await pg.fill(pid, '4')
        await pg.press(pid, 'Tab')
        await pg.wait_for_timeout(250)
        print('previsão salva:', await pg.evaluate(f"(a=>[a.prev,'d6' in a])(__lab.get('acas','{A0['id']}'))"))
        await pg.fill(pid, '99')
        await pg.press(pid, 'Tab')
        await pg.wait_for_timeout(200)
        print('previsão demais:', await pg.inner_text('#toast'))

        # --- Dados gerais: manipulação e sequência
        await tab('dados')
        await pg.click('[data-a=editServ]')
        await pg.wait_for_timeout(150)
        await pg.fill('#ff_manip', 'M-4471')
        await pg.fill('#ff_seqNum', '128')
        await pg.click('[data-a=formSave]')
        await pg.wait_for_timeout(200)

        # --- Etapas PIV: envase
        await tab('piv')
        await pg.click('[data-a=editPiv]')
        await pg.wait_for_timeout(150)
        tec = await pg.evaluate("[...document.querySelectorAll('#ff_tecEnvase option')].filter(o=>o.value).map(o=>[o.value,o.textContent])")
        print('técnicos MIV:', await pg.evaluate("[...document.querySelectorAll('#ff_mivTec option')].map(o=>o.textContent)"))
        print('D3 já escolhido:', await pg.evaluate("document.querySelector('#ff_d3Tec').selectedOptions[0].textContent"))
        await pg.select_option('#ff_tecEnvase', tec[0][0])
        await pg.select_option('#ff_auxEnvase', tec[1][0])
        await pg.fill('#ff_horaEntrega', '14:30')
        await pg.click('[data-a=formSave]')
        await pg.wait_for_timeout(200)
        print('envase:', tec[0][1], '/', tec[1][1])

        # --- Acasalamento: tubo e comunicação
        await tab('acas')
        await pg.click(f'[data-a=editAcas][data-id="{A0["id"]}"]')
        await pg.wait_for_timeout(150)
        print('seções:', await pg.evaluate("[...document.querySelectorAll('#dbox .fsec,#dbox h3,#dbox .sec')].map(h=>h.textContent.trim())"))
        await pg.fill('#ff_tubo', '7')
        await pg.fill('#ff_corTubo', 'Azul')
        await pg.fill('#ff_estrut', '6')
        await pg.fill('#ff_cdc', 'CDC-0042')
        await pg.click('[data-a=formSave]')
        await pg.wait_for_timeout(200)
        print('acas salvo:', await pg.evaluate(f"(a=>[a.tubo,a.corTubo,a.estrut,a.cdc])(__lab.get('acas','{A0['id']}'))"))

        # --- Transferências: dados da receptora
        await tab('te')
        await pg.click('[data-a=teClsServ]')
        await pg.wait_for_timeout(150)
        print('diálogo:', await pg.inner_text('#dbox .dh'), '| receptoras:', await pg.evaluate("document.querySelectorAll('#dbox .tcr').length"))
        print('campos:', await pg.evaluate(f"[...document.querySelectorAll('[data-tcf^=\"{T0}:\"]')].map(e=>e.closest('label').firstChild.textContent+'='+e.value)"))
        await pg.select_option(f'[data-tcf="{T0}:cls"]', 'BX')
        await pg.select_option(f'[data-tcf="{T0}:dia"]', 'D8')
        await pg.select_option(f'[data-tcf="{T0}:grau"]', 'II')
        await pg.select_option(f'[data-tcf="{T0}:ova"]', 'E')
        await pg.select_option(f'[data-tcf="{T0}:cl"]', '3')
        await pg.fill(f'[data-tcf="{T0}:obs"]', 'CIDR dentro')
        await pg.screenshot(path=out('dados_receptoras.png'))
        await pg.set_viewport_size({'width': 390, 'height': 800})
        await pg.wait_for_timeout(150)
        await pg.screenshot(path=out('dados_receptoras_celular.png'))
        await pg.set_viewport_size({'width': 1280, 'height': 900})
        await pg.click('[data-a=teClsSave]')
        await pg.wait_for_timeout(200)
        print('toast:', await pg.inner_text('#toast'))
        print('TE salva:', await pg.evaluate(f"(t=>[t.cls,t.dia,t.grau,t.ova,t.cl,t.obs])(__lab.get('tes','{T0}'))"))
        await pg.click(f'tr[data-id="{T0}"]')
        await pg.wait_for_timeout(150)
        print('detalhe:', [l for l in (await pg.inner_text('#dbox')).split('\n') if l.startswith(('Classe', 'Tipo', 'Ovário', 'Observação'))])
        await pg.click('#dbox [data-a=close]')

        # --- relatórios
        await tab('rel')
        print('cabeçalho OPU:', await rep('cliv', ['OPU / PROC.', 'MANIPULAÇÃO']))
        doa = next(d['nome'] for d in D['doadoras'] if d['id'] == A0['doadoraId'])
        print('previsão:', await rep('prev', [doa]))
        print('envase cab.:', await rep('envase', ['HORÁRIO ENTREGA', 'TÉCNICO ENVASE']))
        print('envase linha:', await rep('envase', [doa]))
        print('congelamento DT cab.:', await rep('dt', ['AUXILIAR']))
        print('geral cab.:', [l for l in await rep('geral', ['RECEPTORA']) if 'TIPO' in l][:1])
        print('geral TE:', await rep('geral', ['"1001"']))
        print('comunicação:', [l.split(';')[0] + ' | ' + l.split(';')[-2] for l in await rep('com', ['CDC-0042'])])
        print('em aberto sem a 1ª:', not await rep('com', ['CDC-0042'], {'sit': 'A'}), '| comunicadas:', len(await rep('com', [doa], {'sit': 'C'})))
        print('lista TE:', await rep('lte', ['CIDR dentro', 'MANIP']))
        print('lista só D8:', len([l for l in await rep('lte', [''], {'dia': 'D8'}) if l.count(';') > 5]) - 1)
        pdf = await pg.evaluate(f"__lab.relTE('{SID}').then(t=>['(M-4471)','(E3)','(CIDR dentro)'].map(k=>k+':'+t.includes(k)))")
        print('PDF relação:', pdf)
        print('ERR', errs)
        await b.close()

asyncio.run(main())
