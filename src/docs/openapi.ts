export const openApiSpec = {
    openapi: '3.0.3',
    info: {
        title: 'Fish Store API',
        version: '1.0.0',
        description: 'API REST do e-commerce Fish Store com autenticação via cookie httpOnly.'
    },
    servers: [
        { url: '/api', description: 'Base da API' }
    ],
    components: {
        securitySchemes: {
            cookieAuth: {
                type: 'apiKey',
                in: 'cookie',
                name: 'token'
            }
        },
        schemas: {
            ErroPadrao: {
                type: 'object',
                properties: {
                    timestamp: { type: 'string', format: 'date-time' },
                    status: { type: 'integer' },
                    codigo: { type: 'string' },
                    mensagem: { type: 'string' },
                    erros: {
                        type: 'array',
                        items: {
                            type: 'object',
                            properties: {
                                campo: { type: 'string' },
                                mensagem: { type: 'string' }
                            }
                        }
                    }
                }
            }
        }
    },
    paths: {
        '/usuario': {
            post: {
                tags: ['Autenticação e Usuários'],
                summary: 'Cadastra cliente (telefone 12 dígitos) e inicia sessão via cookie httpOnly',
                responses: { '201': { description: 'Usuário cadastrado' }, '409': { description: 'E-mail duplicado' } }
            },
            put: {
                tags: ['Autenticação e Usuários'],
                summary: 'Atualiza perfil do usuário autenticado',
                security: [{ cookieAuth: [] }],
                responses: { '200': { description: 'Perfil atualizado' } }
            },
            delete: {
                tags: ['Autenticação e Usuários'],
                summary: 'Encerra/inativa conta do usuário autenticado (RN04)',
                security: [{ cookieAuth: [] }],
                responses: { '200': { description: 'Conta excluída ou inativada' } }
            },
            get: {
                tags: ['Admin - Usuários'],
                summary: 'Lista todos os usuários (Admin)',
                security: [{ cookieAuth: [] }],
                responses: { '200': { description: 'Lista de usuários' } }
            }
        },
        '/login': {
            post: {
                tags: ['Autenticação e Usuários'],
                summary: 'Autentica e define cookie httpOnly',
                responses: { '200': { description: 'Login realizado' }, '401': { description: 'Credenciais inválidas' }, '403': { description: 'Conta inativa' } }
            }
        },
        '/logout': {
            post: {
                tags: ['Autenticação e Usuários'],
                summary: 'Revoga token e limpa cookie',
                security: [{ cookieAuth: [] }],
                responses: { '200': { description: 'Logout realizado' } }
            }
        },
        '/usuario/perfil': {
            get: {
                tags: ['Autenticação e Usuários'],
                summary: 'Retorna perfil do usuário autenticado',
                security: [{ cookieAuth: [] }],
                responses: { '200': { description: 'Dados do usuário' } }
            }
        },
        '/usuario/perfil/imagem': {
            post: {
                tags: ['Autenticação e Usuários'],
                summary: 'Upload multipart (.jpg, .jpeg, .png, .webp até 2 MB) da foto de perfil',
                security: [{ cookieAuth: [] }],
                responses: { '200': { description: 'Foto atualizada' }, '413': { description: 'Arquivo > 2 MB' } }
            },
            delete: {
                tags: ['Autenticação e Usuários'],
                summary: 'Remove foto de perfil',
                security: [{ cookieAuth: [] }],
                responses: { '200': { description: 'Foto removida' } }
            }
        },
        '/usuario/{id_cliente}/status': {
            patch: {
                tags: ['Admin - Usuários'],
                summary: 'Ativa ou inativa usuário (Admin)',
                security: [{ cookieAuth: [] }],
                parameters: [{ name: 'id_cliente', in: 'path', required: true, schema: { type: 'integer' } }],
                responses: { '200': { description: 'Status atualizado' } }
            }
        },
        '/usuario/{id_cliente}': {
            delete: {
                tags: ['Admin - Usuários'],
                summary: 'Exclui ou inativa usuário com pedidos vinculados (Admin)',
                security: [{ cookieAuth: [] }],
                parameters: [{ name: 'id_cliente', in: 'path', required: true, schema: { type: 'integer' } }],
                responses: { '200': { description: 'Operação concluída' } }
            }
        },
        '/clientes/{id_cliente}/enderecos': {
            get: {
                tags: ['Endereços'],
                summary: 'Lista endereços do cliente',
                security: [{ cookieAuth: [] }],
                parameters: [{ name: 'id_cliente', in: 'path', required: true, schema: { type: 'integer' } }],
                responses: { '200': { description: 'Lista de endereços' } }
            },
            post: {
                tags: ['Endereços'],
                summary: 'Cadastra novo endereço',
                security: [{ cookieAuth: [] }],
                parameters: [{ name: 'id_cliente', in: 'path', required: true, schema: { type: 'integer' } }],
                responses: { '201': { description: 'Endereço criado' } }
            }
        },
        '/clientes/{id_cliente}/enderecos/{id_endereco}': {
            get: {
                tags: ['Endereços'],
                summary: 'Busca endereço por ID',
                security: [{ cookieAuth: [] }],
                parameters: [
                    { name: 'id_cliente', in: 'path', required: true, schema: { type: 'integer' } },
                    { name: 'id_endereco', in: 'path', required: true, schema: { type: 'integer' } }
                ],
                responses: { '200': { description: 'Endereço' } }
            },
            put: {
                tags: ['Endereços'],
                summary: 'Atualiza endereço',
                security: [{ cookieAuth: [] }],
                parameters: [
                    { name: 'id_cliente', in: 'path', required: true, schema: { type: 'integer' } },
                    { name: 'id_endereco', in: 'path', required: true, schema: { type: 'integer' } }
                ],
                responses: { '204': { description: 'Atualizado' } }
            },
            delete: {
                tags: ['Endereços'],
                summary: 'Remove endereço',
                security: [{ cookieAuth: [] }],
                parameters: [
                    { name: 'id_cliente', in: 'path', required: true, schema: { type: 'integer' } },
                    { name: 'id_endereco', in: 'path', required: true, schema: { type: 'integer' } }
                ],
                responses: { '204': { description: 'Removido' } }
            }
        },
        '/categorias': {
            get: { tags: ['Categorias'], summary: 'Lista categorias', responses: { '200': { description: 'Lista de categorias' } } },
            post: { tags: ['Admin - Categorias'], summary: 'Cria categoria', security: [{ cookieAuth: [] }], responses: { '201': { description: 'Criada' }, '409': { description: 'Duplicada' } } }
        },
        '/categorias/{id}': {
            get: { tags: ['Categorias'], summary: 'Busca categoria por ID', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }], responses: { '200': { description: 'Categoria' } } },
            put: { tags: ['Admin - Categorias'], summary: 'Atualiza categoria', security: [{ cookieAuth: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }], responses: { '200': { description: 'Atualizada' } } },
            delete: { tags: ['Admin - Categorias'], summary: 'Exclui categoria sem produtos', security: [{ cookieAuth: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }], responses: { '200': { description: 'Excluída' }, '409': { description: 'Possui produtos' } } }
        },
        '/produtos': {
            get: {
                tags: ['Produtos'],
                summary: 'Lista produtos ativos (inclui estoque 0) com filtros ?busca=, ?id_categoria=, ?page=, ?size=',
                parameters: [
                    { name: 'busca', in: 'query', schema: { type: 'string' } },
                    { name: 'id_categoria', in: 'query', schema: { type: 'integer' } },
                    { name: 'page', in: 'query', schema: { type: 'integer' } },
                    { name: 'size', in: 'query', schema: { type: 'integer' } }
                ],
                responses: { '200': { description: 'Lista de produtos ativos' } }
            },
            post: {
                tags: ['Admin - Produtos'],
                summary: 'Cadastra produto (preco_final_unidade calculado no servidor)',
                security: [{ cookieAuth: [] }],
                responses: { '201': { description: 'Produto cadastrado' } }
            }
        },
        '/produtos/{id_produto}': {
            get: {
                tags: ['Produtos'],
                summary: 'Detalhes públicos de produto ativo',
                parameters: [{ name: 'id_produto', in: 'path', required: true, schema: { type: 'integer' } }],
                responses: { '200': { description: 'Produto' }, '404': { description: 'Não encontrado ou inativo' } }
            },
            put: {
                tags: ['Admin - Produtos'],
                summary: 'Atualiza produto (recalcula preco_final_unidade)',
                security: [{ cookieAuth: [] }],
                parameters: [{ name: 'id_produto', in: 'path', required: true, schema: { type: 'integer' } }],
                responses: { '200': { description: 'Atualizado' } }
            },
            delete: {
                tags: ['Admin - Produtos'],
                summary: 'Exclui ou inativa produto se vinculado a pedido (RN12)',
                security: [{ cookieAuth: [] }],
                parameters: [{ name: 'id_produto', in: 'path', required: true, schema: { type: 'integer' } }],
                responses: { '200': { description: 'Excluído ou inativado' } }
            }
        },
        '/produtos/{id_produto}/semelhantes': {
            get: {
                tags: ['Produtos'],
                summary: 'Lista até 4 produtos semelhantes disponíveis',
                parameters: [{ name: 'id_produto', in: 'path', required: true, schema: { type: 'integer' } }],
                responses: { '200': { description: 'Produtos semelhantes' } }
            }
        },
        '/admin/produtos': {
            get: {
                tags: ['Admin - Produtos'],
                summary: 'Lista todos os produtos (ativos, inativos e sem estoque)',
                security: [{ cookieAuth: [] }],
                responses: { '200': { description: 'Lista completa' } }
            }
        },
        '/admin/produtos/{id_produto}': {
            get: {
                tags: ['Admin - Produtos'],
                summary: 'Busca qualquer produto (ativo ou inativo) para edição',
                security: [{ cookieAuth: [] }],
                parameters: [{ name: 'id_produto', in: 'path', required: true, schema: { type: 'integer' } }],
                responses: { '200': { description: 'Produto' } }
            }
        },
        '/produtos/{id_produto}/imagens': {
            get: { tags: ['Produtos'], summary: 'Lista imagens do produto', parameters: [{ name: 'id_produto', in: 'path', required: true, schema: { type: 'integer' } }], responses: { '200': { description: 'Imagens' } } },
            post: { tags: ['Admin - Produtos'], summary: 'Adiciona imagem (multipart ou url_img), máximo 4', security: [{ cookieAuth: [] }], parameters: [{ name: 'id_produto', in: 'path', required: true, schema: { type: 'integer' } }], responses: { '201': { description: 'Imagem adicionada' }, '422': { description: 'Limite de 4 imagens' } } }
        },
        '/produtos/{id_produto}/imagens/{id_img_produto}/capa': {
            patch: {
                tags: ['Admin - Produtos'],
                summary: 'Define imagem como capa',
                security: [{ cookieAuth: [] }],
                parameters: [
                    { name: 'id_produto', in: 'path', required: true, schema: { type: 'integer' } },
                    { name: 'id_img_produto', in: 'path', required: true, schema: { type: 'integer' } }
                ],
                responses: { '200': { description: 'Capa atualizada' } }
            }
        },
        '/produtos/{id_produto}/imagens/{id_img_produto}': {
            delete: {
                tags: ['Admin - Produtos'],
                summary: 'Exclui imagem e promove outra capa automaticamente se necessário',
                security: [{ cookieAuth: [] }],
                parameters: [
                    { name: 'id_produto', in: 'path', required: true, schema: { type: 'integer' } },
                    { name: 'id_img_produto', in: 'path', required: true, schema: { type: 'integer' } }
                ],
                responses: { '200': { description: 'Imagem excluída' } }
            }
        },
        '/usuario/{id_cliente}/carrinho/itens': {
            get: {
                tags: ['Carrinho'],
                summary: 'Lista itens do carrinho com status_produto (disponivel | indisponivel) e subtotais',
                security: [{ cookieAuth: [] }],
                parameters: [{ name: 'id_cliente', in: 'path', required: true, schema: { type: 'integer' } }],
                responses: { '200': { description: 'Itens do carrinho' } }
            },
            post: {
                tags: ['Carrinho'],
                summary: 'Adiciona ou soma item ao carrinho',
                security: [{ cookieAuth: [] }],
                parameters: [{ name: 'id_cliente', in: 'path', required: true, schema: { type: 'integer' } }],
                responses: { '201': { description: 'Item adicionado' }, '422': { description: 'Indisponível ou estoque insuficiente' } }
            },
            delete: {
                tags: ['Carrinho'],
                summary: 'Limpa o carrinho',
                security: [{ cookieAuth: [] }],
                parameters: [{ name: 'id_cliente', in: 'path', required: true, schema: { type: 'integer' } }],
                responses: { '204': { description: 'Carrinho limpo' } }
            }
        },
        '/usuario/{id_cliente}/compras': {
            get: {
                tags: ['Pedidos'],
                summary: 'Lista histórico de pedidos do cliente ordenado por data DESC',
                security: [{ cookieAuth: [] }],
                parameters: [{ name: 'id_cliente', in: 'path', required: true, schema: { type: 'integer' } }],
                responses: { '200': { description: 'Pedidos' } }
            },
            post: {
                tags: ['Pedidos'],
                summary: 'Finaliza compra (sem necessidade de pagamento)',
                security: [{ cookieAuth: [] }],
                parameters: [{ name: 'id_cliente', in: 'path', required: true, schema: { type: 'integer' } }],
                responses: { '201': { description: 'Compra criada com status Em-aberto' }, '422': { description: 'Estoque insuficiente ou carrinho vazio' } }
            }
        },
        '/usuario/{id_cliente}/compras/{id_compra}': {
            get: {
                tags: ['Pedidos'],
                summary: 'Detalhes completos do pedido (com endereço snapshot e itens)',
                security: [{ cookieAuth: [] }],
                parameters: [
                    { name: 'id_cliente', in: 'path', required: true, schema: { type: 'integer' } },
                    { name: 'id_compra', in: 'path', required: true, schema: { type: 'integer' } }
                ],
                responses: { '200': { description: 'Detalhes do pedido' } }
            }
        },
        '/usuario/{id_cliente}/compras/{id_compra}/cancelamento': {
            patch: {
                tags: ['Pedidos'],
                summary: 'Cancela pedido Em-aberto e estorna estoque',
                security: [{ cookieAuth: [] }],
                parameters: [
                    { name: 'id_cliente', in: 'path', required: true, schema: { type: 'integer' } },
                    { name: 'id_compra', in: 'path', required: true, schema: { type: 'integer' } }
                ],
                responses: { '200': { description: 'Pedido cancelado' }, '422': { description: 'Status inválido' } }
            }
        },
        '/admin/pedidos': {
            get: {
                tags: ['Admin - Pedidos'],
                summary: 'Lista todos os pedidos (filtro opcional ?status=Em-aberto|Entregue|Cancelado)',
                security: [{ cookieAuth: [] }],
                parameters: [{ name: 'status', in: 'query', schema: { type: 'string', enum: ['Em-aberto', 'Entregue', 'Cancelado'] } }],
                responses: { '200': { description: 'Lista de pedidos' } }
            }
        },
        '/admin/pedidos/{id_compra}': {
            get: {
                tags: ['Admin - Pedidos'],
                summary: 'Detalhes completos de qualquer pedido (Admin)',
                security: [{ cookieAuth: [] }],
                parameters: [{ name: 'id_compra', in: 'path', required: true, schema: { type: 'integer' } }],
                responses: { '200': { description: 'Pedido completo' } }
            }
        },
        '/admin/pedidos/{id_compra}/status': {
            patch: {
                tags: ['Admin - Pedidos'],
                summary: 'Atualiza pedido Em-aberto para Entregue (grava data_entrega) ou Cancelado (estorna estoque)',
                security: [{ cookieAuth: [] }],
                parameters: [{ name: 'id_compra', in: 'path', required: true, schema: { type: 'integer' } }],
                responses: { '200': { description: 'Status atualizado' }, '422': { description: 'Pedido já finalizado' } }
            }
        }
    }
};
