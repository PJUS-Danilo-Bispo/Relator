import { Injectable } from '@angular/core';
import { Documentacao } from '../../domain/documentacao/documentacao.entity';
import { BlocoDetalhamentoSnapshot } from '../../domain/documentacao/bloco-detalhamento';
import { DocumentacaoRepository } from '../../domain/documentacao/documentacao.repository';

export interface CriarDocumentacaoDTO {
  titulo: string;
  observacao: string;
  detalhamento: BlocoDetalhamentoSnapshot[];
  dataInicio?: Date | null;
  dataFim?: Date | null;
  previsaoHomologacao?: Date | null;
  previsaoProducao?: Date | null;
}

@Injectable({ providedIn: 'root' })
export class CriarDocumentacaoUseCase {
  constructor(private repo: DocumentacaoRepository) {}

  async execute(dto: CriarDocumentacaoDTO): Promise<Documentacao> {
    const id = await this.repo.nextId();
    const doc = Documentacao.create({ id, ...dto });
    await this.repo.save(doc);
    return doc;
  }
}

