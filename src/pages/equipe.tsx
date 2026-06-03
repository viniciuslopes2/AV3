import React, { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { Funcionario, NivelPermissao, AbrirModal } from '../types';
import { NIVEL_PERMISSAO } from '../labels';
import { api } from '../api';
import styles from './equipe.module.css';

interface EquipeProps {
  token: string;
  role: NivelPermissao;
  refreshKey: number;
  openModal: AbrirModal;
}

function getInitials(nome: string): string {
  return nome.split(' ').slice(0, 2).map(n => n[0]).join('');
}

function nivelConfig(nivel: string): { badgeCls: string; avCls: string } {
  if (nivel === 'ENGENHEIRO') return { badgeCls: `${styles.badge} ${styles.bBlue}`,   avCls: styles.avBlue };
  if (nivel === 'OPERADOR')   return { badgeCls: `${styles.badge} ${styles.bGreen}`,  avCls: styles.avGreen };
  return                             { badgeCls: `${styles.badge} ${styles.bOrange}`, avCls: styles.avOrange };
}

export default function Equipe({ token, role, refreshKey, openModal }: EquipeProps) {
  const [funcionarios, setFuncionarios] = useState<Funcionario[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    setCarregando(true);
    setErro(null);
    api.funcionarios.listar(token)
      .then(setFuncionarios)
      .catch((err: Error) => setErro(err.message))
      .finally(() => setCarregando(false));
  }, [token, refreshKey]);

  const handleDeletar = async (f: Funcionario) => {
    if (!window.confirm(`Remover o funcionário "${f.nome}"?`)) return;
    try {
      await api.funcionarios.deletar(token, f.id);
      setFuncionarios(prev => prev.filter(x => x.id !== f.id));
    } catch (err: any) {
      alert(err.message);
    }
  };

  const isAdmin = role === 'ADMINISTRADOR';

  return (
    <div>
      <div className={styles.pageHeader}>
        <div>
          <div className={styles.pageTitle}>Equipe</div>
          <div className={styles.pageSubtitle}>{funcionarios.length} funcionário(s) cadastrado(s)</div>
        </div>
        {isAdmin && (
          <button className={styles.addBtn} onClick={() => openModal('usuario')}>
            <Plus size={14} strokeWidth={2.5} /> Adicionar Funcionário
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
                <th className={styles.th}>Funcionário</th>
                <th className={styles.th}>Usuário</th>
                <th className={styles.th}>Telefone</th>
                <th className={styles.th}>Nível de Acesso</th>
                {isAdmin && <th className={styles.th}></th>}
              </tr>
            </thead>
            <tbody>
              {funcionarios.map(f => {
                const { badgeCls, avCls } = nivelConfig(f.nivelPermissao);
                return (
                  <tr key={f.id} className={styles.tr}>
                    <td className={styles.td}>
                      <div className={styles.nameCell}>
                        <div className={`${styles.avatar} ${avCls}`}>{getInitials(f.nome)}</div>
                        <span style={{ fontWeight: 600 }}>{f.nome}</span>
                      </div>
                    </td>
                    <td className={styles.tdSec}>{f.usuario}</td>
                    <td className={styles.tdSec}>{f.telefone}</td>
                    <td className={styles.td}>
                      <span className={badgeCls}><span className={styles.bdot} />{NIVEL_PERMISSAO[f.nivelPermissao]}</span>
                    </td>
                    {isAdmin && (
                      <td className={styles.td} style={{ display: 'flex', gap: 4, justifyContent: 'flex-end' }}>
                        <button
                          className={styles.addBtn}
                          style={{ fontSize: 12, padding: '4px 10px' }}
                          onClick={() => openModal('editarFuncionario', {
                            id: f.id, nome: f.nome, telefone: f.telefone,
                            endereco: f.endereco, nivelPermissao: f.nivelPermissao,
                          })}
                        >
                          Editar
                        </button>
                        <button
                          className={styles.addBtn}
                          style={{ fontSize: 12, padding: '4px 10px', background: 'var(--red)', borderColor: 'var(--red)' }}
                          onClick={() => handleDeletar(f)}
                        >
                          Excluir
                        </button>
                      </td>
                    )}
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
