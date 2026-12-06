"""Constantes e caminhos usados por todos os testes (rodados por tests/run.py)."""
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent   # raiz do repositório (o site)
T = ROOT / 'tests'
DADOS = T / 'dados'                             # dados fictícios usados nos testes
OUT = T / 'out'                                 # prints e PDFs gerados (fora do Git)
OUT.mkdir(exist_ok=True)

U = 'http://localhost:8765/index.html'          # app servido por run.py
API = 'http://localhost:4600'                   # AWS simulada (aws/mock.js)
MOCK = {"api": API, "region": "sa-east-1", "pool": "x", "client": "c1", "idp": API + "/cognito/"}
FX = DADOS / 'fixture.json'                     # laboratório fictício completo
CADASTROS = DADOS / 'cadastros-exemplo.json'    # arquivo de importação fictício


# Relógio fixo: todo navegador aberto pelos testes acha que é 05/12/2026 10:00
# em Brasília (o tempo anda normalmente a partir daí). Assim os resultados
# não mudam conforme o dia ou o fuso de quem roda os testes.
import datetime as _dt
from playwright.async_api import Browser as _Browser

AGORA = _dt.datetime(2026, 12, 5, 10, 0, 0, tzinfo=_dt.timezone(_dt.timedelta(hours=-3)))
_new_context = _Browser.new_context


async def _contexto_com_relogio(self, *a, **k):
    k.setdefault('timezone_id', 'America/Sao_Paulo')
    k.setdefault('locale', 'pt-BR')
    c = await _new_context(self, *a, **k)
    await c.clock.install(time=AGORA)
    return c


_Browser.new_context = _contexto_com_relogio


def out(nome):
    """Caminho para salvar um print ou arquivo gerado pelo teste."""
    return str(OUT / nome)


def _imagens_de_teste():
    """Cria as imagens fictícias usadas nos testes (logotipo e fotos de ficha)."""
    from PIL import Image, ImageDraw
    logo = DADOS_GERADOS / 'logo.png'
    if not logo.exists():
        im = Image.new('RGBA', (400, 160), (255, 255, 255, 0))
        d = ImageDraw.Draw(im)
        d.ellipse((10, 10, 150, 150), fill=(20, 110, 90, 255))
        d.rectangle((170, 60, 390, 100), fill=(40, 40, 40, 255))
        im.save(logo)
    ficha = DADOS_GERADOS / 'ficha.jpg'
    if not ficha.exists():
        im = Image.new('RGB', (1600, 1200), 'white')
        d = ImageDraw.Draw(im)
        for y in range(80, 1150, 60):
            d.line((60, y, 1540, y), fill=(160, 160, 160), width=2)
        for x in range(60, 1541, 296):
            d.line((x, 80, x, 1140), fill=(160, 160, 160), width=2)
        d.rectangle((60, 20, 700, 60), fill=(30, 30, 120))
        im.save(ficha, quality=60)
        im.resize((900, 675)).convert('P', palette=Image.ADAPTIVE, colors=8).save(DADOS_GERADOS / 'ficha2.png')


DADOS_GERADOS = OUT / 'imagens'
DADOS_GERADOS.mkdir(exist_ok=True)
_imagens_de_teste()


SEED = ("if(!localStorage.getItem('labfiv.seeded')){localStorage.setItem('labfiv.seeded','1');"
        "localStorage.setItem('labfiv.v2'," + __import__('json').dumps(FX.read_text(encoding='utf-8')) + ")}")
