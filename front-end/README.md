# Fish Store — Front-end (HTML, CSS e JavaScript puro)

Telas do Figma (Page 1) feitas com **Web Components nativos**, sem framework.
O front-end em Angular será feito depois; esta pasta não altera nada do back-end (`src/`).

## Como abrir

As páginas usam módulos ES (`type="module"`), então precisam de um servidor local:

1. No VS Code, instale a extensão **Live Server**.
2. Clique com o botão direito em `front-end/index.html` e escolha **Open with Live Server**.

Para entrar como administrador na tela de login, use um e-mail que comece com `adm` (ex.: `adm@fishstore.com`).

## Estrutura

```
front-end/
├── index.html              Home principal (vitrine)
├── Pages/Cliente/          login, cadastro, produto, carrinho, pedido-compra,
│                           confirma-endereco, confirmacao-compra, historico,
│                           visualizar-compra, perfil
├── Pages/adm/              home, pedidos, detalhe-pedido, produtos, cadastro-produto
├── components/             um Web Component por pasta (.js + .css)
│   fs-header, fs-footer, fs-voltar, fs-busca, fs-card-produto, fs-item-carrinho,
│   fs-resumo, fs-endereco, fs-endereco-form, fs-card-pedido, fs-status
├── css/                    variables.css (cores, espaços, raios), reset, global, layout
├── js/                     api.js, caminhos.js, formatar.js, estado.js, dados-mock.js,
│                           telas-comuns.js, componentes.js e js/paginas/<tela>.js
└── assets/                 img/ e icons/ exportados do Figma
```

## Padrões (aba "zap" do documento do projeto)

- Cores: `#000000`, `#EFEFEF` e `#FFFFFF` (tokens em `css/variables.css`).
- Fonte: Inknut Antiqua (Google Fonts).
- Espaçamentos em proporção áurea (5, 8, 13, 21, 34, 55, 89 px) e raios concêntricos.
- Responsivo de 1920×1080 até 320×767.

## Dados

As telas usam dados fictícios (`js/dados-mock.js`) e guardam o estado entre páginas no `sessionStorage` (`js/estado.js`).
O arquivo `js/api.js` já traz `requisicao()` e o mapa `ROTAS` com as rotas reais da API, para a ligação com o back-end.

> Para chamar a API a partir do Live Server (porta 5500), o back-end vai precisar liberar CORS com `credentials` para essa origem. Isso fica para a etapa de integração.
