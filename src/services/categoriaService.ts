import { Categoria } from "../models/Categoria";
import { CategoriaRepository } from "../repositories/CategoriaRepository";
import { ErrorApp } from "../models/Error";

export class CategoriaService{

    private categoriaRepository: CategoriaRepository;

    constructor(){
        this.categoriaRepository = CategoriaRepository.getInstance();
    }

    async cadastrarCategoria(nome: string): Promise<Categoria | null>{
        nome = nome.trim();
        const limite = 100

        if(!nome){
            throw new ErrorApp(400, "O nome da categoria é obrigatório");
        }

        if(nome.length > limite){
            throw new ErrorApp(400, "O limite máximo de caracteres é 100");
        }

        if(await this.categoriaRepository.existeCategoriaPorNome(nome)){
            throw new ErrorApp(409, "Já existe uma categoria com esse nome.");
        }

        const categoria = new Categoria(0, nome);

        return await this.categoriaRepository.cadastraCategoria(categoria);
    }

    async listarCategorias(): Promise<Categoria[]>{
        return await this.categoriaRepository.listaCategorias();
    }

    async buscarCategoriaPorId(id: number): Promise<Categoria | null>{
        const categoria = await this.categoriaRepository.listaCategoriaPorId(id);

        if(categoria === null){
            throw new ErrorApp(404, "A categoria informada não foi encontrada");
        }
        return categoria;
    }

    async atualizarCategoria(id: number, nome: string,): Promise<boolean>{
        const categoriaExistente = await this.categoriaRepository.listaCategoriaPorId(id);

        if(!categoriaExistente){
            throw new ErrorApp(404, "Categoria não encontrada");
        }

        nome = nome.trim();
        if(!nome){
            throw new ErrorApp(400, "O nome da categoria é obrigatório");
        }

        if(nome.length > 100){
            throw new ErrorApp(400, "O limite máximo de caracteres é 100");
        }

        if(await this.categoriaRepository.existeOutraCategoriaComNome(nome, id)){
            throw new ErrorApp(409, "Já existe outra categoria com esse nome");
        }

        const categoria = new Categoria(id, nome);
        const atualizado = await this.categoriaRepository.atualizarCategoria(categoria);
        if (!atualizado) {
            throw new ErrorApp(404, 'Categoria não encontrada');
        }
        return atualizado;
    }

    async excluirCategoria(id: number): Promise<boolean>{
        const categoria = await this.categoriaRepository.listaCategoriaPorId(id);
        if(!categoria){
            throw new ErrorApp(404, "Categoria não encontrada");
        }

        const possuiProdutos = await this.categoriaRepository.possuiProdutosAssociados(id);

        if(possuiProdutos){
            throw new ErrorApp(409, "Não é possível excluir uma categoria que possui produtos associados");
        }
        
        const excluida = await this.categoriaRepository.excluirCategoria(id);
        if (!excluida) {
            const aindaExiste = await this.categoriaRepository.listaCategoriaPorId(id);
            if (!aindaExiste) {
                throw new ErrorApp(404, 'Categoria não encontrada');
            }
            throw new ErrorApp(409, 'Não é possível excluir uma categoria que possui produtos associados');
        }
        return true;
    }



}
