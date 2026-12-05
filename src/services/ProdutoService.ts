import { ProdutoRepository } from "../repositories/ProdutoRepository";
import { ProdutoImgRepository } from "../repositories/ProdutoImgRepository";
import { Produto } from './../models/Produto';
import { ProdutoImg } from "../models/ProdutoImg";

class ProdutoService{
    private produtoRepository: ProdutoRepository = ProdutoRepository.getInstance()
    private produtoImgRepository: ProdutoImgRepository = ProdutoImgRepository.getInstance()

    async listarProdutos(){
        return await this.produtoRepository.listaProduto()
    }

    async listarProdutoPorId(id: number) {
        const produto = await this.produtoRepository.listaProdutoPorId(id)

        if (!produto) {
            throw new Error("Produto não encontrado")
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
        if (!Number.isFinite(preco_unidade) || !Number.isFinite(preco_final_unidade) || preco_unidade < 0 || preco_final_unidade < 0){
            throw new Error("O preço não pode ser negativo")
        }
        if (!Number.isInteger(estoque) || estoque < 0){
            throw new Error("O estoque não pode ser negativo")
        }
        if (!Number.isFinite(desconto) || desconto < 0){
            throw new Error("O desconto nÃ£o pode ser negativo")
        }
        if (!Number.isInteger(id_categoria) || id_categoria <= 0){
            throw new Error("Categoria invÃ¡lida")
        }
        if (!['ativo', 'inativo'].includes(status ?? "ativo")){
            throw new Error("Status invÃ¡lido. Use 'ativo' ou 'inativo'")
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
            throw new Error("Não foi possível cadastrar o produto")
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
        const produtoExistente = await this.produtoRepository.listaProdutoPorId(id)
        if (!produtoExistente){
            throw new Error("Produto não encontrado")
        }
        if (!Number.isFinite(preco_unidade) || !Number.isFinite(preco_final_unidade) || preco_unidade < 0 || preco_final_unidade < 0){
            throw new Error("O preço não pode ser negativo")
        }
        if (!Number.isInteger(estoque) || estoque < 0){
            throw new Error("O estoque não pode ser negativo")
        }
        if (!Number.isFinite(desconto) || desconto < 0){
            throw new Error("O desconto nÃ£o pode ser negativo")
        }
        if (!Number.isInteger(id_categoria) || id_categoria <= 0){
            throw new Error("Categoria invÃ¡lida")
        }
        if (status !== undefined && !['ativo', 'inativo'].includes(status)){
            throw new Error("Status invÃ¡lido. Use 'ativo' ou 'inativo'")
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
            throw new Error("Não foi possível atualizar o produto")
        }

        return produtoAtualizado
    }

    async deletar(id: number){
        const produtoExistente = await this.produtoRepository.listaProdutoPorId(id)

        if (!produtoExistente) {
            throw new Error("Produto não encontrado")
        }

        const sucesso = await this.produtoRepository.deletarProduto(id)

        if (!sucesso) {
            throw new Error("Não foi possível deletar o produto")
        }

        return { mensagem: "Produto deletado com sucesso" }
    }

    async atualizarStatus(id: number, status: string){
        const produtoExiste = await this.produtoRepository.listaProdutoPorId(id)
        if (!produtoExiste){
            throw new Error("Produto não encontrado")
        }
    
        const statusValidos = ["ativo", "inativo"]
        if (!statusValidos.includes(status)){
            throw new Error("Status inválido. Use 'ativo' ou 'inativo'")
        }
    
        const sucesso = await this.produtoRepository.atualizarStatus(id, status)
        if (!sucesso){
            throw new Error("Não foi possível atualizar o status")
        }
    
        return { mensagem: `Status atualizado para '${status}' com sucesso` }
    }
    
    async atualizarEstoque(id: number, estoque: number){
        const produtoExiste = await this.produtoRepository.listaProdutoPorId(id)
        if (!produtoExiste){
            throw new Error("Produto não encontrado")
        }
    
        if (!Number.isInteger(estoque) || estoque < 0){
            throw new Error("O estoque não pode ser negativo")
        }
    
        const sucesso = await this.produtoRepository.atualizarEstoque(id, estoque)
        if (!sucesso){
            throw new Error("Não foi possível atualizar o estoque")
        }
    
        return { mensagem: "Estoque atualizado com sucesso" }
    }

    //imagens
    async listarImagensPorProduto(id_produto: number){
        const produtoExiste = await this.produtoRepository.listaProdutoPorId(id_produto)

        if(!produtoExiste){
            throw new Error("Produto não encontrado")
        }
        return await this.produtoImgRepository.listaImagensPorProduto(id_produto)
    }
    
    async cadastrarImagem(id_produto: number, url_img: string, capa: boolean = false){
        const produtoExiste = await this.produtoRepository.listaProdutoPorId(id_produto)
        if(!produtoExiste){
            throw new Error("Produto não encontrado")
        }

        const novaImagem = new ProdutoImg(0, id_produto, url_img, capa)

        const imagemCadastrada = await this.produtoImgRepository.cadastraImagem(novaImagem)
        if(!imagemCadastrada){
            throw new Error("Não foi possível cadastrar a imagem")
        }
        return imagemCadastrada
    }

    async atualizarImagens(id_produto: number, imagens: { url_img: string, capa: boolean }[]) {
        const produtoExiste = await this.produtoRepository.listaProdutoPorId(id_produto)
        if (!produtoExiste) {
            throw new Error("Produto não encontrado")
        }
    
        if (imagens.length > 4) {
            throw new Error("Um produto pode ter no máximo 4 imagens")
        }
    
        const capas = imagens.filter(img => img.capa === true)
        if (capas.length > 1) {
            throw new Error("Apenas uma imagem pode ser definida como capa")
        }
    
        const objetosImagem = imagens.map(img => new ProdutoImg(0, id_produto, img.url_img, img.capa))
    
        return await this.produtoImgRepository.substituirImagensDoProduto(id_produto, objetosImagem)
    }

    async deletarImagem(id_produto: number, id_img_produto:number){
        const imagem = await this.produtoImgRepository.listaImagemPorId(id_img_produto)
        if(!imagem){
            throw new Error("Imagem não encontrada")
        }
        if(imagem.id_produto !== id_produto){
            throw new Error("A imagem não pertence a esse produto")
        }

        const sucesso = await this.produtoImgRepository.deletarImagem(id_img_produto)
        if(!sucesso){
            throw new Error("Não foi possível deletar a imagem")
        }

        return {mensagem: "Imagem deletada com sucesso!"}
    }
}

export default new ProdutoService()
