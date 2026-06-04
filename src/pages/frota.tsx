import React, { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { Aeronave, NivelPermissao, AbrirModal } from '../types';
import { STATUS_AERONAVE, TIPO_AERONAVE } from '../labels';
import { api } from '../api';
import styles from './frota.module.css';

interface FrotaProps {
  token: string;
  role: NivelPermissao;
  refreshKey: number;
  onVerDetalhes: (aero: Aeronave) => void;
  openModal: AbrirModal;
}

function statusInfo(status: string): { color: string; label: string } {
  if (status === 'EM_PRODUCAO') return { color: styles.bBlue,   label: STATUS_AERONAVE.EM_PRODUCAO };
  if (status === 'EM_TESTE')    return { color: styles.bYellow, label: STATUS_AERONAVE.EM_TESTE };
  return                               { color: styles.bGreen,  label: STATUS_AERONAVE.FINALIZADO };
}

export default function Frota({ token, role, refreshKey, onVerDetalhes, openModal }: FrotaProps) {
  const [aeronaves, setAeronaves] = useState<Aeronave[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    setCarregando(true);
    setErro(null);
    api.aeronaves.listar(token)
      .then(setAeronaves)
      .catch((err: Error) => setErro(err.message))
      .finally(() => setCarregando(false));
  }, [token, refreshKey]);

  const handleDeletar = async (a: Aeronave) => {
    if (!window.confirm(`Remover a aeronave "${a.modelo}" (${a.codigo})? Esta ação não pode ser desfeita.`)) return;
    try {
      await api.aeronaves.deletar(token, a.id);
      setAeronaves(prev => prev.filter(x => x.id !== a.id));
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleStatus = async (a: Aeronave, novoStatus: string) => {
    if (novoStatus === a.status) return;
    const anterior = a.status;
    // Atualização otimista: mostra o novo status na hora e reverte se a API falhar.
    setAeronaves(prev => prev.map(x => x.id === a.id ? { ...x, status: novoStatus as Aeronave['status'] } : x));
    try {
      await api.aeronaves.atualizarStatus(token, a.id, novoStatus);
    } catch (err: any) {
      setAeronaves(prev => prev.map(x => x.id === a.id ? { ...x, status: anterior } : x));
      alert(err.message);
    }
  };

  const canEdit = role !== 'OPERADOR';

  return (
    <div>
      <div className={styles.pageHeader}>
        <div>
          <div className={styles.pageTitle}>Frota de Aeronaves</div>
          <div className={styles.pageSubtitle}>{aeronaves.length} aeronave(s) cadastrada(s)</div>
        </div>
        {canEdit && (
          <button className={styles.addBtn} onClick={() => openModal('aeronave')}>
            <Plus size={14} strokeWidth={2.5} /> Adicionar Aeronave
          </button>
        )}
      </div>

      <div className={styles.tableWrap}>
        {erro ? (
          <div style={{ padding: '24px', color: 'var(--red)', fontSize: 13 }}>{erro}</div>
        ) : carregando ? (
          <div style={{ padding: '24px', color: 'var(--text-3)', fontSize: 13 }}>Carregando...</div>
        ) : (
          <table className={styles.table}>
            <thead>
              <tr>
                <th className={styles.th}>Código</th>
                <th className={styles.th}>Modelo</th>
                <th className={styles.th}>Tipo</th>
                <th className={styles.th}>Capacidade</th>
                <th className={styles.th}>Alcance</th>
                <th className={styles.th}>Status</th>
                <th className={styles.th}></th>
              </tr>
            </thead>
            <tbody>
              {aeronaves.map(a => {
                const { color, label } = statusInfo(a.status);
                return (
                  <tr key={a.id} className={styles.tr}>
                    <td className={styles.tdCode}>{a.codigo}</td>
                    <td className={styles.tdModel}>{a.modelo}</td>
                    <td className={styles.tdSec}>{TIPO_AERONAVE[a.tipo]}</td>
                    <td className={styles.tdSec}>{a.capacidade} pax</td>
                    <td className={styles.tdSec}>{a.alcance.toLocaleString('pt-BR')} km</td>
                    <td className={styles.td}>
                      {canEdit ? (
                        <select
                          className={`${styles.statusSelect} ${color}`}
                          value={a.status}
                          onChange={e => handleStatus(a, e.target.value)}
                        >
                          <option value="EM_PRODUCAO">{STATUS_AERONAVE.EM_PRODUCAO}</option>
                          <option value="EM_TESTE">{STATUS_AERONAVE.EM_TESTE}</option>
                          <option value="FINALIZADO">{STATUS_AERONAVE.FINALIZADO}</option>
                        </select>
                      ) : (
                        <span className={`${styles.badge} ${color}`}><span className={styles.bdot} />{label}</span>
                      )}
                    </td>
                    <td className={styles.td} style={{ display: 'flex', gap: 4, justifyContent: 'flex-end' }}>
                      <button className={styles.detailBtn} onClick={() => onVerDetalhes(a)}>
                        Detalhes
                      </button>
                      {canEdit && (
                        <button
                          className={styles.detailBtn}
                          onClick={() => openModal('editarAeronave', {
                            id: a.id, modelo: a.modelo, tipo: a.tipo,
                            capacidade: a.capacidade, alcance: a.alcance, status: a.status,
                          })}
                        >
                          Editar
                        </button>
                      )}
                      {canEdit && (
                        <button
                          className={styles.detailBtn}
                          style={{ color: 'var(--red)', borderColor: 'var(--red)' }}
                          onClick={() => handleDeletar(a)}
                        >
                          Excluir
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
