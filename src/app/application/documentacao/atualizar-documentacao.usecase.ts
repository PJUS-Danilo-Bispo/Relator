import { Injectable } from '@angular/core';
import { BlocoDetalhamentoSnapshot } from '../../domain/documentacao/bloco-detalhamento';
import { DocumentacaoRepository } from '../../domain/documentacao/documentacao.repository';

export interface AtualizarDocumentacaoDTO {
  titulo?: string;
  observacao?: string;
  detalhamento?: BlocoDetalhamentoSnapshot[];
  dataInicio?: Date | null;
  dataFim?: Date | null;
  previsaoHomologacao?: Date | null;
  previsaoProducao?: Date | null;
}

@Injectable({ providedIn: 'root' })
export class AtualizarDocumentacaoUseCase {
  constructor(private repo: DocumentacaoRepository) {}

  async execute(id: number, dto: AtualizarDocumentacaoDTO): Promise<void> {
    const doc = await this.repo.findById(id);
    if (!doc) throw new Error(`Documentação ${id} não encontrada.`);
    doc.update(dto);
    await this.repo.save(doc);
  }
}

