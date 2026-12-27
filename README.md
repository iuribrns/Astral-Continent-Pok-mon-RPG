# Astral Continent · Caderno de Jornada

Auxiliar de RPG de mesa em português. [Ficha](https://iuribrns.github.io/Astral-Continent-Pok-mon-RPG/#ficha) · [Pokédex](https://iuribrns.github.io/Astral-Continent-Pok-mon-RPG/#pokedex) · [Lore](https://iuribrns.github.io/Astral-Continent-Pok-mon-RPG/#lore)

## Expedições v4 · publicada no GitHub Pages

[Relatório de cobertura, telas e limites](docs/v4/README.md). A v4 usa a mesma instalação local e o mesmo servidor privado descritos abaixo. O GitHub Pages disponibiliza a edição com armazenamento no navegador. Para jogar com contas separadas, siga a seção **Servidor privado opcional**. Uma campanha corresponde a um arquivo SQLite.

[Dex de Itens](https://iuribrns.github.io/Astral-Continent-Pok-mon-RPG/#dex/itens) · [Dex de Habilidades](https://iuribrns.github.io/Astral-Continent-Pok-mon-RPG/#dex/habilidades) · [Dex de Brilhantes](https://iuribrns.github.io/Astral-Continent-Pok-mon-RPG/#dex/brilhantes) · [Bolsa](https://iuribrns.github.io/Astral-Continent-Pok-mon-RPG/#bolsa)

### Primeira sessão

1. O mestre cria dois convites individuais e aprova as fichas enviadas pelo painel. Em modo local, crie e aprove duas fichas fictícias e use o seletor para alternar entre elas.
2. Em **Visão do mestre → Mundo → Local**, preencha o nome e a região. Abra **Encontros**, adicione **Caverna rochosa**, confira as chances, marque **Habilitar subárea** e salve. O mapa permite posicionar esse local. O nome da região, o local, a subárea, o horário e o clima serão compartilhados ao chamar o grupo, mesmo com um local salvo em segredo. As espécies continuam privadas.
3. Em **Encontros**, marque os participantes, escolha a área e o limite e selecione **Fixar tabela e chamar grupo**. Uma tentativa corresponde a um grupo. Para explorar em separado, crie tentativas diferentes.
4. Cada jogador abre **Bolsa → Montar equipe**, toca no encontro, escolhe os titulares, marca eventuais reservas e confirma. Salvar um modelo não confirma a escalação. A primeira vaga titular define a entrada. A equipe habitual só muda por comando explícito.
5. O mestre verifica quem está pronto, bloqueia as equipes e rola o 1d30 ou registra a face natural do dado físico. Com três rastros, combine antes se vão guardar as marcas ou seguir uma pista. Revise a prévia e escolha silhueta ou identidade. A identidade permite registrar o avistamento.
6. Conduza as rodadas. Para capturar, escolha o treinador, a bola, o consumo e o destino. Ao confirmar, a captura fecha a tentativa e atualiza a Bolsa. Com seis titulares, o novo exemplar vai para a reserva. Sem captura, use **Encerrar encontro** ou **Dispensar sem rastro**. Em **Painel**, distribua as recompensas e confira o recibo no mural.

Acesse a Nacional em `#pokedex`. As abas `#dex/itens`, `#dex/habilidades` e `#dex/brilhantes` também abrem pelo portal público. Para ver seus dados, entre no caderno da ficha e acesse a Pokédex pelo menu. `#bolsa`, `#bolsa/itens`, `#formacao`, `#pc` e `#mochila` usam o personagem atual. O cadastro de iniciais continua excluindo a família de Gible.

## Portal v3

[Abrir o portal publicado](https://iuribrns.github.io/Astral-Continent-Pok-mon-RPG/) · [Parceiros](https://iuribrns.github.io/Astral-Continent-Pok-mon-RPG/#parceiros) · [Como jogar](https://iuribrns.github.io/Astral-Continent-Pok-mon-RPG/#guia). Consulte [o relatório da v3](docs/v3/README.md) e [a classificação de parceiros](public/data/partners.json).

![Panorama de Astral](docs/v3/portal-claro-1440.png)

### Versão publicada

O código-fonte está em `portal-astral`. O [GitHub Pages](https://iuribrns.github.io/Astral-Continent-Pok-mon-RPG/) usa os arquivos estáticos da branch `gh-pages`. As fichas da versão pública ficam no navegador de cada participante. Consulte [o relatório de verificação](PROGRESSO.md) para ver os testes e as limitações.

Para testar sem contas, use Node.js 24 e npm na raiz desta cópia.

```sh
npm ci
npm run dev -- --host 127.0.0.1 --port 5173
```

Acesse http://127.0.0.1:5173/. Use o mesmo endereço em cada sessão. Protocolo, domínio e porta fazem parte da identificação do armazenamento local. Os links internos usam hash e a compilação usa caminhos relativos.

## Duas maneiras de usar

**Modo local** funciona em hospedagem estática. A raiz e `#inicio` abrem a paisagem com a hora do dispositivo. No portal você pode visitar o mapa, marcar um capítulo da Lore e consultar a Nacional sem alterar seu progresso. Em Parceiros, use a busca ou os filtros. O sorteio abre a prévia de uma espécie. A confirmação guarda a preferência. Em **Começar jornada → Criar ficha**, preencha o nome fictício, avance pela história, escolha o parceiro na Jornada e revise a ficha.

Use **Enviar para aprovação → Visão do mestre → Aprovar ficha** para testar os dois papéis no mesmo navegador. Entre por **Continuar jornada** ou **Minhas jornadas**. Se escolher depois, abra a primeira vaga em Equipe para usar a mesma seleção. O mestre também pode entregar um exemplar pela narrativa. Uma ficha aprovada não recebe o kit duas vezes.

O seletor no topo permite criar e alternar personagens. Na Equipe, toque no companheiro para controlar HP e PP ou consultar evoluções. Em Campanha → Ferramentas do mestre, escolha as regras. Habilite os recursos do personagem em Campanha → Encontro.

Nesse modo, quem usa o mesmo perfil do navegador pode ver todas as fichas locais e atuar como mestre. Os dados ficam no armazenamento do navegador, inclusive retratos e mapas. Use um dispositivo de confiança. Limpar os dados do site apaga as fichas. A versão anterior é lida no mesmo navegador, com o texto livre preservado em notas privadas. A página busca as imagens da PokéAPI no GitHub conforme a grade é exibida.

**Campanha → Backup** reúne as cópias. O arquivo pessoal local inclui os pedidos enviados. Rascunhos ainda não enviados ficam no armazenamento deste navegador, na sessão da aba quando conectado. O JSON v2 usa um manifesto e arquivos incorporados, com referências relativas como `images/1.webp`. A ficha e o inventário permanecem em `astral:journal:v1` com versão interna 2. Imagens e a cópia do registro anterior à conversão ficam no IndexedDB `astral-media`. A opção de baixar o original recupera a versão anterior nesse navegador. Os textos das antigas chaves `astral:Treinador` e similares são conservados.

- Exporte as fichas privadas antes de mudar de dispositivo. A cópia local inclui as fichas do perfil e o planejamento do mestre. Guarde-a em local seguro.
- Para restaurar uma cópia local, escolha um JSON v1 ou v2 de até 48 MB, confira os nomes, os arquivos e as coincidências e confirme. O navegador baixa primeiro uma cópia do estado atual. A restauração substitui fichas coincidentes e a configuração, conserva as demais e verifica a duplicidade de exemplares. Teste em outro perfil antes de substituir dados importantes.
- A exportação para o grupo exclui planejamento, diário particular, segredos, anotações pessoais, rolagens e memórias privadas. Confira fotos e campos livres antes de compartilhar.
- Use apenas imagens autorizadas. Arquivos JPEG, PNG e WebP de até 5 MB passam pela decodificação, redução de tamanho e remoção de metadados. A cópia processada é limitada a 250 mil caracteres por imagem. O navegador só importa endereços HTTPS com permissão de leitura. Quando a origem bloquear a cópia, use o envio manual.

**Servidor privado opcional** usa uma campanha por banco SQLite e o mesmo frontend. Execute em Node.js 24 com npm. O GitHub Pages não executa esse servidor nem sincroniza o armazenamento local com as contas.

```sh
npm ci
npm run build
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
cp .env.example .env
```

1. Coloque o código gerado em `FIRST_INVITE` no arquivo local `.env`. Mantenha o banco e o arquivo de ambiente fora de `dist` e do Git. Execute `npm run private` e acesse http://127.0.0.1:8080.
2. Clique em **Entrar com convite**. Cadastre um usuário, uma senha de pelo menos dez caracteres e o código inicial. A primeira conta é mestre e também pode criar fichas. O código inicial só é aceito com o banco vazio.
3. Em **Minhas jornadas → Visão do mestre → Administração → Contas, convites, permissões, kits e regras**, defina o limite de participantes e gere um código por participante. Copie o destino de **Link individual** e envie em privado. O endereço termina em `#convite/CÓDIGO` e abre o cadastro com o código preenchido. Para um participante com conta, use **Já tenho conta**. Cada código vale por sete dias, só pode ser usado uma vez e pode ser revogado antes do cadastro. Ao receber o pedido, confira a fila em **Visão do mestre → Painel** e aprove. O jogador abre **Continuar jornada**. Para acesso remoto, hospede o processo Node com disco persistente e HTTPS. O endereço local só é acessível na máquina do servidor.
4. O servidor aplica `server/schema.sql` ao iniciar. Sessões expiram em sete dias. Cada dono recebe suas fichas, os demais recebem identificação básica dos personagens e dados compartilhados. Notas do mestre ficam separadas. Uma conexão HTTP autenticada sinaliza alterações e o navegador busca somente o estado autorizado. A aba visível também faz uma conferência a cada 5 segundos. Proxies podem atrasar o sinal se acumularem a resposta em buffer. Diante de conflito, exporte o rascunho antes de atualizar. Uma proposta pendente precisa ser refeita se as fichas mudarem.
5. Para importar, entre na conta de destino, abra **Campanha → Backup**, escolha o arquivo pessoal e confirme os nomes e o destino. Importações de jogadores passam pela revisão do mestre. Cada ID importado é registrado na mesa. Uma nova importação ignora os já migrados. A conta não recebe automaticamente dados locais, configuração do mestre ou arquivos de outras contas. Escolha um arquivo que contenha somente as suas fichas. Cada requisição privada comporta até 16 milhões de caracteres.
6. Para uma recuperação completa, pare o servidor e copie o arquivo indicado por `DB_FILE` e os arquivos auxiliares de mesmo nome com sufixos `-wal` e `-shm`, se existirem. Guarde tudo em pasta privada. Para ensaiar a recuperação, copie o conjunto para outra pasta e inicie com `DB_FILE=./recuperacao/astral.sqlite PORT=4391 npm run private`. O mestre também pode baixar uma cópia administrativa JSON para inspeção ou restauração **local**. Ela contém o mundo, o planejamento, o inventário e os dados operacionais das equipes. Ela exclui contas, senhas, sessões, convites, cofre do servidor, fila de aprovação e diários pessoais. Proteja esse arquivo.

O serviço mantém uma mesa por arquivo SQLite. Use outro banco e outra porta para uma segunda campanha. As novas tabelas são criadas de forma aditiva. O arquivo de ambiente de exemplo usa a porta 8080 para computadores pessoais. Em um ambiente Cloud, prefira uma porta livre como 4391 e defina `PORT=4391`. Faça a primeira inscrição em ambiente privado, antes de permitir acesso remoto. A primeira conta pode participar como jogador e administrar a mesa. Em **Ferramentas do mestre**, configure o limite de contas, os papéis, os kits, as regras de aprovação e os poderes. A remoção de acesso preserva os personagens e invalida as sessões.

## Regras de entrada

No painel de administração, configure o nível de entrada, o saldo base, as insígnias separadas por vírgulas e a chance percentual de Shiny. O bônus do kit é somado ao saldo base. Para impedir entrada sem kit, mantenha um kit disponível e marque **Exigir um kit liberado**. Os três modelos são editáveis. Conclua em **Salvar campanha**.

O painel mostra os pedidos com os campos compartilhados. Use **Solicitar alterações** com um comentário para devolver ao mesmo autor. O jogador entra em **Revisar ficha**, ajusta os campos e envia a mesma ficha. Mudanças nos recursos previstos exigem nova revisão. A recusa preserva o motivo e permite outro rascunho. A aprovação calcula e entrega o parceiro, o progresso e os recursos uma única vez.

## Primeira sessão

1. Cada participante cria um treinador. Quem for jogar com Yuri pode escolher Wimpod, enviar uma imagem inteira e usar a criação rápida. Para montar uma mochila, continue até Jornada e selecione um kit. Para conferir Wimpod em uma versão com aprendizado registrado, o mestre pode selecionar Sword e Shield antes do cadastro. Ao receber o pedido, confira a fila em **Visão do mestre → Painel** e aprove. O jogador abre **Continuar jornada**.
2. Em **Visão do mestre → Narrativa**, crie uma missão, guarde a explicação em planejamento secreto e revele uma pista aos destinatários. Confira a projeção em **Ver como jogador**. A seleção de destinatários é mantida ao trocar as abas do mestre.
3. Em **Mundo**, ajuste o relógio e publique um local de Eylinni. Em **Encontros**, gere a prévia, guarde, selecione os presentes e envie a silhueta. Revele a identidade e confirme se deve contar como vista. Registre rodadas e a captura. Confira o destino e o consumo da Poké Bola.
4. No **Painel**, selecione apenas quem ganhou os itens. Faça uma entrega de cinco Poké Bolas e outra de três Poções. Confira os avisos no sino. Para terminar, cada jogador pode registrar uma memória no companheiro e publicar um relato no mural ou guardá-lo no diário privado.

## Dados e auditoria

[Relatório](public/data/report.md) · [IDs e lacunas](public/data/report.json) · [Manifesto de imagens](public/data/manifest.json) · [Licença da PokéAPI](public/data/POKEAPI-LICENSE.md)

A aplicação lê arquivos estáticos gerados dos CSVs que alimentam a PokéAPI. As 1.025 espécies são distintas de variedades e formas. Os nomes originais e textos de referência em inglês são preservados. A revisão da fonte contém dados adicionais de jogos derivados. As variantes sem imagem própria mostram um marcador. Os arquivos de arte são verificados com Pillow e referenciados remotamente pela revisão fixa. O manifesto contém os caminhos, formatos de arte, dimensões e correspondências. Os ícones dos itens são conferidos por existência. O teste de atributos compara somente identificadores correspondentes da mesma espécie no Showdown.

Para reproduzir, parta da raiz após `npm ci`. Reserve espaço para as cópias de trabalho. A importação só atualiza o catálogo. Use Python 3.11 ou mais recente.

```sh
mkdir -p ../work
python3 -m venv ../work/venv
../work/venv/bin/python -m pip install Pillow
git clone --filter=blob:none --no-checkout https://github.com/PokeAPI/pokeapi.git ../work/poke
git -C ../work/poke sparse-checkout set data/v2/csv
git -C ../work/poke checkout b5b860c21d16c158c53cf5a26bc576fac17ea1e9
git clone --filter=blob:none --no-checkout https://github.com/PokeAPI/sprites.git ../work/images
git -C ../work/images sparse-checkout set sprites/pokemon/other/official-artwork sprites/pokemon/other/home sprites/items
git -C ../work/images checkout d7b009d97244ac1454f6ef44ed808ad5b9f8edab
../work/venv/bin/python scripts/import.py ../work/poke ../work/images
npm run import:field
npm run audit:field
npm run audit:catalog
node scripts/audit-partners.mjs --write
npm run audit:partners
```

## Desenvolvimento e publicação

- `npm run dev` inicia Vite no modo local. `npm run storybook` mostra componentes na porta 6006.
- `npm run lint`, `npm run format:check` e `npm run typecheck` verificam estilo e código. A tipagem estrita cobre a parte TypeScript. O projeto Vue mantém também componentes e módulos JavaScript.
- `npm test` executa testes Node, gera o site e executa Playwright em 360, 390, 768 e 1440 px. Se preciso, rode `npx playwright install chromium` ou defina `CHROMIUM_PATH`. Os testes de interface isolam as requisições externas. A verificação das artes reais ocorre no importador.
- Para reproduzir as capturas com as artes verificadas, inicie `npm run preview -- --port 4201` após o build e execute `SPRITES=../work/images node scripts/captures.mjs` em outro terminal. A variável `PORTAL_URL` aceita um endereço de teste, incluindo o subdiretório do Pages. Use uma cópia local de teste.
- Depois do build, `node scripts/check-private.mjs` usa o Chromium em `/usr/bin/chromium` ou em `CHROMIUM_PATH` e um servidor temporário em 127.0.0.1 na porta 4389 com SQLite em memória.
- `npm run deploy` gera os arquivos estáticos e publica apenas `dist` na raiz da branch `gh-pages`. A branch de desenvolvimento é `portal-astral`. Não inclua bancos, backups, arquivos de ambiente ou dados de jogadores em `public`.

## Limites desta versão

- As descrições, requisitos e efeitos têm a cobertura das fontes. Há 34 variedades Gigantamax sem aprendizado próprio, cinco formas sem habilidade listada e 468 combinações de forma e variante sem arte verificada. A ausência de dados não significa incompatibilidade. Consulte o relatório antes de decidir uma regra de mesa.
- Atributos usam a fórmula moderna, com ajustes históricos de base, natureza, exceção de Shedinja e valor manual. Regras antigas de DV, jogos com fórmulas especiais, alterações temporárias complexas, efeitos de batalha, condições compostas de evolução, eventos e medicamentos sem regra automática dependem de conferência do mestre.
- A exploração usa tabelas de 1d30 ou preparação narrativa. A resolução das batalhas é manual. Cadastros personalizados são referências separadas. Os formulários não geram um motor completo de regras. O controle de descobertas é um filtro visual sobre dados públicos. O controle de acesso privado é aplicado na API da campanha. A mesa é colaborativa e o dono pode editar seu próprio inventário. O servidor não é um sistema competitivo contra fraude.
- No servidor, o Sharp verifica as imagens. O SQLite armazena os arquivos em uma tabela separada e resolve as referências nos dados autorizados. O cliente recebe as imagens incorporadas às respostas. Galerias extensas aumentam o tráfego. Para uso público do servidor, providencie operação segura, cópias de segurança e revisão de produção. O modo online não está hospedado no GitHub Pages.

Projeto independente de fãs. Pokémon e suas ilustrações pertencem aos respectivos titulares, incluindo The Pokémon Company, Nintendo, Creatures e GAME FREAK. Dados via [PokéAPI](https://github.com/PokeAPI/pokeapi), imagens via [PokéAPI/sprites](https://github.com/PokeAPI/sprites), referências adicionais de [Pokémon Showdown](https://github.com/smogon/pokemon-showdown) via @pkmn/dex 0.11.3. História fornecida pelo grupo, com revisão ortográfica.
