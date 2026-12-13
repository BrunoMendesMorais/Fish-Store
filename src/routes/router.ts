import { Router } from 'express';
import { CarrinhoController } from '../controllers/carrinhoController';
import { CompraController } from '../controllers/compraController';
import { ItemCompraController } from '../controllers/itemCompraController';
import { EnderecoController } from '../controllers/enderecoController';
import { usuarioController } from '../controllers/UsuarioContoller';
import { autenticar, exigirAdmin } from '../services/AutenticacaoService';
import { categoriaController } from '../controllers/categoriaController';
import { ProdutoController } from '../controllers/ProdutoController';
import { TipoPagamentoRepository } from '../repositories/TipoPagamentoRepository';
import { responderErro } from '../utils/erroResponse';
import { uploadImagemObrigatoria, uploadImagemOpcional } from '../utils/uploadImagem';

const router = Router();

router.get('/pagamentos', async (_req, res) => {
    try {
        res.status(200).json(await TipoPagamentoRepository.listar());
    } catch (erro) {
        responderErro(res, erro, 'Não foi possível listar as formas de pagamento.');
    }
});

const carrinhoController = new CarrinhoController();
const compraController = new CompraController();
const itemCompraController = new ItemCompraController();
const enderecoController = new EnderecoController();
const produtoController = new ProdutoController();

// Carrinho
router.post('/usuario/:id_cliente/carrinho/itens', autenticar, (req, res) => carrinhoController.insereItem(req, res));
router.get('/usuario/:id_cliente/carrinho/itens', autenticar, (req, res) => carrinhoController.listaItens(req, res));
router.patch('/usuario/:id_cliente/carrinho/itens/:id_item', autenticar, (req, res) => carrinhoController.atualizaQuantidade(req, res));
router.delete('/usuario/:id_cliente/carrinho/itens/:id_item', autenticar, (req, res) => carrinhoController.removeItem(req, res));
router.delete('/usuario/:id_cliente/carrinho/itens', autenticar, (req, res) => carrinhoController.limpaCarrinho(req, res));

// Compras do Cliente e Operações de Pedido
router.get('/usuario/:id_cliente/compras', autenticar, (req, res) => compraController.listaCompras(req, res));
router.post('/usuario/:id_cliente/compras', autenticar, (req, res) => compraController.finalizarCompra(req, res));
router.get('/usuario/:id_cliente/compras/:id_compra', autenticar, (req, res) => compraController.listaCompraID(req, res));
router.get('/usuario/:id_cliente/compras/:id_compra/itens', autenticar, (req, res) => itemCompraController.listaItens(req, res));
router.patch('/usuario/:id_cliente/compras/:id_compra/cancelamento', autenticar, (req, res) => compraController.cancelarCompra(req, res));
router.patch('/usuario/:id_cliente/compras/:id_compra/status', autenticar, exigirAdmin, (req, res) => compraController.atualizaStatus(req, res));

// Painel Administrativo de Pedidos
router.get('/admin/pedidos', autenticar, exigirAdmin, (req, res) => compraController.listarTodasAdmin(req, res));
router.get('/admin/pedidos/:id_compra', autenticar, exigirAdmin, (req, res) => compraController.buscarPorIdAdmin(req, res));
router.patch('/admin/pedidos/:id_compra/status', autenticar, exigirAdmin, (req, res) => compraController.atualizaStatus(req, res));

// Autenticação e Usuário (rotas estáticas antes das parametrizadas)
router.post('/login', (req, res) => usuarioController.login(req, res));
router.post('/logout', autenticar, (req, res) => usuarioController.logout(req, res));

router.post('/usuario', (req, res) => usuarioController.cadastrar(req, res));
router.get('/usuario/perfil', autenticar, (req, res) => usuarioController.perfil(req, res));
router.post('/usuario/perfil/imagem', autenticar, uploadImagemObrigatoria, (req, res) => usuarioController.uploadImagemPerfil(req, res));
router.delete('/usuario/perfil/imagem', autenticar, (req, res) => usuarioController.removerImagemPerfil(req, res));
router.patch('/usuario/imagem', autenticar, uploadImagemOpcional, (req, res) => usuarioController.atualizaImagem(req, res));
router.put('/usuario', autenticar, (req, res) => usuarioController.atualizar(req, res));
router.delete('/usuario', autenticar, (req, res) => usuarioController.encerrarPropriaConta(req, res));
router.get('/usuario', autenticar, exigirAdmin, (req, res) => usuarioController.listar(req, res));
router.patch('/usuario/:id_cliente/status', autenticar, exigirAdmin, (req, res) => usuarioController.atualizarStatusAtivo(req, res));
router.delete('/usuario/:id_cliente', autenticar, exigirAdmin, (req, res) => usuarioController.excluirUsuarioAdmin(req, res));

// Endereços
router.post('/clientes/:id_cliente/enderecos', autenticar, (req, res) => enderecoController.insereEndereco(req, res));
router.get('/clientes/:id_cliente/enderecos', autenticar, (req, res) => enderecoController.listaEnderecos(req, res));
router.get('/clientes/:id_cliente/enderecos/:id_endereco', autenticar, (req, res) => enderecoController.buscaEnderecoID(req, res));
router.put('/clientes/:id_cliente/enderecos/:id_endereco', autenticar, (req, res) => enderecoController.atualizaEndereco(req, res));
router.delete('/clientes/:id_cliente/enderecos/:id_endereco', autenticar, (req, res) => enderecoController.removeEndereco(req, res));

// Categorias
router.get('/categorias', (req, res) => categoriaController.listar(req, res));
router.get('/categorias/:id', (req, res) => categoriaController.buscarPorId(req, res));
router.post('/categorias', autenticar, exigirAdmin, (req, res) => categoriaController.cadastrar(req, res));
router.put('/categorias/:id', autenticar, exigirAdmin, (req, res) => categoriaController.atualizar(req, res));
router.delete('/categorias/:id', autenticar, exigirAdmin, (req, res) => categoriaController.excluir(req, res));

// Produtos e Imagens (Admin e Público)
router.get('/admin/produtos', autenticar, exigirAdmin, (req, res) => produtoController.listarAdmin(req, res));
router.get('/admin/produtos/:id_produto', autenticar, exigirAdmin, (req, res) => produtoController.listarPorIdAdmin(req, res));

router.get('/produtos', (req, res) => produtoController.listar(req, res));
router.get('/produtos/:id_produto', (req, res) => produtoController.listarPorId(req, res));
router.get('/produtos/:id_produto/semelhantes', (req, res) => produtoController.listarSemelhantes(req, res));
router.post('/produtos', autenticar, exigirAdmin, (req, res) => produtoController.cadastrar(req, res));
router.put('/produtos/:id_produto', autenticar, exigirAdmin, (req, res) => produtoController.atualizar(req, res));
router.delete('/produtos/:id_produto', autenticar, exigirAdmin, (req, res) => produtoController.deletar(req, res));
router.patch('/produtos/:id_produto/status', autenticar, exigirAdmin, (req, res) => produtoController.atualizarStatus(req, res));
router.patch('/produtos/:id_produto/estoque', autenticar, exigirAdmin, (req, res) => produtoController.atualizarEstoque(req, res));

router.get('/produtos/:id_produto/imagens', (req, res) => produtoController.listarImagens(req, res));
router.post('/produtos/:id_produto/imagens', autenticar, exigirAdmin, uploadImagemOpcional, (req, res) => produtoController.cadastrarImagem(req, res));
router.patch('/produtos/:id_produto/imagens/:id_img_produto/capa', autenticar, exigirAdmin, (req, res) => produtoController.definirCapa(req, res));
router.put('/produtos/:id_produto/imagens', autenticar, exigirAdmin, (req, res) => produtoController.atualizarImagens(req, res));
router.delete('/produtos/:id_produto/imagens/:id_img_produto', autenticar, exigirAdmin, (req, res) => produtoController.deletarImagem(req, res));

export default router;
