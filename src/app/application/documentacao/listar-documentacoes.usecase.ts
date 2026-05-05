import { Injectable } from '@angular/core';
import { Documentacao } from '../../domain/documentacao/documentacao.entity';
import { DocumentacaoRepository } from '../../domain/documentacao/documentacao.repository';

@Injectable({ providedIn: 'root' })
export class ListarDocumentacoesUseCase {
  constructor(private repo: DocumentacaoRepository) {}

  execute(): Promise<Documentacao[]> {
    return this.repo.list();
  }
}

