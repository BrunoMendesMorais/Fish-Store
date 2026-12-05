import { Router } from 'express';
import { CarrinhoController } from '../controllers/carrinhoController';
import { CompraController } from '../controllers/compraController';
import { ItemCompraController } from '../controllers/itemCompraController';
import { EnderecoController } from '../controllers/enderecoController';
import { usuarioController } from '../controllers/UsuarioContoller';
import { autenticar } from '../services/AutenticacaoService';
import { categoriaController } from '../controllers/categoriaController';
import { ProdutoController } from '../controllers/ProdutoController';

const router = Router();

const carrinhoController = new CarrinhoController();
const compraController = new CompraController();
const itemCompraController = new ItemCompraController();
const enderecoController = new EnderecoController();
const produtoController = new ProdutoController()

// Carrinho
router.post('/usuario/:id_cliente/carrinho/itens',autenticar, (req, res) => carrinhoController.insereItem(req, res));
router.get('/usuario/:id_cliente/carrinho/itens',autenticar, (req, res) => carrinhoController.listaItens(req, res));
router.patch('/usuario/:id_cliente/carrinho/itens/:id_item',autenticar, (req, res) => carrinhoController.atualizaQuantidade(req, res));
router.delete('/usuario/:id_cliente/carrinho/itens/:id_item',autenticar,(req, res) => carrinhoController.removeItem(req, res));
router.delete('/usuario/:id_cliente/carrinho/itens',autenticar,(req, res) => carrinhoController.limpaCarrinho(req, res));

// Compras
// router.post('/clientes/:id_cliente/compras', (req, res) => compraController.finalizaCompra(req, res));
router.get('/usuario/:id_cliente/compras',autenticar, (req, res) => compraController.listaCompras(req, res));
router.get('/usuario/:id_cliente/compras/:id_compra',autenticar, (req, res) => compraController.listaCompraID(req, res));
router.get('/usuario/:id_cliente/compras/:id_compra/itens',autenticar, (req, res) => itemCompraController.listaItens(req, res));
router.patch('/usuario/:id_cliente/compras/:id_compra/cancelamento',autenticar, (req, res) => compraController.cancelarCompra(req, res));
router.patch('/usuario/:id_cliente/compras/:id_compra/status',autenticar, (req, res) => compraController.atualizaStatus(req, res));

//Usuario autenticacao
router.post('/login', (req, res) => usuarioController.login(req, res));
router.post('/logout', (req, res) => usuarioController.logout(req, res));

// Usuario
router.post('/usuario', (req, res) => usuarioController.cadastrar(req, res));
router.get('/usuario',autenticar, (req, res) => usuarioController.listar(req, res));
router.patch('/usuario/imagem',autenticar,(req, res)=> usuarioController.atualizaImagem(req, res));
router.put('/usuario',autenticar, (req, res) => usuarioController.atualizar(req, res));

// Enderecos
router.post('/clientes/:id_cliente/enderecos', (req, res) => enderecoController.insereEndereco(req, res));
router.get('/clientes/:id_cliente/enderecos', (req, res) => enderecoController.listaEnderecos(req, res));
router.get('/clientes/:id_cliente/enderecos/:id_endereco', (req, res) => enderecoController.buscaEnderecoID(req, res));
router.put('/clientes/:id_cliente/enderecos/:id_endereco', (req, res) => enderecoController.atualizaEndereco(req, res));
router.delete('/clientes/:id_cliente/enderecos/:id_endereco', (req, res) => enderecoController.removeEndereco(req, res));

// Categorias
router.get('/categorias', (req, res) => categoriaController.listar(req, res));
router.get('/categorias/:id', (req, res) => categoriaController.buscarPorId(req, res));
router.post('/categorias', (req, res) => categoriaController.cadastrar(req, res));
router.put('/categorias/:id', (req, res) => categoriaController.atualizar(req, res));
router.delete('/categorias/:id', (req, res) => categoriaController.excluir(req, res));

export default router;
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
