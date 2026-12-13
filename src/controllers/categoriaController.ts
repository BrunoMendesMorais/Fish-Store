import { Request, Response } from "express";
import { CategoriaService } from "../services/categoriaService";
import { ErrorApp } from "../models/Error";
import { responderErro } from "../utils/erroResponse";

export class CategoriaController {
    private categoriaService: CategoriaService;

    constructor() {
        this.categoriaService = new CategoriaService();
    }

    async cadastrar(req: Request, res: Response): Promise<Response> {
        try {
            const { nome } = req.body ?? {};
            if (typeof nome !== 'string' || !nome.trim()) {
                throw new ErrorApp(400, 'O nome da categoria é obrigatório.', 'VALIDACAO_INVALIDA', [
                    { campo: 'nome', mensagem: 'O nome da categoria é obrigatório.' }
                ]);
            }

            const categoria = await this.categoriaService.cadastrarCategoria(nome.trim());
            return res.status(201).json({
                mensagem: 'Categoria cadastrada com sucesso.',
                categoria
            });
        } catch (erro: unknown) {
            return responderErro(res, erro, 'Erro interno ao cadastrar categoria.');
        }
    }

    async listar(_req: Request, res: Response): Promise<Response> {
        try {
            const categorias = await this.categoriaService.listarCategorias();
            return res.status(200).json(categorias);
        } catch (erro: unknown) {
            return responderErro(res, erro, 'Erro interno ao listar categorias.');
        }
    }

    async buscarPorId(req: Request, res: Response): Promise<Response> {
        try {
            const id = Number(req.params.id);
            if (!Number.isInteger(id) || id <= 0) {
                throw new ErrorApp(400, 'ID da categoria inválido.', 'ID_INVALIDO');
            }
            const categoria = await this.categoriaService.buscarCategoriaPorId(id);
            return res.status(200).json(categoria);
        } catch (erro: unknown) {
            return responderErro(res, erro, 'Erro interno ao buscar categoria.');
        }
    }

    async atualizar(req: Request, res: Response): Promise<Response> {
        try {
            const id = Number(req.params.id);
            const { nome } = req.body ?? {};

            if (!Number.isInteger(id) || id <= 0) {
                throw new ErrorApp(400, 'ID da categoria inválido.', 'ID_INVALIDO');
            }
            if (typeof nome !== 'string' || !nome.trim()) {
                throw new ErrorApp(400, 'O nome da categoria é obrigatório.', 'VALIDACAO_INVALIDA', [
                    { campo: 'nome', mensagem: 'O nome da categoria é obrigatório.' }
                ]);
            }

            await this.categoriaService.atualizarCategoria(id, nome.trim());
            return res.status(200).json({ mensagem: 'Categoria atualizada com sucesso.' });
        } catch (erro: unknown) {
            return responderErro(res, erro, 'Erro interno ao atualizar categoria.');
        }
    }

    async excluir(req: Request, res: Response): Promise<Response> {
        try {
            const id = Number(req.params.id);
            if (!Number.isInteger(id) || id <= 0) {
                throw new ErrorApp(400, 'ID da categoria inválido.', 'ID_INVALIDO');
            }

            await this.categoriaService.excluirCategoria(id);
            return res.status(200).json({ mensagem: 'Categoria excluída com sucesso.' });
        } catch (erro: unknown) {
            return responderErro(res, erro, 'Erro interno ao excluir categoria.');
        }
    }
}

export const categoriaController = new CategoriaController();
