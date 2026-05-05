import { Documentacao } from './documentacao.entity';

/**
 * Contrato (porta) de persistência de Documentacao.
 * Implementações concretas vivem na camada de infraestrutura.
 */
export abstract class DocumentacaoRepository {
  abstract list(): Promise<Documentacao[]>;
  abstract findById(id: number): Promise<Documentacao | null>;
  abstract save(doc: Documentacao): Promise<void>;
  abstract delete(id: number): Promise<void>;
  abstract nextId(): Promise<number>;
}

