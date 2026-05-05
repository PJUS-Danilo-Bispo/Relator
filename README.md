# Relator — Sistema de Documentações

Aplicação Angular 17 (standalone) com arquitetura **DDD** que permite criar e
gerenciar documentações persistidas no `localStorage`, com exportação para
**Word, Excel e PDF**.

## Stack
- Angular 17 + Standalone Components + Lazy Routes
- Angular Material (UI)
- CKEditor 5 (build classic, gratuito) para o detalhamento (rich text)
- jsPDF + html2canvas (exportação PDF)
- xlsx / SheetJS (exportação Excel)
- HTML compatível com MS Word (exportação `.doc`, sem dependências Node)
- file-saver

## Arquitetura DDD

```
src/app/
├── domain/                       # regras puras (sem Angular)
│   ├── documentacao/
│   │   ├── documentacao.entity.ts
│   │   └── documentacao.repository.ts (porta abstrata)
│   └── sistema/
│       ├── sistema.aggregate.ts          (Aggregate Root)
│       └── value-objects/
│           ├── titulo.vo.ts
│           └── observacao.vo.ts
│
├── application/                  # casos de uso
│   ├── documentacao/
│   │   ├── criar-documentacao.usecase.ts
│   │   ├── atualizar-documentacao.usecase.ts
│   │   ├── listar-documentacoes.usecase.ts
│   │   ├── obter-documentacao.usecase.ts
│   │   ├── deletar-documentacao.usecase.ts
│   │   └── exportar-documentacao.usecase.ts
│   └── ports/
│       ├── exporter.port.ts              (Word/Excel/Pdf abstratos)
│       └── formato-exportacao.ts
│
├── infrastructure/               # adaptadores
│   ├── persistence/
│   │   └── documentacao-localstorage.repository.ts
│   └── exporters/
│       ├── word-exporter.service.ts      (HTML → .doc compatível Word)
│       ├── excel-exporter.service.ts     (xlsx)
│       ├── pdf-exporter.service.ts       (jsPDF)
│       └── export-utils.ts
│
└── presentation/                 # UI Angular
    ├── shared/confirm-dialog/
    └── documentacao/
        ├── documentacao.routes.ts
        └── pages/
            ├── documentacao-list.component.{ts,html,scss}
            └── documentacao-form.component.{ts,html,scss}
```

A inversão de dependência é configurada em `src/app/app.config.ts`:

```ts
{ provide: DocumentacaoRepository, useClass: DocumentacaoLocalStorageRepository },
{ provide: WordExporter,  useClass: WordExporterService },
{ provide: ExcelExporter, useClass: ExcelExporterService },
{ provide: PdfExporter,   useClass: PdfExporterService },
```

## Funcionalidades
- **Listagem** com tabela Material, paginação e **filtro por ID ou Título**.
- **Coluna Ações** com **Editar**, **Exportar** (menu Word/Excel/PDF) e
  **Deletar** (com diálogo de confirmação).
- **Formulário** com Id (auto-incremento numérico), Título, Observação e
  Detalhamento via **CKEditor 5 Classic**.
- **Persistência** em `localStorage` (chave `relator:sistema:documentacoes`).
- **Exportação** com cabeçalho contendo **data, título e observação**, seguido
  do conteúdo do detalhamento.

## Como executar

```powershell
cd relator-app
npm install   # já instalado
npm start     # ng serve em http://localhost:4200
```

Build de produção:
```powershell
npm run build
```

## Notas técnicas
- **Word**: gerado como `.doc` (HTML com namespaces MS Office). Abre
  nativamente no Microsoft Word e LibreOffice. Mantém o exportador 100% no
  navegador (sem dependências Node-only como `html-to-docx`).
- **PDF**: usa `jsPDF.html()` (com html2canvas) — preserva a formatação do
  CKEditor.
- **Excel**: planilha com cabeçalho (Data/Título/Observação) e o conteúdo do
  detalhamento como texto simples.
