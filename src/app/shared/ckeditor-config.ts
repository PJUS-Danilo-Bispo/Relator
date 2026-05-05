/**
 * Adaptador de upload Base64 para o CKEditor 5.
 *
 * O Classic Build não traz um `UploadAdapter` por padrão; este plugin
 * registra um adaptador no `FileRepository` que converte a imagem
 * selecionada em data URL (base64) e a embute no HTML do editor.
 *
 * Vantagens para este projeto:
 *   - Não exige backend (a aplicação é client-side, com SQLite no browser).
 *   - O conteúdo continua serializável como string e é exportável para
 *     Word / PDF / JSON sem dependências externas.
 */
export function base64UploadAdapterPlugin(editor: any): void {
  editor.plugins.get('FileRepository').createUploadAdapter = (loader: any) => {
    return {
      upload: () =>
        loader.file.then(
          (file: File) =>
            new Promise<{ default: string }>((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = () =>
                resolve({ default: String(reader.result) });
              reader.onerror = (err) => reject(err);
              reader.onabort = () => reject(new Error('Upload cancelado.'));
              reader.readAsDataURL(file);
            }),
        ),
      abort: () => {
        /* nada a fazer no fluxo base64 */
      },
    };
  };
}

/** Configuração padrão usada pelos editores "completos" (blocos, anexos). */
export const editorConfigCompleto = {
  toolbar: [
    'heading',
    '|',
    'bold',
    'italic',
    'link',
    'bulletedList',
    'numberedList',
    '|',
    'outdent',
    'indent',
    '|',
    'imageUpload',
    'blockQuote',
    'insertTable',
    'undo',
    'redo',
  ],
  extraPlugins: [base64UploadAdapterPlugin],
  image: {
    toolbar: [
      'imageTextAlternative',
      '|',
      'imageStyle:inline',
      'imageStyle:block',
      'imageStyle:side',
    ],
  },
};

/** Configuração compacta usada pelo respondente. */
export const editorConfigCompacto = {
  toolbar: [
    'bold',
    'italic',
    'link',
    'bulletedList',
    'numberedList',
    '|',
    'imageUpload',
    'undo',
    'redo',
  ],
  extraPlugins: [base64UploadAdapterPlugin],
  image: {
    toolbar: ['imageTextAlternative'],
  },
};

