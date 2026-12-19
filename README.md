# Astral Continent · Caderno de Jornada

Auxiliar de RPG de mesa em português. [Ficha](https://iuribrns.github.io/Astral-Continent-Pok-mon-RPG/#ficha) · [Pokédex](https://iuribrns.github.io/Astral-Continent-Pok-mon-RPG/#pokedex) · [Lore](https://iuribrns.github.io/Astral-Continent-Pok-mon-RPG/#lore)

## Duas maneiras de usar

**GitHub Pages** serve arquivos estáticos. Para começar, preencha o nome fictício, avance pela história, escolha o parceiro na Jornada e revise a ficha. O seletor no topo permite criar e alternar personagens. Na Equipe, toque no companheiro para controlar HP e PP ou consultar evoluções. Em Campanha → Ferramentas do mestre, escolha as regras. Habilite os recursos do personagem em Campanha → Encontro.

Nesse modo, quem usa o mesmo perfil do navegador pode ver todas as fichas locais e atuar como mestre. Os dados ficam no armazenamento do navegador, inclusive retratos e mapas. Use um dispositivo de confiança. Limpar os dados do site apaga as fichas. A versão anterior é lida no mesmo navegador, com o texto livre preservado em notas privadas. A página busca as imagens da PokéAPI no GitHub conforme a grade é exibida.

Use Campanha → Backup para exportar um JSON privado, baixar uma cópia com notas pessoais e diário removidos ou restaurar um arquivo local de até 5 MB. A restauração faz uma prévia, baixa o estado anterior e substitui a configuração e os IDs coincidentes. Revise antes de compartilhar. Outros campos livres e fotos podem conter informações que você não quer divulgar.

**Servidor privado opcional** usa uma campanha por banco SQLite e o mesmo frontend. Execute em Node.js 24 com npm. O GitHub Pages não executa esse servidor nem sincroniza o armazenamento local com as contas.

```sh
git clone --branch portal-astral https://github.com/iuribrns/Astral-Continent-Pok-mon-RPG.git
cd Astral-Continent-Pok-mon-RPG
npm ci
npm run build
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
cp .env.example .env
```

1. Coloque o código gerado em `FIRST_INVITE` no arquivo local `.env`. Mantenha o banco e o arquivo de ambiente fora de `dist` e do Git. Execute `npm run private` e acesse http://127.0.0.1:8080.
2. Clique em **Tenho um convite**. Cadastre um usuário, uma senha de pelo menos dez caracteres e o código inicial. A primeira conta é mestre e também pode criar fichas. O código inicial só é aceito com o banco vazio.
3. Em **Campanha → Ferramentas do mestre**, gere um código por participante. Envie em privado o endereço do servidor e o código individual. Cada código só pode ser usado uma vez e pode ser revogado antes do cadastro. Para acesso remoto, hospede o processo Node com disco persistente e HTTPS. O endereço local só é acessível na máquina do servidor.
4. O servidor aplica `server/schema.sql` ao iniciar. Sessões expiram em sete dias. Cada dono recebe suas fichas, os demais recebem identificação básica dos personagens e dados compartilhados. Notas do mestre ficam separadas. Há atualização periódica a cada 15 segundos em aba visível. Diante de conflito, exporte o rascunho antes de atualizar. Uma proposta pendente precisa ser refeita se as fichas mudarem.
5. Faça backup do banco do servidor com a aplicação parada, incluindo arquivos SQLite auxiliares. Exporte fichas pelo navegador para uso individual. A restauração JSON pela interface é exclusiva do modo local. Não há migração automática de contas.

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
npm run audit:catalog
```

## Desenvolvimento e publicação

- `npm run dev` inicia Vite no modo local. `npm run storybook` mostra componentes na porta 6006.
- `npm run lint`, `npm run format:check` e `npm run typecheck` verificam estilo e código. A tipagem estrita cobre a parte TypeScript. O projeto Vue mantém também componentes e módulos JavaScript.
- `npm test` executa testes Node, gera o site e executa Playwright em 360, 390, 768 e 1440 px. Se preciso, rode `npx playwright install chromium` ou defina `CHROMIUM_PATH`. Os testes de interface isolam as requisições externas. A verificação das artes reais ocorre no importador.
- `npm run deploy` gera os arquivos estáticos e publica apenas `dist` na raiz da branch `gh-pages`. A branch de desenvolvimento é `portal-astral`. Não inclua bancos, backups, arquivos de ambiente ou dados de jogadores em `public`.

## Limites desta versão

- As descrições, requisitos e efeitos têm a cobertura das fontes. Há 34 variedades Gigantamax sem aprendizado próprio, cinco formas sem habilidade listada e 468 combinações de forma e variante sem arte verificada. A ausência de dados não significa incompatibilidade. Consulte o relatório antes de decidir uma regra de mesa.
- Atributos usam a fórmula moderna, com ajustes históricos de base, natureza, exceção de Shedinja e valor manual. Regras antigas de DV, jogos com fórmulas especiais, alterações temporárias complexas, efeitos de batalha, condições compostas de evolução, eventos e medicamentos sem regra automática dependem de conferência do mestre.
- O painel de encontro é manual. Cadastros personalizados são referências separadas. Os formulários não geram um motor completo de regras. O controle de descobertas é um filtro visual sobre dados públicos. O controle de acesso privado é aplicado na API da campanha. A mesa é colaborativa e o dono pode editar seu próprio inventário. O servidor não é um sistema competitivo contra fraude.
- Retratos e mapas ficam no próprio registro com limite de tamanho. Para uso público do servidor, providencie operação segura, cópias de segurança e revisão de produção. O modo online não está hospedado no GitHub Pages.

Projeto independente de fãs. Pokémon e suas ilustrações pertencem aos respectivos titulares, incluindo The Pokémon Company, Nintendo, Creatures e GAME FREAK. Dados via [PokéAPI](https://github.com/PokeAPI/pokeapi), imagens via [PokéAPI/sprites](https://github.com/PokeAPI/sprites), referências adicionais de [Pokémon Showdown](https://github.com/smogon/pokemon-showdown) via @pkmn/dex 0.11.3. História fornecida pelo grupo, com revisão ortográfica.
