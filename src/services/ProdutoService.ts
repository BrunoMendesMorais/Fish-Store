import { ProdutoRepository } from "../repositories/ProdutoRepository";
import { ProdutoImgRepository } from "../repositories/ProdutoImgRepository";
import { Produto } from '../models/Produto';
import { ProdutoImg } from "../models/ProdutoImg";
import { ErrorApp } from "../models/Error";
import { CategoriaRepository } from "../repositories/CategoriaRepository";
import { removerArquivoUploadLocal } from "../utils/uploadImagem";

export interface OpcoesListagemProdutos {
    busca?: string;
    id_categoria?: number;
    status?: string;
    page?: number;
    size?: number;
}

class ProdutoService {
    private produtoRepository: ProdutoRepository = ProdutoRepository.getInstance();
    private produtoImgRepository: ProdutoImgRepository = ProdutoImgRepository.getInstance();

    private async anexarImagens(produtos: Produto[]): Promise<Produto[]> {
        if (produtos.length === 0) return [];
        const ids = produtos.map((p) => p.id_produto);
        const mapaImagens = await this.produtoImgRepository.listaImagensPorProdutos(ids);
        return produtos.map((p) => {
            const imagens = mapaImagens.get(p.id_produto) ?? [];
            const disponivel = p.status === 'ativo' && p.estoque > 0;
            return new Produto(
                p.id_produto,
                p.nome,
                p.descricao,
                p.preco_unidade,
                p.preco_final_unidade,
                p.desconto,
                p.id_categoria,
                p.estoque,
                p.status,
                imagens,
                disponivel
            );
        });
    }

    private calcularPrecoFinal(preco_unidade: number, desconto: number): number {
        if (!Number.isFinite(preco_unidade) || preco_unidade < 0 || preco_unidade > 99999999.99) {
            throw new ErrorApp(
                400,
                'O preço unitário deve ser um valor não negativo.',
                'PRECO_INVALIDO',
                [{ campo: 'preco_unidade', mensagem: 'Informe um valor maior ou igual a zero.' }]
            );
        }
        if (!Number.isFinite(desconto) || desconto < 0 || desconto > 99999999.99) {
            throw new ErrorApp(
                400,
                'O desconto deve ser um valor não negativo.',
                'DESCONTO_INVALIDO',
                [{ campo: 'desconto', mensagem: 'Informe um valor maior ou igual a zero.' }]
            );
        }
        if (desconto > preco_unidade) {
            throw new ErrorApp(
                400,
                'O desconto não pode ser maior que o preço unitário.',
                'DESCONTO_INVALIDO',
                [{ campo: 'desconto', mensagem: 'O desconto deve ser menor ou igual a preco_unidade.' }]
            );
        }
        return Number((preco_unidade - desconto).toFixed(2));
    }

    async listarProdutosPublico(opcoes: OpcoesListagemProdutos = {}) {
        const { itens, total } = await this.produtoRepository.listarComFiltros({
            apenasAtivos: true,
            busca: opcoes.busca,
            id_categoria: opcoes.id_categoria,
            page: opcoes.page,
            size: opcoes.size
        });
        return { itens: await this.anexarImagens(itens), total };
    }

    async listarProdutosAdmin(opcoes: OpcoesListagemProdutos = {}) {
        const { itens, total } = await this.produtoRepository.listarComFiltros({
            apenasAtivos: false,
            busca: opcoes.busca,
            id_categoria: opcoes.id_categoria,
            status: opcoes.status,
            page: opcoes.page,
            size: opcoes.size
        });
        return { itens: await this.anexarImagens(itens), total };
    }

    async listarProdutoPorIdPublico(id: number) {
        const produto = await this.produtoRepository.listaProdutoPorId(id);
        if (!produto || produto.status !== 'ativo') {
            throw new ErrorApp(404, 'Produto não encontrado.', 'PRODUTO_NAO_ENCONTRADO');
        }
        const imagens = await this.produtoImgRepository.listaImagensPorProduto(id);
        const disponivel = produto.status === 'ativo' && produto.estoque > 0;
        return { ...produto, disponivel, imagens };
    }

    async listarProdutoPorIdAdmin(id: number) {
        const produto = await this.produtoRepository.listaProdutoPorId(id);
        if (!produto) {
            throw new ErrorApp(404, 'Produto não encontrado.', 'PRODUTO_NAO_ENCONTRADO');
        }
        const imagens = await this.produtoImgRepository.listaImagensPorProduto(id);
        const disponivel = produto.status === 'ativo' && produto.estoque > 0;
        return { ...produto, disponivel, imagens };
    }

    async listarSemelhantes(id: number) {
        const produto = await this.produtoRepository.listaProdutoPorId(id);
        if (!produto || produto.status !== 'ativo') {
            throw new ErrorApp(404, 'Produto não encontrado.', 'PRODUTO_NAO_ENCONTRADO');
        }
        const semelhantes = await this.produtoRepository.listarSemelhantes(id, produto.id_categoria, 4);
        return this.anexarImagens(semelhantes);
    }

    async cadastrar(
        nome: string,
        preco_unidade: number,
        id_categoria: number,
        estoque: number,
        desconto: number = 0,
        descricao?: string,
        status?: string
    ) {
        if (typeof nome !== 'string' || !nome.trim() || nome.trim().length > 150) {
            throw new ErrorApp(400, 'Nome do produto inválido.', 'NOME_INVALIDO');
        }
        const precoFinal = this.calcularPrecoFinal(preco_unidade, desconto);

        if (!Number.isInteger(estoque) || estoque < 0) {
            throw new ErrorApp(400, 'O estoque deve ser um inteiro não negativo.', 'ESTOQUE_INVALIDO');
        }
        if (!Number.isInteger(id_categoria) || id_categoria <= 0) {
            throw new ErrorApp(400, 'Categoria inválida.', 'CATEGORIA_INVALIDA');
        }
        if (!(await CategoriaRepository.getInstance().listaCategoriaPorId(id_categoria))) {
            throw new ErrorApp(404, 'Categoria não encontrada.', 'CATEGORIA_NAO_ENCONTRADA');
        }
        const statusFinal = status ?? 'ativo';
        if (!['ativo', 'inativo'].includes(statusFinal)) {
            throw new ErrorApp(400, "Status inválido. Use 'ativo' ou 'inativo'.", 'STATUS_INVALIDO');
        }

        const novoProduto = new Produto(
            0,
            nome.trim(),
            descricao ?? null,
            Number(preco_unidade.toFixed(2)),
            precoFinal,
            Number(desconto.toFixed(2)),
            id_categoria,
            estoque,
            statusFinal
        );

        const produtoCadastrado = await this.produtoRepository.cadastrarProduto(novoProduto);
        if (!produtoCadastrado) {
            throw new ErrorApp(500, 'Não foi possível cadastrar o produto.');
        }

        return { ...produtoCadastrado, imagens: [], disponivel: produtoCadastrado.status === 'ativo' && produtoCadastrado.estoque > 0 };
    }

    async atualizar(
        id: number,
        nome: string,
        preco_unidade: number,
        id_categoria: number,
        estoque: number,
        desconto: number = 0,
        descricao?: string | null,
        status?: string
    ) {
        if (typeof nome !== 'string' || !nome.trim() || nome.trim().length > 150) {
            throw new ErrorApp(400, 'Nome do produto inválido.', 'NOME_INVALIDO');
        }
        const produtoExistente = await this.produtoRepository.listaProdutoPorId(id);
        if (!produtoExistente) {
            throw new ErrorApp(404, 'Produto não encontrado.', 'PRODUTO_NAO_ENCONTRADO');
        }

        const precoFinal = this.calcularPrecoFinal(preco_unidade, desconto);

        if (!Number.isInteger(estoque) || estoque < 0) {
            throw new ErrorApp(400, 'O estoque deve ser um inteiro não negativo.', 'ESTOQUE_INVALIDO');
        }
        if (!Number.isInteger(id_categoria) || id_categoria <= 0) {
            throw new ErrorApp(400, 'Categoria inválida.', 'CATEGORIA_INVALIDA');
        }
        if (!(await CategoriaRepository.getInstance().listaCategoriaPorId(id_categoria))) {
            throw new ErrorApp(404, 'Categoria não encontrada.', 'CATEGORIA_NAO_ENCONTRADA');
        }
        if (status !== undefined && !['ativo', 'inativo'].includes(status)) {
            throw new ErrorApp(400, "Status inválido. Use 'ativo' ou 'inativo'.", 'STATUS_INVALIDO');
        }

        const produtoAtualizado = new Produto(
            id,
            nome.trim(),
            descricao === undefined ? produtoExistente.descricao : descricao,
            Number(preco_unidade.toFixed(2)),
            precoFinal,
            Number(desconto.toFixed(2)),
            id_categoria,
            estoque,
            status ?? produtoExistente.status
        );

        const sucesso = await this.produtoRepository.atualizarProduto(produtoAtualizado);
        if (!sucesso) {
            throw new ErrorApp(500, 'Não foi possível atualizar o produto.');
        }

        const imagens = await this.produtoImgRepository.listaImagensPorProduto(id);
        return {
            ...produtoAtualizado,
            imagens,
            disponivel: produtoAtualizado.status === 'ativo' && produtoAtualizado.estoque > 0
        };
    }

    async deletar(id: number) {
        const resultado = await this.produtoRepository.deletarProduto(id);
        if (!resultado.encontrado) {
            throw new ErrorApp(404, 'Produto não encontrado.', 'PRODUTO_NAO_ENCONTRADO');
        }

        if (resultado.softDelete) {
            return {
                mensagem: 'Produto inativado com sucesso pois possui pedidos vinculados.',
                status: 'inativo'
            };
        }

        for (const url of resultado.urlsRemovidas) {
            await removerArquivoUploadLocal(url);
        }
        return { mensagem: 'Produto deletado com sucesso.' };
    }

    async atualizarStatus(id: number, status: string) {
        const produtoExiste = await this.produtoRepository.listaProdutoPorId(id);
        if (!produtoExiste) {
            throw new ErrorApp(404, 'Produto não encontrado.', 'PRODUTO_NAO_ENCONTRADO');
        }

        if (!['ativo', 'inativo'].includes(status)) {
            throw new ErrorApp(400, "Status inválido. Use 'ativo' ou 'inativo'.", 'STATUS_INVALIDO');
        }

        const sucesso = await this.produtoRepository.atualizarStatus(id, status);
        if (!sucesso) {
            throw new ErrorApp(500, 'Não foi possível atualizar o status.');
        }

        return { mensagem: `Status atualizado para '${status}' com sucesso.`, status };
    }

    async atualizarEstoque(id: number, estoque: number) {
        const produtoExiste = await this.produtoRepository.listaProdutoPorId(id);
        if (!produtoExiste) {
            throw new ErrorApp(404, 'Produto não encontrado.', 'PRODUTO_NAO_ENCONTRADO');
        }

        if (!Number.isInteger(estoque) || estoque < 0) {
            throw new ErrorApp(400, 'O estoque deve ser um inteiro não negativo.', 'ESTOQUE_INVALIDO');
        }

        const sucesso = await this.produtoRepository.atualizarEstoque(id, estoque);
        if (!sucesso) {
            throw new ErrorApp(500, 'Não foi possível atualizar o estoque.');
        }

        return { mensagem: 'Estoque atualizado com sucesso.', estoque };
    }

    async listarImagensPorProduto(id_produto: number) {
        const produtoExiste = await this.produtoRepository.listaProdutoPorId(id_produto);
        if (!produtoExiste) {
            throw new ErrorApp(404, 'Produto não encontrado.', 'PRODUTO_NAO_ENCONTRADO');
        }
        return await this.produtoImgRepository.listaImagensPorProduto(id_produto);
    }

    async cadastrarImagem(id_produto: number, url_img: string, capa: boolean = false) {
        const produtoExiste = await this.produtoRepository.listaProdutoPorId(id_produto);
        if (!produtoExiste) {
            throw new ErrorApp(404, 'Produto não encontrado.', 'PRODUTO_NAO_ENCONTRADO');
        }
        if (typeof url_img !== 'string' || !url_img.trim() || url_img.trim().length > 500) {
            throw new ErrorApp(400, 'URL da imagem inválida.', 'IMAGEM_INVALIDA');
        }

        const novaImagem = new ProdutoImg(0, id_produto, url_img.trim(), capa);
        const imagemCadastrada = await this.produtoImgRepository.cadastraImagem(novaImagem);
        if (!imagemCadastrada) {
            throw new ErrorApp(500, 'Não foi possível cadastrar a imagem.');
        }
        return imagemCadastrada;
    }

    async definirCapa(id_produto: number, id_img_produto: number) {
        return await this.produtoImgRepository.definirCapa(id_produto, id_img_produto);
    }

    async atualizarImagens(id_produto: number, imagens: { url_img: string; capa: boolean }[]) {
        const produtoExiste = await this.produtoRepository.listaProdutoPorId(id_produto);
        if (!produtoExiste) {
            throw new ErrorApp(404, 'Produto não encontrado.', 'PRODUTO_NAO_ENCONTRADO');
        }

        if (imagens.length > 4) {
            throw new ErrorApp(422, 'Um produto pode ter no máximo 4 imagens.', 'LIMITE_IMAGENS_EXCEDIDO');
        }
        if (
            imagens.some(
                (img) =>
                    !img ||
                    typeof img.url_img !== 'string' ||
                    !img.url_img.trim() ||
                    img.url_img.trim().length > 500 ||
                    typeof img.capa !== 'boolean'
            )
        ) {
            throw new ErrorApp(400, 'Dados de imagem inválidos.', 'IMAGEM_INVALIDA');
        }

        const capas = imagens.filter((img) => img.capa === true);
        if (capas.length > 1) {
            throw new ErrorApp(400, 'Apenas uma imagem pode ser definida como capa.', 'VALIDACAO_INVALIDA');
        }

        const objetosImagem = imagens.map((img) => new ProdutoImg(0, id_produto, img.url_img.trim(), img.capa));
        const { imagensSalvas, urlsAntigas } = await this.produtoImgRepository.substituirImagensDoProduto(
            id_produto,
            objetosImagem
        );

        const urlsNovas = new Set(imagensSalvas.map((i) => i.url_img));
        for (const antiga of urlsAntigas) {
            if (!urlsNovas.has(antiga)) {
                await removerArquivoUploadLocal(antiga);
            }
        }

        return imagensSalvas;
    }

    async deletarImagem(id_produto: number, id_img_produto: number) {
        const { url_img } = await this.produtoImgRepository.deletarImagem(id_produto, id_img_produto);
        await removerArquivoUploadLocal(url_img);
        return { mensagem: 'Imagem deletada com sucesso!' };
    }
}

export default new ProdutoService();
