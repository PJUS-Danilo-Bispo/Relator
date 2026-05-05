import { Injectable } from '@angular/core';
import { SqliteService } from './sqlite.service';

const FLAG_KEY = 'relator:sqlite:migrado';
const LS_DOCS = 'relator:sistema:documentacoes';
const LS_CFG = 'relator:sistema:configuracao';
const LS_RESP = 'relator:respostas';

/**
 * Migra dados antigos do localStorage para o SQLite.
 * Executa uma única vez (registra flag em localStorage).
 */
@Injectable({ providedIn: 'root' })
export class SqliteMigrationService {
  constructor(private sqlite: SqliteService) {}

  async migrarSeNecessario(): Promise<void> {
    if (typeof localStorage === 'undefined') return;
    if (localStorage.getItem(FLAG_KEY) === '1') return;

    let mudou = false;
    try {
      mudou = this.migrarDocumentacoes() || mudou;
      mudou = this.migrarConfiguracao() || mudou;
      mudou = this.migrarRespostas() || mudou;
      if (mudou) {
        await this.sqlite.persist();
      }
      localStorage.setItem(FLAG_KEY, '1');
      if (mudou) {
        console.info('[Relator] Migração localStorage → SQLite concluída.');
      }
    } catch (err) {
      console.warn('[Relator] Falha na migração para SQLite:', err);
    }
  }

  private migrarDocumentacoes(): boolean {
    const raw = localStorage.getItem(LS_DOCS);
    if (!raw) return false;
    try {
      const arr = JSON.parse(raw);
      if (!Array.isArray(arr) || arr.length === 0) return false;
      // Só importa se o SQLite ainda estiver vazio (evita sobrescrever).
      const exist = this.sqlite.all<{ n: number }>(
        'SELECT COUNT(*) AS n FROM documentacoes',
      )[0];
      if (Number(exist?.n ?? 0) > 0) return false;
      for (const snap of arr) {
        if (!snap || typeof snap.id !== 'number') continue;
        this.sqlite.run(
          `INSERT OR REPLACE INTO documentacoes (id, payload, atualizado_em)
           VALUES (?, ?, ?)`,
          [snap.id, JSON.stringify(snap), snap.atualizadoEm ?? new Date().toISOString()],
        );
      }
      return true;
    } catch {
      return false;
    }
  }

  private migrarConfiguracao(): boolean {
    const raw = localStorage.getItem(LS_CFG);
    if (!raw) return false;
    try {
      const exist = this.sqlite.all<{ n: number }>(
        `SELECT COUNT(*) AS n FROM configuracao WHERE chave='principal'`,
      )[0];
      if (Number(exist?.n ?? 0) > 0) return false;
      this.sqlite.run(
        `INSERT OR REPLACE INTO configuracao (chave, payload) VALUES (?, ?)`,
        ['principal', raw],
      );
      return true;
    } catch {
      return false;
    }
  }

  private migrarRespostas(): boolean {
    const raw = localStorage.getItem(LS_RESP);
    if (!raw) return false;
    try {
      const arr = JSON.parse(raw);
      if (!Array.isArray(arr) || arr.length === 0) return false;
      const exist = this.sqlite.all<{ n: number }>(
        'SELECT COUNT(*) AS n FROM respostas',
      )[0];
      if (Number(exist?.n ?? 0) > 0) return false;
      for (const snap of arr) {
        if (!snap?.id) continue;
        this.sqlite.run(
          `INSERT OR REPLACE INTO respostas (id, documentacao_id, payload, preenchido_em)
           VALUES (?, ?, ?, ?)`,
          [
            snap.id,
            Number(snap.documentacaoId ?? 0),
            JSON.stringify(snap),
            snap.preenchidoEm ?? new Date().toISOString(),
          ],
        );
      }
      return true;
    } catch {
      return false;
    }
  }
}

