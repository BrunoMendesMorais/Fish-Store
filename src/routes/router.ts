import { Router } from 'express';
import { CarrinhoController } from '../controllers/carrinhoController';
import { CompraController } from '../controllers/compraController';
import { ItemCompraController } from '../controllers/itemCompraController';
import { usuarioController } from '../controllers/UsuarioContoller';
import { ProdutoController } from '../controllers/ProdutoController';

const router = Router();
const carrinhoController = new CarrinhoController();
const compraController = new CompraController();
const itemCompraController = new ItemCompraController();
const produtoController = new ProdutoController()

// Carrinho
router.post('/clientes/:id_cliente/carrinho/itens', (req, res) => carrinhoController.insereItem(req, res));
router.get('/clientes/:id_cliente/carrinho/itens', (req, res) => carrinhoController.listaItens(req, res));
router.patch('/clientes/:id_cliente/carrinho/itens/:id_item', (req, res) => carrinhoController.atualizaQuantidade(req, res));
router.delete('/clientes/:id_cliente/carrinho/itens/:id_item', (req, res) => carrinhoController.removeItem(req, res));

// Compras
// router.post('/clientes/:id_cliente/compras', (req, res) => compraController.finalizaCompra(req, res));
router.get('/clientes/:id_cliente/compras', (req, res) => compraController.listaCompras(req, res));
router.get('/clientes/:id_cliente/compras/:id_compra', (req, res) => compraController.listaCompraID(req, res));
router.get('/clientes/:id_cliente/compras/:id_compra/itens', (req, res) => itemCompraController.listaItens(req, res));

// Usuario
router.post('/clientes', (req, res) => usuarioController.cadastrar(req, res));
router.post('/clientes/login', (req, res) => usuarioController.login(req, res));

// Produto
router.get('/produtos', (req, res) => produtoController.listar(req, res))
router.get('/produtos/:id_produto', (req, res) => produtoController.listarPorId(req, res))
router.post('/produtos', (req, res) => produtoController.cadastrar(req, res))
router.put('/produtos/:id_produto', (req, res) => produtoController.atualizar(req, res))
router.delete('/produtos/:id_produto', (req, res) => produtoController.deletar(req, res))
router.patch('/produtos/:id_produto/status', (req, res) => produtoController.atualizarStatus(req, res))
router.patch('/produtos/:id_produto/estoque', (req, res) => produtoController.atualizarEstoque(req, res))

// Imagens
router.get('/produtos/:id_produto/imagens', (req, res) => produtoController.listarImagens(req, res))
router.post('/produtos/:id_produto/imagens', (req, res) => produtoController.cadastrarImagem(req, res))
router.put('/produtos/:id_produto/imagens', (req, res) => produtoController.atualizarImagens(req, res))
router.delete('/produtos/:id_produto/imagens/:id_img_produto', (req, res) => produtoController.deletarImagem(req, res))

export default router;