import { Injectable } from '@angular/core';
import { Documentacao } from '../../domain/documentacao/documentacao.entity';
import { DocumentacaoRepository } from '../../domain/documentacao/documentacao.repository';

@Injectable({ providedIn: 'root' })
export class DuplicarDocumentacaoUseCase {
  constructor(private repo: DocumentacaoRepository) {}

  async execute(id: number): Promise<Documentacao> {
    const original = await this.repo.findById(id);
    if (!original) throw new Error(`Documentação ${id} não encontrada.`);

    const novoId = await this.repo.nextId();
    const snap = original.toSnapshot();
    const novoTitulo = this.gerarTitulo(snap.titulo);

    const copia = Documentacao.create({
      id: novoId,
      titulo: novoTitulo,
      observacao: snap.observacao,
      detalhamento: Array.isArray(snap.detalhamento) ? snap.detalhamento : [],
      dataInicio: original.dataInicio,
      dataFim: original.dataFim,
      previsaoHomologacao: original.previsaoHomologacao,
      previsaoProducao: original.previsaoProducao,
    });

    await this.repo.save(copia);
    return copia;
  }

  private gerarTitulo(titulo: string): string {
    const m = titulo.match(/^(.*?)(?:\s*\(cópia(?:\s*(\d+))?\))?$/);
    if (!m) return `${titulo} (cópia)`;
    const base = m[1].trim();
    return base ? `${base} (cópia)` : '(cópia)';
  }
}

