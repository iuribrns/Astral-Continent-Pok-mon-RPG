# Astral Continent • Pokémon RPG

Portal para mestres e jogadores. Com Node.js 22.19+ ou 24, execute `npm ci` e `npm run dev`. Para gerar o site estático em dist, execute `npm run build`.

Atlas, diário, ficha e Pokédex são editáveis e ficam no armazenamento local de cada navegador. Limpar os dados do site apaga esses registros. Os locais iniciais são exemplos. O som é opcional.

## Design e ambientação

A página usa Tailwind CSS para a grade de atalhos e Motion Mini para a entrada dos diálogos. As transições respeitam a opção de reduzir movimento do dispositivo. Os ícones Lucide e as fontes Nunito e Press Start 2P são locais.

O Figma funciona por integração externa. Para inspecionar os componentes reais, rode `npm run storybook` e abra http://localhost:6006. O catálogo inclui os atalhos da mesa e o rolador de dados com o painel de acessibilidade.

As bibliotecas abaixo estão instaladas para uso futuro. Importe somente as necessárias em cada tela, de preferência sob demanda.

- GSAP para sequências de animações, PixiJS para cenas 2D, Three.js para 3D e tsParticles (engine e slim) para partículas.
- Iconify (`iconify-icon`) para ícones adicionais, Howler.js para áudio e Leaflet para mapas.

## Verificação

- `npm run lint` e `npm run format:check` verificam o código. Use `npm run format` para aplicar o Prettier.
- `npm test` gera o site e usa Playwright e axe para testar em duas larguras. O teste inicia um servidor local na porta 4185. Se necessário, instale o Chromium com `npx playwright install chromium` ou informe o executável em `CHROMIUM_PATH`.
- `npm run build-storybook` gera o catálogo estático em `storybook-static/`.
- Para o Lighthouse, execute `npm run build` e `npm run preview -- --host 127.0.0.1 --port 4173 --strictPort`. Com o servidor ativo, rode `npm run lighthouse` em outro terminal. O relatório fica em `lighthouse-report.html`. Se necessário, indique o caminho do Chrome em `CHROME_PATH`.

## GitHub Pages

[Abrir o Astral Continent](https://iuribrns.github.io/Astral-Continent-Pok-mon-RPG/)

A branch `portal-astral` contém o código-fonte. Para publicar uma atualização a partir dela, instale as dependências com `npm ci`, valide com `npm test` e execute `npm run deploy` com acesso de escrita ao repositório. O comando gera o site com caminhos relativos e envia apenas o conteúdo de `dist/` e o arquivo `.nojekyll` para a raiz de `gh-pages`. O GitHub Pages publica essa branch por HTTPS.
