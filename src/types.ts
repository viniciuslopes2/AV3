export type ViewState = 'login' | 'dashboard' | 'frota' | 'equipe' | 'detalhes' | 'testes' | 'relatorio';

export type TipoAeronave    = 'COMERCIAL' | 'MILITAR';
export type TipoPeca        = 'NACIONAL' | 'IMPORTADA';
export type StatusPeca      = 'EM_PRODUCAO' | 'EM_TRANSPORTE' | 'PRONTA';
export type StatusEtapa     = 'PENDENTE' | 'ANDAMENTO' | 'CONCLUIDA';
export type StatusAeronave  = 'EM_PRODUCAO' | 'EM_TESTE' | 'FINALIZADO';
export type NivelPermissao  = 'ADMINISTRADOR' | 'ENGENHEIRO' | 'OPERADOR';
export type TipoTeste       = 'ELETRICO' | 'HIDRAULICO' | 'AERODINAMICO';
export type ResultadoTeste  = 'APROVADO' | 'REPROVADO';

export interface Funcionario {
  id: number;
  nome: string;
  usuario: string;
  telefone: string;
  endereco: string;
  nivelPermissao: NivelPermissao;
}

export interface UsuarioLogado {
  id: number;
  nome: string;
  usuario: string;
  nivelPermissao: NivelPermissao;
}

export interface Peca {
  id: number;
  nome: string;
  tipo: TipoPeca;
  fornecedor: string;
  status: StatusPeca;
  aeronaveId: number;
}

export interface Etapa {
  id: number;
  nome: string;
  prazo: string;
  status: StatusEtapa;
  aeronaveId: number;
  funcionarios?: { funcionario: Funcionario }[];
}

export interface Teste {
  id: number;
  tipo: TipoTeste;
  resultado: ResultadoTeste;
  realizadoEm: string;
  aeronaveId: number;
  aeronave?: { codigo: string; modelo: string };
}

export type DadosModal = Record<string, string | number>;
export type AbrirModal = (tipo: string, dados?: DadosModal) => void;

export interface Aeronave {
  id: number;
  codigo: string;
  modelo: string;
  tipo: TipoAeronave;
  capacidade: number;
  alcance: number;
  status: StatusAeronave;
  pecas?: Peca[];
  etapas?: Etapa[];
  testes?: Teste[];
}
