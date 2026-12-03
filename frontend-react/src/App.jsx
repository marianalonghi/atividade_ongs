import { Link, Navigate, Route, Routes } from 'react-router-dom';
import Header from './components/Header.jsx';
import { ToastProvider } from './components/Toast.jsx';
import Home from './pages/Home.jsx';
import Login from './pages/Login.jsx';
import Cadastro from './pages/Cadastro.jsx';
import Usuario from './pages/Usuario.jsx';

function EmMigracao({ nome }) {
  return (
    <div className="empty-state">
      <h2>{nome}</h2>
      <p className="muted">Esta tela será migrada nas próximas etapas.</p>
      <Link className="btn btn-primary" to="/">Voltar para o início</Link>
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <Header />
      <main className="wrap">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/cadastro" element={<Cadastro />} />
          <Route path="/usuario" element={<Usuario />} />
          <Route path="/adm" element={<EmMigracao nome="Painel da ONG" />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <footer className="site-footer wrap">
        Protótipo MVP — dados fictícios. Nenhum pagamento é processado.
      </footer>
    </ToastProvider>
  );
}