import { Request, Response } from 'express';
import { ItemCompraService } from '../services/itemCompraService';
import { AuthRequest } from '../services/AutenticacaoService';
import { ErrorApp } from '../models/Error';

export class ItemCompraController {
    itemCompraService = new ItemCompraService();

    async listaItens(req: AuthRequest, res: Response) {
        try {
            if (Number(req.params.id_cliente) !== req.usuarioId) {
                throw new ErrorApp(403, 'O ID do cliente na URL deve corresponder ao usuário autenticado.');
            }
            const itens = await this.itemCompraService.listaItens(Number(req.params.id_cliente), Number(req.params.id_compra));
            res.status(200).json(itens);
        } catch (erro) {
            if (erro instanceof ErrorApp) {
                res.status(erro.status).json(erro.message);
            } else if (erro instanceof Error && (erro.cause === 400 || erro.cause === 404)) {
                res.status(erro.cause).json({ message: erro.message });
            } else {
                console.error(erro);
                res.status(500).json({ message: 'Erro ao consultar itens da compra.' });
            }
        }
    }
}
