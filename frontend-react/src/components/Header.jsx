import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { PERFIS, getPerfil, limparPerfil } from '../lib/state.js';
import IconePata from './IconePata.jsx';

const SECOES = [
  { id: 'como-funciona', rotulo: 'Como funciona' },
  { id: 'aguardando', rotulo: 'Aguardando sua ajuda' }
];

export default function Header() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const perfil = getPerfil();
  const info = perfil ? PERFIS[perfil] : null;
  const emPainel = pathname === '/adm' || pathname === '/usuario';
  const naHome = pathname === '/';
  const [ativa, setAtiva] = useState('');

  useEffect(() => {
    if (!naHome) return undefined;
    function atualizar() {
      let atual = '';
      for (const item of SECOES) {
        const el = document.getElementById(item.id);
        if (el && el.getBoundingClientRect().top <= 120) atual = item.id;
      }
      setAtiva(atual);
    }
    atualizar();
    window.addEventListener('scroll', atualizar, { passive: true });
    return () => window.removeEventListener('scroll', atualizar);
  }, [naHome]);

  function sair(evento) {
    evento.preventDefault();
    limparPerfil();
    navigate('/');
  }

  function irParaTopo(evento) {
    if (!naHome) return;
    evento.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function irParaSecao(evento, id) {
    evento.preventDefault();
    setAtiva(id);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  }

  return (
    <header className="site-header">
      <div className="wrap header-inner">
        <Link className="brand" to="/" onClick={irParaTopo}>
          <span className="brand-mark"><IconePata /></span>
          <span>Central Pets</span>
        </Link>
        <div className="header-right">
          {naHome && (
            <nav className="nav-principal">
              {SECOES.map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  className={`nav-link ${ativa === item.id ? 'ativo' : ''}`}
                  onClick={(e) => irParaSecao(e, item.id)}
                >
                  {item.rotulo}
                </a>
              ))}
              <Link className="btn btn-primary btn-sm" to="/login">Login / Criar conta</Link>
            </nav>
          )}
          {emPainel && info && <span className="badge">{info.label}</span>}
          {emPainel && info && (
            <a href="#/" className="link" onClick={sair}>Sair</a>
          )}
        </div>
      </div>
    </header>
  );
}