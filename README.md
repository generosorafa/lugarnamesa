# Lugar à Mesa

Jogo solo, gratuito, de cartas, para navegador. A primeira mesa é a Cozinha da Lia, onde o jogador encontra Lia e Beto. A campanha segue até sete lugares.

## Jogar e verificar

Com Node.js 22 ou mais recente, execute `npm start` e abra `http://localhost:3000`. `npm test` verifica as regras do jogo. O jogo é servido a partir de `public/` e usa armazenamento local do navegador para a partida e as fases liberadas.

O [regulamento](REGULAMENTO.md) detalha a distribuição, cargos e trocas. A beta atual implementa as regras de cartas e os perfis de jogo dos personagens. As habilidades pessoais e as vantagens experimentais de cargo permanecem em avaliação no regulamento.

## GitHub e Cloudflare Pages

Crie ou selecione o repositório GitHub do projeto e conecte-o ao Cloudflare Pages pela integração Git. Use a branch escolhida para produção e **`public`** como diretório de saída. O comando de build pode ficar em branco. Cada atualização da branch de produção gera uma nova implantação. Branches de trabalho podem ter previews conforme a configuração do Pages. [Integração Git](https://developers.cloudflare.com/pages/configuration/git-integration/) · [Publicação de HTML estático](https://developers.cloudflare.com/pages/framework-guides/deploy-anything/)

Após validar a publicação em `pages.dev`, adicione o domínio próprio em **Custom domains** no projeto Pages. Para um domínio raiz como `lugarnamesa.app`, a zona precisa estar na mesma conta Cloudflare do projeto, e o domínio deve apontar para os nameservers dessa zona. A escolha e a contratação do domínio dependem do titular. [Domínios personalizados](https://developers.cloudflare.com/pages/configuration/custom-domains/)

A versão exibida está em `public/version.js`. O [histórico de versões](CHANGELOG.md) acompanha cada nova beta. O Git mantém o histórico individual dos commits.

## Créditos

A cena da Cozinha da Lia foi criada com ImageGen a partir da referência visual enviada para Lugar à Mesa. Ela está em `public/assets/cozinha-imersiva.webp`. Os estudos anteriores da cozinha e os retratos do elenco em `public/assets/` também foram criados com ImageGen. A vinheta original de abertura foi gerada com Sound. Fraunces e DM Sans são distribuídas com suas licenças SIL Open Font License em `public/assets/`.
