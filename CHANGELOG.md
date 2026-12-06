# Histórico de versões

A versão aparece em **Sincronização** e no rodapé do menu do app.

## 1.4 · 05/12/2026
- Dados do aparelho passam do armazenamento simples do navegador (limite de
  ~5 MB) para o banco do navegador (IndexedDB, centenas de MB). A migração é
  automática na primeira abertura, inclusive dos lançamentos ainda não enviados.
- O app pede ao navegador para não apagar os dados quando o aparelho fica sem espaço.
- Sincronização → "Este aparelho" mostra quanto espaço os dados ocupam e onde estão.
- Código dividido em partes (`src/`), com montagem verificada e testes
  automáticos no GitHub.

## 1.3.4 · 05/12/2026
- Envio para a AWS em lotes de 50; quando o banco está ocupado, o app mostra
  "Enviando aos poucos…" e tenta de novo sozinho em vez de dar erro.
- Servidor: espera e tenta de novo quando o DynamoDB limita a velocidade;
  capacidade da tabela e do índice ajustada para 12/12 (nível gratuito).

## 1.3.3
- Importação dos serviços da NetBovino: registros reconhecidos pelo código,
  receptoras pelo brinco + cliente; campos já preenchidos não são sobrescritos.
- Serviços importados marcados como "Faturado na NetBovino".
- TEs sem receptora aparecem como "s/ nº".

## 1.3.2
- Novo endereço: singamia.github.io/labfiv. O endereço antigo leva ao novo
  depois de enviar o que estiver pendente; links de campo e painéis antigos
  continuam funcionando.

## 1.3.1
- Link do técnico de campo: excluir foto enviada e tentar de novo quando a
  internet falha no envio.

## Antes de 1.3.1
Desenvolvimento inicial (novembro e dezembro de 2026): serviços, cultivo,
embriões, TE, diagnósticos, estoques, faturamento em PDF, painel público,
sincronização com a AWS e login com uso sem internet.
