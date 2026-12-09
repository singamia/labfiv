# Histórico de versões

A versão aparece em **Sincronização** e no rodapé do menu do app.

## 1.6 · 08/12/2026
- Sem cadastro e sem controle de receptoras. Na TE, só se digita o brinco da
  receptora (cada brinco vira uma transferência); ele fica guardado na própria TE
  e pode ser corrigido em "Dados das receptoras". Saíram o cadastro de receptoras,
  a lista "marque receptoras já cadastradas", a situação da receptora (livre,
  servida, em protocolo) e a tela de Protocolos de sincronização.
- O diagnóstico de gestação (P30, P60, sexagem), o parto e os dados da TE (classe,
  tipo, grau, ovário/CL, observação) continuam, ligados à TE.
- Ao abrir a 1.6, cada TE antiga recebe o brinco da receptora; os cadastros de
  receptoras e os protocolos são apagados no aparelho e na AWS. Antes, uma cópia
  fica guardada no aparelho: Backup e configurações → "Receptoras removidas
  (backup)" baixa o arquivo. Dados antigos que chegarem de outro aparelho são
  convertidos da mesma forma.
- AWS (servidor v3, aws/labfiv-aws.yaml): receptoras e protocolos não ficam mais
  guardados de jeito nenhum; o que chegar deles é apagado de vez, sem deixar marca
  de exclusão. Se a pilha for atualizada depois que os aparelhos já abriram a 1.6,
  cada aparelho reenvia uma vez a exclusão para limpar as marcas que tinham ficado.
  Aplicar pelo console do CloudFormation (Atualizar pilha → Substituir modelo).
- TE a fresco: o próprio formulário mostra cada brinco digitado com as classes
  disponíveis (ex.: BE, BN, BX) para escolher qual embrião vai para qual. Uma
  classe esgotada fica desabilitada nas outras receptoras; sem escolher, o app não
  salva. Com uma classe só, ela já vem marcada. Embriões ainda sem classificação
  aparecem como "Sem classif.".
- Aba Embriões: em doadora com embriões classificados, "Não env." aparece como
  caixa igual às outras; ao tocar, abre a classificação para marcar "Não enviar"
  em cada embrião (antes aparecia só um número sublinhado).

## 1.5.1 · 07/12/2026
- D8 passa a ser só os embriões **novos** do D8: o total é D7 + D8. Ex.: 3 no D7
  e mais 2 no D8 = 5 embriões. A classificação do D8 mostra só os embriões novos;
  a do D7 continua no D7 (no diálogo dá para trocar entre D7 e D8).
- D7 + D8 maior que os cultivados é recusado; sai a regra "D8 menor que D7".
- Serviços lançados na 1.5, em que o D8 era o total, são convertidos sozinhos uma
  vez (D8 = total − D7), sem perder a classificação; isso vale também para dados
  vindos de aparelhos que ainda estejam na 1.5.

## 1.5 · 07/12/2026
- Cultivo: sai a coluna D6; entram Embriões D7 e Embriões D8 (e a data do D8 no
  topo da tabela e nas Etapas PIV).
- Ao informar os embriões do D7 ou do D8, abre a classificação de cada embrião
  (BE, BN, BX, BL, BI, MO ou Não enviar). No D8 a classe do D7 fica travada, mas
  dá para marcar "Não enviar"; embriões que aparecem só no D8, ou quando não
  houve avaliação no D7, são classificados no D8. D8 menor que D7 é recusado.
- O total de embriões (D8; sem D8, o D7) é o que vale para destinos, cobrança e
  relatórios. Os "Não enviar" da classificação preenchem a coluna Não env. da
  aba Embriões, que mostra também o resumo da classificação.
- Destinos com classe: ao congelar, informa-se quantos embriões de cada classe
  (cada classe vira um lote no estoque, com a classe na lista); na TE a fresco,
  escolhe-se a classe do embrião de cada receptora (se só sobra uma classe, ela é
  aplicada sozinha); TE do estoque herda a classe do lote. TEs vindas da ficha
  de campo ficam como "definir" até escolher a classe na aba Transferências.
  A coluna Classe aparece nas transferências, no detalhe da receptora e no CSV.
  Reclassificar não pode deixar menos embriões de uma classe do que já foi usado.
- Relação de transferência em PDF (botão na aba Transferências do serviço), no
  modelo da NetBovino: dados da OPU e da TE, previsões de DG, sexagem e parto,
  uma linha por receptora com a classe do embrião, colunas para anotar no campo
  (OVA, P30, P60, SX, OBS; P30/P60/SX já saem preenchidos quando lançados) e
  o resumo de prenhez e sexagem.
- Nova aba **Relatórios** no serviço, com os 21 relatórios da aba Listagem da
  NetBovino, em PDF e, quando é tabela, também em planilha (CSV para Excel):
  aspiração, clivagem (com e sem grau de oócitos), previsão (com e sem produção),
  produção, extrato OPU, geral, envase à distância, ficha de raqueamento,
  congelamento DT e VT (com grade de palhetas), relação de transferência (com
  numeração e coluna lacrador), listas por receptora com parto e com
  observação, doadoras para comunicação, receptoras sexadas (por doadora e por
  receptora), receptoras prenhas, diagnóstico e sexagem.
- Campos novos para os relatórios saírem completos:
  - Cultivo: coluna **Previsão** (embriões previstos por doadora). Serviços
    antigos mostram o número do D6 como previsão até ser alterado.
  - Editar serviço: **Nº manipulação** e **Nº sequência do serviço** (MANIP. e
    PROC. dos relatórios).
  - Etapas PIV: **técnico e auxiliar do envase** e **horário de entrega**.
  - Acasalamento: **Envase à distância** (nº e cor do tubo, estruturas enviadas)
    e **Comunicação à associação** (CDC-FIV e motivo de não comunicação).
  - Transferências → **Dados das receptoras** (antes "Classe dos embriões"):
    para cada receptora, classe, tipo (D7/D8), grau (I, II, III), ovário (E/D)
    com CL (1, 2, 3) e observação. Também pelo botão "Editar dados" no detalhe
    da TE.
- Relatórios usam esses campos: OVA (ex.: E3), TIPO e GRAU no Geral, tubo e
  estruturas no Envase, técnico/auxiliar no envase, congelamento e raqueamento,
  CDC-FIV na comunicação. Novas opções: "Situação" em Doadoras para comunicação
  (todas, em aberto, comunicadas) e "Dia do embrião" na Relação de
  transferência (D7 e D8, só D7, só D8).
- Saem dos relatórios os campos que o laboratório não usa: coluna SE da
  relação de transferência e, na ficha de raqueamento, projeto, etiqueta do
  lacrador e responsável/data do raqueamento (a ficha passa a mostrar o cliente).
- Etapas PIV: as listas de técnico por etapa e do envase mostram os técnicos de
  laboratório e os embriologistas cadastrados, em ordem alfabética (antes só
  apareciam técnicos de laboratório). Quem já estava escolhido continua na lista.
- Serviços já lançados continuam valendo: o número antigo de Embriões D7 vira o
  D7, e os não enviados digitados à mão são mantidos ao classificar.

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
