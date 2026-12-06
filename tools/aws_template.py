#!/usr/bin/env python3
"""Coloca o código do servidor dentro do modelo do CloudFormation.

O CloudFormation recebe o código das duas funções Lambda escrito dentro do
próprio aws/labfiv-aws.yaml (campo ZipFile, limite de 4096 caracteres). Os
arquivos que se editam são:

    aws/handler.js    sincronização (função FuncaoSync)
    aws/fotos.js      fichas de campo e fotos (função FuncaoFotos)

Depois de mudar aws/fotos.js, gere a versão compacta que vai para a AWS:

    cd aws && npx terser fotos.js -c -m --toplevel -o fotos.min.js

e então rode:

    python3 tools/aws_template.py          # atualiza aws/labfiv-aws.yaml
    python3 tools/aws_template.py --check  # só confere se está em dia

O código copiado tira as linhas que só servem para a AWS simulada dos testes
(DDB_ENDPOINT / S3_ENDPOINT). Na AWS de verdade aplique o yaml pelo console
do CloudFormation (Atualizar pilha > Substituir modelo).
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
AWS = ROOT / 'aws'
YAML = AWS / 'labfiv-aws.yaml'
LIMITE = 4096


def codigo_sync():
    s = (AWS / 'handler.js').read_text(encoding='utf-8').strip()
    s = s.replace('process.env.DDB_ENDPOINT?{endpoint:process.env.DDB_ENDPOINT}:{}', '{}')
    return s


def codigo_fotos():
    s = (AWS / 'fotos.min.js').read_text(encoding='utf-8').strip()
    s = s.replace('process.env.DDB_ENDPOINT?{endpoint:process.env.DDB_ENDPOINT}:{}', '{}')
    s = s.replace('process.env.S3_ENDPOINT?{endpoint:process.env.S3_ENDPOINT,forcePathStyle:true}:{}', '{}')
    return s


def trocar_bloco(linhas, recurso, codigo):
    ini = linhas.index(f'  {recurso}:')
    z = next(i for i in range(ini, len(linhas)) if linhas[i].strip() == 'ZipFile: |')
    ind = len(linhas[z]) - len(linhas[z].lstrip()) + 2
    fim = z + 1
    while fim < len(linhas) and (linhas[fim].strip() == '' or len(linhas[fim]) - len(linhas[fim].lstrip()) >= ind):
        fim += 1
    while fim > z + 1 and linhas[fim - 1].strip() == '':  # mantém a linha em branco antes do próximo recurso
        fim -= 1
    novo = [(' ' * ind + l) if l else '' for l in codigo.split('\n')]
    return linhas[:z + 1] + novo + linhas[fim:]


def main():
    erros = []
    linhas = YAML.read_text(encoding='utf-8').split('\n')
    for recurso, codigo in (('FuncaoSync', codigo_sync()), ('FuncaoFotos', codigo_fotos())):
        if 'ENDPOINT' in codigo:
            erros.append(f'{recurso}: sobrou referência à AWS simulada (ENDPOINT) no código')
        if len(codigo) > LIMITE:
            erros.append(f'{recurso}: código com {len(codigo)} caracteres, o CloudFormation aceita até {LIMITE}')
        linhas = trocar_bloco(linhas, recurso, codigo)
    novo = '\n'.join(linhas)
    if '--check' in sys.argv:
        if novo != YAML.read_text(encoding='utf-8'):
            erros.append('aws/labfiv-aws.yaml não corresponde a aws/handler.js e aws/fotos.min.js: '
                         'rode python3 tools/aws_template.py')
    elif not erros:
        YAML.write_text(novo, encoding='utf-8')
        print('aws/labfiv-aws.yaml atualizado')
    for e in erros:
        print('ERRO:', e)
    sys.exit(1 if erros else 0)


if __name__ == '__main__':
    main()
