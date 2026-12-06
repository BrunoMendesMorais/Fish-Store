import { ProdutoRepository } from "../repositories/ProdutoRepository";
import { ProdutoImgRepository } from "../repositories/ProdutoImgRepository";
import { Produto } from './../models/Produto';
import { ProdutoImg } from "../models/ProdutoImg";
import { ErrorApp } from "../models/Error";
import { CategoriaRepository } from "../repositories/CategoriaRepository";

class ProdutoService{
    private produtoRepository: ProdutoRepository = ProdutoRepository.getInstance()
    private produtoImgRepository: ProdutoImgRepository = ProdutoImgRepository.getInstance()

    async listarProdutos(){
        return await this.produtoRepository.listaProduto()
    }

    async listarProdutoPorId(id: number) {
        const produto = await this.produtoRepository.listaProdutoPorId(id)

        if (!produto) {
            throw new ErrorApp(404, "Produto não encontrado")
        }

        const imagens = await this.produtoImgRepository.listaImagensPorProduto(id)

        const disponivel = produto.status === "ativo" && produto.estoque > 0
        return { ...produto, disponivel, imagens }
    }

    async listarProdutosPorCategoria(id_categoria: number){
        return await this.produtoRepository.listaProdutoPorCategoria(id_categoria)
    }

    async cadastrar(
        nome: string,
        preco_unidade: number,
        preco_final_unidade: number,
        id_categoria: number,
        estoque: number,
        desconto: number = 0,
        descricao?: string,
        status?: string
    ){
        if (typeof nome !== 'string' || !nome.trim() || nome.trim().length > 150) {
            throw new ErrorApp(400, "Nome do produto inválido.");
        }
        if (!Number.isFinite(preco_unidade) || !Number.isFinite(preco_final_unidade) || preco_unidade < 0 || preco_final_unidade < 0 || preco_unidade > 99999999.99 || preco_final_unidade > 99999999.99){
            throw new ErrorApp(400, "Os preços devem ser valores não negativos.")
        }
        if (!Number.isInteger(estoque) || estoque < 0){
            throw new ErrorApp(400, "O estoque deve ser um inteiro não negativo.")
        }
        if (!Number.isFinite(desconto) || desconto < 0 || desconto > 99999999.99){
            throw new ErrorApp(400, "O desconto deve ser um valor não negativo.")
        }
        if (!Number.isInteger(id_categoria) || id_categoria <= 0){
            throw new ErrorApp(400, "Categoria inválida.")
        }
        if (!(await CategoriaRepository.getInstance().listaCategoriaPorId(id_categoria))) {
            throw new ErrorApp(400, "Categoria não encontrada.");
        }
        if (!['ativo', 'inativo'].includes(status ?? "ativo")){
            throw new ErrorApp(400, "Status inválido. Use 'ativo' ou 'inativo'.")
        }
        const novoProduto = new Produto(
            0,
            nome,
            descricao ?? null,
            preco_unidade,
            preco_final_unidade,
            desconto,
            id_categoria,
            estoque,
            status ?? "ativo"
        )

        const produtoCadastrado = await this.produtoRepository.cadastrarProduto(novoProduto)
        if (!produtoCadastrado) {
            throw new ErrorApp(500, "Não foi possível cadastrar o produto.")
        }

        return produtoCadastrado
    }

    async atualizar(
        id: number,
        nome: string,
        preco_unidade: number,
        preco_final_unidade: number,
        id_categoria: number,
        estoque: number,
        desconto: number = 0,
        descricao?: string,
        status?: string
    ){
        if (typeof nome !== 'string' || !nome.trim() || nome.trim().length > 150) {
            throw new ErrorApp(400, "Nome do produto inválido.");
        }
        const produtoExistente = await this.produtoRepository.listaProdutoPorId(id)
        if (!produtoExistente){
            throw new ErrorApp(404, "Produto não encontrado")
        }
        if (!Number.isFinite(preco_unidade) || !Number.isFinite(preco_final_unidade) || preco_unidade < 0 || preco_final_unidade < 0 || preco_unidade > 99999999.99 || preco_final_unidade > 99999999.99){
            throw new ErrorApp(400, "Os preços devem ser valores não negativos.")
        }
        if (!Number.isInteger(estoque) || estoque < 0){
            throw new ErrorApp(400, "O estoque deve ser um inteiro não negativo.")
        }
        if (!Number.isFinite(desconto) || desconto < 0 || desconto > 99999999.99){
            throw new ErrorApp(400, "O desconto deve ser um valor não negativo.")
        }
        if (!Number.isInteger(id_categoria) || id_categoria <= 0){
            throw new ErrorApp(400, "Categoria inválida.")
        }
        if (!(await CategoriaRepository.getInstance().listaCategoriaPorId(id_categoria))) {
            throw new ErrorApp(400, "Categoria não encontrada.");
        }
        if (status !== undefined && !['ativo', 'inativo'].includes(status)){
            throw new ErrorApp(400, "Status inválido. Use 'ativo' ou 'inativo'.")
        }

        const produtoAtualizado = new Produto(
            id,
            nome,
            descricao ?? null,
            preco_unidade,
            preco_final_unidade,
            desconto,
            id_categoria,
            estoque,
            status ?? produtoExistente.status
        ) 

        const sucesso = await this.produtoRepository.atualizarProduto(produtoAtualizado)

        if (!sucesso) {
            throw new ErrorApp(500, "Não foi possível atualizar o produto.")
        }

        return produtoAtualizado
    }

    async deletar(id: number){
        const produtoExistente = await this.produtoRepository.listaProdutoPorId(id)

        if (!produtoExistente) {
            throw new ErrorApp(404, "Produto não encontrado")
        }

        const sucesso = await this.produtoRepository.deletarProduto(id)

        if (!sucesso) {
            throw new ErrorApp(409, "Não foi possível deletar o produto.")
        }

        return { mensagem: "Produto deletado com sucesso" }
    }

    async atualizarStatus(id: number, status: string){
        const produtoExiste = await this.produtoRepository.listaProdutoPorId(id)
        if (!produtoExiste){
            throw new ErrorApp(404, "Produto não encontrado")
        }
    
        const statusValidos = ["ativo", "inativo"]
        if (!statusValidos.includes(status)){
            throw new ErrorApp(400, "Status inválido. Use 'ativo' ou 'inativo'.")
        }
    
        const sucesso = await this.produtoRepository.atualizarStatus(id, status)
        if (!sucesso){
            throw new ErrorApp(500, "Não foi possível atualizar o status.")
        }
    
        return { mensagem: `Status atualizado para '${status}' com sucesso` }
    }
    
    async atualizarEstoque(id: number, estoque: number){
        const produtoExiste = await this.produtoRepository.listaProdutoPorId(id)
        if (!produtoExiste){
            throw new ErrorApp(404, "Produto não encontrado")
        }
    
        if (!Number.isInteger(estoque) || estoque < 0){
            throw new ErrorApp(400, "O estoque deve ser um inteiro não negativo.")
        }
    
        const sucesso = await this.produtoRepository.atualizarEstoque(id, estoque)
        if (!sucesso){
            throw new ErrorApp(500, "Não foi possível atualizar o estoque.")
        }
    
        return { mensagem: "Estoque atualizado com sucesso" }
    }
    async listarImagensPorProduto(id_produto: number){
        const produtoExiste = await this.produtoRepository.listaProdutoPorId(id_produto)

        if(!produtoExiste){
            throw new ErrorApp(404, "Produto não encontrado")
        }
        return await this.produtoImgRepository.listaImagensPorProduto(id_produto)
    }
    
    async cadastrarImagem(id_produto: number, url_img: string, capa: boolean = false){
        const produtoExiste = await this.produtoRepository.listaProdutoPorId(id_produto)
        if(!produtoExiste){
            throw new ErrorApp(404, "Produto não encontrado")
        }
        if (typeof url_img !== 'string' || !url_img.trim() || url_img.trim().length > 500) {
            throw new ErrorApp(400, 'URL da imagem inválida.');
        }

        const novaImagem = new ProdutoImg(0, id_produto, url_img, capa)

        const imagemCadastrada = await this.produtoImgRepository.cadastraImagem(novaImagem)
        if(!imagemCadastrada){
            throw new ErrorApp(500, "Não foi possível cadastrar a imagem.")
        }
        return imagemCadastrada
    }

    async atualizarImagens(id_produto: number, imagens: { url_img: string, capa: boolean }[]) {
        const produtoExiste = await this.produtoRepository.listaProdutoPorId(id_produto)
        if (!produtoExiste) {
            throw new ErrorApp(404, "Produto não encontrado")
        }
    
        if (imagens.length > 4) {
            throw new ErrorApp(400, "Um produto pode ter no máximo 4 imagens.")
        }
        if (imagens.some((img) => !img || typeof img.url_img !== 'string' || !img.url_img.trim() || img.url_img.trim().length > 500 || typeof img.capa !== 'boolean')) {
            throw new ErrorApp(400, 'Dados de imagem inválidos.');
        }
    
        const capas = imagens.filter(img => img.capa === true)
        if (capas.length > 1) {
            throw new ErrorApp(400, "Apenas uma imagem pode ser definida como capa.")
        }
    
        const objetosImagem = imagens.map(img => new ProdutoImg(0, id_produto, img.url_img, img.capa))
    
        return await this.produtoImgRepository.substituirImagensDoProduto(id_produto, objetosImagem)
    }

    async deletarImagem(id_produto: number, id_img_produto:number){
        const imagem = await this.produtoImgRepository.listaImagemPorId(id_img_produto)
        if(!imagem){
            throw new ErrorApp(404, "Imagem não encontrada")
        }
        if(imagem.id_produto !== id_produto){
            throw new ErrorApp(404, "A imagem não pertence a esse produto")
        }

        const sucesso = await this.produtoImgRepository.deletarImagem(id_img_produto)
        if(!sucesso){
            throw new ErrorApp(500, "Não foi possível deletar a imagem.")
        }

        return {mensagem: "Imagem deletada com sucesso!"}
    }
}

export default new ProdutoService()
