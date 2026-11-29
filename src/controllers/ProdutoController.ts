import { Request, Response } from 'express'
import ProdutoService from '../services/ProdutoService'

export class ProdutoController{
    async listar(req: Request, res: Response): Promise<Response>{
        try{
            const {id_categoria} = req.query

            if (id_categoria){
                const id = Number(id_categoria)
                if(isNaN(id)){
                    return res.status(400).json({ mensagem: "id_categoria inválido." })
                }
                const produtos = await ProdutoService.listarProdutosPorCategoria(id)
                return res.status(200).json(produtos)
            }

            const produtos = await ProdutoService.listarProdutos()
            return res.status(200).json(produtos)
        } catch(erro: unknown){
            const mensagem = erro instanceof Error ? erro.message : "Erro interno ao listar produtos."
            return res.status(500).json({ mensagem })
        }
    }

    async listarPorId(req: Request, res: Response): Promise<Response>{
        try{
            const id = Number(req.params.id_produto)

            if(isNaN(id)){
                return res.status(400).json({ mensagem: "ID inválido." })
            }

            const produto = await ProdutoService.listarProdutoPorId(id)
            return res.status(200).json(produto)
        } catch(erro: unknown){
            const mensagem = erro instanceof Error ? erro.message : "Erro interno ao buscar produto."
            const status = mensagem === "Produto não encontrado" ? 404 : 500
            return res.status(status).json({ mensagem })
        }
    }

    async cadastrar(req: Request, res: Response): Promise<Response>{
        try {
            const { nome, descricao, preco_unidade, preco_final_unidade, desconto, id_categoria, estoque, status } = req.body

            if(
                typeof nome !== "string" || !nome.trim() ||
                typeof preco_unidade !== "number" ||
                typeof preco_final_unidade !== "number" ||
                typeof id_categoria !== "number" ||
                typeof estoque !== "number"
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
            return res.status(500).json({ mensagem })
        }
    }

    async atualizar(req: Request, res: Response): Promise<Response>{
        try{
            const id = Number(req.params.id_produto)

            if(isNaN(id)){
                return res.status(400).json({ mensagem: "ID inválido." })
            }

            const { nome, descricao, preco_unidade, preco_final_unidade, desconto, id_categoria, estoque, status } = req.body

            if(
                typeof nome !== "string" || !nome.trim() ||
                typeof preco_unidade !== "number" ||
                typeof preco_final_unidade !== "number" ||
                typeof id_categoria !== "number" ||
                typeof estoque !== "number"
            ){
                return res.status(400).json({
                    mensagem: "nome, preco_unidade, preco_final_unidade, id_categoria e estoque são obrigatórios."
                })
            }

            const produto = await ProdutoService.atualizar(
                id,
                nome.trim(),
                preco_unidade,
                preco_final_unidade,
                id_categoria,
                estoque,
                typeof desconto === "number" ? desconto : 0,
                typeof descricao === "string" ? descricao.trim() : undefined,
                typeof status === "string" && status.trim() ? status.trim() : "ativo"
            )

            return res.status(200).json({ mensagem: "Produto atualizado com sucesso.", produto })
        } catch(erro: unknown){
            const mensagem = erro instanceof Error ? erro.message : "Erro interno ao atualizar produto."
            const status = mensagem === "Produto não encontrado" ? 404 : 500
            return res.status(status).json({ mensagem })
        }
    }

    async deletar(req: Request, res: Response): Promise<Response>{
        try{
            const id = Number(req.params.id_produto)

            if(isNaN(id)){
                return res.status(400).json({ mensagem: "ID inválido." })
            }

            const resultado = await ProdutoService.deletar(id)
            return res.status(200).json(resultado)
        } catch(erro: unknown){
            const mensagem = erro instanceof Error ? erro.message : "Erro interno ao deletar produto."
            const status = mensagem === "Produto não encontrado" ? 404 : 500
            return res.status(status).json({ mensagem })
        }
    }

//imagens
    async listarImagens(req: Request, res: Response): Promise<Response>{
        try{
            const id_produto = Number(req.params.id_produto)

            if (isNaN(id_produto)) {
                return res.status(400).json({ mensagem: "ID inválido." })
            }

            const imagens = await ProdutoService.listarImagensPorProduto(id_produto)
            return res.status(200).json(imagens)
        } catch(erro: unknown){
            const mensagem = erro instanceof Error ? erro.message : "Erro interno ao listar imagens."
            const status = mensagem === "Produto não encontrado" ? 404 : 500
            return res.status(status).json({ mensagem })
        }
    }

    async cadastrarImagem(req: Request, res: Response): Promise<Response>{
        try{
            const id_produto = Number(req.params.id_produto)

            if(isNaN(id_produto)){
                return res.status(400).json({ mensagem: "ID inválido." })
            }

            const { url_img, capa } = req.body

            if (typeof url_img !== "string" || !url_img.trim()){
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
            const status = mensagem === "Produto não encontrado" ? 404 : 500
            return res.status(status).json({ mensagem })
        }
    }

    async deletarImagem(req: Request, res: Response): Promise<Response>{
        try{
            const id_produto = Number(req.params.id_produto)
            const id_img_produto = Number(req.params.id_img_produto)

            if(isNaN(id_produto) || isNaN(id_img_produto)){
                return res.status(400).json({ mensagem: "IDs inválidos." })
            }

            const resultado = await ProdutoService.deletarImagem(id_produto, id_img_produto)
            return res.status(200).json(resultado)
        } catch(erro: unknown){
            const mensagem = erro instanceof Error ? erro.message : "Erro interno ao deletar imagem."
            const status = mensagem === "Imagem não encontrada" || mensagem === "Imagem não pertence a este produto" ? 404 : 500
            return res.status(status).json({ mensagem })
        }
    }
}

export const produtoController = new ProdutoController()