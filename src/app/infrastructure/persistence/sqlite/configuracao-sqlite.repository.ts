import { Injectable } from '@angular/core';
import {
  Configuracao,
  ConfiguracaoSnapshot,
} from '../../../domain/configuracao/configuracao.entity';
import { ConfiguracaoRepository } from '../../../domain/configuracao/configuracao.repository';
import { SqliteService } from './sqlite.service';

const CHAVE = 'principal';

@Injectable({ providedIn: 'root' })
export class ConfiguracaoSqliteRepository extends ConfiguracaoRepository {
  constructor(private sqlite: SqliteService) {
    super();
  }

  override async obter(): Promise<Configuracao> {
    try {
      const linhas = this.sqlite.all<{ payload: string }>(
        'SELECT payload FROM configuracao WHERE chave = ?',
        [CHAVE],
      );
      if (linhas.length === 0) return Configuracao.vazia();
      const snap = JSON.parse(linhas[0].payload) as ConfiguracaoSnapshot;
      return Configuracao.fromSnapshot(snap);
    } catch (err) {
      console.warn('Configuração corrompida, restaurando vazia.', err);
      return Configuracao.vazia();
    }
  }

  override async salvar(cfg: Configuracao): Promise<void> {
    const payload = JSON.stringify(cfg.toSnapshot());
    this.sqlite.run(
      `INSERT INTO configuracao (chave, payload) VALUES (?, ?)
       ON CONFLICT(chave) DO UPDATE SET payload = excluded.payload`,
      [CHAVE, payload],
    );
    await this.sqlite.persist();
  }
}

