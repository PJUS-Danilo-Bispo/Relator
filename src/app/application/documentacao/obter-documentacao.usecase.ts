import { Injectable } from '@angular/core';
import { Documentacao } from '../../domain/documentacao/documentacao.entity';
import { DocumentacaoRepository } from '../../domain/documentacao/documentacao.repository';

@Injectable({ providedIn: 'root' })
export class ObterDocumentacaoUseCase {
  constructor(private repo: DocumentacaoRepository) {}

  execute(id: number): Promise<Documentacao | null> {
    return this.repo.findById(id);
  }
}

