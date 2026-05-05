import { APP_INITIALIZER, ApplicationConfig, LOCALE_ID } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideAnimations } from '@angular/platform-browser/animations';
import { provideNativeDateAdapter } from '@angular/material/core';
import { registerLocaleData } from '@angular/common';
import localePtBr from '@angular/common/locales/pt';
import { MAT_DATE_LOCALE } from '@angular/material/core';

import { routes } from './app.routes';
import { DocumentacaoRepository } from './domain/documentacao/documentacao.repository';
import { ConfiguracaoRepository } from './domain/configuracao/configuracao.repository';
import { RespostaRepository } from './domain/resposta/resposta.repository';
import { SqliteService } from './infrastructure/persistence/sqlite/sqlite.service';
import { SqliteMigrationService } from './infrastructure/persistence/sqlite/sqlite-migration.service';
import { DocumentacaoSqliteRepository } from './infrastructure/persistence/sqlite/documentacao-sqlite.repository';
import { ConfiguracaoSqliteRepository } from './infrastructure/persistence/sqlite/configuracao-sqlite.repository';
import { RespostaSqliteRepository } from './infrastructure/persistence/sqlite/resposta-sqlite.repository';
import {
  ExcelExporter,
  PdfExporter,
  WordExporter,
  EmailExporter,
} from './application/ports/exporter.port';
import { WordExporterService } from './infrastructure/exporters/word-exporter.service';
import { ExcelExporterService } from './infrastructure/exporters/excel-exporter.service';
import { PdfExporterService } from './infrastructure/exporters/pdf-exporter.service';
import { EmailExporterService } from './infrastructure/exporters/email-exporter.service';

registerLocaleData(localePtBr);

/**
 * Inicializa o SQLite (carrega WASM + abre/aplica schema)
 * e migra dados antigos do localStorage **antes** do bootstrap do Angular.
 */
function inicializarSqlite(
  sqlite: SqliteService,
  migrator: SqliteMigrationService,
): () => Promise<void> {
  return async () => {
    await sqlite.init();
    await migrator.migrarSeNecessario();
  };
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes),
    provideAnimations(),
    provideNativeDateAdapter(),
    { provide: LOCALE_ID, useValue: 'pt-BR' },
    { provide: MAT_DATE_LOCALE, useValue: 'pt-BR' },

    // ---- Persistência (SQLite via sql.js / IndexedDB) ----
    SqliteService,
    SqliteMigrationService,
    {
      provide: APP_INITIALIZER,
      useFactory: inicializarSqlite,
      deps: [SqliteService, SqliteMigrationService],
      multi: true,
    },
    { provide: DocumentacaoRepository, useClass: DocumentacaoSqliteRepository },
    { provide: ConfiguracaoRepository, useClass: ConfiguracaoSqliteRepository },
    { provide: RespostaRepository, useClass: RespostaSqliteRepository },

    // ---- Exporters ----
    { provide: WordExporter, useClass: WordExporterService },
    { provide: ExcelExporter, useClass: ExcelExporterService },
    { provide: PdfExporter, useClass: PdfExporterService },
    { provide: EmailExporter, useClass: EmailExporterService },
  ],
};
