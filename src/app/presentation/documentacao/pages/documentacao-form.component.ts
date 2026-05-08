import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import {
  AbstractControl,
  FormArray,
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import {
  CdkDragDrop,
  DragDropModule,
  moveItemInArray,
} from '@angular/cdk/drag-drop';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatNativeDateModule } from '@angular/material/core';
import { MatRadioModule } from '@angular/material/radio';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { CKEditorModule } from '@ckeditor/ckeditor5-angular';
import ClassicEditor from '@ckeditor/ckeditor5-build-classic';
import { editorConfigCompleto } from '../../../shared/ckeditor-config';

import { CriarDocumentacaoUseCase } from '../../../application/documentacao/criar-documentacao.usecase';
import { AtualizarDocumentacaoUseCase } from '../../../application/documentacao/atualizar-documentacao.usecase';
import { ObterDocumentacaoUseCase } from '../../../application/documentacao/obter-documentacao.usecase';
import {
  AnexoChecklistSnapshot,
  BlocoDetalhamentoSnapshot,
  ItemChecklistSnapshot,
  LayoutBloco,
  TipoAnexoChecklist,
  TipoItemChecklist,
  TipoRespostaCondicional,
  novoIdBloco,
} from '../../../domain/documentacao/bloco-detalhamento';

type AnexoForm = FormGroup<{
  id: FormControl<string>;
  tipo: FormControl<TipoAnexoChecklist>;
  conteudo: FormControl<string>;
}>;

type ItemForm = FormGroup<{
  id: FormControl<string>;
  texto: FormControl<string>;
  feito: FormControl<boolean>;
  tipo: FormControl<TipoItemChecklist>;
  anexos: FormArray<AnexoForm>;
  respostaHabilitada: FormControl<boolean>;
  respostaTipo: FormControl<TipoRespostaCondicional>;
  respostaLabel: FormControl<string>;
  respostaPredefinida: FormControl<string>;
}>;

type BlocoForm = FormGroup<{
  id: FormControl<string>;
  conteudo: FormControl<string>;
  layout: FormControl<LayoutBloco>;
  colunas: FormControl<number>;
  checklist: FormArray<ItemForm>;
}>;

@Component({
  selector: 'app-documentacao-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    DragDropModule,
    CKEditorModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatTooltipModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatCheckboxModule,
    MatDividerModule,
    MatRadioModule,
    MatButtonToggleModule,
    MatSelectModule,
    MatSnackBarModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './documentacao-form.component.html',
  styleUrls: ['./documentacao-form.component.scss'],
})
export class DocumentacaoFormComponent implements OnInit, OnDestroy {
  Editor: any = ClassicEditor;

  editorConfig = editorConfigCompleto;

  id?: number;
  carregando = false;
  opcoesColunas = [1, 2, 3, 4, 5, 6];

  /** Intervalo do auto-save em milissegundos (10 minutos). */
  private static readonly AUTO_SAVE_INTERVAL_MS = 10 * 60 * 1000;
  /** Estado do indicador de auto-save exibido no canto inferior esquerdo. */
  autoSaveStatus: 'idle' | 'saving' | 'saved' | 'error' = 'idle';
  /** Última data/hora de salvamento bem-sucedido (auto ou manual). */
  ultimoSalvamento: Date | null = null;
  private autoSaveTimer: ReturnType<typeof setInterval> | null = null;
  private salvandoEmAndamento = false;

  getLayout(blocoIdx: number): LayoutBloco {
    return this.blocos.at(blocoIdx).controls.layout.value;
  }

  setLayout(blocoIdx: number, valor: LayoutBloco): void {
    this.blocos.at(blocoIdx).controls.layout.setValue(valor);
  }

  getColunas(blocoIdx: number): number {
    return this.blocos.at(blocoIdx).controls.colunas.value;
  }

  setColunas(blocoIdx: number, valor: number): void {
    this.blocos.at(blocoIdx).controls.colunas.setValue(valor);
  }

  form = this.fb.group(
    {
      titulo: this.fb.nonNullable.control('', [
        Validators.required,
        Validators.maxLength(200),
      ]),
      observacao: this.fb.nonNullable.control('', [Validators.maxLength(1000)]),
      dataInicio: this.fb.control<Date | null>(null),
      dataFim: this.fb.control<Date | null>(null),
      previsaoHomologacao: this.fb.control<Date | null>(null),
      previsaoProducao: this.fb.control<Date | null>(null),
      blocos: this.fb.array<BlocoForm>([]),
    },
    { validators: [datasValidator] },
  );

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private snack: MatSnackBar,
    private criarUC: CriarDocumentacaoUseCase,
    private atualizarUC: AtualizarDocumentacaoUseCase,
    private obterUC: ObterDocumentacaoUseCase,
  ) {}

  get blocos(): FormArray<BlocoForm> {
    return this.form.controls.blocos;
  }

  checklist(blocoIdx: number): FormArray<ItemForm> {
    return this.blocos.at(blocoIdx).controls.checklist;
  }

  async ngOnInit(): Promise<void> {
    const param = this.route.snapshot.paramMap.get('id');
    if (param) {
      this.id = Number(param);
      this.carregando = true;
      try {
        const doc = await this.obterUC.execute(this.id);
        if (doc) {
          this.form.patchValue({
            titulo: doc.titulo,
            observacao: doc.observacao,
            dataInicio: doc.dataInicio,
            dataFim: doc.dataFim,
            previsaoHomologacao: doc.previsaoHomologacao,
            previsaoProducao: doc.previsaoProducao,
          });
          this.carregarBlocos(doc.detalhamento);
        } else {
          this.snack.open('Documentação não encontrada.', 'OK', { duration: 3000 });
          this.router.navigate(['/documentacoes']);
        }
      } finally {
        this.carregando = false;
      }
    } else {
      this.adicionarBloco();
    }

    this.iniciarAutoSave();
  }

  ngOnDestroy(): void {
    this.pararAutoSave();
  }

  private iniciarAutoSave(): void {
    this.pararAutoSave();
    this.autoSaveTimer = setInterval(
      () => this.autoSalvar(),
      DocumentacaoFormComponent.AUTO_SAVE_INTERVAL_MS,
    );
  }

  private pararAutoSave(): void {
    if (this.autoSaveTimer) {
      clearInterval(this.autoSaveTimer);
      this.autoSaveTimer = null;
    }
  }

  /**
   * Salvamento automático silencioso (não navega, não exibe snackbar de erro).
   * Só dispara quando o formulário está válido e foi modificado desde o
   * último salvamento.
   */
  private async autoSalvar(): Promise<void> {
    if (this.salvandoEmAndamento) return;
    if (this.form.invalid) return;
    if (!this.form.dirty) return;

    this.salvandoEmAndamento = true;
    this.autoSaveStatus = 'saving';

    try {
      const dto = this.montarDtoAtual();
      if (this.id) {
        await this.atualizarUC.execute(this.id, dto);
      } else {
        const doc = await this.criarUC.execute(dto);
        this.id = doc.id;
      }
      this.form.markAsPristine();
      this.ultimoSalvamento = new Date();
      this.autoSaveStatus = 'saved';
      // Volta para idle após 3s para limpar o indicador
      setTimeout(() => {
        if (this.autoSaveStatus === 'saved') this.autoSaveStatus = 'idle';
      }, 3000);
    } catch (err) {
      console.error('[auto-save] falhou:', err);
      this.autoSaveStatus = 'error';
      setTimeout(() => {
        if (this.autoSaveStatus === 'error') this.autoSaveStatus = 'idle';
      }, 5000);
    } finally {
      this.salvandoEmAndamento = false;
    }
  }

  private montarDtoAtual() {
    const v = this.form.getRawValue();
    const detalhamento: BlocoDetalhamentoSnapshot[] = v.blocos.map((b) => ({
      id: b.id,
      conteudo: b.conteudo ?? '',
      layout: b.layout,
      colunas: b.colunas,
      checklist: b.checklist.map((c) => ({
        id: c.id,
        texto: c.texto ?? '',
        feito: !!c.feito,
        tipo: c.tipo,
        anexos: (c.anexos ?? []).map((a) => ({
          id: a.id,
          tipo: a.tipo,
          conteudo: a.conteudo ?? '',
        })),
        respostaHabilitada: !!c.respostaHabilitada,
        respostaTipo: c.respostaTipo,
        respostaLabel: c.respostaLabel ?? '',
        respostaPredefinida: c.respostaPredefinida ?? '',
      })),
    }));

    return {
      titulo: v.titulo,
      observacao: v.observacao,
      detalhamento,
      dataInicio: v.dataInicio ?? null,
      dataFim: v.dataFim ?? null,
      previsaoHomologacao: v.previsaoHomologacao ?? null,
      previsaoProducao: v.previsaoProducao ?? null,
    };
  }

  private carregarBlocos(blocos: BlocoDetalhamentoSnapshot[]): void {
    this.blocos.clear();
    if (!blocos || blocos.length === 0) {
      this.adicionarBloco();
      return;
    }
    blocos.forEach((b) => this.blocos.push(this.criarBlocoForm(b)));
  }

  private criarBlocoForm(b?: BlocoDetalhamentoSnapshot): BlocoForm {
    const itens =
      b?.checklist.map((c) => this.criarItemForm(c)) ?? [];
    return this.fb.group({
      id: this.fb.nonNullable.control(b?.id || novoIdBloco()),
      conteudo: this.fb.nonNullable.control(b?.conteudo ?? ''),
      layout: this.fb.nonNullable.control<LayoutBloco>(
        b?.layout === 'grade' ? 'grade' : 'lista',
      ),
      colunas: this.fb.nonNullable.control<number>(
        typeof b?.colunas === 'number' && b.colunas > 0 ? b.colunas : 2,
      ),
      checklist: this.fb.array<ItemForm>(itens),
    });
  }

  private criarItemForm(c?: ItemChecklistSnapshot): ItemForm {
    const anexos = (c?.anexos ?? []).map((a) => this.criarAnexoForm(a));
    return this.fb.group({
      id: this.fb.nonNullable.control(c?.id || novoIdBloco()),
      texto: this.fb.nonNullable.control(c?.texto ?? '', [
        Validators.maxLength(300),
      ]),
      feito: this.fb.nonNullable.control(!!c?.feito),
      tipo: this.fb.nonNullable.control<TipoItemChecklist>(c?.tipo ?? 'checkbox'),
      anexos: this.fb.array<AnexoForm>(anexos),
      respostaHabilitada: this.fb.nonNullable.control(!!c?.respostaHabilitada),
      respostaTipo: this.fb.nonNullable.control<TipoRespostaCondicional>(
        c?.respostaTipo === 'editor' ? 'editor' : 'texto',
      ),
      respostaLabel: this.fb.nonNullable.control(c?.respostaLabel ?? ''),
      respostaPredefinida: this.fb.nonNullable.control(c?.respostaPredefinida ?? ''),
    });
  }

  private criarAnexoForm(a?: AnexoChecklistSnapshot): AnexoForm {
    return this.fb.group({
      id: this.fb.nonNullable.control(a?.id || novoIdBloco()),
      tipo: this.fb.nonNullable.control<TipoAnexoChecklist>(
        a?.tipo ?? 'observacao',
      ),
      conteudo: this.fb.nonNullable.control(a?.conteudo ?? ''),
    });
  }

  adicionarBloco(): void {
    this.blocos.push(this.criarBlocoForm());
  }

  removerBloco(idx: number): void {
    this.blocos.removeAt(idx);
    if (this.blocos.length === 0) this.adicionarBloco();
  }

  duplicarBloco(idx: number): void {
    const original = this.blocos.at(idx).getRawValue() as BlocoDetalhamentoSnapshot;
    // gera novos IDs (bloco e itens) preservando o conteúdo
    const clone: BlocoDetalhamentoSnapshot = {
      id: novoIdBloco(),
      conteudo: original.conteudo ?? '',
      layout: original.layout,
      colunas: original.colunas,
      checklist: (original.checklist ?? []).map((c) => ({
        id: novoIdBloco(),
        texto: c.texto ?? '',
        feito: !!c.feito,
        tipo: c.tipo,
        anexos: (c.anexos ?? []).map((a) => ({
          id: novoIdBloco(),
          tipo: a.tipo,
          conteudo: a.conteudo ?? '',
        })),
        respostaHabilitada: !!c.respostaHabilitada,
        respostaTipo: c.respostaTipo,
        respostaLabel: c.respostaLabel ?? '',
        respostaPredefinida: c.respostaPredefinida ?? '',
      })),
    };
    this.blocos.insert(idx + 1, this.criarBlocoForm(clone));
  }

  moverBloco(event: CdkDragDrop<unknown[]>): void {
    if (event.previousIndex === event.currentIndex) return;
    const ctrls = this.blocos.controls;
    moveItemInArray(ctrls, event.previousIndex, event.currentIndex);
    this.blocos.updateValueAndValidity();
    this.blocos.markAsDirty();
  }

  moverItem(blocoIdx: number, event: CdkDragDrop<unknown[]>): void {
    if (event.previousIndex === event.currentIndex) return;
    const arr = this.checklist(blocoIdx);
    moveItemInArray(arr.controls, event.previousIndex, event.currentIndex);
    arr.updateValueAndValidity();
    arr.markAsDirty();
  }

  adicionarItem(blocoIdx: number, tipo: TipoItemChecklist = 'checkbox'): void {
    const item = this.criarItemForm();
    item.controls.tipo.setValue(tipo);
    this.checklist(blocoIdx).push(item);
  }

  /** Seleciona apenas um radio dentro do mesmo bloco (single-choice). */
  selecionarRadio(blocoIdx: number, itemIdx: number): void {
    this.checklist(blocoIdx).controls.forEach((it, i) => {
      if (it.controls.tipo.value === 'radio') {
        it.controls.feito.setValue(i === itemIdx);
      }
    });
  }

  removerItem(blocoIdx: number, itemIdx: number): void {
    this.checklist(blocoIdx).removeAt(itemIdx);
  }

  anexos(blocoIdx: number, itemIdx: number): FormArray<AnexoForm> {
    return this.checklist(blocoIdx).at(itemIdx).controls.anexos;
  }

  adicionarAnexo(
    blocoIdx: number,
    itemIdx: number,
    tipo: TipoAnexoChecklist,
  ): void {
    this.anexos(blocoIdx, itemIdx).push(this.criarAnexoForm({ id: novoIdBloco(), tipo, conteudo: '' }));
  }

  trocarTipoAnexo(
    blocoIdx: number,
    itemIdx: number,
    anexoIdx: number,
  ): void {
    const ctrl = this.anexos(blocoIdx, itemIdx).at(anexoIdx).controls.tipo;
    ctrl.setValue(ctrl.value === 'editor' ? 'observacao' : 'editor');
  }

  removerAnexo(blocoIdx: number, itemIdx: number, anexoIdx: number): void {
    this.anexos(blocoIdx, itemIdx).removeAt(anexoIdx);
  }

  atualizarConteudoAnexo(
    blocoIdx: number,
    itemIdx: number,
    anexoIdx: number,
    conteudo: string,
  ): void {
    this.anexos(blocoIdx, itemIdx)
      .at(anexoIdx)
      .controls.conteudo.setValue(conteudo ?? '');
  }

  trackAnexo = (_: number, a: AnexoForm): string => a.controls.id.value;

  // ---- Resposta condicional (por item) ----
  podeTerRespostaCondicional(item: ItemForm): boolean {
    const t = item.controls.tipo.value;
    return t === 'checkbox' || t === 'radio';
  }

  toggleRespostaCondicional(blocoIdx: number, itemIdx: number): void {
    const item = this.checklist(blocoIdx).at(itemIdx);
    item.controls.respostaHabilitada.setValue(
      !item.controls.respostaHabilitada.value,
    );
  }

  trocarTipoResposta(blocoIdx: number, itemIdx: number): void {
    const ctrl = this.checklist(blocoIdx).at(itemIdx).controls.respostaTipo;
    ctrl.setValue(ctrl.value === 'editor' ? 'texto' : 'editor');
  }

  atualizarRespostaPredefinida(
    blocoIdx: number,
    itemIdx: number,
    valor: string,
  ): void {
    this.checklist(blocoIdx)
      .at(itemIdx)
      .controls.respostaPredefinida.setValue(valor ?? '');
  }

  trackBloco = (_: number, b: BlocoForm): string => b.controls.id.value;
  trackItem = (_: number, i: ItemForm): string => i.controls.id.value;

  get tituloPagina(): string {
    return this.id ? `Editar documentação #${this.id}` : 'Nova documentação';
  }

  async salvar(): Promise<void> {
    this.form.markAllAsTouched();

    if (this.form.invalid) {
      const mensagens = this.coletarMensagensDeErro();
      this.snack.open(
        mensagens.length === 1
          ? mensagens[0]
          : `Corrija os campos:\n• ${mensagens.join('\n• ')}`,
        'OK',
        { duration: 5000, panelClass: ['snack-erro'], verticalPosition: 'top' },
      );
      return;
    }

    const dto = this.montarDtoAtual();

    this.salvandoEmAndamento = true;
    this.autoSaveStatus = 'saving';
    try {
      if (this.id) {
        await this.atualizarUC.execute(this.id, dto);
      } else {
        const doc = await this.criarUC.execute(dto);
        this.id = doc.id;
      }
      this.form.markAsPristine();
      this.ultimoSalvamento = new Date();
      this.autoSaveStatus = 'saved';
      this.snack.open('Documentação salva com sucesso.', 'OK', { duration: 2500 });
      this.router.navigate(['/documentacoes']);
    } catch (err: unknown) {
      console.error(err);
      this.autoSaveStatus = 'error';
      const msg = err instanceof Error ? err.message : 'Erro ao salvar.';
      this.snack.open(msg, 'OK', { duration: 3500 });
    } finally {
      this.salvandoEmAndamento = false;
    }
  }

  private coletarMensagensDeErro(): string[] {
    const msgs: string[] = [];
    const erros = this.form.errors ?? {};

    if (erros['periodoInvalido'])
      msgs.push('Data fim não pode ser anterior à Data prev. início.');
    if (erros['homologacaoDentroDoPeriodo'])
      msgs.push('Previsão de homologação não pode estar dentro do período de prev. início e fim.');
    if (erros['producaoAntesDaHomologacao'])
      msgs.push('Previsão de produção não pode ser anterior à Previsão de homologação.');

    const rotulos: Record<string, string> = {
      titulo: 'Título',
      observacao: 'Observação',
      dataInicio: 'Data prev. início',
      dataFim: 'Data fim',
      previsaoHomologacao: 'Previsão de homologação',
      previsaoProducao: 'Previsão de produção',
    };

    Object.entries(this.form.controls).forEach(([nome, ctrl]) => {
      if (nome === 'blocos' || !ctrl.errors) return;
      const rotulo = rotulos[nome] ?? nome;
      if (ctrl.errors['required']) msgs.push(`${rotulo} é obrigatório.`);
      if (ctrl.errors['maxlength'])
        msgs.push(`${rotulo} excede ${ctrl.errors['maxlength'].requiredLength} caracteres.`);
      if (ctrl.errors['matDatepickerParse'])
        msgs.push(`${rotulo}: data em formato inválido.`);
    });

    this.blocos.controls.forEach((bloco, bi) => {
      bloco.controls.checklist.controls.forEach((item, ii) => {
        if (item.controls.texto.errors?.['maxlength']) {
          msgs.push(`Bloco ${bi + 1} • item ${ii + 1}: texto excede 300 caracteres.`);
        }
      });
    });

    return msgs;
  }

  cancelar(): void {
    this.router.navigate(['/documentacoes']);
  }
}

function datasValidator(group: AbstractControl): ValidationErrors | null {
  const inicio = group.get('dataInicio')?.value as Date | null;
  const fim = group.get('dataFim')?.value as Date | null;
  const homolog = group.get('previsaoHomologacao')?.value as Date | null;
  const producao = group.get('previsaoProducao')?.value as Date | null;

  const erros: ValidationErrors = {};

  if (inicio && fim && fim.getTime() < inicio.getTime())
    erros['periodoInvalido'] = true;

  if (homolog && inicio && fim) {
    const t = homolog.getTime();
    if (t >= inicio.getTime() && t <= fim.getTime())
      erros['homologacaoDentroDoPeriodo'] = true;
  }

  if (producao && homolog && producao.getTime() < homolog.getTime())
    erros['producaoAntesDaHomologacao'] = true;

  return Object.keys(erros).length ? erros : null;
}

