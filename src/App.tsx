import React, { useState, useEffect } from 'react';
import { ViewState, Aeronave, UsuarioLogado, AbrirModal, DadosModal } from './types';
import './index.css';
import './App.css';

import Login from './pages/login';
import Dashboard from './pages/dashboard';
import Frota from './pages/frota';
import Equipe from './pages/equipe';
import Detalhes from './pages/detalhes';
import Testes from './pages/testes';
import Relatorio from './pages/relatorio';

import Modais from './components/modais';
import Sidebar from './components/sidebar';

const VIEW_LABELS: Record<ViewState, string> = {
  login: 'Login',
  dashboard: 'Dashboard',
  frota: 'Frota',
  equipe: 'Equipe',
  detalhes: 'Detalhes',
  testes: 'Testes',
  relatorio: 'Relatório',
};

type BreadcrumbItem = { label: string; navigateTo?: ViewState };

export default function App() {
  const [view, setView] = useState<ViewState>('login');
  const [selectedAero, setSelectedAero] = useState<Aeronave | null>(null);
  const [modalAberto, setModalAberto] = useState<string | null>(null);
  const [modalDados, setModalDados] = useState<DadosModal | null>(null);
  const [token, setToken] = useState<string>(() => localStorage.getItem('token') ?? '');
  const [usuario, setUsuario] = useState<UsuarioLogado | null>(() => {
    // Lê a sessão salva com proteção: se o dado estiver corrompido, limpa e
    // volta para o login em vez de quebrar a aplicação inteira (tela branca).
    try {
      const salvo = localStorage.getItem('usuario');
      return salvo ? (JSON.parse(salvo) as UsuarioLogado) : null;
    } catch {
      localStorage.removeItem('usuario');
      localStorage.removeItem('token');
      return null;
    }
  });
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const abrirModal: AbrirModal = (tipo, dados) => {
    setModalDados(dados ?? null);
    setModalAberto(tipo);
  };

  const navigate = (novaView: ViewState) => {
    setSelectedAero(null);
    setView(novaView);
    setSidebarOpen(false);
  };

  const handleLogin = (novoToken: string, novoUsuario: UsuarioLogado) => {
    localStorage.setItem('token', novoToken);
    localStorage.setItem('usuario', JSON.stringify(novoUsuario));
    setToken(novoToken);
    setUsuario(novoUsuario);
    setView('dashboard');
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');
    setToken('');
    setUsuario(null);
    setSelectedAero(null);
    setView('login');
  };

  // Desloga automaticamente quando a API sinaliza sessão expirada (token vencido).
  useEffect(() => {
    const aoExpirar = () => handleLogout();
    window.addEventListener('sessao-expirada', aoExpirar);
    return () => window.removeEventListener('sessao-expirada', aoExpirar);
  }, []);

  const handleVerDetalhes = (aero: Aeronave) => {
    setSelectedAero(aero);
    setView('detalhes');
    setSidebarOpen(false);
  };

  const handleModalSucesso = () => {
    setModalAberto(null);
    setModalDados(null);
    setRefreshKey(k => k + 1);
  };

  if (view === 'login' || !usuario) {
    return <Login onLogin={handleLogin} />;
  }

  const role = usuario.nivelPermissao;

  return (
    <>
      <div className="app-layout">
        {sidebarOpen && (
          <div className="sidebar-backdrop" onClick={() => setSidebarOpen(false)} />
        )}

        <Sidebar
          activeView={view}
          navigate={navigate}
          onLogout={handleLogout}
          usuario={usuario}
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />

        <div className="main-area">
          <header className="topbar">
            <div className="topbar-left">
              <button className="hamburger" onClick={() => setSidebarOpen(s => !s)}>☰</button>
              <div className="breadcrumb">
                {(() => {
                  const home: BreadcrumbItem = view === 'dashboard'
                    ? { label: 'Aerocode' }
                    : { label: 'Aerocode', navigateTo: 'dashboard' };
                  const items: BreadcrumbItem[] = view === 'detalhes'
                    ? [home, { label: 'Frota', navigateTo: 'frota' }, { label: selectedAero ? `Detalhes (${selectedAero.modelo})` : 'Detalhes' }]
                    : [home, { label: VIEW_LABELS[view] }];
                  return items.map((item, i) => (
                    <React.Fragment key={i}>
                      {i > 0 && <span className="breadcrumb-sep">›</span>}
                      {item.navigateTo ? (
                        <button className="breadcrumb-link" onClick={() => navigate(item.navigateTo!)}>
                          {item.label}
                        </button>
                      ) : (
                        <span className={i === items.length - 1 ? 'breadcrumb-cur' : ''}>{item.label}</span>
                      )}
                    </React.Fragment>
                  ));
                })()}
              </div>
            </div>
            <div className="topbar-right">
              <span className="topbar-greet">Bem-vindo, <strong>{usuario.nome.split(' ')[0]}</strong></span>
              <div className="topbar-avatar">
                {usuario.nome.split(' ').slice(0, 2).map(n => n[0]).join('')}
              </div>
            </div>
          </header>

          <div className="page-scroll">
            {view === 'dashboard' && <Dashboard token={token} refreshKey={refreshKey} />}
            {view === 'frota' && (
              <Frota token={token} role={role} refreshKey={refreshKey} onVerDetalhes={handleVerDetalhes} openModal={abrirModal} />
            )}
            {view === 'equipe' && (
              <Equipe token={token} role={role} refreshKey={refreshKey} openModal={abrirModal} />
            )}
            {view === 'testes' && (
              <Testes token={token} role={role} refreshKey={refreshKey} openModal={abrirModal} />
            )}
            {view === 'relatorio' && (
              <Relatorio token={token} role={role} preselectedAero={selectedAero} />
            )}
            {view === 'detalhes' && selectedAero && (
              <Detalhes
                token={token}
                role={role}
                aeroId={selectedAero.id}
                refreshKey={refreshKey}
                onBack={() => navigate('frota')}
                openModal={abrirModal}
                onRelatorio={() => setView('relatorio')}
              />
            )}
          </div>
        </div>
      </div>

      {modalAberto && (
        <Modais
          token={token}
          modalType={modalAberto}
          onClose={() => { setModalAberto(null); setModalDados(null); }}
          onSucesso={handleModalSucesso}
          selectedAero={selectedAero}
          dadosIniciais={modalDados}
        />
      )}
    </>
  );
}
