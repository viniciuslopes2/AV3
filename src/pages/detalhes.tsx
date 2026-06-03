import React, { useEffect, useState } from 'react';
import { FileText, Plus, FlaskConical } from 'lucide-react';
import { Aeronave, NivelPermissao, AbrirModal } from '../types';
import { STATUS_AERONAVE, STATUS_PECA, STATUS_ETAPA, TIPO_PECA, TIPO_TESTE, RESULTADO_TESTE } from '../labels';
import { api } from '../api';
import styles from './detalhes.module.css';

interface DetalhesProps {
  token: string;
  role: NivelPermissao;
  aeroId: number;
  refreshKey: number;
  onBack: () => void;
  openModal: AbrirModal;
  onRelatorio: () => void;
}

function aeroStatusBadge(status: string): { cls: string; label: string } {
  if (status === 'EM_PRODUCAO') return { cls: `${styles.badge} ${styles.bBlue}`,   label: STATUS_AERONAVE.EM_PRODUCAO };
  if (status === 'EM_TESTE')   return { cls: `${styles.badge} ${styles.bYellow}`, label: STATUS_AERONAVE.EM_TESTE };
  return                              { cls: `${styles.badge} ${styles.bGreen}`,  label: STATUS_AERONAVE.FINALIZADO };
}

function stepClass(status: string): string {
  if (status === 'CONCLUIDA') return `${styles.estep} ${styles.estepDone}`;
  if (status === 'ANDAMENTO') return `${styles.estep} ${styles.estepActive}`;
  return `${styles.estep} ${styles.estepPending}`;
}

function formatDate(valor: string): string {
  return new Date(valor).toLocaleDateString('pt-BR');
}

export default function Detalhes({ token, role, aeroId, refreshKey, onBack, openModal, onRelatorio }: DetalhesProps) {
  const [aero, setAero] = useState<Aeronave | null>(null);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    setCarregando(true);
    api.aeronaves.obter(token, aeroId)
      .then(setAero)
      .catch(console.error)
      .finally(() => setCarregando(false));
  }, [token, aeroId, refreshKey]);

  if (carregando) return <div style={{ padding: 24, color: 'var(--text-3)' }}>Carregando...</div>;
  if (!aero) return <div style={{ padding: 24, color: 'var(--red)' }}>Aeronave não encontrada.</div>;

  const { cls: statusCls, label: statusLabel } = aeroStatusBadge(aero.status);
  const canEdit = role !== 'OPERADOR';
  const pecas   = aero.pecas   ?? [];
  const etapas  = aero.etapas  ?? [];
  const testes  = aero.testes  ?? [];

  const handleDeletarPeca = async (pecaId: number, nome: string) => {
    if (!window.confirm(`Remover a peça "${nome}"?`)) return;
    try {
      await api.pecas.deletar(token, aeroId, pecaId);
      setAero(prev => prev ? { ...prev, pecas: prev.pecas?.filter(p => p.id !== pecaId) } : prev);
    } catch (err: any) { alert(err.message); }
  };

  const handleDeletarEtapa = async (etapaId: number, nome: string) => {
    if (!window.confirm(`Remover a etapa "${nome}"?`)) return;
    try {
      await api.etapas.deletar(token, aeroId, etapaId);
      setAero(prev => prev ? { ...prev, etapas: prev.etapas?.filter(e => e.id !== etapaId) } : prev);
    } catch (err: any) { alert(err.message); }
  };

  return (
    <div>
      <div className={styles.pageHeader}>
        <div>
          <div className={styles.titleRow}>
            <div className={styles.pageTitle}>{aero.modelo}</div>
            <span className={statusCls}><span className={styles.bdot} />{statusLabel}</span>
          </div>
          <div className={styles.codeLabel}>{aero.codigo}</div>
        </div>
        {canEdit && (
          <div className={styles.actionsRow}>
            <button className={styles.btnOutline} onClick={onRelatorio}>
              <FileText size={14} /> Relatório
            </button>
            <button className={styles.btnFilled} onClick={() => openModal('peca')}>
              <Plus size={14} strokeWidth={2.5} /> Nova Peça
            </button>
          </div>
        )}
      </div>

      <div className={styles.detailGrid}>
        <div className={styles.card}>
          <div className={styles.secHeading}>Especificações</div>
          <div className={styles.dfield}>
            <div className={styles.dfieldLbl}>Tipo</div>
            <div className={styles.dfieldVal}>{aero.tipo === 'COMERCIAL' ? 'Comercial' : 'Militar'}</div>
          </div>
          <div className={styles.dfield}>
            <div className={styles.dfieldLbl}>Capacidade</div>
            <div className={styles.dfieldVal}>{aero.capacidade} passageiro(s)</div>
          </div>
          <div className={styles.dfield}>
            <div className={styles.dfieldLbl}>Alcance máximo</div>
            <div className={styles.dfieldVal}>{aero.alcance.toLocaleString('pt-BR')} km</div>
          </div>
        </div>

        <div className={styles.card}>
          <div className={styles.secHeading}>Peças Vinculadas</div>
          {pecas.length === 0 ? (
            <div style={{ color: 'var(--text-3)', fontSize: 13, padding: '8px 0' }}>Nenhuma peça cadastrada.</div>
          ) : pecas.map(p => (
            <div key={p.id} className={styles.dfield}>
              <div className={styles.dfieldRow}>
                <div>
                  <div className={styles.pecaNome}>{p.nome}</div>
                  <div className={styles.pecaCat}>{TIPO_PECA[p.tipo]} · {p.fornecedor}</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span className={p.status === 'EM_PRODUCAO' ? `${styles.badge} ${styles.bBlue}` : p.status === 'PRONTA' ? `${styles.badge} ${styles.bGreen}` : `${styles.badge} ${styles.bYellow}`}>
                    <span className={styles.bdot} />{STATUS_PECA[p.status]}
                  </span>
                  {canEdit && (
                    <button
                      className={styles.btnSmOutline}
                      onClick={() => openModal('editarPeca', {
                        id: p.id, aeronaveId: aeroId, nome: p.nome,
                        tipo: p.tipo, fornecedor: p.fornecedor, status: p.status,
                      })}
                    >
                      Editar
                    </button>
                  )}
                  {canEdit && (
                    <button
                      className={styles.btnSmOutline}
                      style={{ color: 'var(--red)', borderColor: 'var(--red)' }}
                      onClick={() => handleDeletarPeca(p.id, p.nome)}
                    >
                      Excluir
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className={styles.tableWrap} style={{ marginBottom: 20 }}>
        <div className={styles.tableHead}>
          <span className={styles.tableTitle}>Etapas de Produção</span>
          {canEdit && (
            <div style={{ display: 'flex', gap: 6 }}>
              <button className={styles.btnSmOutline} onClick={() => openModal('seletorEtapaInic')}>▶ Iniciar</button>
              <button className={styles.btnSmOutline} onClick={() => openModal('seletorEtapaConc')}>✓ Concluir</button>
              <button className={styles.btnSmOutline} onClick={() => openModal('etapa')}>
                <Plus size={12} strokeWidth={2.5} /> Nova
              </button>
            </div>
          )}
        </div>
        {etapas.length === 0 ? (
          <div style={{ padding: '24px 20px', fontSize: 13, color: 'var(--text-3)', textAlign: 'center' }}>
            Nenhuma etapa cadastrada.
          </div>
        ) : etapas.map((e, idx) => {
          const responsavel = e.funcionarios?.[0]?.funcionario.nome ?? 'Não atribuído';
          const etapaCls = e.status === 'CONCLUIDA' ? `${styles.badge} ${styles.bGreen}` : e.status === 'ANDAMENTO' ? `${styles.badge} ${styles.bBlue}` : `${styles.badge} ${styles.bGray}`;
          return (
            <div key={e.id} className={styles.etapaItem}>
              <div className={stepClass(e.status)}>
                {e.status === 'CONCLUIDA' ? (
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                ) : idx + 1}
              </div>
              <div className={styles.etapaInfo}>
                <div className={styles.etapaName}>{e.nome}</div>
                <div className={styles.etapaResp}>{responsavel} · Prazo: {formatDate(e.prazo)}</div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span className={etapaCls}><span className={styles.bdot} />{STATUS_ETAPA[e.status]}</span>
                {canEdit && (
                  <button
                    className={styles.btnSmOutline}
                    onClick={() => openModal('editarEtapa', {
                      id: e.id, aeronaveId: aeroId, nome: e.nome,
                      prazo: e.prazo.slice(0, 10),
                    })}
                  >
                    Editar
                  </button>
                )}
                {canEdit && (
                  <button
                    className={styles.btnSmOutline}
                    style={{ color: 'var(--red)', borderColor: 'var(--red)' }}
                    onClick={() => handleDeletarEtapa(e.id, e.nome)}
                  >
                    Excluir
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className={styles.tableWrap}>
        <div className={styles.tableHead}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <FlaskConical size={15} color="var(--text-2)" />
            <span className={styles.tableTitle}>Testes Realizados</span>
          </div>
          {canEdit && (
            <button className={styles.btnSmOutline} onClick={() => openModal('teste')}>
              <Plus size={12} strokeWidth={2.5} /> Novo Teste
            </button>
          )}
        </div>
        {testes.length === 0 ? (
          <div style={{ padding: '24px 20px', fontSize: 13, color: 'var(--text-3)', textAlign: 'center' }}>
            Nenhum teste registrado.
          </div>
        ) : testes.map(t => (
          <div key={t.id} className={styles.etapaItem}>
            <div className={styles.etapaInfo}>
              <div className={styles.etapaName}>{TIPO_TESTE[t.tipo]}</div>
            </div>
            <span className={t.resultado === 'APROVADO' ? `${styles.badge} ${styles.bGreen}` : `${styles.badge} ${styles.bRed}`}>
              <span className={styles.bdot} />{RESULTADO_TESTE[t.resultado]}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
