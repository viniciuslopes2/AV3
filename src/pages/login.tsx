import React, { useState } from 'react';
import { UsuarioLogado } from '../types';
import { api } from '../api';
import styles from './login.module.css';
import bgAviao from '../assets/bg-aviao.png';
import logo from '../assets/logo.png';

interface LoginProps {
  onLogin: (token: string, usuario: UsuarioLogado) => void;
}

export default function Login({ onLogin }: LoginProps) {
  const [usuario, setUsuario] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro('');
    setCarregando(true);
    try {
      const res = await api.login(usuario, senha);
      onLogin(res.token, res.funcionario);
    } catch (err: any) {
      setErro(err.message ?? 'Erro ao conectar ao servidor.');
    } finally {
      setCarregando(false);
    }
  };

  return (
    <div
      className={styles.container}
      style={{ backgroundImage: `url(${bgAviao})`, backgroundSize: 'cover', backgroundPosition: 'center' }}
    >
      <div className={styles.card}>
        <div className={styles.logoArea}>
          <img src={logo} alt="AeroCODE Logo" style={{ height: '100px', width: 'auto', marginBottom: '12px' }} />
          <div className={styles.tagline}>Sistema de Gestão Aeronáutica</div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className={styles.formGroup}>
            <label className={styles.label}>Usuário</label>
            <input
              className={styles.input}
              type="text"
              placeholder="Digite seu usuário"
              value={usuario}
              onChange={e => setUsuario(e.target.value)}
              required
            />
          </div>
          <div className={styles.formGroup}>
            <label className={styles.label}>Senha</label>
            <input
              className={styles.input}
              type="password"
              placeholder="Digite sua senha"
              value={senha}
              onChange={e => setSenha(e.target.value)}
              required
            />
          </div>
          {erro && <p style={{ color: 'var(--red)', fontSize: 13, marginBottom: 12 }}>{erro}</p>}
          <button type="submit" className={styles.submitBtn} disabled={carregando}>
            {carregando ? 'Entrando...' : 'Entrar no sistema'}
          </button>
        </form>
      </div>
    </div>
  );
}
