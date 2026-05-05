export function formatarDataPtBR(d: Date = new Date()): string {
  return d.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function sanitizarNomeArquivo(nome: string): string {
  return (nome || 'documento')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9-_ ]/g, '')
    .trim()
    .replace(/\s+/g, '_')
    .slice(0, 80) || 'documento';
}

export function htmlParaTextoSimples(html: string): string {
  const tmp = document.createElement('div');
  tmp.innerHTML = html ?? '';
  return (tmp.textContent || tmp.innerText || '').trim();
}

export function formatarDataOpcional(d: Date | null | undefined): string {
  return d ? formatarDataPtBR(d) : '—';
}
