import { Injectable } from '@angular/core';
import {
  Resposta,
  RespostaSnapshot,
} from '../../../domain/resposta/resposta.entity';
import { RespostaRepository } from '../../../domain/resposta/resposta.repository';
import { SqliteService } from './sqlite.service';

interface Linha {
  payload: string;
}

@Injectable({ providedIn: 'root' })
export class RespostaSqliteRepository extends RespostaRepository {
  constructor(private sqlite: SqliteService) {
    super();
  }

  override async listar(): Promise<Resposta[]> {
    return this.sqlite
      .all<Linha>(
        'SELECT payload FROM respostas ORDER BY preenchido_em DESC',
      )
      .map((l) => this.parse(l))
      .filter((r): r is Resposta => !!r);
  }

  override async listarPorDocumentacao(
    documentacaoId: number,
  ): Promise<Resposta[]> {
    return this.sqlite
      .all<Linha>(
        `SELECT payload FROM respostas
         WHERE documentacao_id = ?
         ORDER BY preenchido_em DESC`,
        [documentacaoId],
      )
      .map((l) => this.parse(l))
      .filter((r): r is Resposta => !!r);
  }

  override async findById(id: string): Promise<Resposta | null> {
    const linhas = this.sqlite.all<Linha>(
      'SELECT payload FROM respostas WHERE id = ?',
      [id],
    );
    if (linhas.length === 0) return null;
    return this.parse(linhas[0]);
  }

  override async salvar(r: Resposta): Promise<void> {
    const snap = r.toSnapshot();
    this.sqlite.run(
      `INSERT INTO respostas (id, documentacao_id, payload, preenchido_em)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         documentacao_id = excluded.documentacao_id,
         payload = excluded.payload,
         preenchido_em = excluded.preenchido_em`,
      [
        snap.id,
        Number(snap.documentacaoId),
        JSON.stringify(snap),
        snap.preenchidoEm,
      ],
    );
    await this.sqlite.persist();
  }

  override async deletar(id: string): Promise<void> {
    this.sqlite.run('DELETE FROM respostas WHERE id = ?', [id]);
    await this.sqlite.persist();
  }

  private parse(linha: Linha): Resposta | null {
    try {
      const snap = JSON.parse(linha.payload) as RespostaSnapshot;
      return Resposta.fromSnapshot(snap);
    } catch (err) {
      console.warn('Resposta corrompida ignorada:', err);
      return null;
    }
  }
}

