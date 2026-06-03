import type { TipoAeronave, TipoPeca, StatusPeca, StatusEtapa, StatusAeronave, NivelPermissao, TipoTeste, ResultadoTeste } from './types';

export const TIPO_AERONAVE: Record<TipoAeronave, string> = {
  COMERCIAL: 'Comercial',
  MILITAR: 'Militar',
};

export const TIPO_PECA: Record<TipoPeca, string> = {
  NACIONAL: 'Nacional',
  IMPORTADA: 'Importada',
};

export const STATUS_PECA: Record<StatusPeca, string> = {
  EM_PRODUCAO: 'Em Produção',
  EM_TRANSPORTE: 'Em Transporte',
  PRONTA: 'Pronta',
};

export const STATUS_ETAPA: Record<StatusEtapa, string> = {
  PENDENTE: 'Pendente',
  ANDAMENTO: 'Em Andamento',
  CONCLUIDA: 'Concluída',
};

export const STATUS_AERONAVE: Record<StatusAeronave, string> = {
  EM_PRODUCAO: 'Em Produção',
  EM_TESTE: 'Em Teste',
  FINALIZADO: 'Finalizado',
};

export const NIVEL_PERMISSAO: Record<NivelPermissao, string> = {
  ADMINISTRADOR: 'Administrador',
  ENGENHEIRO: 'Engenheiro',
  OPERADOR: 'Operador',
};

export const TIPO_TESTE: Record<TipoTeste, string> = {
  ELETRICO: 'Elétrico',
  HIDRAULICO: 'Hidráulico',
  AERODINAMICO: 'Aerodinâmico',
};

export const RESULTADO_TESTE: Record<ResultadoTeste, string> = {
  APROVADO: 'Aprovado',
  REPROVADO: 'Reprovado',
};
