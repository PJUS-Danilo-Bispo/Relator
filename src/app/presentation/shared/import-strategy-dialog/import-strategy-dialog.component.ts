import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatRadioModule } from '@angular/material/radio';
import { EstrategiaImportacao } from '../../../application/backup/backup.usecases';

@Component({
  selector: 'app-import-strategy-dialog',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatDialogModule,
    MatButtonModule,
    MatRadioModule,
  ],
  template: `
    <h2 mat-dialog-title>Importar backup</h2>
    <mat-dialog-content>
      <p>Escolha como deseja importar o arquivo:</p>
      <mat-radio-group [(ngModel)]="estrategia" class="opts">
        <mat-radio-button value="mesclar">
          <strong>Mesclar</strong> — adiciona aos existentes (gera novos IDs em conflitos).
        </mat-radio-button>
        <mat-radio-button value="substituir">
          <strong>Substituir</strong> — apaga todas as documentações atuais e importa as do arquivo.
        </mat-radio-button>
      </mat-radio-group>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button (click)="ref.close(null)">Cancelar</button>
      <button mat-raised-button color="primary" (click)="ref.close(estrategia)">
        Importar
      </button>
    </mat-dialog-actions>
  `,
  styles: [
    `
      .opts {
        display: flex;
        flex-direction: column;
        gap: 8px;
        margin-top: 8px;
      }
    `,
  ],
})
export class ImportStrategyDialogComponent {
  estrategia: EstrategiaImportacao = 'mesclar';
  constructor(public ref: MatDialogRef<ImportStrategyDialogComponent, EstrategiaImportacao | null>) {}
}

