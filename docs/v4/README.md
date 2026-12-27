# Expedições de Astral · relatório local da v4

Base `0a22ff5`. A edição estática da v4 foi publicada no GitHub Pages a partir de `711e7e0`, com distribuição em `ee0256b`. As imagens desta pasta mostram uma mesa fictícia. O [README](../../README.md) reúne instalação, convites e o roteiro da primeira sessão.

| Tela       | Computador · 1440 px              | Celular · 390 px                  |
| ---------- | --------------------------------- | --------------------------------- |
| Bolsa      | [Tema claro](bolsa-1440.png)      | [Tema escuro](bolsa-390.png)      |
| Construtor | [Tema claro](formacao-1440.png)   | [Tema escuro](formacao-390.png)   |
| Brilhantes | [Tema claro](brilhantes-1440.png) | [Tema escuro](brilhantes-390.png) |

## Dados e migração

A edição local conserva a chave `astral:journal:v1`, o IndexedDB `astral-media`, os backups v1 e v2 e as rotas anteriores. A Bolsa lê o vetor `team` inteiro. Um `box` preenchido indica reserva. A equipe de um encontro referencia exclusivamente IDs de exemplares. Alterar uma escalação mantém os valores reais de HP, PP e condições. Um ID ausente em um modelo exige substituição. O comando de equipe principal modifica a ordem e as caixas da equipe habitual.

O índice `dex[id].brilliant` registra vistos, formas vistas e capturadas e datas. A migração de leitura recupera os brilhantes presentes na Bolsa. Uma cópia antiga que já perdeu um brilhante por troca e não registrou a variante não permite reconstruir essa descoberta. Quando não há data anterior, usa-se a data de registro. Uma captura comum não incrementa esse índice. A cópia compartilhável omite os modelos privados, a última formação e a preparação do mestre.

Para migrar uma cópia privada do banco, faça primeiro um backup consistente do SQLite. Com a aplicação parada, aponte `DB_FILE` para a cópia, inicie com `npm run private` e confira as fichas. A inicialização executa [schema.sql](../../server/schema.sql) de forma idempotente. O índice composto por proprietário e exemplar permite à nova tabela `formation_slots` verificar a posse por chave estrangeira no fim da transação. A posição por personagem e encontro e o ID ativo são únicos. O arquivo da campanha mantém a formação após encerrar e libera a vaga. Para reverter, pare a aplicação e reabra o backup anterior com a versão correspondente. O export administrativo não substitui o backup SQLite de contas e dados privados.

## Regras e privacidade

- O mestre configura níveis, clima, horário, progressão, chance de brilho, faixas, formas, pesos e pistas por subárea. Os cinco exemplos são editáveis. O exemplo começa com 0,0244% de brilho. A mesa pode usar zero. Os limites padrão são 15, 23, 27 e 29. O crítico fica reservado ao 30 natural.
- A tentativa congela os candidatos válidos e a versão da campanha. Se houver pseudolendários, o 30 divide a escolha em duas metades. A probabilidade de algum pseudo é 1/60 por tentativa. A pista só modifica pesos dentro da faixa. As três marcas pertencem ao conjunto ordenado de participantes, local e subárea. O mestre registra a decisão combinada com o grupo.
- A rolagem digital privada usa uma fonte aleatória do servidor com amostragem por rejeição. A geração de brilho é independente. A prévia guarda o resultado e possíveis correções com motivo, autor e histórico. Ajustar os detalhes não troca a espécie sorteada. O modo narrativo continua disponível. A captura, o custo da bola, o encerramento e os índices pessoais são gravados juntos.
- O serviço deriva a conta da sessão. O jogador só recebe sua própria escalação e a parte revelada do encontro. Locais, NPCs e missões podem ser vinculados. O mural só envia a relação se os dois títulos estiverem visíveis a esse personagem. Objetivos marcados como exclusivos do mestre não são enviados. No modo local, qualquer pessoa com o mesmo perfil do navegador pode abrir a visão do mestre.

## Catálogo verificado

O [relatório do importador](../../public/data/report.json) e sua [versão Markdown](../../public/data/report.md) distinguem espécies, variedades e formas. O [índice de parceiros](../../public/data/partners.json) mantém 413 elegíveis e 612 excluídos. O catálogo inclui 1.025 espécies, 1.351 variedades, 1.579 formas, 938 golpes, 665.810 vínculos de aprendizado, 2.223 itens e 375 habilidades. Foram conferidas as referências de 32 grupos de versões. O filtro de itens usa os grupos com descrição, preço ou máquina documentados.

O teste com Pillow verificou arquivos reais no checkout local da revisão fixada de sprites. As 1.025 artes normais e as 1.025 brilhantes padrão estão disponíveis, além de 321 normais e 319 brilhantes adicionais. Os 2.223 ícones passaram. Persistem 468 combinações de forma e variante sem arte verificada, 34 variedades sem aprendizado próprio e cinco formas sem habilidade registrada. A tela indica lacunas. Faltas de dados não foram preenchidas com imagens recoloridas ou golpes arbitrários.

Os 315 resumos em português de `src/effects.js` são adaptações de referência das habilidades do catálogo PokéAPI fixado no importador. A auditoria confere se todas as habilidades com vínculo a alguma forma têm resumo. Os outros 60 registros de jogos derivados estão sem efeito na fonte. Nomes alternativos em português cobrem parte dos itens. O detalhe conserva o texto disponível em inglês e mudanças por versão quando fornecidas. O resumo atual não é uma simulação histórica de cada geração.

## Verificação reproduzível

Use Node 24, as dependências do lockfile e Chromium. Os dois comandos de auditoria visual usam o checkout local de sprites e Pillow descritos no README. Não foram usadas contas reais, fichas da mesa nem credenciais de produção.

```sh
npm ci
npm run lint
npm run typecheck
npm run format:check
npm run audit:catalog
npm run audit:partners
npm run audit:field
python3 scripts/audit-art.py ../work/images
node --test --experimental-test-coverage --test-coverage-include='src/**' --test-coverage-include='server/api.js' server/*.test.js
npm run build
npx playwright test
npm run test:private
node scripts/demo-expedition.mjs
```

Para testar o mesmo prefixo do GitHub Pages em Linux, execute na raiz do repositório. O servidor local permanece aberto até Ctrl+C.

```sh
mkdir -p ../work/pages-v4
ln -sfn "$(pwd)/dist" ../work/pages-v4/Astral-Continent-Pok-mon-RPG
python3 -m http.server 4275 --bind 127.0.0.1 --directory ../work/pages-v4
```

Em outro terminal, execute `SPRITES=../work/images node scripts/field-check.mjs`. O teste abre as cinco telas novas no caminho do Pages, mede a largura, valida o carregamento de imagens visíveis, gera PDF da ficha em memória, verifica regras WCAG A e AA com axe e salva as capturas.

## Resultados

| Verificação                          | Resultado                                                                                                                                                                                                                                                                       |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tipos, lint, compilação e auditorias | Aprovados                                                                                                                                                                                                                                                                       |
| Servidor e regras                    | 26 testes aprovados. Cobertura de linhas de 91,88%, ramos de 91,92% e funções de 90,40% nos módulos carregados pelo comando Node acima. Em expedition.js foram 98,54% das linhas. A medição não cobre os componentes Vue.                                                       |
| Chromium                             | 56 testes aprovados em 360, 390, 768 e 1440 px. Preservação de imagens e backups, portal, filtros, papéis, evolução, PC, poderes, Dex e expedição.                                                                                                                              |
| 1d30                                 | Aprovadas as 30 faces, extremos inválidos, 29 com bônus, as duas saídas do 30, clima, exclusões, tabela incompleta e a distribuição de pesos 2 para 1. As saídas do crítico foram verificadas com sorteio controlado em teste unitário.                                         |
| Campanha privada local               | Aprovado com SQLite em memória, três contas de teste e duas sessões do mestre. Houve uma única captura, um único consumo de rastros e um resultado persistente entre recarregamentos. Testados também concorrência de aprovação e compra, restrições de acesso e mídia privada. |
| Caminho do Pages                     | Testado localmente. Dez análises automatizadas das telas novas em dois tamanhos e temas sem violações detectadas após correção do rótulo de notificações.                                                                                                                       |

## Limites e continuidade

O modo online remoto precisa de hospedagem Node com HTTPS, volume persistente e backups. A validação de isolamento ocorre no serviço privado, com uma campanha por banco. O Pages não hospeda o serviço. O navegador precisa de rede para as imagens remotas durante o uso normal. A suíte reproduziu essas respostas com arquivos da revisão local, sem validar a disponibilidade atual do CDN.

O mestre conduz dano, pré-requisitos narrativos e efeitos condicionais. Há um selvagem por tentativa. Lotes narrativos geram encontros separados. Criações de laboratório são referências de campanha e ainda não substituem as regras ou os identificadores oficiais usados pela ficha. A seleção em edição permanece ao navegar pelo caderno. Para recuperação após recarregar, salve o modelo ou confirme a equipe. A restauração do arquivo administrativo em outro servidor exige o backup do banco para recuperar as contas.

Não executados nesta rodada por ausência de ambiente ou escopo de produção — dispositivos físicos, leitores de tela reais, Firefox, Safari, testes de carga e interrupções longas, implantação do servidor de contas e migração de dados reais. O ensaio em memória de scripts/demo-expedition.mjs passou com aprovação de Yuri e Wimpod, missão em Eylinni, pista para dois jogadores, captura, cinco Poké Bolas e três Poções só para Yuri, memória e diário coletivo. A interface foi testada em cenários separados. A sessão inteira não foi conduzida por pessoas reais.
