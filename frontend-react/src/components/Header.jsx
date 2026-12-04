import { Link, useLocation, useNavigate } from 'react-router-dom';
import { PERFIS, getPerfil, limparPerfil } from '../lib/state.js';
import IconePata from './IconePata.jsx';

export default function Header() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const perfil = getPerfil();
  const info = perfil ? PERFIS[perfil] : null;
  const emPainel = pathname === '/adm' || pathname === '/usuario';

  function sair(evento) {
    evento.preventDefault();
    limparPerfil();
    navigate('/');
  }

  return (
    <header className="site-header">
      <div className="wrap header-inner">
        <Link className="brand" to="/">
          <span className="brand-mark"><IconePata /></span>
          <span>Central Pets</span>
        </Link>
        <div className="header-right">
          {emPainel && info && <span className="badge">{info.label}</span>}
          {emPainel && info && (
            <a href="#/" className="link" onClick={sair}>Sair</a>
          )}
        </div>
      </div>
    </header>
  );
}