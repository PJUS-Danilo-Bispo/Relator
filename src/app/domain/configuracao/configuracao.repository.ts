import { Configuracao } from './configuracao.entity';

export abstract class ConfiguracaoRepository {
  abstract obter(): Promise<Configuracao>;
  abstract salvar(cfg: Configuracao): Promise<void>;
}

