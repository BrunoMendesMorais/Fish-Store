# Fish Store — Backend API

API REST do e-commerce de artigos de pesca **Fish Store**, desenvolvida em Node.js, TypeScript, Express e MySQL, estruturada em camadas (`Model` → `Repository` → `Service` → `Controller` → `Routes`).

---

## Sumário

- [Tecnologias](#tecnologias)
- [Como Executar](#como-executar)
- [Seed Inicial (Ambiente de Desenvolvimento)](#seed-inicial-ambiente-de-desenvolvimento)
- [Autenticação, CORS, Datas e Pagamento](#autenticação-cors-datas-e-pagamento)
- [Padrão de Respostas de Erro](#padrão-de-respostas-de-erro)
- [Documentação Completa das Rotas](#documentação-completa-das-rotas)
  - [Infraestrutura e Documentação](#1-infraestrutura-e-documentação)
  - [Autenticação e Usuários](#2-autenticação-e-usuários)
  - [Endereços do Cliente](#3-endereços-do-cliente)
  - [Categorias](#4-categorias)
  - [Produtos e Imagens](#5-produtos-e-imagens)
  - [Carrinho de Compras](#6-carrinho-de-compras)
  - [Compras e Pedidos](#7-compras-e-pedidos)
  - [Legado / Pagamentos](#8-legado--pagamentos)

---

## Tecnologias

- **Runtime / Linguagem:** Node.js + TypeScript
- **Framework HTTP:** Express 5
- **Banco de Dados:** MySQL (`mysql2/promise`) com criação automática de tabelas e migrações idempotentes
- **Autenticação:** JWT assinado e trafegado via **cookie `httpOnly`** (`token`), revogável no servidor
- **Upload de Mídia:** Multer (armazenamento local em `/uploads` com validação de extensão, MIME type, magic bytes e limite de 2 MB)
- **Documentação Interativa:** OpenAPI 3.0.3 (`/openapi.json`) + Swagger UI (`/swagger-ui`)
- **Testes:** Suíte automatizada com `node:test` (`tests/api.test.ts`) e Collection Postman v2.1.0 em `../Fish-Store.postman_collection.json`

---

## Como Executar

1. **Instale as dependências:**
   ```bash
   npm install
   ```

2. **Configure o arquivo `.env`** na raiz do projeto (baseado em `.env-example`):
   ```env
   PORT=3000
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=
   DB_NAME=FISH_STORE
   JWT_SECRET=sua_chave_secreta
   JWT_EXPIRES=86400
   CORS_ORIGIN=http://localhost:4200
   ```

3. **Inicie o servidor:**
   - Desenvolvimento (hot-reload):
     ```bash
     npm run dev
     ```
   - Build e produção:
     ```bash
     npm run build
     npm start
     ```

4. **Execute os testes automatizados:**
   ```bash
   npm test
   ```

5. **Swagger e Collection Postman:**
   - Swagger UI: `http://localhost:3000/swagger-ui/`
   - Especificação JSON OpenAPI: `http://localhost:3000/openapi.json`
   - Postman Collection (para importar e rodar todas as rotas em sequência): `../Fish-Store.postman_collection.json`

---

## Seed Inicial (Ambiente de Desenvolvimento)

Ao inicializar o servidor (exceto se `SKIP_SEED=true`), são criados automaticamente de forma idempotente:
- **Administrador:** `admin@fishstore.com` / `Admin@123` (`adm: true`)
- **Cliente:** `cliente@fishstore.com` / `Cliente@123` (`adm: false`)
- **Categorias iniciais:** `vara de pesca`, `linha de pesca`, `peixe`, `Carretel`
- **Produtos de exemplo:** incluindo itens ativos com estoque, item ativo com `estoque = 0` e item com `status = 'inativo'`
- **Tipo de pagamento padrão:** registro `'Padrão'` na tabela `tipo_pagamento`

---

## Autenticação, CORS, Datas e Pagamento

- **Cookie `httpOnly` (`token`):** No cadastro (`POST /api/usuario`) e no login (`POST /api/login`), a API define um cookie `httpOnly` chamado `token` com validade configurável via `JWT_EXPIRES` (padrão `86400` segundos / 24 horas). No frontend Angular, envie requisições autenticadas com `withCredentials: true`.
- **CORS:** Habilitado com `credentials: true` para as origens configuradas em `CORS_ORIGIN` (padrão `http://localhost:4200`).
- **Datas:** Todas as datas de compra e entrega são retornadas no padrão **ISO 8601** UTC (`YYYY-MM-DDTHH:mm:ss.sssZ`).
- **Pagamento:** Toda compra é considerada paga no ato do checkout, sem necessidade de validação ou envio de campos de pagamento nas requisições.
- **Upload de imagens:** Formatos aceitos `.jpg`, `.jpeg`, `.png`, `.webp` (validados por extensão, MIME type e assinatura binária real / magic bytes), com tamanho máximo de **2 MB** (`413` se exceder).

---

## Padrão de Respostas de Erro

Todas as respostas `4xx` e `5xx` seguem o contrato uniforme:

```json
{
  "timestamp": "2026-12-12T23:00:00.000Z",
  "status": 422,
  "codigo": "ESTOQUE_INSUFICIENTE",
  "mensagem": "A quantidade solicitada excede o estoque disponível para 'Vara de pesca topzera'.",
  "erros": [
    {
      "campo": "quantidade",
      "mensagem": "Estoque disponível: 5 unidade(s)."
    }
  ]
}
```

| Status HTTP | Significado |
| :--- | :--- |
| `400` | Erro de validação sintática ou formato inválido (telefone fora de 12 dígitos, JSON malformado, desconto > preço, arquivo inválido) |
| `401` | Cookie de autenticação ausente, inválido, expirado ou revogado por logout |
| `403` | Sem permissão (cliente acessando rota admin ou recurso de outro cliente, ou conta com `ativo = false`) |
| `404` | Recurso não encontrado |
| `409` | Conflito/duplicidade (e-mail já cadastrado, categoria duplicada case-insensitive, exclusão de categoria com produtos vinculados) |
| `413` | Arquivo enviado excede 2 MB |
| `422` | Violação de regra de negócio/estado (estoque insuficiente, produto indisponível, limite de 4 imagens, alteração de pedido fora de `Em-aberto`) |
| `500` | Erro interno do servidor |

---

## Documentação Completa das Rotas

> **URL Base da API:** `/api` (exceto rotas de documentação e arquivos estáticos `/uploads`).

### 1. Infraestrutura e Documentação

#### `GET /openapi.json`
- **Acesso:** Público
- **Espera receber:** Nenhum parâmetro ou corpo.
- **Retorna (`200 OK`):** JSON com a especificação OpenAPI 3.0.3 da API.

#### `GET /swagger-ui/`
- **Acesso:** Público
- **Espera receber:** Nenhum parâmetro ou corpo.
- **Retorna (`200 OK`):** Página HTML interativa do Swagger UI.

#### `GET /uploads/:subpasta/:arquivo`
- **Acesso:** Público
- **Espera receber:** Path params `subpasta` (`usuarios` ou `produtos`) e `arquivo` (nome gerado no upload).
- **Retorna (`200 OK`):** Arquivo estático da imagem enviada.

---

### 2. Autenticação e Usuários

#### `POST /api/usuario`
Cadastra um novo cliente e já inicia a sessão (auto-login via cookie `httpOnly`).
- **Acesso:** Público
- **Espera receber (`application/json`):**
  ```json
  {
    "nome": "João Pescador",
    "email": "joao@email.com",
    "senha": "Password123",
    "telefone": "55 11 9876-5432"
  }
  ```
  - `nome`: string obrigatória (1–100 caracteres).
  - `email`: string obrigatória, formato de e-mail válido, único case-insensitive (até 150 caracteres).
  - `senha`: string obrigatória (8–72 caracteres).
  - `telefone`: string obrigatória contendo **exatamente 12 dígitos numéricos** (até 20 caracteres com máscara).
- **Retorna (`201 Created`):** Define cookie `Set-Cookie: token=...; HttpOnly` e retorna:
  ```json
  {
    "mensagem": "Usuário cadastrado com sucesso.",
    "usuario": {
      "id_cliente": 3,
      "nome": "João Pescador",
      "email": "joao@email.com",
      "telefone": "55 11 9876-5432",
      "adm": false,
      "ativo": true,
      "link_imagem": null
    }
  }
  ```
- **Erros comuns:** `400` (validação), `409` (`EMAIL_DUPLICADO`).

#### `POST /api/login`
Autentica um usuário existente e define o cookie `httpOnly` `token`.
- **Acesso:** Público
- **Espera receber (`application/json`):**
  ```json
  {
    "email": "cliente@fishstore.com",
    "senha": "Cliente@123"
  }
  ```
- **Retorna (`200 OK`):** Define cookie `Set-Cookie: token=...; HttpOnly` e retorna:
  ```json
  {
    "mensagem": "Login realizado com sucesso.",
    "usuario": {
      "id_cliente": 2,
      "nome": "Cliente Fish Store",
      "email": "cliente@fishstore.com",
      "telefone": "551188888888",
      "adm": false,
      "ativo": true,
      "link_imagem": null
    }
  }
  ```
- **Erros comuns:** `400` (campos ausentes), `401` (`CREDENCIAIS_INVALIDAS`), `403` (`CONTA_INATIVA`).

#### `POST /api/logout`
Revoga o token salvo no banco e limpa o cookie `token`.
- **Acesso:** Autenticado
- **Espera receber:** Cookie `token` válido. Sem corpo obrigatório.
- **Retorna (`200 OK`):**
  ```json
  {
    "mensagem": "Logout realizado com sucesso."
  }
  ```

#### `GET /api/usuario/perfil`
Consulta os dados do usuário autenticado.
- **Acesso:** Autenticado
- **Espera receber:** Cookie `token` válido.
- **Retorna (`200 OK`):**
  ```json
  {
    "id_cliente": 2,
    "nome": "Cliente Fish Store",
    "email": "cliente@fishstore.com",
    "telefone": "551188888888",
    "adm": false,
    "ativo": true,
    "link_imagem": null
  }
  ```

#### `PUT /api/usuario`
Atualiza dados cadastrais do próprio usuário autenticado.
- **Acesso:** Autenticado
- **Espera receber (`application/json`):** Campos opcionais (o que não for enviado mantém o valor atual):
  ```json
  {
    "nome": "Novo Nome",
    "email": "novo@email.com",
    "telefone": "55 21 9123-4567"
  }
  ```
  - `telefone`, se enviado, deve conter exatamente 12 dígitos numéricos.
- **Retorna (`200 OK`):** Objeto atualizado do usuário (mesmo formato de `GET /api/usuario/perfil`).
- **Erros comuns:** `400` (dados inválidos), `409` (`EMAIL_DUPLICADO`).

#### `POST /api/usuario/perfil/imagem`
Faz upload da foto de perfil via `multipart/form-data`.
- **Acesso:** Autenticado
- **Espera receber (`multipart/form-data`):** Campo `imagem` (ou `file`) do tipo arquivo (`.jpg`, `.jpeg`, `.png` ou `.webp`, até 2 MB).
- **Retorna (`200 OK`):**
  ```json
  {
    "link_imagem": "http://localhost:3000/uploads/usuarios/uuid.png"
  }
  ```
- **Erros comuns:** `400` (`ARQUIVO_OBRIGATORIO` ou `FORMATO_ARQUIVO_INVALIDO`), `413` (`ARQUIVO_MUITO_GRANDE`).

#### `PATCH /api/usuario/imagem`
Atualiza a foto de perfil enviando arquivo (`multipart/form-data`) ou URL/remoção (`application/json`).
- **Acesso:** Autenticado
- **Espera receber:**
  - `multipart/form-data` com campo `imagem` (ou `file`), **ou**
  - `application/json`: `{ "link_imagem": "https://exemplo.com/foto.png" }` ou `{ "link_imagem": null }`.
- **Retorna (`200 OK`):**
  ```json
  {
    "link_imagem": "https://exemplo.com/foto.png"
  }
  ```

#### `DELETE /api/usuario/perfil/imagem`
Remove a foto de perfil personalizada (e exclui o arquivo local se houver).
- **Acesso:** Autenticado
- **Espera receber:** Cookie `token` válido.
- **Retorna (`200 OK`):**
  ```json
  {
    "link_imagem": null
  }
  ```

#### `DELETE /api/usuario`
Encerra a própria conta. Se o usuário possuir pedidos vinculados, realiza inativação lógica (`ativo = false`) e revoga o token; caso contrário, exclui fisicamente. Limpa o cookie `token`.
- **Acesso:** Autenticado
- **Espera receber:** Cookie `token` válido.
- **Retorna (`200 OK`):**
  ```json
  {
    "inativado": true,
    "mensagem": "Usuário inativado com sucesso pois possui pedidos vinculados."
  }
  ```

#### `GET /api/usuario`
Lista todos os usuários cadastrados.
- **Acesso:** Admin (`adm = true`)
- **Espera receber:** Cookie `token` de administrador.
- **Retorna (`200 OK`):** Array de objetos públicos de usuário (`id_cliente`, `nome`, `email`, `telefone`, `adm`, `ativo`, `link_imagem`).

#### `PATCH /api/usuario/:id_cliente/status`
Ativa ou inativa um usuário. Ao inativar (`ativo: false`), revoga o token ativo imediatamente.
- **Acesso:** Admin (`adm = true`)
- **Espera receber:** Path param `id_cliente` (inteiro positivo) e JSON:
  ```json
  {
    "ativo": false
  }
  ```
- **Retorna (`200 OK`):** Objeto atualizado do usuário com o novo valor de `ativo`.

#### `DELETE /api/usuario/:id_cliente`
Exclui usuário sem pedidos ou inativa (`ativo = false`) caso tenha pedidos vinculados (RN04).
- **Acesso:** Admin (`adm = true`)
- **Espera receber:** Path param `id_cliente` (inteiro positivo).
- **Retorna (`200 OK`):**
  ```json
  {
    "inativado": false,
    "mensagem": "Usuário excluído com sucesso."
  }
  ```

---

### 3. Endereços do Cliente

> Todas as rotas exigem usuário autenticado e que `:id_cliente` na URL corresponda ao usuário do cookie (`403` caso contrário).

#### `GET /api/clientes/:id_cliente/enderecos`
- **Acesso:** Cliente dono
- **Espera receber:** Path param `id_cliente`.
- **Retorna (`200 OK`):** Array de endereços:
  ```json
  [
    {
      "id_endereco": 1,
      "id_cliente": 2,
      "cep": "12345678",
      "cidade": "Cidade da Pesca",
      "uf": "RJ",
      "bairro": "Centro",
      "logradouro": "Rua do Lago",
      "numero": "100"
    }
  ]
  ```

#### `GET /api/clientes/:id_cliente/enderecos/:id_endereco`
- **Acesso:** Cliente dono
- **Espera receber:** Path params `id_cliente` e `id_endereco`.
- **Retorna (`200 OK`):** Objeto `EnderecoCliente` (ou `404` se não existir/pertencer a outro cliente).

#### `POST /api/clientes/:id_cliente/enderecos`
- **Acesso:** Cliente dono
- **Espera receber (`application/json`):**
  ```json
  {
    "cep": "12345-678",
    "cidade": "Cidade da Pesca",
    "uf": "RJ",
    "bairro": "Centro",
    "logradouro": "Rua do Lago",
    "numero": "100"
  }
  ```
  - `cep`: 8 dígitos (aceita com ou sem hífen, normalizado sem hífen).
  - `uf`: 2 letras (normalizadas em maiúsculas).
  - `cidade` (<= 100), `bairro` (<= 100), `logradouro` (<= 150), `numero` (<= 20): obrigatórios.
- **Retorna (`201 Created`):** Objeto do endereço criado com `id_endereco`.

#### `PUT /api/clientes/:id_cliente/enderecos/:id_endereco`
Atualiza um endereço existente (sem alterar snapshots `endereco_compra` de pedidos já realizados).
- **Acesso:** Cliente dono
- **Espera receber:** Path params `id_cliente`, `id_endereco` e JSON completo do endereço (mesmos campos do `POST`).
- **Retorna (`204 No Content`):** Corpo vazio.

#### `DELETE /api/clientes/:id_cliente/enderecos/:id_endereco`
Remove um endereço do cadastro do cliente (sem alterar snapshots `endereco_compra` antigos).
- **Acesso:** Cliente dono
- **Espera receber:** Path params `id_cliente` e `id_endereco`.
- **Retorna (`204 No Content`):** Corpo vazio.

---

### 4. Categorias

#### `GET /api/categorias`
- **Acesso:** Público
- **Espera receber:** Nenhum parâmetro.
- **Retorna (`200 OK`):**
  ```json
  [
    { "id_categoria": 1, "nome": "vara de pesca" }
  ]
  ```

#### `GET /api/categorias/:id`
- **Acesso:** Público
- **Espera receber:** Path param `id` (inteiro positivo).
- **Retorna (`200 OK`):** `{ "id_categoria": 1, "nome": "vara de pesca" }` (ou `404`).

#### `POST /api/categorias`
- **Acesso:** Admin
- **Espera receber (`application/json`):** `{ "nome": "Iscas" }` (`trim()`, obrigatório, máximo 100 caracteres, único case-insensitive).
- **Retorna (`201 Created`):**
  ```json
  {
    "mensagem": "Categoria cadastrada com sucesso.",
    "categoria": { "id_categoria": 5, "nome": "Iscas" }
  }
  ```
- **Erros comuns:** `400` (nome inválido), `409` (categoria já existente).

#### `PUT /api/categorias/:id`
- **Acesso:** Admin
- **Espera receber:** Path param `id` e JSON `{ "nome": "Novo Nome" }`.
- **Retorna (`200 OK`):** `{ "mensagem": "Categoria atualizada com sucesso." }` (`409` se nome duplicado).

#### `DELETE /api/categorias/:id`
- **Acesso:** Admin
- **Espera receber:** Path param `id`.
- **Retorna (`200 OK`):** `{ "mensagem": "Categoria excluída com sucesso." }`
- **Erros comuns:** `409` (bloqueada se houver qualquer produto vinculado à categoria).

---

### 5. Produtos e Imagens

#### `GET /api/produtos`
Lista produtos da vitrine pública com `status = 'ativo'` (incluindo itens com `estoque = 0`, para exibição de esgotado), já trazendo `imagens` e `disponivel`.
- **Acesso:** Público
- **Espera receber (Query params opcionais):**
  - `busca`: texto pesquisado em `nome` e `descricao` (case-insensitive)
  - `id_categoria`: inteiro positivo
  - `page`: número da página (`>= 1`)
  - `size`: itens por página (`1` a `100`) — quando paginado, retorna o total no header `X-Total-Count`
- **Retorna (`200 OK`):**
  ```json
  [
    {
      "id_produto": 1,
      "nome": "Vara de pesca topzera",
      "descricao": "Vara de pesca leve e resistente.",
      "preco_unidade": 2199.99,
      "preco_final_unidade": 1999.99,
      "desconto": 200,
      "id_categoria": 1,
      "estoque": 20,
      "status": "ativo",
      "disponivel": true,
      "imagens": [
        { "id_img_produto": 1, "id_produto": 1, "url_img": "...", "capa": true }
      ]
    }
  ]
  ```

#### `GET /api/produtos/:id_produto`
Retorna os detalhes de um produto ativo (`404` se não existir ou estiver `inativo`).
- **Acesso:** Público
- **Espera receber:** Path param `id_produto`.
- **Retorna (`200 OK`):** Objeto completo do produto com `disponivel` e `imagens` (capa em destaque primeiro).

#### `GET /api/produtos/:id_produto/semelhantes`
Retorna até 4 produtos ativos com `estoque > 0`, priorizando a mesma categoria e completando com outros disponíveis.
- **Acesso:** Público
- **Espera receber:** Path param `id_produto`.
- **Retorna (`200 OK`):** Array com até 4 objetos `Produto` (com `imagens` e `disponivel: true`).

#### `GET /api/admin/produtos`
Lista **todos** os produtos (ativos, inativos e sem estoque) para o painel administrativo.
- **Acesso:** Admin
- **Espera receber (Query params opcionais):** `busca`, `id_categoria`, `status` (`ativo` | `inativo`), `page`, `size`.
- **Retorna (`200 OK`):** Array de produtos completos com `imagens` e `disponivel` (e header `X-Total-Count` se paginado).

#### `GET /api/admin/produtos/:id_produto`
Busca qualquer produto (ativo ou inativo) para edição no painel administrativo.
- **Acesso:** Admin
- **Espera receber:** Path param `id_produto`.
- **Retorna (`200 OK`):** Objeto completo do produto com `disponivel` e `imagens`.

#### `POST /api/produtos`
Cadastra um novo produto. O servidor calcula automaticamente `preco_final_unidade = preco_unidade - desconto`.
- **Acesso:** Admin
- **Espera receber (`application/json`):**
  ```json
  {
    "nome": "Vara Carbono",
    "descricao": "Opcional",
    "preco_unidade": 300,
    "desconto": 50,
    "id_categoria": 1,
    "estoque": 10,
    "status": "ativo"
  }
  ```
  - `preco_unidade >= 0`, `desconto >= 0` (padrão `0`) e `desconto <= preco_unidade`.
  - `estoque` inteiro `>= 0`; `status`: `'ativo'` (padrão) ou `'inativo'`.
- **Retorna (`201 Created`):**
  ```json
  {
    "mensagem": "Produto cadastrado com sucesso.",
    "produto": { "...": "...", "preco_final_unidade": 250, "imagens": [], "disponivel": true }
  }
  ```

#### `PUT /api/produtos/:id_produto`
Atualiza dados do produto e recalcula `preco_final_unidade = preco_unidade - desconto`.
- **Acesso:** Admin
- **Espera receber:** Path param `id_produto` e JSON parcial ou completo (`nome`, `descricao`, `preco_unidade`, `desconto`, `id_categoria`, `estoque`, `status`).
- **Retorna (`200 OK`):** `{ "mensagem": "Produto atualizado com sucesso.", "produto": { ... } }`.

#### `PATCH /api/produtos/:id_produto/status`
Ativa ou inativa logicamente um produto.
- **Acesso:** Admin
- **Espera receber:** Path param `id_produto` e JSON `{ "status": "ativo" }` ou `{ "status": "inativo" }`.
- **Retorna (`200 OK`):** `{ "mensagem": "Status atualizado para 'inativo' com sucesso.", "status": "inativo" }`.

#### `PATCH /api/produtos/:id_produto/estoque`
Atualiza diretamente a quantidade em estoque.
- **Acesso:** Admin
- **Espera receber:** Path param `id_produto` e JSON `{ "estoque": 15 }` (inteiro `>= 0`).
- **Retorna (`200 OK`):** `{ "mensagem": "Estoque atualizado com sucesso.", "estoque": 15 }`.

#### `DELETE /api/produtos/:id_produto`
Exclui fisicamente o produto (e suas imagens) se não houver pedidos vinculados; caso haja pedidos vinculados, executa soft delete (`status = 'inativo'`).
- **Acesso:** Admin
- **Espera receber:** Path param `id_produto`.
- **Retorna (`200 OK`):**
  - Sem pedidos: `{ "mensagem": "Produto deletado com sucesso." }`
  - Com pedidos: `{ "mensagem": "Produto inativado com sucesso pois possui pedidos vinculados.", "status": "inativo" }`

#### `GET /api/produtos/:id_produto/imagens`
Lista as imagens do produto (capa primeiro).
- **Acesso:** Público
- **Espera receber:** Path param `id_produto`.
- **Retorna (`200 OK`):** Array de `{ id_img_produto, id_produto, url_img, capa }`.

#### `POST /api/produtos/:id_produto/imagens`
Adiciona uma imagem ao produto (máximo de 4 por produto). Se for a primeira imagem ou se `capa: true`, define como capa e desmarca as demais.
- **Acesso:** Admin
- **Espera receber:** Path param `id_produto` +
  - `multipart/form-data`: campo `imagem` (ou `file`) `.jpg/.jpeg/.png/.webp` até 2 MB e campo opcional `capa` (`"true"` | `"false"`), **ou**
  - `application/json`: `{ "url_img": "https://...", "capa": true }`.
- **Retorna (`201 Created`):** `{ "mensagem": "Imagem cadastrada com sucesso.", "imagem": { ... } }`.
- **Erros comuns:** `413` (> 2 MB), `422` (`LIMITE_IMAGENS_EXCEDIDO` ao tentar inserir a 5ª imagem).

#### `PATCH /api/produtos/:id_produto/imagens/:id_img_produto/capa`
Define uma imagem existente como capa do produto e desmarca automaticamente as outras.
- **Acesso:** Admin
- **Espera receber:** Path params `id_produto` e `id_img_produto`.
- **Retorna (`200 OK`):** `{ "mensagem": "Imagem definida como capa com sucesso.", "imagem": { ..., "capa": true } }`.

#### `PUT /api/produtos/:id_produto/imagens`
Substitui todas as imagens do produto (1 a 4 itens, no máximo 1 com `capa: true`).
- **Acesso:** Admin
- **Espera receber:** Path param `id_produto` e JSON:
  ```json
  {
    "imagens": [
      { "url_img": "https://exemplo.com/1.jpg", "capa": true },
      { "url_img": "https://exemplo.com/2.jpg", "capa": false }
    ]
  }
  ```
- **Retorna (`200 OK`):** `{ "mensagem": "Imagens atualizadas com sucesso.", "imagens": [...] }`.
- **Erros comuns:** `422` (`LIMITE_IMAGENS_EXCEDIDO` se > 4 imagens).

#### `DELETE /api/produtos/:id_produto/imagens/:id_img_produto`
Exclui uma imagem (e remove o arquivo local se aplicável). Se a imagem excluída for a capa, promove automaticamente a próxima imagem restante.
- **Acesso:** Admin
- **Espera receber:** Path params `id_produto` e `id_img_produto`.
- **Retorna (`200 OK`):** `{ "mensagem": "Imagem deletada com sucesso!" }`.

---

### 6. Carrinho de Compras

> Todas as rotas exigem cliente autenticado com `:id_cliente` igual ao usuário do cookie (`403` caso contrário).

#### `GET /api/usuario/:id_cliente/carrinho/itens`
Lista os itens do carrinho com valores atualizados do catálogo e disponibilidade dinâmica.
- **Acesso:** Cliente dono
- **Espera receber:** Path param `id_cliente`.
- **Retorna (`200 OK`):**
  ```json
  [
    {
      "id_item": 1,
      "id_cliente": 2,
      "id_produto": 1,
      "quantidade": 2,
      "nome": "Vara de pesca topzera",
      "preco_unidade": 2199.99,
      "preco_final_unidade": 1999.99,
      "desconto": 200,
      "estoque": 20,
      "status_produto": "disponivel",
      "subtotal": 3999.98,
      "subtotal_bruto": 4399.98,
      "desconto_total": 400,
      "url_img": "http://localhost:3000/uploads/produtos/..."
    }
  ]
  ```
  - `status_produto`: retorna `'disponivel'` se `produto.status === 'ativo'`, `estoque > 0` e `quantidade <= estoque`; caso contrário retorna `'indisponivel'`.

#### `POST /api/usuario/:id_cliente/carrinho/itens`
Adiciona um item ao carrinho. Se o produto já estiver no carrinho, soma as quantidades respeitando o estoque disponível.
- **Acesso:** Cliente dono
- **Espera receber:** Path param `id_cliente` e JSON:
  ```json
  {
    "id_produto": 1,
    "quantidade": 2
  }
  ```
- **Retorna (`201 Created`):** Objeto `ItemCarrinhoDetalhado` atualizado (com `status_produto: "disponivel"`, `subtotal_bruto`, `desconto_total`, `subtotal`).
- **Erros comuns:** `404` (produto não existe), `422` (`PRODUTO_INDISPONIVEL` ou `ESTOQUE_INSUFICIENTE`).

#### `PATCH /api/usuario/:id_cliente/carrinho/itens/:id_item`
Atualiza a quantidade de um item existente no carrinho.
- **Acesso:** Cliente dono
- **Espera receber:** Path params `id_cliente`, `id_item` e JSON `{ "quantidade": 3 }` (inteiro `>= 1` e `<= estoque`).
- **Retorna (`204 No Content`):** Corpo vazio.
- **Erros comuns:** `404`, `422` (`PRODUTO_INDISPONIVEL` ou `ESTOQUE_INSUFICIENTE`).

#### `DELETE /api/usuario/:id_cliente/carrinho/itens/:id_item`
Remove um item específico do carrinho (única ação permitida para itens indisponíveis).
- **Acesso:** Cliente dono
- **Espera receber:** Path params `id_cliente` e `id_item`.
- **Retorna (`204 No Content`):** Corpo vazio.

#### `DELETE /api/usuario/:id_cliente/carrinho/itens`
Remove todos os itens do carrinho do usuário autenticado.
- **Acesso:** Cliente dono
- **Espera receber:** Path param `id_cliente`.
- **Retorna (`204 No Content`):** Corpo vazio.

---

### 7. Compras e Pedidos

#### `POST /api/usuario/:id_cliente/compras`
Finaliza a compra em transação atômica: valida conta ativa, endereço do cliente, estoque (com lock), recalcula `sub_total` (bruto) e `valor_total` (líquido) no servidor, grava snapshot em `endereco_compra` e `item_compra`, baixa estoque e limpa os itens comprados do carrinho. **Não recebe nem exige campos de pagamento.**
- **Acesso:** Cliente dono
- **Espera receber (`application/json`):**
  - Comprando todo o carrinho:
    ```json
    {
      "id_endereco": 1
    }
    ```
  - Ou selecionando itens específicos:
    ```json
    {
      "id_endereco": 1,
      "itens": [
        { "id_produto": 1, "quantidade": 2 }
      ],
      "origem_carrinho": true
    }
    ```
    - `origem_carrinho` (opcional, padrão `true`): quando `true`, remove apenas os produtos comprados do carrinho; quando `false`, preserva o carrinho.
- **Retorna (`201 Created`):**
  ```json
  {
    "id_compra": 10,
    "id_cliente": 2,
    "data": "2026-12-12T23:10:00.000Z",
    "data_entrega": null,
    "status": "Em-aberto",
    "valor_total": 3999.98,
    "sub_total": 4399.98,
    "valor_frete": 0,
    "id_pagamento": 1,
    "nome_cliente": "Cliente Fish Store",
    "endereco": {
      "id_endereco_compra": 10,
      "id_compra": 10,
      "cep": "12345678",
      "cidade": "Cidade da Pesca",
      "uf": "RJ",
      "bairro": "Centro",
      "logradouro": "Rua do Lago",
      "numero": "100"
    },
    "itens": [
      {
        "id_item": 15,
        "id_compra": 10,
        "id_produto": 1,
        "quantidade": 2,
        "preco_unidade": 2199.99,
        "desconto": 200,
        "preco_total_produto": 3999.98,
        "nome_produto": "Vara de pesca topzera",
        "url_img": "..."
      }
    ]
  }
  ```
- **Erros comuns:** `403` (`CONTA_INATIVA`), `404` (endereço/produto não encontrado), `422` (`CARRINHO_VAZIO`, `PRODUTO_INDISPONIVEL`, `ESTOQUE_INSUFICIENTE`).

#### `GET /api/usuario/:id_cliente/compras`
Lista o histórico de pedidos do cliente ordenados por `data DESC`.
- **Acesso:** Cliente dono
- **Espera receber:** Path param `id_cliente`.
- **Retorna (`200 OK`):** Array de objetos `Compra` completos (com `endereco` e `itens`).

#### `GET /api/usuario/:id_cliente/compras/:id_compra`
Consulta os detalhes completos de um pedido do cliente (incluindo snapshot de endereço e itens).
- **Acesso:** Cliente dono
- **Espera receber:** Path params `id_cliente` e `id_compra`.
- **Retorna (`200 OK`):** Objeto `Compra` completo (`404` se não encontrado).

#### `GET /api/usuario/:id_cliente/compras/:id_compra/itens`
Lista apenas os itens de um pedido do cliente.
- **Acesso:** Cliente dono
- **Espera receber:** Path params `id_cliente` e `id_compra`.
- **Retorna (`200 OK`):** Array de `ItemCompra` (`id_item`, `id_compra`, `id_produto`, `quantidade`, `preco_unidade`, `desconto`, `preco_total_produto`, `nome_produto`, `url_img`).

#### `PATCH /api/usuario/:id_cliente/compras/:id_compra/cancelamento`
Cancela um pedido **exclusivamente** se estiver em `'Em-aberto'` e estorna as quantidades para `produto.estoque` na mesma transação.
- **Acesso:** Cliente dono ou Admin
- **Espera receber:** Path params `id_cliente` e `id_compra`. Sem corpo obrigatório.
- **Retorna (`200 OK`):** Objeto `Compra` atualizado com `status: "Cancelado"`.
- **Erros comuns:** `404`, `422` (`TRANSICAO_STATUS_INVALIDA` se já `Entregue` ou `Cancelado`).

#### `GET /api/admin/pedidos`
Lista todos os pedidos da loja ordenados por `data DESC`.
- **Acesso:** Admin
- **Espera receber (Query param opcional):** `?status=Em-aberto` | `Entregue` | `Cancelado`.
- **Retorna (`200 OK`):** Array de objetos `Compra` completos (incluindo `nome_cliente`, `endereco` snapshot e `itens`).

#### `GET /api/admin/pedidos/:id_compra`
Consulta detalhes completos de qualquer pedido da loja.
- **Acesso:** Admin
- **Espera receber:** Path param `id_compra`.
- **Retorna (`200 OK`):** Objeto `Compra` completo (`404` se não existir).

#### `PATCH /api/admin/pedidos/:id_compra/status` e `PATCH /api/usuario/:id_cliente/compras/:id_compra/status`
Atualiza o status de um pedido `'Em-aberto'` para `'Entregue'` (preenche `data_entrega`) ou `'Cancelado'` (estorna estoque). Estados finais (`Entregue` e `Cancelado`) não aceitam novas alterações.
- **Acesso:** Admin
- **Espera receber (`application/json`):**
  ```json
  {
    "status": "Entregue"
  }
  ```
  - Valores aceitos: `"Entregue"` ou `"Cancelado"`.
- **Retorna (`200 OK`):** Objeto `Compra` atualizado (com `data_entrega` em ISO 8601 quando `Entregue`).
- **Erros comuns:** `400` (`STATUS_INVALIDO`), `404`, `422` (`TRANSICAO_STATUS_INVALIDA`).

---

### 8. Legado / Pagamentos

#### `GET /api/pagamentos`
Mantida por compatibilidade para consulta da tabela `tipo_pagamento` (não utilizada no fluxo de checkout).
- **Acesso:** Público
- **Espera receber:** Nenhum parâmetro.
- **Retorna (`200 OK`):** Array de `{ id_pagamento, nome }`.
