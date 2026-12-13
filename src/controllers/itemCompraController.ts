import { Response } from 'express';
import { ItemCompraService } from '../services/itemCompraService';
import { AuthRequest } from '../services/AutenticacaoService';
import { ErrorApp } from '../models/Error';
import { responderErro } from '../utils/erroResponse';

export class ItemCompraController {
    itemCompraService = new ItemCompraService();

    async listaItens(req: AuthRequest, res: Response) {
        try {
            if (Number(req.params.id_cliente) !== req.usuarioId) {
                throw new ErrorApp(403, 'O ID do cliente na URL deve corresponder ao usuário autenticado.', 'ACESSO_NEGADO');
            }
            const itens = await this.itemCompraService.listaItens(
                Number(req.params.id_cliente),
                Number(req.params.id_compra)
            );
            res.status(200).json(itens);
        } catch (erro) {
            responderErro(res, erro, 'Erro ao consultar itens da compra.');
        }
    }
}
