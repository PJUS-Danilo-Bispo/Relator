import { Documentacao } from '../documentacao/documentacao.entity';

/**
 * Sistema = Aggregate Root que agrupa as Documentacoes do usuário.
 * Encapsula regras de unicidade de id e operações in-memory.
 */
export class Sistema {
  private constructor(private documentacoes: Documentacao[]) {}

  static create(docs: Documentacao[] = []): Sistema {
    return new Sistema([...docs]);
  }

  getAll(): Documentacao[] {
    return [...this.documentacoes];
  }

  findById(id: number): Documentacao | undefined {
    return this.documentacoes.find((d) => d.id === id);
  }

  proximoId(): number {
    if (this.documentacoes.length === 0) return 1;
    return Math.max(...this.documentacoes.map((d) => d.id)) + 1;
  }

  adicionar(doc: Documentacao): void {
    if (this.findById(doc.id)) {
      throw new Error(`Já existe documentação com id ${doc.id}.`);
    }
    this.documentacoes.push(doc);
  }

  substituir(doc: Documentacao): void {
    const idx = this.documentacoes.findIndex((d) => d.id === doc.id);
    if (idx < 0) throw new Error(`Documentação ${doc.id} não encontrada.`);
    this.documentacoes[idx] = doc;
  }

  remover(id: number): void {
    this.documentacoes = this.documentacoes.filter((d) => d.id !== id);
  }
}

