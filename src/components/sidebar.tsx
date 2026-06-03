import React from 'react';
import { LayoutDashboard, Plane, Users, FlaskConical, FileText, LogOut } from 'lucide-react';
import { ViewState, UsuarioLogado } from '../types';
import { NIVEL_PERMISSAO } from '../labels';
import logo from '../assets/logo.png';
import styles from './sidebar.module.css';

interface SidebarProps {
  activeView: ViewState;
  navigate: (view: ViewState) => void;
  onLogout: () => void;
  usuario: UsuarioLogado;
  isOpen: boolean;
  onClose: () => void;
}

export default function Sidebar({ activeView, navigate, onLogout, usuario, isOpen, onClose }: SidebarProps) {
  const active = (v: ViewState) =>
    activeView === v ? `${styles.navItem} ${styles.navItemActive}` : styles.navItem;

  const iniciais = usuario.nome.split(' ').slice(0, 2).map(n => n[0]).join('');

  return (
    <aside className={`${styles.sidebar}${isOpen ? ` ${styles.mobileOpen}` : ''}`}>
      <div className={styles.logoArea}>
        <img src={logo} alt="AeroCODE" className={styles.logoImg} />
      </div>

      <nav className={styles.nav}>
        <span className={styles.sectionLabel}>Geral</span>
        <button className={active('dashboard')} onClick={() => navigate('dashboard')}>
          <LayoutDashboard size={17} /> Dashboard
        </button>

        <span className={styles.sectionLabel}>Aeronaves</span>
        <button className={active('frota')} onClick={() => navigate('frota')}>
          <Plane size={17} /> Frota
        </button>
        <button className={active('testes')} onClick={() => navigate('testes')}>
          <FlaskConical size={17} /> Testes
        </button>
        <button className={active('relatorio')} onClick={() => navigate('relatorio')}>
          <FileText size={17} /> Relatório
        </button>

        <span className={styles.sectionLabel}>Equipe</span>
        <button className={active('equipe')} onClick={() => navigate('equipe')}>
          <Users size={17} /> Funcionários
        </button>
      </nav>

      <div className={styles.footer}>
        <div className={styles.userRow}>
          <div className={styles.userAvatar}>{iniciais}</div>
          <div>
            <div className={styles.userName}>{usuario.nome}</div>
            <div className={styles.userRole}>{NIVEL_PERMISSAO[usuario.nivelPermissao]}</div>
          </div>
        </div>
        <button className={`${styles.navItem} ${styles.logoutItem}`} onClick={onLogout}>
          <LogOut size={17} /> Sair
        </button>
      </div>
    </aside>
  );
}
