# Portal Astral v3 · relatório local

Base preservada em `c3f04a1`. A revisão `3ffc965` está em `portal-astral`. Após a verificação local e a autorização, a edição estática foi publicada em `gh-pages` na revisão `b901bd5`, sem alteração de domínio ou migração remota.

## Capturas com personagens fictícios

| Tela                        | Computador                        | Celular                         |
| --------------------------- | --------------------------------- | ------------------------------- |
| Início, tema claro e dia    | [1440 px](portal-claro-1440.png)  | [390 px](portal-claro-390.png)  |
| Início, tema escuro e noite | [1440 px](portal-escuro-1440.png) | [390 px](portal-escuro-390.png) |
| Seleção e prévia            | [1440 px](previa-1440.png)        | [390 px](previa-390.png)        |
| Revisão do mestre           | [1440 px](fila-1440.png)          | [390 px](fila-390.png)          |

As capturas usam uma compilação servida localmente em `/Astral-Continent-Pok-mon-RPG/`. O relógio do navegador foi simulado. O script usa as artes da revisão da PokéAPI disponível no disco quando a variável `SPRITES` é fornecida. O site normal consulta as imagens no endereço remoto. A paisagem e as ilustrações de abertura foram desenhadas em SVG no projeto. O mapa é interpretativo.

## Cobertura dos dados

O [índice v1 de seleção](../../public/data/partners.json) contém uma linha por espécie, o ID nacional, o nome, a raiz, a decisão, o motivo e as formas elegíveis com ID e identificador. A origem do campo de bebê é `pokemon_species.csv`. O script de auditoria confere as cadeias, inclusive as duas raízes independentes da cadeia de Phione e Manaphy. Os grupos abaixo usam o primeiro motivo aplicável e não contam uma espécie duas vezes.

| Classificação                                  | Espécies |
| ---------------------------------------------- | -------: |
| Primeiro estágio com evolução, exceto bebês    |      306 |
| Bebês                                          |       19 |
| Estágio único                                  |       88 |
| **Elegíveis**                                  |  **413** |
| Com pré-evolução fora das categorias especiais |      457 |
| Famílias de pseudolendários                    |       30 |
| Lendários                                      |       69 |
| Míticos                                        |       23 |
| Paradoxo                                       |       22 |
| Ultra Beasts                                   |       11 |
| **Excluídas**                                  |  **612** |
| **Pendentes**                                  |    **0** |

São 535 formas disponíveis. Os 27 iniciais tradicionais estão incluídos. A regra restringe o parceiro escolhido pelo jogador, inclusive se adiado. A consulta pública, o cadastro de encontros do mestre e os exemplares já recebidos têm escopo próprio. As evoluções seguem disponíveis.

O importador foi executado sobre as revisões fixas das fontes. A auditoria conferiu 1.025 espécies, 1.351 variedades, 1.579 formas, 938 golpes, 665.810 registros de aprendizado, 375 habilidades e 2.223 itens. Conferiu as artes padrão e Shiny das 1.025 espécies. Há 468 combinações de variantes sem imagem própria e 34 variedades sem aprendizado próprio. Consulte [o relatório detalhado do importador](../../public/data/report.md). Nomes e efeitos sem tradução confiável podem aparecer em inglês.

## Evidências e reprodução

- `npm run audit:catalog` e `npm run audit:partners` conferem referências e comparam o índice gravado com o cálculo atual.
- `npm test` verifica dados, cópias, permissões, conflitos, pedidos, troca, recompensas e combate em Node. O Playwright executa cada cenário em Chromium com 360, 390, 768 e 1440 px. A paginação é comparada com os IDs do índice, na ordem. O Axe verifica o portal e a criação de ficha. Os cenários incluem rascunho antigo, URL de espécie excluída, consulta sem progresso, revisão, escolha adiada, poções, PC, evolução e poderes.
- `node scripts/check-private.mjs` abre o servidor em memória, testa três contas fictícias, convite individual, login em outra sessão, retrato, acesso indevido, pista seletiva e concorrência de aprovação, entrega, compra e captura. Duas aprovações simultâneas retornaram uma confirmação e uma recusa.
- `node scripts/check-rules.mjs` testa amanhecer, dia, entardecer e noite, kit obrigatório, nível 17, duas insígnias, bônus e Shiny garantido. `node scripts/captures.mjs` verifica o caminho relativo, os temas, o retorno à ficha ativa e a geração de PDF no computador. Ambos usam por padrão o servidor local na porta 4201. Consulte o [README](../../README.md).
- A suíte de navegador usa requisições de imagens simuladas ou bloqueadas. A checagem real das imagens usa os arquivos das fontes fixadas. Baixar dependências, as bases de dados e imagens exige rede. Estes testes usaram cópias locais e credenciais fictícias, sem contas de produção.

### Desempenho

No Lighthouse móvel em servidor estático local, a pontuação de desempenho passou de 62 para 90 com a separação das telas e o carregamento do catálogo sob demanda. O LCP passou de 10,4 s para 2,8 s. A última medição deu 100 em acessibilidade e 100 em boas práticas. A medição é pontual e pode variar por dispositivo, carga e servidor.

## Limites e próxima etapa

O Pages hospeda apenas a edição local. A separação por conta exige o processo Node 24 com SQLite, conexão HTTPS e armazenamento persistente. Uma sessão no mesmo perfil local dá acesso a todas as fichas desse perfil, inclusive à visão de mestre. Mantenha as cópias pessoais fora do repositório.

A sala admite vários participantes e NPCs na rodada. Cada selvagem de um lote gera um encontro separado. A ativação das transformações continua na ficha do exemplar. Os estágios são registrados para a condução manual e não calculam dano. Ligações entre NPC, mapa e missão, requisitos narrativos e integração das criações do laboratório às regras da Nacional ainda precisam de trabalho. O canal HTTP avisa sobre mudanças, com consulta periódica de reserva. Não foi validado sob carga ou perda prolongada de rede. Também faltam testes em aparelhos físicos, leitores de tela reais, Safari e Firefox. A próxima etapa de campanha é reunir vários selvagens na mesma rodada com captura individual e testar a recuperação de uma sessão interrompida.
