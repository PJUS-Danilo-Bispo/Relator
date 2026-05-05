import { Injectable } from '@angular/core';
import { Configuracao } from '../../domain/configuracao/configuracao.entity';
import { ConfiguracaoRepository } from '../../domain/configuracao/configuracao.repository';

@Injectable({ providedIn: 'root' })
export class ObterConfiguracaoUseCase {
  constructor(private repo: ConfiguracaoRepository) {}
  execute(): Promise<Configuracao> {
    return this.repo.obter();
  }
}

export interface SalvarConfiguracaoDTO {
  nome: string;
  logoDataUrl: string | null;
}

@Injectable({ providedIn: 'root' })
export class SalvarConfiguracaoUseCase {
  constructor(private repo: ConfiguracaoRepository) {}
  async execute(dto: SalvarConfiguracaoDTO): Promise<void> {
    const cfg = Configuracao.criar(dto.nome, dto.logoDataUrl);
    await this.repo.salvar(cfg);
  }
}

