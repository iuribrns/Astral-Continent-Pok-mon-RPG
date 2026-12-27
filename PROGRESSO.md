# Astral Continent · portal v3 publicado

## v3 · Diagnóstico na base c3f04a1

- Prontos na base verificada por npm test (36 cenários Chromium, além dos testes Node) • caderno por hash, fichas locais, migração, exportação e restauração com mídia, Pokédex Nacional, equipe e mochila, dois temas.
- Parciais • Lore sem índice ilustrado, seleção sem classificação dos primeiros estágios, kits sem política de entrada, painel do mestre, campanha e sincronização com fila de operações gerais. Pendências anteriores de batalha e NPCs permanecem a conferir.
- Ausentes • portal público, panorâmica, preferência sem ficha e revisão de admissões com concessão única.
- Preservar astral:journal:v1, cópias v2, dados da PokéAPI, servidor SQLite e distribuição dist/ relativa. Trabalhar na branch local portal-astral-v3, sem publicação.

## Resultado da v3

- Implementados o portal público, mapa interpretativo, Lore com marcador, guia, seleção, preferência, retomada, regras de entrada, fila e aprovação transacional. A versão estática de `3ffc965` foi publicada em `gh-pages` na revisão `b901bd5`. A [execução do Pages](https://github.com/iuribrns/Astral-Continent-Pok-mon-RPG/actions/runs/51228799448) terminou com sucesso. O teste no endereço público confirmou a paisagem da v3, a prévia de Wimpod, a espécie 1025, a Lore e o formulário, sem criar ficha.
- Reimportação e auditoria concluídas. A lista de 1.025 espécies contém 413 elegíveis com 535 formas e 612 excluídas, sem pendências. Consulte [a classificação](public/data/partners.json).
- Etapas de grupo e mestre verificadas com contas fictícias e SQLite em memória. Rodadas aceitam múltiplos participantes, equipes de NPCs, estágios, consumo de PP e registro de custos. Há geração em lote e um canal HTTP de notificação com atualização periódica de reserva.
- Passaram 18 testes de Node e 48 execuções de interface em Chromium, além dos scripts de convite, concorrência, configuração e capturas. Lint, verificação de tipos, build e auditorias concluídos. Os testes usaram perfis descartáveis.
- O [relatório da v3](docs/v3/README.md) documenta as capturas, medições, lacunas e próximos passos. Para continuar, priorize vários selvagens na mesma rodada em `src/Encounter.vue`, `src/world.js` e `src/arena.js`, com regressão de captura em `server/group.test.js`. A edição publicada usa armazenamento local. O servidor privado continua sem hospedagem remota.

---

## Histórico da v2 publicada

A revisão `c028ffc` atualiza a base `3efb6d2` de `portal-astral`. Os arquivos estáticos de `dist` foram publicados no GitHub Pages em `130e5b8` na branch `gh-pages`. A página pública foi aberta e conferida. A publicação não inclui contas, fichas reais ou banco de dados e não executou migrações de produção.

## Diagnóstico inicial

| Módulo                    | Estado na base             | Mudança nesta revisão                                                                                    |
| ------------------------- | -------------------------- | -------------------------------------------------------------------------------------------------------- |
| Interface, Lore e Pokédex | Pronto                     | Mantidos os seis destinos, URLs, temas e texto. No celular, Lore passou para o cabeçalho.                |
| Preservação               | Parcial                    | JSON v1 com fotos embutidas evoluiu para v2 com manifesto, cópia de conversão e IndexedDB.               |
| Jogador                   | Parcial                    | Criação rápida, galeria, revisão, kits, aprendizado, curvas de XP, história individual e memórias.       |
| Grupo                     | Parcial                    | Convites com prazo, limite de contas, papéis, bloqueio, fila e importação por ID.                        |
| Mesa                      | Ausente como área separada | Seis abas, destinatários, prévia, encontros, mural e recibos.                                            |
| Campanha                  | Parcial                    | Locais, mapa, relógio, NPCs, missões, pistas, hipóteses, lojas, passaporte e referências de laboratório. |

A base passou em 4 testes Node e 16 casos Chromium antes da implementação. Os arquivos de dados são gerados por `scripts/import.py`. A persistência está em `src/state.js`, `src/archive.js`, `server/schema.sql`, `server/media.js` e `server/api.js`. As operações de mesa estão em `src/world.js`, com o mesmo código para transações do servidor e cópias locais. O README explica o modo privado e o ensaio de recuperação.

## Resultados observados

Foram aprovados 12 testes Node e 36 execuções em Chromium. O conjunto do navegador foi executado em dois lotes, com 28 casos em `npm test` e 8 casos adicionais em `npx playwright test -g 'Duplicar NPC|dois Wimpod'`. As quatro larguras foram 360, 390, 768 e 1440 px. O roteiro privado adicional foi executado com `node scripts/check-private.mjs`. Os números indicam cenários executados. Não foi medida cobertura percentual de linhas.

| Cenário                       | Resultado                      | Evidência e alcance                                                                                                                                                                               |
| ----------------------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Criação e contadores          | Aprovado                       | Yuri, segundo personagem e Pecharunt em portal.spec.js. Isolamento entre contas em api.test.js e roteiro privado.                                                                                 |
| Dois Wimpod e evolução        | Aprovado                       | Um registro de espécie, dois IDs, evolução mantendo ID. Arte, restauração individual e personalidades em journey.spec.js.                                                                         |
| Sétimo integrante e ordenação | Aprovado                       | PC e botões sem arrastar em quatro larguras.                                                                                                                                                      |
| Poção e repetição             | Aprovado                       | Uso e bloqueio com HP cheio no navegador. Reenvio de uma gravação com mesma chave na API.                                                                                                         |
| Busca e imagens reais         | Aprovado                       | A grade inicial contém 30 cartões. Busca por número, pontuação e forma regional. Arquivos reais conferidos pelo importador.                                                                       |
| Versões e poderes             | Aprovado                       | Troca da versão, Mega, Movimento Z, Dynamax, Gigantamax, Tera, reversões e bloqueios em portal.spec.js e powers.spec.js.                                                                          |
| Acesso e sigilo               | Aprovado                       | Tentativas com outro dono, bloqueio, perfis opcionais, arquivos, galeria privada, notas, aprovação e cópia administrativa em testes de servidor.                                                  |
| Sessões, troca e recuperação  | Aprovado                       | Nova sessão, proposta cancelada, reimportação do catálogo, backup v1 e restauração v2 em perfil de teste.                                                                                         |
| Migração                      | Aprovado nos casos exercitados | Importação repetida, conflitos, referência quebrada e validação antes da gravação. Nenhum arquivo de usuário foi usado.                                                                           |
| Imagens                       | Aprovado nos casos exercitados | Upload, evento de colagem, HTTPS com origem de teste controlada, assinatura inválida, persistência e restauração. Falhas de CORS de origens externas específicas não foram testadas.              |
| Vínculo, inspiração e kit     | Aprovado                       | Mudança de 49 para 50, memória, texto existente preservado, kit sem repetição, golpes de nível de Bulbasaur e lacuna de Wimpod em Scarlet e Violet.                                               |
| Contas em mesas distintas     | Aprovado                       | Três contas em contextos independentes do navegador. Outro banco em memória rejeitou a sessão da primeira mesa.                                                                                   |
| Revelação                     | Aprovado                       | Destinatário único e prévia de silhueta sem nome ou ID de espécie no estado projetado. O desenho oculto é um marcador genérico.                                                                   |
| Concorrência                  | Aprovado                       | Duas requisições HTTP concorrentes para cada operação de entrega, captura e compra da última unidade. Houve só um efeito e os saldos conferiram. Aprovação repetida bloqueada em SQLite.          |
| NPC, relógio e passaporte     | Aprovado                       | IDs de equipe distintos, tempo compartilhado, rumor sem coordenadas ou título, limite de 14 insígnias e repetição recusada.                                                                       |
| Caminhos e exibição           | Aprovado nos casos exercitados | Raiz e simulação local do subdiretório do Pages. Oito rotas nas quatro larguras sem exceder a largura disponível, tema escuro, recarga de detalhe e geração de PDF. Axe verificou a tela inicial. |
| Catálogo e ferramentas        | Aprovado                       | Importação, auditoria, lint, vue-tsc e build. O projeto combina JS e TS. A checagem de tipos respeita o escopo do tsconfig existente.                                                             |

A auditoria contou 1.025 espécies, 1.579 formas, 938 golpes, 665.810 registros de aprendizado, 2.223 itens e 375 habilidades. Foram verificadas 1.025 artes padrão e 1.025 Shiny padrão. As fontes não forneceram arte própria verificada para 468 variantes nem aprendizado próprio para 34 variedades. O repositório guarda os dados. A exibição das imagens de referência depende de rede. O importador usou as revisões locais fixadas das fontes. O navegador automatizado isolou a rede externa nos testes repetíveis. A execução pelo subdiretório também carregou imagens reais. Nenhum teste exigiu credenciais de produção.

## Limites registrados na v2 antes desta revisão

- A sala é manual. Há um selvagem por registro, ajustes de um parceiro por rodada, HP, PP, condição, ordem em texto e efeito temporário. Faltam grupos de selvagens em lote, combatentes de NPC vinculados diretamente à rodada, estágios estruturados por combatente, sincronização de todas as transformações na sala e resumo automático dos custos ao encerrar.
- A atualização privada é periódica a cada cinco segundos. Uma edição focada pode adiar a atualização. Não há canal em tempo real nem fila durável para todas as operações do mestre sem rede. O editor e as gravações pendentes de ficha têm recuperação de rascunho. Uma conexão sempre ativa e várias sessões editando exatamente o mesmo campo não foram testadas sob carga.
- A fila cobre mudanças de ficha e importações configuráveis. Trocas, visibilidade de cartões e consulta da Nacional têm regras binárias. A Nacional usa dados públicos e sua restrição é visual. A autorização dos dados privados é feita no servidor. O limite por envio de imagem é fixo. Não foi simulado esgotamento físico de disco ou quota do navegador.
- Tabelas, estoque e objetivos são editáveis. A loja representa uma oferta por registro. Ligações entre NPC, local e missão, critérios de ginásio e pré-requisitos narrativos ainda dependem da condução do mestre. Missões automatizam moedas na conclusão. Outros prêmios são entregues no painel. O laboratório publica referências separadas, sem integrar novas espécies em todas as regras do catálogo.
- Efeitos e descrições da fonte continuam em inglês quando não existe tradução. A descrição curta em português usa dados da espécie. Sugestões de interpretação são genéricas para a maioria dos golpes. Condições de evolução complexas dependem de conferência. A tela de poderes preserva as regras existentes.
- Não executados nesta revisão por falta de ambiente ou cenário correspondente — dispositivos físicos, Safari e Firefox, rede móvel instável, leitor de tela real, Lighthouse pós-alterações e recuperação de um banco real. A geração do PDF não substitui revisão visual de todas as páginas impressas.
- Próxima ação técnica sugerida — modelar múltiplos combatentes e efeitos por turno em `src/world.js`, integrar a equipe do NPC em `src/Encounter.vue` e acrescentar testes de reversão e conflito em `server/group.test.js`. Para uso remoto ainda é preciso configurar hospedagem Node com HTTPS, disco persistente e backups.

## v4 · diagnóstico antes da implementação

Base 0a22ff5 de portal-astral, sem alterações pendentes. Branch local expedicoes-astral-v4. A distribuição Vite relativa fica em dist. O portal usa rotas hash, astral:journal:v1, IndexedDB astral-media, backup v2 e SQLite opcional. Dados importados da PokéAPI e Showdown.

- Pronto na base · portal, Lore, parceiros, aprovação, identidade de cada exemplar, equipe e PC, Mochila, migração e recuperação. Passaram os testes de servidor e três cenários de jornada em Chromium incluindo backup com fotos.
- Parcial · catálogo de itens e habilidades integrado à Nacional, campo Shiny por exemplar, locais, sala manual, captura, recompensas e projeção por jogador.
- Ausente · Dex de Brilhantes histórica, rotas das Dex especiais, Bolsa unificada, escalações independentes, tabelas congeladas, 1d30 crítico e rastros.
- Plano · preservar os IDs de team e as caixas em box, acrescentar índices e vínculos por ID, testar a mesa fictícia e conferir o build sem publicar.

## v4 · entrega local

- Preservados portal, Lore, parceiros elegíveis, rotas antigas, backup e exemplares por ID. O cadastro inicial segue a regra anterior. As mudanças pequenas e aditivas do SQLite estão em server/schema.sql. Nada foi executado em produção.
- Implementados os três índices de Dex, a Bolsa e o construtor, os cinco modelos de área, ajuste de faixas, 1d30 físico e digital, rastros, prévia e correções do mestre, bloqueio de equipes, captura e histórico. O mural vincula locais, NPCs e missões por visibilidade e oculta objetivos privados.
- Testes com personagens fictícios, cobertura e comandos estão no [relatório da v4](docs/v4/README.md). As verificações locais incluem 26 casos Node, 56 casos de navegador, simulação HTTP privada, auditorias de catálogo e imagens e execução sob o caminho do Pages. A v3 segue publicada.
- Próximas tarefas técnicas para ampliar o escopo legado são agrupar vários selvagens em uma rodada com captura por ID e integrar as criações do laboratório às regras de ficha. O serviço compartilhado remoto ainda depende de hospedagem persistente e HTTPS.

## v4 · publicação autorizada

A branch portal-astral recebeu o código 711e7e0. A branch gh-pages recebeu a compilação estática ee0256b, com armazenamento no navegador. O servidor privado e os dados dos jogadores ficaram fora da publicação.

A verificação em Chromium com largura de 390 px confirmou o HTML publicado e o portal. Foram testadas as buscas por Poção, Prankster, Wimpod e Pecharunt, a Lore, a preparação de expedição e o aviso de ficha necessária na Bolsa. O teste não gravou ficha no site.
