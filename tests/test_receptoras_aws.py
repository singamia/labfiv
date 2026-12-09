"""1.6: sem cadastro de receptoras. Dados antigos que estão na AWS (receptoras, protocolos e TEs
com receptoraId) são convertidos ao chegar: a TE fica com o brinco, e receptoras e protocolos são
apagados na AWS, com backup guardado no aparelho. O servidor (v3) apaga de vez: não sobra nem a marca de exclusão."""
import asyncio, json, os, subprocess
from comum import *
from playwright.async_api import async_playwright

CODE = json.dumps(MOCK)
OLD = [
    {'c': 'receptoras', 'id': 'rold1', 'd': {'id': 'rold1', 'clienteId': '', 'brinco': 'R-77', 'raca': 'Nelore'}},
    {'c': 'protocolos', 'id': 'pold1', 'd': {'id': 'pold1', 'data': '2026-11-20', 'modelo': 'IATF 3 manejos', 'clienteId': '', 'receptoras': ['rold1']}},
    {'c': 'tes', 'id': 'told1', 'd': {'id': 'told1', 'data': '2026-11-28', 'receptoraId': 'rold1', 'acasId': None, 'estoqueId': None, 'p30': '', 'p60': '', 'sexo': ''}},
]
SERV = """async([c])=>{const a=JSON.parse(localStorage.getItem('labfiv.auth'));const cfg=JSON.parse(localStorage.getItem('labfiv.cloud'));
 const h={Authorization:'Bearer '+a.id,'Content-Type':'application/json'};
 if(c){const r=await fetch(cfg.api+'/sync',{method:'POST',headers:h,body:JSON.stringify({changes:c})});return r.status}
 const j=await fetch(cfg.api+'/sync?since=0',{headers:h}).then(r=>r.json());
 return j.items.filter(i=>['rold1','pold1','told1'].includes(i.id)).map(i=>i.c+':'+(i.del?'apagado':JSON.stringify({brinco:i.d.brinco,receptoraId:i.d.receptoraId})))}"""


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); errs = []
        ctx = await b.new_context(viewport={'width': 1200, 'height': 800}); pg = await ctx.new_page()
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(U + '#nuvem'); await pg.wait_for_timeout(400)
        await pg.fill('#cCode', CODE); await pg.click('[data-a=cConnect]'); await pg.wait_for_timeout(200)
        await pg.fill('#cEmail', 'admin@lab.com'); await pg.fill('#cPw', 'Temp1234'); await pg.click('[data-a=cLogin]'); await pg.wait_for_timeout(600)
        await pg.fill('#cPw1', 'NovaSenha1'); await pg.fill('#cPw2', 'NovaSenha1'); await pg.click('[data-a=cNewPw]'); await pg.wait_for_timeout(1500)
        # outro aparelho, ainda na versão antiga, gravou receptora, protocolo e TE na AWS
        # o servidor antigo guardava receptoras e protocolos: grava direto no banco, como estava antes da 1.6
        env = {**os.environ, 'NODE_PATH': str(ROOT / 'aws' / 'node_modules')}
        print('gravado na AWS:', subprocess.run(['node', str(ROOT / 'tests' / 'semear_aws_antiga.js'), json.dumps(OLD)], env=env, capture_output=True, text=True).stdout.strip())
        print('servidor novo recusa receptora nova:', await pg.evaluate(SERV, [[{'c': 'receptoras', 'id': 'rnova', 'd': {'id': 'rnova', 'brinco': 'X'}, 'u': 1}]]), '| na AWS:', 'rnova' in json.dumps(await pg.evaluate(SERV, [None])))
        print('antes:', await pg.evaluate(SERV, [None]))
        await pg.evaluate("location.hash='nuvem'"); await pg.wait_for_timeout(300)
        for i in range(20):
            await pg.click('[data-a=cSync]'); await pg.wait_for_timeout(800)
            st = await pg.evaluate("({t:(__lab.DB().tes.find(t=>t.id==='told1')||{}),r:__lab.DB().receptoras.length,out:Object.keys(__lab.out()).length})")
            if st['t'].get('brinco') and st['out'] == 0: break
        print('no aparelho:', {'brinco': st['t'].get('brinco'), 'receptoraId' in st['t'] and 'com receptoraId' or 'sem receptoraId': True, 'receptoras': st['r'], 'a enviar': st['out']})
        print('backup:', await pg.evaluate("(b=>b&&[b.receptoras.map(r=>r.brinco),b.protocolos.map(p=>p.modelo)])(__lab.DB().meta.bkpRec)"))
        print('depois, na AWS:', sorted(await pg.evaluate(SERV, [None])), '| limpeza única feita:', await pg.evaluate("localStorage.getItem('labfiv.purgeRec')"))
        await pg.evaluate("location.hash='bkp'"); await pg.wait_for_timeout(300)
        print('botão de backup:', await pg.evaluate("!!document.querySelector('[data-a=bkpRec]')"))
        print('ERR', errs); await b.close()

asyncio.run(main())
