import { Resposta } from './resposta.entity';

export abstract class RespostaRepository {
  abstract listar(): Promise<Resposta[]>;
  abstract listarPorDocumentacao(documentacaoId: number): Promise<Resposta[]>;
  abstract findById(id: string): Promise<Resposta | null>;
  abstract salvar(r: Resposta): Promise<void>;
  abstract deletar(id: string): Promise<void>;
}

