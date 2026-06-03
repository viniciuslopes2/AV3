import React, { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { Teste, NivelPermissao, AbrirModal } from '../types';
import { TIPO_TESTE, RESULTADO_TESTE } from '../labels';
import { api } from '../api';
import styles from './testes.module.css';

interface TestesProps {
  token: string;
  role: NivelPermissao;
  refreshKey: number;
  openModal: AbrirModal;
}

export default function Testes({ token, role, refreshKey, openModal }: TestesProps) {
  const [testes, setTestes] = useState<Teste[]>([]);
  const [carregando, setCarregando] = useState(true);

  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    setCarregando(true);
    setErro(null);
    api.testes.listar(token)
      .then(setTestes)
      .catch((err: Error) => setErro(err.message))
      .finally(() => setCarregando(false));
  }, [token, refreshKey]);

  const handleDeletar = async (t: Teste) => {
    if (!window.confirm(`Remover o teste "${TIPO_TESTE[t.tipo]}" da aeronave ${t.aeronave?.codigo}?`)) return;
    try {
      await api.testes.deletar(token, t.id);
      setTestes(prev => prev.filter(x => x.id !== t.id));
    } catch (err: any) {
      alert(err.message);
    }
  };

  const canEdit = role !== 'OPERADOR';
  const aprovados  = testes.filter(t => t.resultado === 'APROVADO').length;
  const reprovados = testes.filter(t => t.resultado === 'REPROVADO').length;

  return (
    <div>
      <div className={styles.pageHeader}>
        <div>
          <div className={styles.pageTitle}>Testes</div>
          <div className={styles.pageSubtitle}>
            {testes.length} teste(s) · {aprovados} aprovado(s) · {reprovados} reprovado(s)
          </div>
        </div>
        {canEdit && (
          <button className={styles.addBtn} onClick={() => openModal('teste')}>
            <Plus size={14} strokeWidth={2.5} /> Registrar Teste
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
                <th className={styles.th}>Aeronave</th>
                <th className={styles.th}>Modelo</th>
                <th className={styles.th}>Tipo de Teste</th>
                <th className={styles.th}>Resultado</th>
                {canEdit && <th className={styles.th}></th>}
              </tr>
            </thead>
            <tbody>
              {testes.map(t => (
                <tr key={t.id} className={styles.tr}>
                  <td className={styles.tdCode}>{t.aeronave?.codigo ?? '—'}</td>
                  <td className={styles.tdSec}>{t.aeronave?.modelo ?? '—'}</td>
                  <td className={styles.td}>{TIPO_TESTE[t.tipo]}</td>
                  <td className={styles.td}>
                    <span className={t.resultado === 'APROVADO' ? `${styles.badge} ${styles.bGreen}` : `${styles.badge} ${styles.bRed}`}>
                      <span className={styles.bdot} />{RESULTADO_TESTE[t.resultado]}
                    </span>
                  </td>
                  {canEdit && (
                    <td className={styles.td} style={{ display: 'flex', gap: 4, justifyContent: 'flex-end' }}>
                      <button
                        className={styles.addBtn}
                        style={{ fontSize: 12, padding: '4px 10px' }}
                        onClick={() => openModal('editarTeste', {
                          id: t.id, tipo: t.tipo, resultado: t.resultado,
                          aeronaveId: t.aeronaveId,
                        })}
                      >
                        Editar
                      </button>
                      <button
                        className={styles.addBtn}
                        style={{ fontSize: 12, padding: '4px 10px', background: 'var(--red)', borderColor: 'var(--red)' }}
                        onClick={() => handleDeletar(t)}
                      >
                        Excluir
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
