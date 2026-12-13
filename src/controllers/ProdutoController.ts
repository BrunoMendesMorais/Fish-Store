import { Request, Response } from 'express';
import ProdutoService, { OpcoesListagemProdutos } from '../services/ProdutoService';
import { ErrorApp } from '../models/Error';
import { responderErro } from '../utils/erroResponse';
import { removerArquivoUploadLocal, validarESalvarImagem } from '../utils/uploadImagem';

function extrairFiltrosListagem(req: Request, incluirStatus = false): OpcoesListagemProdutos {
    const { busca, id_categoria, status, page, size } = req.query;
    const filtros: OpcoesListagemProdutos = {};

    if (typeof busca === 'string' && busca.trim()) {
        filtros.busca = busca.trim();
    }

    if (id_categoria !== undefined && id_categoria !== '') {
        const id = Number(id_categoria);
        if (!Number.isInteger(id) || id <= 0) {
            throw new ErrorApp(400, 'id_categoria inválido.', 'VALIDACAO_INVALIDA');
        }
        filtros.id_categoria = id;
    }

    if (incluirStatus && typeof status === 'string' && status.trim()) {
        const statusTrim = status.trim();
        if (!['ativo', 'inativo'].includes(statusTrim)) {
            throw new ErrorApp(400, "status inválido. Use 'ativo' ou 'inativo'.", 'STATUS_INVALIDO');
        }
        filtros.status = statusTrim;
    }

    if (page !== undefined || size !== undefined) {
        const p = page !== undefined ? Number(page) : 1;
        const s = size !== undefined ? Number(size) : 20;
        if (!Number.isInteger(p) || p <= 0 || !Number.isInteger(s) || s <= 0 || s > 100) {
            throw new ErrorApp(400, 'Parâmetros de paginação inválidos (page >= 1, 1 <= size <= 100).', 'VALIDACAO_INVALIDA');
        }
        filtros.page = p;
        filtros.size = s;
    }

    return filtros;
}

export class ProdutoController {
    async listar(req: Request, res: Response): Promise<Response> {
        try {
            const filtros = extrairFiltrosListagem(req, false);
            const { itens, total } = await ProdutoService.listarProdutosPublico(filtros);
            if (filtros.page !== undefined) {
                res.setHeader('X-Total-Count', String(total));
            }
            return res.status(200).json(itens);
        } catch (erro: unknown) {
            return responderErro(res, erro, 'Erro interno ao listar produtos.');
        }
    }

    async listarAdmin(req: Request, res: Response): Promise<Response> {
        try {
            const filtros = extrairFiltrosListagem(req, true);
            const { itens, total } = await ProdutoService.listarProdutosAdmin(filtros);
            if (filtros.page !== undefined) {
                res.setHeader('X-Total-Count', String(total));
            }
            return res.status(200).json(itens);
        } catch (erro: unknown) {
            return responderErro(res, erro, 'Erro interno ao listar produtos no painel administrativo.');
        }
    }

    async listarPorId(req: Request, res: Response): Promise<Response> {
        try {
            const id = Number(req.params.id_produto);
            if (!Number.isInteger(id) || id <= 0) {
                throw new ErrorApp(400, 'ID inválido.', 'ID_INVALIDO');
            }
            const produto = await ProdutoService.listarProdutoPorIdPublico(id);
            return res.status(200).json(produto);
        } catch (erro: unknown) {
            return responderErro(res, erro, 'Erro interno ao buscar produto.');
        }
    }

    async listarPorIdAdmin(req: Request, res: Response): Promise<Response> {
        try {
            const id = Number(req.params.id_produto);
            if (!Number.isInteger(id) || id <= 0) {
                throw new ErrorApp(400, 'ID inválido.', 'ID_INVALIDO');
            }
            const produto = await ProdutoService.listarProdutoPorIdAdmin(id);
            return res.status(200).json(produto);
        } catch (erro: unknown) {
            return responderErro(res, erro, 'Erro interno ao buscar produto.');
        }
    }

    async listarSemelhantes(req: Request, res: Response): Promise<Response> {
        try {
            const id = Number(req.params.id_produto);
            if (!Number.isInteger(id) || id <= 0) {
                throw new ErrorApp(400, 'ID inválido.', 'ID_INVALIDO');
            }
            const semelhantes = await ProdutoService.listarSemelhantes(id);
            return res.status(200).json(semelhantes);
        } catch (erro: unknown) {
            return responderErro(res, erro, 'Erro interno ao listar produtos semelhantes.');
        }
    }

    async cadastrar(req: Request, res: Response): Promise<Response> {
        try {
            const { nome, descricao, preco_unidade, desconto, id_categoria, estoque, status } = req.body ?? {};

            if (
                typeof nome !== 'string' ||
                !nome.trim() ||
                typeof preco_unidade !== 'number' ||
                !Number.isFinite(preco_unidade) ||
                preco_unidade < 0 ||
                typeof id_categoria !== 'number' ||
                !Number.isInteger(id_categoria) ||
                id_categoria <= 0 ||
                typeof estoque !== 'number' ||
                !Number.isInteger(estoque) ||
                estoque < 0 ||
                (desconto !== undefined && (typeof desconto !== 'number' || !Number.isFinite(desconto) || desconto < 0)) ||
                (descricao !== undefined && descricao !== null && typeof descricao !== 'string') ||
                (status !== undefined && (typeof status !== 'string' || !['ativo', 'inativo'].includes(status.trim())))
            ) {
                throw new ErrorApp(
                    400,
                    'nome, preco_unidade, id_categoria e estoque válidos são obrigatórios.',
                    'VALIDACAO_INVALIDA'
                );
            }

            const produto = await ProdutoService.cadastrar(
                nome.trim(),
                preco_unidade,
                id_categoria,
                estoque,
                typeof desconto === 'number' ? desconto : 0,
                typeof descricao === 'string' ? descricao.trim() : undefined,
                typeof status === 'string' && status.trim() ? status.trim() : 'ativo'
            );

            return res.status(201).json({ mensagem: 'Produto cadastrado com sucesso.', produto });
        } catch (erro: unknown) {
            return responderErro(res, erro, 'Erro interno ao cadastrar produto.');
        }
    }

    async atualizar(req: Request, res: Response): Promise<Response> {
        try {
            const id = Number(req.params.id_produto);
            if (!Number.isInteger(id) || id <= 0) {
                throw new ErrorApp(400, 'ID inválido.', 'ID_INVALIDO');
            }

            const { nome, descricao, preco_unidade, desconto, id_categoria, estoque, status } = req.body ?? {};
            const produtoAtual = await ProdutoService.listarProdutoPorIdAdmin(id);

            const nomeAtualizado = nome === undefined ? produtoAtual.nome : nome;
            const precoUnidadeAtualizado = preco_unidade === undefined ? produtoAtual.preco_unidade : preco_unidade;
            const categoriaAtualizada = id_categoria === undefined ? produtoAtual.id_categoria : id_categoria;
            const estoqueAtualizado = estoque === undefined ? produtoAtual.estoque : estoque;
            const descontoAtualizado = desconto === undefined ? produtoAtual.desconto : desconto;
            const descricaoAtualizada = descricao === undefined ? produtoAtual.descricao : descricao;

            if (
                typeof nomeAtualizado !== 'string' ||
                !nomeAtualizado.trim() ||
                typeof precoUnidadeAtualizado !== 'number' ||
                !Number.isFinite(precoUnidadeAtualizado) ||
                precoUnidadeAtualizado < 0 ||
                typeof categoriaAtualizada !== 'number' ||
                !Number.isInteger(categoriaAtualizada) ||
                categoriaAtualizada <= 0 ||
                typeof estoqueAtualizado !== 'number' ||
                !Number.isInteger(estoqueAtualizado) ||
                estoqueAtualizado < 0 ||
                typeof descontoAtualizado !== 'number' ||
                !Number.isFinite(descontoAtualizado) ||
                descontoAtualizado < 0 ||
                (descricao !== undefined && descricao !== null && typeof descricao !== 'string') ||
                (status !== undefined && (typeof status !== 'string' || !['ativo', 'inativo'].includes(status.trim())))
            ) {
                throw new ErrorApp(
                    400,
                    'Dados inválidos para atualização do produto.',
                    'VALIDACAO_INVALIDA'
                );
            }

            const produto = await ProdutoService.atualizar(
                id,
                nomeAtualizado.trim(),
                precoUnidadeAtualizado,
                categoriaAtualizada,
                estoqueAtualizado,
                descontoAtualizado,
                descricaoAtualizada === null
                    ? null
                    : typeof descricaoAtualizada === 'string'
                        ? descricaoAtualizada.trim()
                        : undefined,
                typeof status === 'string' && status.trim() ? status.trim() : undefined
            );

            return res.status(200).json({ mensagem: 'Produto atualizado com sucesso.', produto });
        } catch (erro: unknown) {
            return responderErro(res, erro, 'Erro interno ao atualizar produto.');
        }
    }

    async deletar(req: Request, res: Response): Promise<Response> {
        try {
            const id = Number(req.params.id_produto);
            if (!Number.isInteger(id) || id <= 0) {
                throw new ErrorApp(400, 'ID inválido.', 'ID_INVALIDO');
            }
            const resultado = await ProdutoService.deletar(id);
            return res.status(200).json(resultado);
        } catch (erro: unknown) {
            return responderErro(res, erro, 'Erro interno ao deletar produto.');
        }
    }

    async atualizarStatus(req: Request, res: Response): Promise<Response> {
        try {
            const id = Number(req.params.id_produto);
            if (!Number.isInteger(id) || id <= 0) {
                throw new ErrorApp(400, 'ID inválido.', 'ID_INVALIDO');
            }
            const { status } = req.body ?? {};
            if (typeof status !== 'string' || !status.trim()) {
                throw new ErrorApp(400, 'O campo status é obrigatório.', 'VALIDACAO_INVALIDA');
            }
            const resultado = await ProdutoService.atualizarStatus(id, status.trim());
            return res.status(200).json(resultado);
        } catch (erro: unknown) {
            return responderErro(res, erro, 'Erro interno ao atualizar status.');
        }
    }

    async atualizarEstoque(req: Request, res: Response): Promise<Response> {
        try {
            const id = Number(req.params.id_produto);
            if (!Number.isInteger(id) || id <= 0) {
                throw new ErrorApp(400, 'ID inválido.', 'ID_INVALIDO');
            }
            const { estoque } = req.body ?? {};
            if (typeof estoque !== 'number' || !Number.isInteger(estoque) || estoque < 0) {
                throw new ErrorApp(
                    400,
                    'O campo estoque é obrigatório e deve ser um inteiro não negativo.',
                    'VALIDACAO_INVALIDA'
                );
            }
            const resultado = await ProdutoService.atualizarEstoque(id, estoque);
            return res.status(200).json(resultado);
        } catch (erro: unknown) {
            return responderErro(res, erro, 'Erro interno ao atualizar estoque.');
        }
    }

    async listarImagens(req: Request, res: Response): Promise<Response> {
        try {
            const id_produto = Number(req.params.id_produto);
            if (!Number.isInteger(id_produto) || id_produto <= 0) {
                throw new ErrorApp(400, 'ID inválido.', 'ID_INVALIDO');
            }
            const imagens = await ProdutoService.listarImagensPorProduto(id_produto);
            return res.status(200).json(imagens);
        } catch (erro: unknown) {
            return responderErro(res, erro, 'Erro interno ao listar imagens.');
        }
    }

    async cadastrarImagem(req: Request, res: Response): Promise<Response> {
        let urlSalva: string | null = null;
        try {
            const id_produto = Number(req.params.id_produto);
            if (!Number.isInteger(id_produto) || id_produto <= 0) {
                throw new ErrorApp(400, 'ID inválido.', 'ID_INVALIDO');
            }

            const rawCapa = req.body?.capa;
            let capa = false;
            if (typeof rawCapa === 'boolean') {
                capa = rawCapa;
            } else if (typeof rawCapa === 'string') {
                if (rawCapa === 'true') capa = true;
                else if (rawCapa !== 'false' && rawCapa !== '') {
                    throw new ErrorApp(400, 'O campo capa deve ser booleano.', 'VALIDACAO_INVALIDA');
                }
            } else if (rawCapa !== undefined) {
                throw new ErrorApp(400, 'O campo capa deve ser booleano.', 'VALIDACAO_INVALIDA');
            }

            if (req.file) {
                urlSalva = await validarESalvarImagem(req.file, 'produtos', req);
                const imagem = await ProdutoService.cadastrarImagem(id_produto, urlSalva, capa);
                return res.status(201).json({ mensagem: 'Imagem cadastrada com sucesso.', imagem });
            }

            const { url_img } = req.body ?? {};
            if (typeof url_img !== 'string' || !url_img.trim() || url_img.trim().length > 500) {
                throw new ErrorApp(
                    400,
                    'Envie um arquivo de imagem (multipart/form-data) ou url_img válido.',
                    'VALIDACAO_INVALIDA'
                );
            }

            const imagem = await ProdutoService.cadastrarImagem(id_produto, url_img.trim(), capa);
            return res.status(201).json({ mensagem: 'Imagem cadastrada com sucesso.', imagem });
        } catch (erro: unknown) {
            if (urlSalva) await removerArquivoUploadLocal(urlSalva);
            return responderErro(res, erro, 'Erro interno ao cadastrar imagem.');
        }
    }

    async definirCapa(req: Request, res: Response): Promise<Response> {
        try {
            const id_produto = Number(req.params.id_produto);
            const id_img_produto = Number(req.params.id_img_produto);
            if (!Number.isInteger(id_produto) || id_produto <= 0 || !Number.isInteger(id_img_produto) || id_img_produto <= 0) {
                throw new ErrorApp(400, 'IDs inválidos.', 'ID_INVALIDO');
            }
            const imagem = await ProdutoService.definirCapa(id_produto, id_img_produto);
            return res.status(200).json({ mensagem: 'Imagem definida como capa com sucesso.', imagem });
        } catch (erro: unknown) {
            return responderErro(res, erro, 'Erro interno ao definir capa.');
        }
    }

    async deletarImagem(req: Request, res: Response): Promise<Response> {
        try {
            const id_produto = Number(req.params.id_produto);
            const id_img_produto = Number(req.params.id_img_produto);
            if (!Number.isInteger(id_produto) || id_produto <= 0 || !Number.isInteger(id_img_produto) || id_img_produto <= 0) {
                throw new ErrorApp(400, 'IDs inválidos.', 'ID_INVALIDO');
            }
            const resultado = await ProdutoService.deletarImagem(id_produto, id_img_produto);
            return res.status(200).json(resultado);
        } catch (erro: unknown) {
            return responderErro(res, erro, 'Erro interno ao deletar imagem.');
        }
    }

    async atualizarImagens(req: Request, res: Response): Promise<Response> {
        try {
            const id_produto = Number(req.params.id_produto);
            if (!Number.isInteger(id_produto) || id_produto <= 0) {
                throw new ErrorApp(400, 'ID inválido.', 'ID_INVALIDO');
            }

            const { imagens } = req.body ?? {};
            if (!Array.isArray(imagens) || imagens.length === 0) {
                throw new ErrorApp(400, 'O campo imagens deve ser um array com ao menos uma imagem.', 'VALIDACAO_INVALIDA');
            }
            if (imagens.length > 4) {
                throw new ErrorApp(422, 'Um produto pode ter no máximo 4 imagens.', 'LIMITE_IMAGENS_EXCEDIDO');
            }

            const imagensValidas = imagens.every(
                (img: any) =>
                    Boolean(img) &&
                    typeof img.url_img === 'string' &&
                    Boolean(img.url_img.trim()) &&
                    img.url_img.trim().length <= 500 &&
                    typeof img.capa === 'boolean'
            );
            if (!imagensValidas) {
                throw new ErrorApp(400, 'Cada imagem deve ter url_img (string) e capa (boolean).', 'VALIDACAO_INVALIDA');
            }

            const resultado = await ProdutoService.atualizarImagens(id_produto, imagens);
            return res.status(200).json({ mensagem: 'Imagens atualizadas com sucesso.', imagens: resultado });
        } catch (erro: unknown) {
            return responderErro(res, erro, 'Erro interno ao atualizar imagens.');
        }
    }
}

export const produtoController = new ProdutoController();
