import { CommonModule } from '@angular/common';
import { Component, OnInit, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { Documentacao } from '../../../domain/documentacao/documentacao.entity';
import { ListarDocumentacoesUseCase } from '../../../application/documentacao/listar-documentacoes.usecase';
import { DeletarDocumentacaoUseCase } from '../../../application/documentacao/deletar-documentacao.usecase';
import { ExportarDocumentacaoUseCase } from '../../../application/documentacao/exportar-documentacao.usecase';
import { DuplicarDocumentacaoUseCase } from '../../../application/documentacao/duplicar-documentacao.usecase';
import { FormatoExportacao } from '../../../application/ports/formato-exportacao';
import {
  ExportarBackupUseCase,
  ImportarBackupUseCase,
} from '../../../application/backup/backup.usecases';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog/confirm-dialog.component';
import { ImportStrategyDialogComponent } from '../../shared/import-strategy-dialog/import-strategy-dialog.component';
import { ShareLinkDialogComponent } from '../../shared/share-link-dialog/share-link-dialog.component';

@Component({
  selector: 'app-documentacao-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    MatToolbarModule,
    MatTableModule,
    MatPaginatorModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    MatTooltipModule,
    MatDialogModule,
    MatSnackBarModule,
  ],
  templateUrl: './documentacao-list.component.html',
  styleUrls: ['./documentacao-list.component.scss'],
})
export class DocumentacaoListComponent implements OnInit {
  displayedColumns = ['id', 'titulo', 'observacao', 'atualizadoEm', 'acoes'];
  dataSource = new MatTableDataSource<Documentacao>([]);
  filtro = '';

  @ViewChild(MatPaginator) paginator!: MatPaginator;

  constructor(
    private listarUC: ListarDocumentacoesUseCase,
    private deletarUC: DeletarDocumentacaoUseCase,
    private exportarUC: ExportarDocumentacaoUseCase,
    private duplicarUC: DuplicarDocumentacaoUseCase,
    private exportarBackupUC: ExportarBackupUseCase,
    private importarBackupUC: ImportarBackupUseCase,
    private dialog: MatDialog,
    private snack: MatSnackBar,
    private router: Router,
  ) {
    this.dataSource.filterPredicate = (data, filter) => {
      const q = (filter ?? '').trim().toLowerCase();
      if (!q) return true;
      return (
        String(data.id).includes(q) ||
        data.titulo.toLowerCase().includes(q)
      );
    };
  }

  async ngOnInit(): Promise<void> {
    await this.recarregar();
  }

  ngAfterViewInit(): void {
    this.dataSource.paginator = this.paginator;
  }

  private async recarregar(): Promise<void> {
    const lista = await this.listarUC.execute();
    // ordena por id desc
    this.dataSource.data = lista.sort((a, b) => b.id - a.id);
  }

  aplicarFiltro(valor: string): void {
    this.filtro = valor;
    this.dataSource.filter = valor;
  }

  novo(): void {
    this.router.navigate(['/documentacoes/novo']);
  }

  editar(doc: Documentacao): void {
    this.router.navigate(['/documentacoes', doc.id, 'editar']);
  }

  compartilhar(doc: Documentacao): void {
    const url = `${location.origin}/responder?id=${doc.id}`;
    this.dialog.open(ShareLinkDialogComponent, {
      width: '600px',
      data: { url, titulo: doc.titulo },
    });
  }

  verRespostas(doc: Documentacao): void {
    this.router.navigate(['/respostas'], {
      queryParams: { documentacaoId: doc.id },
    });
  }

  async duplicar(doc: Documentacao): Promise<void> {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: {
        titulo: 'Duplicar documentação',
        mensagem: `Deseja realmente duplicar "${doc.titulo}"?`,
        confirmar: 'Duplicar',
        cancelar: 'Cancelar',
      },
    });
    const ok = await firstValueFrom(ref.afterClosed());
    if (!ok) return;

    try {
      const novo = await this.duplicarUC.execute(doc.id);
      this.snack.open(
        `Documentação duplicada (ID #${novo.id}).`,
        'OK',
        { duration: 2500 },
      );
      await this.recarregar();
    } catch (err: unknown) {
      console.error(err);
      const msg = err instanceof Error ? err.message : 'Erro ao duplicar.';
      this.snack.open(msg, 'OK', { duration: 3500 });
    }
  }

  async exportar(doc: Documentacao, formato: FormatoExportacao): Promise<void> {
    try {
      await this.exportarUC.execute(doc.id, formato);
      this.snack.open(`Exportado para ${formato.toUpperCase()}.`, 'OK', {
        duration: 2500,
      });
    } catch (err: unknown) {
      console.error(err);
      this.snack.open('Erro ao exportar documento.', 'OK', { duration: 3500 });
    }
  }

  async deletar(doc: Documentacao): Promise<void> {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: {
        titulo: 'Excluir documentação',
        mensagem: `Deseja realmente excluir "${doc.titulo}"?`,
        confirmar: 'Excluir',
      },
    });
    const ok = await firstValueFrom(ref.afterClosed());
    if (!ok) return;
    await this.deletarUC.execute(doc.id);
    this.snack.open('Documentação excluída.', 'OK', { duration: 2500 });
    await this.recarregar();
  }

  async exportarBackup(): Promise<void> {
    try {
      await this.exportarBackupUC.execute();
      this.snack.open('Backup exportado.', 'OK', { duration: 2500 });
    } catch (err) {
      console.error(err);
      this.snack.open('Erro ao exportar backup.', 'OK', { duration: 3500 });
    }
  }

  async importarBackup(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    // limpa para permitir reimportar o mesmo arquivo
    input.value = '';
    if (!file) return;

    const ref = this.dialog.open(ImportStrategyDialogComponent, {
      width: '480px',
    });
    const estrategia = await firstValueFrom(ref.afterClosed());
    if (!estrategia) return;

    if (estrategia === 'substituir') {
      const conf = this.dialog.open(ConfirmDialogComponent, {
        data: {
          titulo: 'Substituir todas as documentações?',
          mensagem:
            'Esta ação apagará todas as documentações atuais antes de importar. Continuar?',
          confirmar: 'Substituir',
        },
      });
      const ok = await firstValueFrom(conf.afterClosed());
      if (!ok) return;
    }

    try {
      const texto = await file.text();
      const r = await this.importarBackupUC.execute(texto, estrategia);
      this.snack.open(
        `Importação concluída: ${r.importadas}/${r.total} (ignoradas: ${r.ignoradas}).`,
        'OK',
        { duration: 4000 },
      );
      await this.recarregar();
    } catch (err: unknown) {
      console.error(err);
      const msg = err instanceof Error ? err.message : 'Erro ao importar.';
      this.snack.open(msg, 'OK', { duration: 4000 });
    }
  }
}

