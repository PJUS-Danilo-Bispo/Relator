import { Injectable } from '@angular/core';
import {
  Documentacao,
  DocumentacaoSnapshot,
} from '../../../domain/documentacao/documentacao.entity';
import { DocumentacaoRepository } from '../../../domain/documentacao/documentacao.repository';
import { SqliteService } from './sqlite.service';

interface Linha {
  payload: string;
}

@Injectable({ providedIn: 'root' })
export class DocumentacaoSqliteRepository extends DocumentacaoRepository {
  constructor(private sqlite: SqliteService) {
    super();
  }

  override async list(): Promise<Documentacao[]> {
    const linhas = this.sqlite.all<Linha>(
      'SELECT payload FROM documentacoes ORDER BY id ASC',
    );
    return linhas
      .map((l) => this.parse(l))
      .filter((d): d is Documentacao => !!d);
  }

  override async findById(id: number): Promise<Documentacao | null> {
    const linhas = this.sqlite.all<Linha>(
      'SELECT payload FROM documentacoes WHERE id = ?',
      [id],
    );
    if (linhas.length === 0) return null;
    return this.parse(linhas[0]);
  }

  override async nextId(): Promise<number> {
    const r = this.sqlite.all<{ proximo: number | null }>(
      'SELECT COALESCE(MAX(id), 0) + 1 AS proximo FROM documentacoes',
    )[0];
    return Number(r?.proximo ?? 1);
  }

  override async save(doc: Documentacao): Promise<void> {
    const snap = doc.toSnapshot();
    this.sqlite.run(
      `INSERT INTO documentacoes (id, payload, atualizado_em)
       VALUES (?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         payload = excluded.payload,
         atualizado_em = excluded.atualizado_em`,
      [snap.id, JSON.stringify(snap), snap.atualizadoEm],
    );
    await this.sqlite.persist();
  }

  override async delete(id: number): Promise<void> {
    this.sqlite.run('DELETE FROM documentacoes WHERE id = ?', [id]);
    await this.sqlite.persist();
  }

  private parse(linha: Linha): Documentacao | null {
    try {
      const snap = JSON.parse(linha.payload) as DocumentacaoSnapshot;
      return Documentacao.fromSnapshot(snap);
    } catch (err) {
      console.warn('Documentação corrompida ignorada:', err);
      return null;
    }
  }
}

