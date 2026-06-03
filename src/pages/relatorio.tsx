import React, { useEffect, useState } from 'react';
import { FileText } from 'lucide-react';
import { Aeronave, NivelPermissao } from '../types';
import { api } from '../api';
import styles from './relatorio.module.css';

interface RelatorioProps {
  token: string;
  role: NivelPermissao;
  preselectedAero?: Aeronave | null;
}

export default function Relatorio({ token, role, preselectedAero }: RelatorioProps) {
  const [aeronaves, setAeronaves] = useState<Aeronave[]>([]);
  const [selectedId, setSelectedId] = useState<string>(preselectedAero?.id?.toString() ?? '');
  const [cliente, setCliente] = useState('');
  const [dataEntrega, setDataEntrega] = useState('');
  const [conteudo, setConteudo] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    api.aeronaves.listar(token).then(setAeronaves).catch(console.error);
  }, [token]);

  const canGenerate = role !== 'OPERADOR';

  const handleGerar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId) { setErro('Selecione uma aeronave.'); return; }
    if (!cliente.trim()) { setErro('Informe o nome do cliente.'); return; }
    if (!dataEntrega) { setErro('Informe a data de entrega.'); return; }
    setErro('');
    setEnviando(true);
    try {
      const res = await api.relatorios.gerar(token, {
        aeronaveId: Number(selectedId),
        cliente: cliente.trim(),
        dataEntrega,
      });
      setConteudo(res.conteudo);
    } catch (err: any) {
      setErro(err.message);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div>
      <div className={styles.pageHeader}>
        <div>
          <div className={styles.pageTitle}>Relatório de Entrega</div>
          <div className={styles.pageSubtitle}>Gere o relatório técnico consolidado de uma aeronave</div>
        </div>
      </div>

      <div className={styles.formCard}>
        <form onSubmit={handleGerar}>
          <div className={styles.formGrid}>
            <div className={styles.field}>
              <label className={styles.label}>Aeronave</label>
              <select
                className={styles.input}
                value={selectedId}
                onChange={e => { setSelectedId(e.target.value); setConteudo(''); }}
                required
                disabled={!canGenerate}
              >
                <option value="">Selecione a aeronave...</option>
                {aeronaves.map(a => (
                  <option key={a.id} value={a.id}>{a.codigo} — {a.modelo}</option>
                ))}
              </select>
            </div>

            <div className={styles.field}>
              <label className={styles.label}>Nome do Cliente</label>
              <input
                className={styles.input}
                type="text"
                placeholder="Ex: Boeing Brasil Ltda."
                value={cliente}
                onChange={e => { setCliente(e.target.value); setConteudo(''); }}
                required
                disabled={!canGenerate}
              />
            </div>

            <div className={styles.field}>
              <label className={styles.label}>Data de Entrega</label>
              <input
                className={styles.input}
                type="date"
                value={dataEntrega}
                onChange={e => { setDataEntrega(e.target.value); setConteudo(''); }}
                required
                disabled={!canGenerate}
              />
            </div>
          </div>

          {erro && <p className={styles.errorMsg}>{erro}</p>}

          {canGenerate ? (
            <button type="submit" className={styles.gerarBtn} disabled={enviando}>
              <FileText size={16} /> {enviando ? 'Gerando...' : 'Gerar Relatório'}
            </button>
          ) : (
            <p className={styles.noPermMsg}>Operadores não têm permissão para gerar relatórios.</p>
          )}
        </form>
      </div>

      {conteudo && (
        <div className={styles.reportCard}>
          <div className={styles.reportHeader}>
            <span className={styles.reportTitle}>Relatório Gerado</span>
            <span className={styles.reportBadge}>Salvo no banco</span>
          </div>
          <pre className={styles.reportBody}>{conteudo}</pre>
        </div>
      )}
    </div>
  );
}
