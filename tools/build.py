#!/usr/bin/env python3
"""Monta o index.html publicado a partir das partes em src/.

O site continua sendo um único arquivo (index.html), para abrir rápido e
funcionar sem internet. Edite sempre os arquivos em src/ e rode:

    python3 tools/build.py          # gera index.html
    python3 tools/build.py --check  # só confere se index.html está em dia com src/

No modelo src/index.html, cada linha "@@ caminho" é trocada pelo conteúdo
do arquivo src/caminho. O resto é copiado como está.

Também confere se o nome do cache em sw.js acompanha a versão do app
(APP_VER), para os aparelhos receberem a atualização.
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'src'
OUT = ROOT / 'index.html'


def build() -> str:
    lines = (SRC / 'index.html').read_text(encoding='utf-8').split('\n')
    out = []
    for line in lines:
        if line.startswith('@@ '):
            part = SRC / line[3:].strip()
            if not part.is_file():
                sys.exit(f'ERRO: parte não encontrada: {part.relative_to(ROOT)}')
            out.append(part.read_text(encoding='utf-8').removesuffix('\n'))
        else:
            out.append(line)
    return '\n'.join(out)


def check_version(html: str) -> list[str]:
    erros = []
    m = re.search(r"const APP_VER='([0-9.]+) ", html)
    sw = (ROOT / 'sw.js').read_text(encoding='utf-8')
    c = re.search(r"const C='labfiv-([0-9.]+)'", sw)
    if not m:
        erros.append('APP_VER não encontrado')
    elif not c or c.group(1) != m.group(1):
        erros.append(f"sw.js usa cache 'labfiv-{c.group(1) if c else '?'}' mas o app é {m.group(1)}: "
                     f"troque para 'labfiv-{m.group(1)}' em sw.js")
    return erros


def main():
    html = build()
    erros = check_version(html)
    if '--check' in sys.argv:
        atual = OUT.read_text(encoding='utf-8') if OUT.exists() else ''
        if atual != html:
            erros.append('index.html não corresponde a src/: rode python3 tools/build.py e envie o resultado')
    else:
        OUT.write_text(html, encoding='utf-8')
        print(f'index.html gerado ({len(html.encode())/1024:.0f} KB)')
    for e in erros:
        print('ERRO:', e)
    sys.exit(1 if erros else 0)


if __name__ == '__main__':
    main()
