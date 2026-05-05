import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import {
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import {
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import {
  cpfValido,
  formatarCpf,
  RespondenteSnapshot,
  somenteDigitosCpf,
} from '../../../domain/resposta/resposta.entity';

@Component({
  selector: 'app-identificacao-dialog',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
  ],
  template: `
    <h2 mat-dialog-title>Identificação do respondente</h2>
    <mat-dialog-content>
      <p>Para preencher o formulário, informe seu nome e CPF.</p>
      <form [formGroup]="form" class="form" (submit)="confirmar()">
        <mat-form-field appearance="outline" class="full">
          <mat-label>Nome completo</mat-label>
          <input
            matInput
            formControlName="nome"
            maxlength="200"
            autocomplete="name"
            cdkFocusInitial
          />
          <mat-error *ngIf="form.controls.nome.hasError('required')">
            Nome é obrigatório.
          </mat-error>
        </mat-form-field>

        <mat-form-field appearance="outline" class="full">
          <mat-label>CPF</mat-label>
          <input
            matInput
            formControlName="cpf"
            inputmode="numeric"
            maxlength="14"
            placeholder="000.000.000-00"
            (input)="onCpfInput($event)"
          />
          <mat-error *ngIf="form.controls.cpf.hasError('required')">
            CPF é obrigatório.
          </mat-error>
          <mat-error *ngIf="form.controls.cpf.hasError('cpfInvalido')">
            CPF inválido.
          </mat-error>
        </mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" (click)="ref.close(null)">Cancelar</button>
      <button
        mat-raised-button
        color="primary"
        type="button"
        (click)="confirmar()"
      >
        <mat-icon>check</mat-icon>
        Continuar
      </button>
    </mat-dialog-actions>
  `,
  styles: [
    `
      .form {
        display: flex;
        flex-direction: column;
        gap: 8px;
        margin-top: 8px;
      }
      .full {
        width: 100%;
      }
    `,
  ],
})
export class IdentificacaoDialogComponent {
  form = this.fb.nonNullable.group({
    nome: ['', [Validators.required, Validators.maxLength(200)]],
    cpf: ['', [Validators.required, cpfValidator]],
  });

  constructor(
    private fb: FormBuilder,
    public ref: MatDialogRef<IdentificacaoDialogComponent, RespondenteSnapshot | null>,
  ) {}

  onCpfInput(ev: Event): void {
    const input = ev.target as HTMLInputElement;
    const formatado = formatarCpf(input.value);
    if (formatado !== input.value) {
      input.value = formatado;
      this.form.controls.cpf.setValue(formatado);
    }
  }

  confirmar(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const v = this.form.getRawValue();
    this.ref.close({
      nome: v.nome.trim(),
      cpf: somenteDigitosCpf(v.cpf),
    });
  }
}

function cpfValidator(control: { value: string }): ValidationErrors | null {
  if (!control.value) return null;
  return cpfValido(control.value) ? null : { cpfInvalido: true };
}

