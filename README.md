# Lab FIV · Singamia Reprodução Animal

Aplicativo de gestão do laboratório de FIV bovina: serviços (OPU), aspiração,
cultivo, embriões, transferências, diagnósticos, estoques, faturamento e
relatórios. Funciona sem internet e sincroniza com a AWS do laboratório.

**Endereço:** https://singamia.github.io/labfiv/

## Como o projeto está organizado

| Pasta / arquivo | O que é |
|---|---|
| `index.html` | O app publicado. **É gerado: não edite à mão** (veja abaixo). |
| `src/` | O código do app dividido em partes. É aqui que se edita. |
| `src/index.html` | Esqueleto da página. Cada linha `@@ caminho` puxa uma parte. |
| `src/css/app.css` | Aparência (cores, tamanhos, layout). |
| `src/js/00-base.js` … `90-eventos-inicio.js` | Lógica, numerada na ordem em que é montada. |
| `src/vendor/qrcode.js` | Biblioteca de QR code (licença MIT). |
| `sw.js` | Guarda o app no aparelho para abrir sem internet. |
| `campo.html` | Página do técnico de campo (envio das fotos das fichas). |
| `painel.html` | Painel público que o cliente abre pelo link/QR code. |
| `aws/` | Servidor: funções Lambda (`handler.js`, `fotos.js`), modelo do CloudFormation (`labfiv-aws.yaml`) e a AWS simulada dos testes (`mock.js`). |
| `tools/` | `build.py` monta o `index.html`; `aws_template.py` põe o código do servidor no modelo da AWS. |
| `tests/` | Testes automáticos (veja abaixo) e dados **fictícios** usados por eles (as imagens são criadas na hora). |
| `CHANGELOG.md` | O que mudou em cada versão. |

O app continua sendo um único arquivo no ar (abre rápido e funciona offline);
a divisão em partes é só para quem mantém o código.

Este repositório é **público** (exigência do GitHub Pages gratuito). Nunca
coloque aqui dados de clientes, senhas ou chaves. Os testes usam só dados
inventados (`tests/dados/`).

## Como fazer uma mudança

1. Edite os arquivos em `src/`.
2. Monte o app: `python3 tools/build.py`
3. Rode os testes: `python3 tests/run.py`
4. Se mudou algo que aparece para o usuário, suba a versão:
   - `APP_VER` em `src/js/02-nuvem.js` (ex.: `'1.5 · 20/12/2026'`);
   - o nome do cache em `sw.js` (ex.: `labfiv-1.5`). Sem isso os aparelhos
     não recebem a atualização. O `build.py` avisa se os dois não baterem.
5. Anote a mudança no `CHANGELOG.md`.
6. Envie ao GitHub (commit). Em 1–2 minutos o site atualiza e os testes rodam
   sozinhos na aba **Actions**. Cada aparelho recebe a versão nova na próxima
   vez que abrir o app com internet.

## Testes automáticos

Cada teste abre o app num navegador de verdade, faz o que um usuário faria
(lançar serviço, cultivo, TE, faturar, entrar sem internet, sincronizar entre
dois aparelhos, link do técnico, AWS sobrecarregada…) e compara o resultado
com o esperado em `tests/esperado/`. O relógio do navegador fica fixo em
05/12/2026 para os resultados não mudarem com a data.

Rodam sozinhos no GitHub a cada envio. Para rodar no computador:

```bash
npm install --prefix aws                  # uma vez (precisa do Node.js)
pip install playwright==1.63.0 pillow     # uma vez (precisa do Python 3.10+)
python3 -m playwright install chromium    # uma vez
python3 tests/run.py                      # todos
python3 tests/run.py fatura celular       # só alguns
```

Se uma mudança no app for **intencional** e alterar o que o teste vê (um texto
novo, um campo a mais), rode `python3 tests/run.py --atualizar`, confira a
diferença nos arquivos de `tests/esperado/` e envie junto.

## Servidor (AWS)

Pilha `labfiv` no CloudFormation, região São Paulo (sa-east-1): login
(Cognito), API (API Gateway + Lambda), banco (DynamoDB, 12 leituras/12
gravações por segundo, dentro do nível gratuito) e fotos (S3).

Para mudar o servidor: edite `aws/handler.js` ou `aws/fotos.js`, rode os
testes, gere o modelo com `python3 tools/aws_template.py` (instruções no
próprio arquivo) e aplique `aws/labfiv-aws.yaml` no console do CloudFormation
(**Atualizar pilha → Substituir modelo existente**).
