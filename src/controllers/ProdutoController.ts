import { Request, Response } from 'express'
import ProdutoService from '../services/ProdutoService'
import { ErrorApp } from '../models/Error'

export class ProdutoController{
    async listar(req: Request, res: Response): Promise<Response>{
        try{
            const {id_categoria} = req.query

            if (id_categoria){
                const id = Number(id_categoria)
                if(!Number.isInteger(id) || id <= 0){
                    return res.status(400).json({ mensagem: "id_categoria inválido." })
                }
                const produtos = await ProdutoService.listarProdutosPorCategoria(id)
                return res.status(200).json(produtos)
            }

            const produtos = await ProdutoService.listarProdutos()
            return res.status(200).json(produtos)
        } catch(erro: unknown){
            const mensagem = erro instanceof Error ? erro.message : "Erro interno ao listar produtos."
            return res.status(erro instanceof ErrorApp ? erro.status : 500).json({ mensagem })
        }
    }

    async listarPorId(req: Request, res: Response): Promise<Response>{
        try{
            const id = Number(req.params.id_produto)

            if(!Number.isInteger(id) || id <= 0){
                return res.status(400).json({ mensagem: "ID inválido." })
            }

            const produto = await ProdutoService.listarProdutoPorId(id)
            return res.status(200).json(produto)
        } catch(erro: unknown){
            const mensagem = erro instanceof Error ? erro.message : "Erro interno ao buscar produto."
            const status = erro instanceof ErrorApp ? erro.status : 500
            return res.status(status).json({ mensagem })
        }
    }

    async cadastrar(req: Request, res: Response): Promise<Response>{
        try {
            const { nome, descricao, preco_unidade, preco_final_unidade, desconto, id_categoria, estoque, status } = req.body ?? {}

            if(
                typeof nome !== "string" || !nome.trim() ||
                typeof preco_unidade !== "number" ||
                !Number.isFinite(preco_unidade) || preco_unidade < 0 ||
                typeof preco_final_unidade !== "number" ||
                !Number.isFinite(preco_final_unidade) || preco_final_unidade < 0 ||
                typeof id_categoria !== "number" ||
                !Number.isInteger(id_categoria) || id_categoria <= 0 ||
                typeof estoque !== "number" ||
                !Number.isInteger(estoque) || estoque < 0 ||
                (desconto !== undefined && (typeof desconto !== "number" || !Number.isFinite(desconto) || desconto < 0)) ||
                (status !== undefined && (typeof status !== "string" || !["ativo", "inativo"].includes(status.trim())))
            ){
                return res.status(400).json({
                    mensagem: "nome, preco_unidade, preco_final_unidade, id_categoria e estoque são obrigatórios."
                })
            }

            const produto = await ProdutoService.cadastrar(
                nome.trim(),
                preco_unidade,
                preco_final_unidade,
                id_categoria,
                estoque,
                typeof desconto === "number" ? desconto : 0,
                typeof descricao === "string" ? descricao.trim() : undefined,
                typeof status === "string" && status.trim() ? status.trim() : "ativo"
            )

            return res.status(201).json({ mensagem: "Produto cadastrado com sucesso.", produto })
        } catch(erro: unknown){
            const mensagem = erro instanceof Error ? erro.message : "Erro interno ao cadastrar produto."
            return res.status(erro instanceof ErrorApp ? erro.status : 500).json({ mensagem })
        }
    }

    async atualizar(req: Request, res: Response): Promise<Response>{
        try{
            const id = Number(req.params.id_produto)

            if(!Number.isInteger(id) || id <= 0){
                return res.status(400).json({ mensagem: "ID inválido." })
            }

            const { nome, descricao, preco_unidade, preco_final_unidade, desconto, id_categoria, estoque, status } = req.body ?? {}

            const produtoAtual = await ProdutoService.listarProdutoPorId(id)
            const nomeAtualizado = nome === undefined ? produtoAtual.nome : nome
            const precoUnidadeAtualizado = preco_unidade === undefined ? produtoAtual.preco_unidade : preco_unidade
            const precoFinalAtualizado = preco_final_unidade === undefined ? produtoAtual.preco_final_unidade : preco_final_unidade
            const categoriaAtualizada = id_categoria === undefined ? produtoAtual.id_categoria : id_categoria
            const estoqueAtualizado = estoque === undefined ? produtoAtual.estoque : estoque
            const descontoAtualizado = desconto === undefined ? produtoAtual.desconto : desconto
            const descricaoAtualizada = descricao === undefined ? produtoAtual.descricao : descricao

            if(
                typeof nomeAtualizado !== "string" || !nomeAtualizado.trim() ||
                typeof precoUnidadeAtualizado !== "number" || !Number.isFinite(precoUnidadeAtualizado) || precoUnidadeAtualizado < 0 ||
                typeof precoFinalAtualizado !== "number" || !Number.isFinite(precoFinalAtualizado) || precoFinalAtualizado < 0 ||
                typeof categoriaAtualizada !== "number" || !Number.isInteger(categoriaAtualizada) || categoriaAtualizada <= 0 ||
                typeof estoqueAtualizado !== "number" || !Number.isInteger(estoqueAtualizado) || estoqueAtualizado < 0 ||
                typeof descontoAtualizado !== "number" || !Number.isFinite(descontoAtualizado) || descontoAtualizado < 0 ||
                (descricao !== undefined && descricao !== null && typeof descricao !== "string") ||
                (status !== undefined && (typeof status !== "string" || !["ativo", "inativo"].includes(status.trim())))
            ){
                return res.status(400).json({
                    mensagem: "nome, preco_unidade, preco_final_unidade, id_categoria e estoque são obrigatórios."
                })
            }

            const produto = await ProdutoService.atualizar(
                id,
                nomeAtualizado.trim(),
                precoUnidadeAtualizado,
                precoFinalAtualizado,
                categoriaAtualizada,
                estoqueAtualizado,
                descontoAtualizado,
                descricaoAtualizada === null ? undefined : typeof descricaoAtualizada === "string" ? descricaoAtualizada.trim() : undefined,
                typeof status === "string" && status.trim() ? status.trim() : undefined
            )

            return res.status(200).json({ mensagem: "Produto atualizado com sucesso.", produto })
        } catch(erro: unknown){
            const mensagem = erro instanceof Error ? erro.message : "Erro interno ao atualizar produto."
            const status = erro instanceof ErrorApp ? erro.status : 500
            return res.status(status).json({ mensagem })
        }
    }

    async deletar(req: Request, res: Response): Promise<Response>{
        try{
            const id = Number(req.params.id_produto)

            if(!Number.isInteger(id) || id <= 0){
                return res.status(400).json({ mensagem: "ID inválido." })
            }

            const resultado = await ProdutoService.deletar(id)
            return res.status(200).json(resultado)
        } catch(erro: unknown){
            const mensagem = erro instanceof Error ? erro.message : "Erro interno ao deletar produto."
            const status = erro instanceof ErrorApp ? erro.status : 500
            return res.status(status).json({ mensagem })
        }
    }

    async atualizarStatus(req: Request, res: Response): Promise<Response> {
        try {
            const id = Number(req.params.id_produto)
            if (!Number.isInteger(id) || id <= 0) {
                return res.status(400).json({ mensagem: "ID inválido." })
            }
    
            const { status } = req.body ?? {}
            if (typeof status !== "string" || !status.trim()) {
                return res.status(400).json({ mensagem: "O campo status é obrigatório." })
            }
    
            const resultado = await ProdutoService.atualizarStatus(id, status.trim())
            return res.status(200).json(resultado)
        } catch (erro: unknown) {
            const mensagem = erro instanceof Error ? erro.message : "Erro interno ao atualizar status."
            const status = erro instanceof ErrorApp ? erro.status : 500
            return res.status(status).json({ mensagem })
        }
    }
    
    async atualizarEstoque(req: Request, res: Response): Promise<Response>{
        try {
            const id = Number(req.params.id_produto)
            if (!Number.isInteger(id) || id <= 0){
                return res.status(400).json({ mensagem: "ID inválido." })
            }
    
            const { estoque } = req.body ?? {}
    
            if (typeof estoque !== "number" || !Number.isInteger(estoque) || estoque < 0){
                return res.status(400).json({ mensagem: "O campo estoque é obrigatório e deve ser um número." })
            }
    
            const resultado = await ProdutoService.atualizarEstoque(id, estoque)
            return res.status(200).json(resultado)
        } catch (erro: unknown){
            const mensagem = erro instanceof Error ? erro.message : "Erro interno ao atualizar estoque."
            const status = erro instanceof ErrorApp ? erro.status : 500
            return res.status(status).json({ mensagem })
        }
    }
    async listarImagens(req: Request, res: Response): Promise<Response>{
        try{
            const id_produto = Number(req.params.id_produto)

            if (!Number.isInteger(id_produto) || id_produto <= 0) {
                return res.status(400).json({ mensagem: "ID inválido." })
            }

            const imagens = await ProdutoService.listarImagensPorProduto(id_produto)
            return res.status(200).json(imagens)
        } catch(erro: unknown){
            const mensagem = erro instanceof Error ? erro.message : "Erro interno ao listar imagens."
            const status = erro instanceof ErrorApp ? erro.status : 500
            return res.status(status).json({ mensagem })
        }
    }

    async cadastrarImagem(req: Request, res: Response): Promise<Response>{
        try{
            const id_produto = Number(req.params.id_produto)

            if(!Number.isInteger(id_produto) || id_produto <= 0){
                return res.status(400).json({ mensagem: "ID inválido." })
            }

            const { url_img, capa } = req.body ?? {}

            if (typeof url_img !== "string" || !url_img.trim() || url_img.trim().length > 500 || (capa !== undefined && typeof capa !== "boolean")){
                return res.status(400).json({ mensagem: "url_img é obrigatório." })
            }

            const imagem = await ProdutoService.cadastrarImagem(
                id_produto,
                url_img.trim(),
                typeof capa === "boolean" ? capa : false
            )

            return res.status(201).json({ mensagem: "Imagem cadastrada com sucesso.", imagem })
        } catch(erro: unknown){
            const mensagem = erro instanceof Error ? erro.message : "Erro interno ao cadastrar imagem."
            const status = erro instanceof ErrorApp ? erro.status : 500
            return res.status(status).json({ mensagem })
        }
    }

    async deletarImagem(req: Request, res: Response): Promise<Response>{
        try{
            const id_produto = Number(req.params.id_produto)
            const id_img_produto = Number(req.params.id_img_produto)

            if(!Number.isInteger(id_produto) || id_produto <= 0 || !Number.isInteger(id_img_produto) || id_img_produto <= 0){
                return res.status(400).json({ mensagem: "IDs inválidos." })
            }

            const resultado = await ProdutoService.deletarImagem(id_produto, id_img_produto)
            return res.status(200).json(resultado)
        } catch(erro: unknown){
            const mensagem = erro instanceof Error ? erro.message : "Erro interno ao deletar imagem."
            const status = erro instanceof ErrorApp ? erro.status : 500
            return res.status(status).json({ mensagem })
        }
    }

    async atualizarImagens(req: Request, res: Response): Promise<Response>{
        try {
            const id_produto = Number(req.params.id_produto)
            if (!Number.isInteger(id_produto) || id_produto <= 0){
                return res.status(400).json({ mensagem: "ID inválido." })
            }
    
            const { imagens } = req.body ?? {}

            if (!Array.isArray(imagens) || imagens.length === 0){
                return res.status(400).json({ mensagem: "O campo imagens deve ser um array com ao menos uma imagem." })
            }
    
            const imagensValidas = imagens.length <= 4 && imagens.every(
                (img: any) => Boolean(img) && typeof img.url_img === "string" && Boolean(img.url_img.trim()) && img.url_img.trim().length <= 500 && typeof img.capa === "boolean"
            )
            if (!imagensValidas){
                return res.status(400).json({ mensagem: "Cada imagem deve ter url_img (string) e capa (boolean)." })
            }
    
            const resultado = await ProdutoService.atualizarImagens(id_produto, imagens)
            return res.status(200).json({ mensagem: "Imagens atualizadas com sucesso.", imagens: resultado })
        } catch (erro: unknown){
            const mensagem = erro instanceof Error ? erro.message : "Erro interno ao atualizar imagens."
            const status = erro instanceof ErrorApp ? erro.status : 500
            return res.status(status).json({ mensagem })
        }
    }
}

export const produtoController = new ProdutoController()
