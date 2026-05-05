import { Injectable } from '@angular/core';
import { BlocoDetalhamentoSnapshot } from '../../domain/documentacao/bloco-detalhamento';
import { Resposta, RespondenteSnapshot } from '../../domain/resposta/resposta.entity';
import { RespostaRepository } from '../../domain/resposta/resposta.repository';

export interface SalvarRespostaDTO {
  documentacaoId: number;
  documentacaoTitulo: string;
  respondente: RespondenteSnapshot;
  detalhamento: BlocoDetalhamentoSnapshot[];
}

@Injectable({ providedIn: 'root' })
export class SalvarRespostaUseCase {
  constructor(private repo: RespostaRepository) {}
  async execute(dto: SalvarRespostaDTO): Promise<Resposta> {
    const r = Resposta.criar(dto);
    await this.repo.salvar(r);
    return r;
  }
}

@Injectable({ providedIn: 'root' })
export class ListarRespostasUseCase {
  constructor(private repo: RespostaRepository) {}
  execute(): Promise<Resposta[]> {
    return this.repo.listar();
  }
}

@Injectable({ providedIn: 'root' })
export class DeletarRespostaUseCase {
  constructor(private repo: RespostaRepository) {}
  execute(id: string): Promise<void> {
    return this.repo.deletar(id);
  }
}

@Injectable({ providedIn: 'root' })
export class ObterRespostaUseCase {
  constructor(private repo: RespostaRepository) {}
  execute(id: string): Promise<Resposta | null> {
    return this.repo.findById(id);
  }
}

