#!/usr/bin/env python3
"""Roda os testes automáticos do Lab FIV.

    python3 tests/run.py                 # todos os testes
    python3 tests/run.py celular fatura  # só os que têm essas palavras no nome
    python3 tests/run.py --atualizar     # aceita a saída atual como a nova esperada

Cada teste abre o app num navegador de verdade (Playwright/Chromium), faz o
que um usuário faria e imprime o que viu. A saída é comparada com
tests/esperado/<teste>.txt: qualquer diferença é uma falha. Quando uma
mudança no app é intencional (texto novo, campo novo), rode com --atualizar,
confira a diferença no Git e envie o arquivo esperado junto.

Antes dos testes, confere se index.html está montado a partir de src/.
O run.py sobe sozinho um servidor do site (porta 8765) e, para cada teste,
uma AWS simulada nova e vazia (aws/mock.js, porta 4600).
"""
import difflib
import os
import re
import socket
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
T = ROOT / 'tests'
ESP = T / 'esperado'
OUT = T / 'out'


def porta_aberta(p):
    with socket.socket() as s:
        s.settimeout(0.3)
        return s.connect_ex(('127.0.0.1', p)) == 0


def esperar_porta(p, seg=20):
    fim = time.time() + seg
    while time.time() < fim:
        if porta_aberta(p):
            return True
        time.sleep(0.2)
    return False


def normalizar(txt):
    """Troca o que muda de uma rodada para outra (horas, tempos, códigos
    sorteados) por marcadores fixos, para comparar só o que importa."""
    txt = re.sub(r'_(?=[a-z0-9]*[0-9])[a-z0-9]{12,}_', '_<ID>_', txt)
    txt = re.sub(r'\b\d{1,2}:\d{2}(:\d{2})?\b', '<HORA>', txt)
    txt = re.sub(r'\bt\+\d+s\b', 't+<N>s', txt)
    txt = re.sub(r'(k=|/pub/|/campo/|fotos/)[A-Za-z0-9_-]{8,}', r'\1<CODIGO>', txt)
    txt = re.sub(r"'[A-Za-z0-9_-]{16,}'", "'<CODIGO>'", txt)
    return txt.rstrip() + '\n'


def diretivas(arq):
    """Linhas '# mock: VAR=valor' no teste viram variáveis da AWS simulada."""
    env = {}
    for linha in arq.read_text(encoding='utf-8').splitlines()[:5]:
        m = re.match(r'#\s*mock:\s*(\w+)=(\S+)', linha)
        if m:
            env[m.group(1)] = m.group(2)
    return env


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    atualizar = '--atualizar' in sys.argv
    OUT.mkdir(exist_ok=True)
    ESP.mkdir(exist_ok=True)

    print('== montagem: index.html confere com src/?')
    if subprocess.run([sys.executable, str(ROOT / 'tools' / 'build.py'), '--check']).returncode:
        sys.exit(1)

    testes = sorted(T.glob('test_*.py'))
    if args:
        testes = [t for t in testes if any(a in t.stem for a in args)]
    if not testes:
        sys.exit('nenhum teste encontrado')

    site = subprocess.Popen([sys.executable, '-m', 'http.server', '8765', '--bind', '127.0.0.1'],
                            cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    falhas = []
    try:
        if not esperar_porta(8765):
            sys.exit('servidor do site não subiu')
        for t in testes:
            nome = t.stem
            env = dict(os.environ, **diretivas(t))
            mock = subprocess.Popen(['node', 'mock.js'], cwd=ROOT / 'aws', env=env,
                                    stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            try:
                if not esperar_porta(4600):
                    falhas.append(nome)
                    print(f'FALHOU {nome}: AWS simulada não subiu (rode npm install em aws/)')
                    continue
                t0 = time.time()
                r = subprocess.run([sys.executable, str(t)], cwd=T, capture_output=True, text=True, timeout=400)
                seg = time.time() - t0
                saida = normalizar(r.stdout)
                (OUT / f'{nome}.txt').write_text(saida, encoding='utf-8')
                arq = ESP / f'{nome}.txt'
                if atualizar and r.returncode == 0:
                    arq.write_text(saida, encoding='utf-8')
                esperado = arq.read_text(encoding='utf-8') if arq.exists() else None
                problemas = []
                if r.returncode:
                    problemas.append('o teste parou com erro:\n' + r.stderr[-2000:])
                if esperado is None:
                    problemas.append(f'sem saída esperada ({arq.relative_to(ROOT)}); rode com --atualizar')
                elif saida != esperado:
                    problemas.append('saída diferente da esperada:\n' + ''.join(
                        difflib.unified_diff(esperado.splitlines(True), saida.splitlines(True), 'esperado', 'obtido')))
                if 'ERR []' not in saida:
                    problemas.append('o app mostrou erros no navegador (linha ERR)')
                if problemas:
                    falhas.append(nome)
                    print(f'FALHOU {nome} ({seg:.0f}s)')
                    for p in problemas:
                        print('   ' + p.replace('\n', '\n   '))
                else:
                    print(f'ok     {nome} ({seg:.0f}s)')
            except subprocess.TimeoutExpired:
                falhas.append(nome)
                print(f'FALHOU {nome}: passou do tempo limite')
            finally:
                mock.terminate()
                mock.wait()
                while porta_aberta(4600):
                    time.sleep(0.2)
    finally:
        site.terminate()

    print()
    if falhas:
        print(f'{len(falhas)} de {len(testes)} testes falharam: ' + ', '.join(falhas))
        sys.exit(1)
    print(f'Todos os {len(testes)} testes passaram.')


if __name__ == '__main__':
    main()
