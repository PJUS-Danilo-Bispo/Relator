import { Injectable } from '@angular/core';
import initSqlJs, { Database, SqlJsStatic } from 'sql.js';

/**
 * Serviço que encapsula uma instância de SQLite (sql.js / WebAssembly).
 *
 * Persistência:
 *   - O arquivo binário do banco é gravado em IndexedDB sempre que
 *     {@link persist} é chamado.
 *   - O WASM é carregado de /assets/sqljs/sql-wasm.wasm.
 *
 * Observação: sql.js é totalmente in-memory; chamamos persist() após
 * cada operação de escrita nos repositórios.
 */
@Injectable({ providedIn: 'root' })
export class SqliteService {
  private static readonly IDB_NAME = 'relator-sqlite';
  private static readonly IDB_STORE = 'kv';
  private static readonly IDB_KEY = 'database';

  private SQL?: SqlJsStatic;
  private db?: Database;
  private initPromise?: Promise<void>;

  /** Inicializa o sql.js, carrega o banco do IndexedDB e aplica migrations. */
  async init(): Promise<void> {
    if (!this.initPromise) {
      this.initPromise = this.doInit();
    }
    return this.initPromise;
  }

  private async doInit(): Promise<void> {
    this.SQL = await initSqlJs({
      locateFile: (file: string) => `assets/sqljs/${file}`,
    });

    const bytes = await this.loadFromIndexedDB();
    this.db = bytes
      ? new this.SQL.Database(bytes)
      : new this.SQL.Database();

    this.aplicarSchema();

    // Caso o DB tenha sido criado vazio, persiste o esqueleto.
    if (!bytes) {
      await this.persist();
    }
  }

  private aplicarSchema(): void {
    if (!this.db) return;
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS documentacoes (
        id INTEGER PRIMARY KEY,
        payload TEXT NOT NULL,
        atualizado_em TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS respostas (
        id TEXT PRIMARY KEY,
        documentacao_id INTEGER NOT NULL,
        payload TEXT NOT NULL,
        preenchido_em TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_respostas_doc
        ON respostas (documentacao_id);
      CREATE TABLE IF NOT EXISTS configuracao (
        chave TEXT PRIMARY KEY,
        payload TEXT NOT NULL
      );
    `);
  }

  // ---------------- API pública ----------------

  /** Executa um SELECT e retorna linhas como objetos. */
  all<T = Record<string, unknown>>(
    sql: string,
    params: unknown[] = [],
  ): T[] {
    this.ensure();
    const stmt = this.db!.prepare(sql);
    try {
      stmt.bind(params as never);
      const rows: T[] = [];
      while (stmt.step()) {
        rows.push(stmt.getAsObject() as unknown as T);
      }
      return rows;
    } finally {
      stmt.free();
    }
  }

  /** Executa INSERT/UPDATE/DELETE. */
  run(sql: string, params: unknown[] = []): void {
    this.ensure();
    const stmt = this.db!.prepare(sql);
    try {
      stmt.bind(params as never);
      stmt.step();
    } finally {
      stmt.free();
    }
  }

  /** Próximo número de uma sequência de coluna inteira (ex.: id). */
  nextInt(sql: string): number {
    const r = this.all<{ proximo: number | null }>(sql)[0];
    return Number(r?.proximo ?? 1);
  }

  /** Persiste o estado atual em IndexedDB. */
  async persist(): Promise<void> {
    this.ensure();
    const data = this.db!.export();
    await this.saveToIndexedDB(data);
  }

  /** Exporta o arquivo .sqlite para download. */
  exportBinary(): Uint8Array {
    this.ensure();
    return this.db!.export();
  }

  /** Substitui o banco corrente por um arquivo binário (importação). */
  async importBinary(bytes: Uint8Array): Promise<void> {
    if (!this.SQL) await this.init();
    this.db?.close();
    this.db = new this.SQL!.Database(bytes);
    this.aplicarSchema();
    await this.persist();
  }

  // ---------------- IndexedDB (binário) ----------------

  private openIDB(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(SqliteService.IDB_NAME, 1);
      req.onupgradeneeded = () => {
        req.result.createObjectStore(SqliteService.IDB_STORE);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  private async loadFromIndexedDB(): Promise<Uint8Array | null> {
    try {
      const idb = await this.openIDB();
      return await new Promise<Uint8Array | null>((resolve, reject) => {
        const tx = idb.transaction(SqliteService.IDB_STORE, 'readonly');
        const store = tx.objectStore(SqliteService.IDB_STORE);
        const req = store.get(SqliteService.IDB_KEY);
        req.onsuccess = () =>
          resolve(req.result ? new Uint8Array(req.result) : null);
        req.onerror = () => reject(req.error);
      });
    } catch (err) {
      console.warn('Falha lendo SQLite do IndexedDB:', err);
      return null;
    }
  }

  private async saveToIndexedDB(bytes: Uint8Array): Promise<void> {
    const idb = await this.openIDB();
    await new Promise<void>((resolve, reject) => {
      const tx = idb.transaction(SqliteService.IDB_STORE, 'readwrite');
      const store = tx.objectStore(SqliteService.IDB_STORE);
      // Armazena como ArrayBuffer (mais portátil entre browsers).
      const buf = bytes.buffer.slice(
        bytes.byteOffset,
        bytes.byteOffset + bytes.byteLength,
      );
      store.put(buf, SqliteService.IDB_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  private ensure(): void {
    if (!this.db) {
      throw new Error('SQLite não inicializado. Chame SqliteService.init() antes.');
    }
  }
}

