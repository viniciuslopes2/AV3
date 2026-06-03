import React, { useEffect, useState } from 'react';
import { Plane, Clock, FlaskConical } from 'lucide-react';
import { Aeronave, Etapa } from '../types';
import { STATUS_AERONAVE } from '../labels';
import { api } from '../api';
import styles from './dashboard.module.css';

interface DashboardProps {
  token: string;
  refreshKey: number;
}

interface Atividade {
  titulo: string;
  meta: string;
  responsavel?: string | null;
  cor: 'primary' | 'green' | 'red' | 'yellow';
  data: string;
}

const COR_MAP: Record<Atividade['cor'], string> = {
  primary: 'var(--primary)',
  green:   'var(--green)',
  red:     'var(--red)',
  yellow:  'var(--yellow)',
};

function statusBadge(status: string): { cls: string; label: string } {
  if (status === 'EM_PRODUCAO') return { cls: `${styles.badge} ${styles.bBlue}`,   label: STATUS_AERONAVE.EM_PRODUCAO };
  if (status === 'EM_TESTE')   return { cls: `${styles.badge} ${styles.bYellow}`, label: STATUS_AERONAVE.EM_TESTE };
  return                              { cls: `${styles.badge} ${styles.bGreen}`,  label: STATUS_AERONAVE.FINALIZADO };
}

export default function Dashboard({ token, refreshKey }: DashboardProps) {
  const [aeronaves, setAeronaves]       = useState<Aeronave[]>([]);
  const [atividades, setAtividades]     = useState<Atividade[]>([]);
  const [carregando, setCarregando]     = useState(true);
  const [erro, setErro]                 = useState<string | null>(null);

  useEffect(() => {
    setCarregando(true);
    setErro(null);
    Promise.all([
      api.aeronaves.listar(token),
      api.atividades.listar(token),
    ])
      .then(([aeros, ativs]) => {
        setAeronaves(aeros);
        setAtividades(ativs);
      })
      .catch((err: Error) => setErro(err.message))
      .finally(() => setCarregando(false));
  }, [token, refreshKey]);

  const todasEtapas: Etapa[] = aeronaves.flatMap(a => a.etapas ?? []);
  const todosTestes           = aeronaves.flatMap(a => a.testes ?? []);
  const emProd      = aeronaves.filter(a => a.status === 'EM_PRODUCAO').length;
  const emTeste     = aeronaves.filter(a => a.status === 'EM_TESTE').length;
  const concluidas  = aeronaves.filter(a => a.status === 'FINALIZADO').length;
  const emAndamento = todasEtapas.filter(e => e.status === 'ANDAMENTO').length;
  const concEtapas  = todasEtapas.filter(e => e.status === 'CONCLUIDA').length;

  const today = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' });
  const dateLabel = today.charAt(0).toUpperCase() + today.slice(1);

  return (
    <div>
      <div className={styles.pageHeader}>
        <div>
          <div className={styles.pageTitle}>Dashboard</div>
          <div className={styles.pageSubtitle}>Visão geral — {dateLabel}</div>
        </div>
      </div>

      <div className={styles.kpiGrid}>
        <div className={styles.kpiCard}>
          <div className={styles.kpiHeader}>
            <span className={styles.kpiLabel}>Total de Aeronaves</span>
            <div className={styles.kpiIcon} style={{ background: 'var(--primary-light)' }}>
              <Plane size={18} color="var(--primary)" />
            </div>
          </div>
          <div className={styles.kpiValue}>{carregando ? '...' : aeronaves.length}</div>
          <div className={styles.kpiMeta}>{emProd} em produção · {emTeste} em teste · {concluidas} concluída(s)</div>
        </div>

        <div className={styles.kpiCard}>
          <div className={styles.kpiHeader}>
            <span className={styles.kpiLabel}>Etapas em Andamento</span>
            <div className={styles.kpiIcon} style={{ background: 'var(--yellow-bg)' }}>
              <Clock size={18} color="var(--yellow-text)" />
            </div>
          </div>
          <div className={styles.kpiValue}>{carregando ? '...' : emAndamento}</div>
          <div className={styles.kpiMeta}>{concEtapas} concluída(s) · {emAndamento} ativa(s)</div>
        </div>

        <div className={styles.kpiCard}>
          <div className={styles.kpiHeader}>
            <span className={styles.kpiLabel}>Testes Realizados</span>
            <div className={styles.kpiIcon} style={{ background: 'var(--green-bg)' }}>
              <FlaskConical size={18} color="var(--green-text)" />
            </div>
          </div>
          <div className={styles.kpiValue}>{carregando ? '...' : todosTestes.length}</div>
          <div className={styles.kpiMeta}>
            {todosTestes.filter(t => t.resultado === 'APROVADO').length} aprovado(s) · {todosTestes.filter(t => t.resultado === 'REPROVADO').length} reprovado(s)
          </div>
        </div>
      </div>

      <div className={styles.bottomGrid}>
        <div className={styles.actWrap}>
          <div className={styles.tableHead}>
            <span className={styles.tableTitle}>Atividade Recente</span>
          </div>
          {erro ? (
            <div style={{ padding: '24px', color: 'var(--red)', fontSize: 13 }}>{erro}</div>
          ) : carregando ? (
            <div style={{ padding: '24px', color: 'var(--text-3)', fontSize: 13 }}>Carregando...</div>
          ) : atividades.length === 0 ? (
            <div style={{ padding: '24px', color: 'var(--text-3)', fontSize: 13, textAlign: 'center' }}>
              Nenhuma atividade registrada.
            </div>
          ) : (
            <div className={styles.actList}>
              {atividades.map((a, i) => (
                <div key={i} className={styles.actItem}>
                  <div className={styles.actDot} style={{ background: COR_MAP[a.cor] }} />
                  <div>
                    <div className={styles.actTitle}>{a.titulo}</div>
                    <div className={styles.actMeta}>
                      {a.meta}{a.responsavel ? ` · por ${a.responsavel}` : ''}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className={styles.tableWrap}>
          <div className={styles.tableHead}>
            <span className={styles.tableTitle}>Status da Frota</span>
          </div>
          {erro ? (
            <div style={{ padding: '24px', color: 'var(--red)', fontSize: 13 }}>{erro}</div>
          ) : carregando ? (
            <div style={{ padding: '24px', color: 'var(--text-3)', fontSize: 13 }}>Carregando...</div>
          ) : aeronaves.length === 0 ? (
            <div style={{ padding: '24px', color: 'var(--text-3)', fontSize: 13, textAlign: 'center' }}>
              Nenhuma aeronave cadastrada.
            </div>
          ) : (
            <table className={styles.table}>
              <thead>
                <tr>
                  <th className={styles.th}>Código</th>
                  <th className={styles.th}>Modelo</th>
                  <th className={styles.th}>Status</th>
                </tr>
              </thead>
              <tbody>
                {aeronaves.map(a => {
                  const { cls, label } = statusBadge(a.status);
                  return (
                    <tr key={a.id} className={styles.tr}>
                      <td className={styles.tdCode}>{a.codigo}</td>
                      <td className={styles.td}>{a.modelo}</td>
                      <td className={styles.td}>
                        <span className={cls}><span className={styles.bdot} />{label}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
