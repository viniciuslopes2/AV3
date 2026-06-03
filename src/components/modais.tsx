import React, { useEffect, useState } from 'react';
import { X, Check } from 'lucide-react';
import { Aeronave, Funcionario, Etapa, DadosModal } from '../types';
import { api } from '../api';
import styles from './modal.module.css';

interface ModaisProps {
  token: string;
  modalType: string;
  onClose: () => void;
  onSucesso: () => void;
  selectedAero?: Aeronave | null;
  dadosIniciais?: DadosModal | null;
}

export default function Modais({ token, modalType, onClose, onSucesso, selectedAero, dadosIniciais }: ModaisProps) {
  const [form, setForm] = useState<Record<string, string>>(() => {
    if (!dadosIniciais) return {};
    return Object.fromEntries(Object.entries(dadosIniciais).map(([k, v]) => [k, String(v)]));
  });
  const [aeronaves, setAeronaves]     = useState<Aeronave[]>([]);
  const [funcionarios, setFuncionarios] = useState<Funcionario[]>([]);
  const [etapas, setEtapas]           = useState<Etapa[]>([]);
  const [enviando, setEnviando]       = useState(false);
  const [erro, setErro]               = useState('');

  const set = (campo: string, valor: string) => setForm(prev => ({ ...prev, [campo]: valor }));

  useEffect(() => {
    if (modalType === 'etapa' || modalType === 'editarEtapa') {
      api.funcionarios.listar(token).then(setFuncionarios).catch(console.error);
    }
    if ((modalType === 'seletorEtapaInic' || modalType === 'seletorEtapaConc') && selectedAero?.id) {
      api.aeronaves.obter(token, selectedAero.id)
        .then((a: Aeronave) => setEtapas(a.etapas ?? []))
        .catch(console.error);
    }
    if (modalType === 'teste' && !selectedAero) {
      api.aeronaves.listar(token).then(setAeronaves).catch(console.error);
    }
  }, [modalType, token, selectedAero?.id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro('');
    setEnviando(true);
    try {
      if (modalType === 'aeronave') {
        await api.aeronaves.criar(token, {
          codigo: form.codigo, modelo: form.modelo, tipo: form.tipo,
          capacidade: Number(form.capacidade), alcance: Number(form.alcance),
        });
      }

      else if (modalType === 'editarAeronave') {
        await api.aeronaves.atualizar(token, Number(form.id), {
          modelo: form.modelo, tipo: form.tipo,
          capacidade: Number(form.capacidade), alcance: Number(form.alcance), status: form.status,
        });
      }

      else if (modalType === 'peca') {
        if (!selectedAero?.id) throw new Error('Selecione uma aeronave primeiro.');
        await api.pecas.criar(token, selectedAero.id, {
          nome: form.nome, tipo: form.tipo,
          fornecedor: form.fornecedor, status: form.status || 'EM_PRODUCAO',
        });
      }

      else if (modalType === 'editarPeca') {
        await api.pecas.atualizar(token, Number(form.aeronaveId), Number(form.id), {
          nome: form.nome, tipo: form.tipo, fornecedor: form.fornecedor, status: form.status,
        });
      }

      else if (modalType === 'etapa') {
        if (!selectedAero?.id) throw new Error('Selecione uma aeronave primeiro.');
        const etapa = await api.etapas.criar(token, selectedAero.id, { nome: form.nome, prazo: form.prazo });
        if (form.funcionarioId) {
          await api.etapas.associarFuncionario(token, selectedAero.id, etapa.id, Number(form.funcionarioId));
        }
      }

      else if (modalType === 'editarEtapa') {
        await api.etapas.atualizar(token, Number(form.aeronaveId), Number(form.id), {
          nome: form.nome, prazo: form.prazo,
        });
      }

      else if (modalType === 'seletorEtapaInic') {
        if (!selectedAero?.id || !form.etapaId) throw new Error('Selecione uma etapa.');
        await api.etapas.atualizarStatus(token, selectedAero.id, Number(form.etapaId), 'ANDAMENTO');
      }

      else if (modalType === 'seletorEtapaConc') {
        if (!selectedAero?.id || !form.etapaId) throw new Error('Selecione uma etapa.');
        await api.etapas.atualizarStatus(token, selectedAero.id, Number(form.etapaId), 'CONCLUIDA');
      }

      else if (modalType === 'teste') {
        const aeronaveId = selectedAero?.id ?? Number(form.aeronaveId);
        if (!aeronaveId) throw new Error('Selecione uma aeronave.');
        await api.testes.criar(token, { aeronaveId, tipo: form.tipo, resultado: form.resultado });
      }

      else if (modalType === 'editarTeste') {
        await api.testes.atualizar(token, Number(form.id), { tipo: form.tipo, resultado: form.resultado });
      }

      else if (modalType === 'usuario') {
        await api.funcionarios.criar(token, {
          nome: form.nome, usuario: form.usuario, senha: form.senha,
          telefone: form.telefone, endereco: form.endereco, nivelPermissao: form.nivelPermissao,
        });
      }

      else if (modalType === 'editarFuncionario') {
        const dados: Record<string, string> = {
          nome: form.nome, telefone: form.telefone,
          endereco: form.endereco, nivelPermissao: form.nivelPermissao,
        };
        if (form.senha?.trim()) dados.senha = form.senha;
        await api.funcionarios.atualizar(token, Number(form.id), dados);
      }

      onSucesso();
    } catch (err: any) {
      setErro(err.message ?? 'Erro ao salvar.');
    } finally {
      setEnviando(false);
    }
  };

  const renderConteudo = () => {
    switch (modalType) {
      case 'aeronave':
        return (
          <>
            <h2 className={styles.title}>Cadastrar Aeronave</h2>
            <div className={styles.formGrid}>
              <div className={styles.inputGroup}><label className={styles.label}>Código</label>
                <input className={styles.input} placeholder="Ex: AAA-101" value={form.codigo ?? ''} onChange={e => set('codigo', e.target.value)} required />
              </div>
              <div className={styles.inputGroup}><label className={styles.label}>Modelo</label>
                <input className={styles.input} placeholder="Ex: Embraer E175" value={form.modelo ?? ''} onChange={e => set('modelo', e.target.value)} required />
              </div>
              <div className={`${styles.inputGroup} ${styles.fullWidth}`}><label className={styles.label}>Tipo</label>
                <select className={styles.input} value={form.tipo ?? ''} onChange={e => set('tipo', e.target.value)} required>
                  <option value="">Selecione...</option>
                  <option value="COMERCIAL">Comercial</option>
                  <option value="MILITAR">Militar</option>
                </select>
              </div>
              <div className={styles.inputGroup}><label className={styles.label}>Capacidade (pax)</label>
                <input className={styles.input} type="number" min="1" value={form.capacidade ?? ''} onChange={e => set('capacidade', e.target.value)} required />
              </div>
              <div className={styles.inputGroup}><label className={styles.label}>Alcance (km)</label>
                <input className={styles.input} type="number" min="1" value={form.alcance ?? ''} onChange={e => set('alcance', e.target.value)} required />
              </div>
            </div>
          </>
        );

      case 'editarAeronave':
        return (
          <>
            <h2 className={styles.title}>Editar Aeronave</h2>
            <div className={styles.formGrid}>
              <div className={`${styles.inputGroup} ${styles.fullWidth}`}><label className={styles.label}>Modelo</label>
                <input className={styles.input} value={form.modelo ?? ''} onChange={e => set('modelo', e.target.value)} required />
              </div>
              <div className={styles.inputGroup}><label className={styles.label}>Tipo</label>
                <select className={styles.input} value={form.tipo ?? ''} onChange={e => set('tipo', e.target.value)} required>
                  <option value="COMERCIAL">Comercial</option>
                  <option value="MILITAR">Militar</option>
                </select>
              </div>
              <div className={styles.inputGroup}><label className={styles.label}>Status</label>
                <select className={styles.input} value={form.status ?? ''} onChange={e => set('status', e.target.value)} required>
                  <option value="EM_PRODUCAO">Em Produção</option>
                  <option value="EM_TESTE">Em Teste</option>
                  <option value="FINALIZADO">Finalizado</option>
                </select>
              </div>
              <div className={styles.inputGroup}><label className={styles.label}>Capacidade (pax)</label>
                <input className={styles.input} type="number" min="1" value={form.capacidade ?? ''} onChange={e => set('capacidade', e.target.value)} required />
              </div>
              <div className={styles.inputGroup}><label className={styles.label}>Alcance (km)</label>
                <input className={styles.input} type="number" min="1" value={form.alcance ?? ''} onChange={e => set('alcance', e.target.value)} required />
              </div>
            </div>
          </>
        );

      case 'peca':
      case 'editarPeca': {
        const titulo = modalType === 'peca' ? 'Adicionar Peça' : 'Editar Peça';
        return (
          <>
            <h2 className={styles.title}>{titulo}</h2>
            <div className={styles.formGrid}>
              <div className={`${styles.inputGroup} ${styles.fullWidth}`}><label className={styles.label}>Nome da Peça</label>
                <input className={styles.input} value={form.nome ?? ''} onChange={e => set('nome', e.target.value)} required />
              </div>
              <div className={styles.inputGroup}><label className={styles.label}>Tipo</label>
                <select className={styles.input} value={form.tipo ?? ''} onChange={e => set('tipo', e.target.value)} required>
                  <option value="">Selecione...</option>
                  <option value="NACIONAL">Nacional</option>
                  <option value="IMPORTADA">Importada</option>
                </select>
              </div>
              <div className={styles.inputGroup}><label className={styles.label}>Fornecedor</label>
                <input className={styles.input} value={form.fornecedor ?? ''} onChange={e => set('fornecedor', e.target.value)} required />
              </div>
              <div className={`${styles.inputGroup} ${styles.fullWidth}`}><label className={styles.label}>Status</label>
                <select className={styles.input} value={form.status ?? 'EM_PRODUCAO'} onChange={e => set('status', e.target.value)}>
                  <option value="EM_PRODUCAO">Em Produção</option>
                  <option value="EM_TRANSPORTE">Em Transporte</option>
                  <option value="PRONTA">Pronta</option>
                </select>
              </div>
            </div>
          </>
        );
      }

      case 'etapa':
      case 'editarEtapa': {
        const titulo = modalType === 'etapa' ? 'Adicionar Etapa' : 'Editar Etapa';
        return (
          <>
            <h2 className={styles.title}>{titulo}</h2>
            <div className={styles.formGrid}>
              <div className={`${styles.inputGroup} ${styles.fullWidth}`}><label className={styles.label}>Nome da Etapa</label>
                <input className={styles.input} value={form.nome ?? ''} onChange={e => set('nome', e.target.value)} required />
              </div>
              <div className={styles.inputGroup}><label className={styles.label}>Prazo</label>
                <input type="date" className={styles.input} value={form.prazo ?? ''} onChange={e => set('prazo', e.target.value)} required />
              </div>
              {modalType === 'etapa' && (
                <div className={`${styles.inputGroup} ${styles.fullWidth}`}><label className={styles.label}>Responsável</label>
                  <select className={styles.input} value={form.funcionarioId ?? ''} onChange={e => set('funcionarioId', e.target.value)}>
                    <option value="">Sem responsável</option>
                    {funcionarios.map(f => <option key={f.id} value={f.id}>{f.nome}</option>)}
                  </select>
                </div>
              )}
            </div>
          </>
        );
      }

      case 'seletorEtapaInic':
      case 'seletorEtapaConc': {
        const pendentes = etapas.filter(e =>
          modalType === 'seletorEtapaInic' ? e.status === 'PENDENTE' : e.status === 'ANDAMENTO'
        );
        const titulo = modalType === 'seletorEtapaInic' ? 'Iniciar Etapa' : 'Concluir Etapa';
        return (
          <>
            <h2 className={styles.title}>{titulo}</h2>
            <div className={styles.formGrid}>
              <div className={`${styles.inputGroup} ${styles.fullWidth}`}>
                <label className={styles.label}>Selecione a Etapa</label>
                <select className={styles.input} value={form.etapaId ?? ''} onChange={e => set('etapaId', e.target.value)} required>
                  <option value="">Selecione...</option>
                  {pendentes.map(e => <option key={e.id} value={e.id}>{e.nome}</option>)}
                </select>
                {pendentes.length === 0 && (
                  <p style={{ fontSize: 12, color: 'var(--text-3)', marginTop: 6 }}>
                    Nenhuma etapa disponível para esta ação.
                  </p>
                )}
              </div>
            </div>
          </>
        );
      }

      case 'teste':
      case 'editarTeste': {
        const titulo = modalType === 'teste' ? 'Registrar Teste' : 'Editar Teste';
        return (
          <>
            <h2 className={styles.title}>{titulo}</h2>
            <div className={styles.formGrid}>
              {modalType === 'teste' && (
                <div className={`${styles.inputGroup} ${styles.fullWidth}`}>
                  <label className={styles.label}>Aeronave</label>
                  {selectedAero ? (
                    <input className={styles.input} value={`${selectedAero.codigo} — ${selectedAero.modelo}`} readOnly style={{ background: '#f3f4f6', cursor: 'default' }} />
                  ) : (
                    <select className={styles.input} value={form.aeronaveId ?? ''} onChange={e => set('aeronaveId', e.target.value)} required>
                      <option value="">Selecione...</option>
                      {aeronaves.map(a => <option key={a.id} value={a.id}>{a.codigo} — {a.modelo}</option>)}
                    </select>
                  )}
                </div>
              )}
              <div className={styles.inputGroup}><label className={styles.label}>Tipo de Teste</label>
                <select className={styles.input} value={form.tipo ?? ''} onChange={e => set('tipo', e.target.value)} required>
                  <option value="">Selecione...</option>
                  <option value="ELETRICO">Elétrico</option>
                  <option value="HIDRAULICO">Hidráulico</option>
                  <option value="AERODINAMICO">Aerodinâmico</option>
                </select>
              </div>
              <div className={styles.inputGroup}><label className={styles.label}>Resultado</label>
                <select className={styles.input} value={form.resultado ?? ''} onChange={e => set('resultado', e.target.value)} required>
                  <option value="">Selecione...</option>
                  <option value="APROVADO">Aprovado</option>
                  <option value="REPROVADO">Reprovado</option>
                </select>
              </div>
            </div>
          </>
        );
      }

      case 'usuario':
        return (
          <>
            <h2 className={styles.title}>Novo Funcionário</h2>
            <div className={styles.formGrid}>
              <div className={`${styles.inputGroup} ${styles.fullWidth}`}><label className={styles.label}>Nome Completo</label>
                <input className={styles.input} value={form.nome ?? ''} onChange={e => set('nome', e.target.value)} required />
              </div>
              <div className={styles.inputGroup}><label className={styles.label}>Usuário</label>
                <input className={styles.input} placeholder="login.usuario" value={form.usuario ?? ''} onChange={e => set('usuario', e.target.value)} required />
              </div>
              <div className={styles.inputGroup}><label className={styles.label}>Senha</label>
                <input className={styles.input} type="password" value={form.senha ?? ''} onChange={e => set('senha', e.target.value)} required />
              </div>
              <div className={styles.inputGroup}><label className={styles.label}>Telefone</label>
                <input className={styles.input} placeholder="(00) 00000-0000" value={form.telefone ?? ''} onChange={e => set('telefone', e.target.value)} />
              </div>
              <div className={`${styles.inputGroup} ${styles.fullWidth}`}><label className={styles.label}>Endereço</label>
                <input className={styles.input} placeholder="Rua, número — Cidade" value={form.endereco ?? ''} onChange={e => set('endereco', e.target.value)} />
              </div>
              <div className={`${styles.inputGroup} ${styles.fullWidth}`}><label className={styles.label}>Nível de Permissão</label>
                <select className={styles.input} value={form.nivelPermissao ?? ''} onChange={e => set('nivelPermissao', e.target.value)} required>
                  <option value="">Selecione...</option>
                  <option value="ADMINISTRADOR">Administrador</option>
                  <option value="ENGENHEIRO">Engenheiro</option>
                  <option value="OPERADOR">Operador</option>
                </select>
              </div>
            </div>
          </>
        );

      case 'editarFuncionario':
        return (
          <>
            <h2 className={styles.title}>Editar Funcionário</h2>
            <div className={styles.formGrid}>
              <div className={`${styles.inputGroup} ${styles.fullWidth}`}><label className={styles.label}>Nome Completo</label>
                <input className={styles.input} value={form.nome ?? ''} onChange={e => set('nome', e.target.value)} required />
              </div>
              <div className={styles.inputGroup}><label className={styles.label}>Telefone</label>
                <input className={styles.input} value={form.telefone ?? ''} onChange={e => set('telefone', e.target.value)} />
              </div>
              <div className={styles.inputGroup}><label className={styles.label}>Nova Senha (opcional)</label>
                <input className={styles.input} type="password" placeholder="Deixe em branco para manter" value={form.senha ?? ''} onChange={e => set('senha', e.target.value)} />
              </div>
              <div className={`${styles.inputGroup} ${styles.fullWidth}`}><label className={styles.label}>Endereço</label>
                <input className={styles.input} value={form.endereco ?? ''} onChange={e => set('endereco', e.target.value)} />
              </div>
              <div className={`${styles.inputGroup} ${styles.fullWidth}`}><label className={styles.label}>Nível de Permissão</label>
                <select className={styles.input} value={form.nivelPermissao ?? ''} onChange={e => set('nivelPermissao', e.target.value)} required>
                  <option value="ADMINISTRADOR">Administrador</option>
                  <option value="ENGENHEIRO">Engenheiro</option>
                  <option value="OPERADOR">Operador</option>
                </select>
              </div>
            </div>
          </>
        );

      default:
        return <h2 className={styles.title}>Formulário em Construção</h2>;
    }
  };

  return (
    <div className={styles.overlay}>
      <div className={styles.modalBox}>
        <button type="button" onClick={onClose} className={styles.closeButton}><X size={24} /></button>
        <form onSubmit={handleSubmit}>
          {renderConteudo()}
          {erro && <p style={{ color: 'var(--red)', fontSize: 13, marginBottom: 12 }}>{erro}</p>}
          <button type="submit" className={styles.submitBtn} disabled={enviando}>
            <Check size={18} /> {enviando ? 'Salvando...' : 'Confirmar'}
          </button>
        </form>
      </div>
    </div>
  );
}
