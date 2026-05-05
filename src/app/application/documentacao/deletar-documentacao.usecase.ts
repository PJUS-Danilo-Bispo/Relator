import { Injectable } from '@angular/core';
import { DocumentacaoRepository } from '../../domain/documentacao/documentacao.repository';

@Injectable({ providedIn: 'root' })
export class DeletarDocumentacaoUseCase {
  constructor(private repo: DocumentacaoRepository) {}

  execute(id: number): Promise<void> {
    return this.repo.delete(id);
  }
}

