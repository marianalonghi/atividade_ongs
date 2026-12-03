import { Navigate, Route, Routes } from 'react-router-dom';
import Header from './components/Header.jsx';
import { ToastProvider } from './components/Toast.jsx';
import Home from './pages/Home.jsx';
import Login from './pages/Login.jsx';
import Cadastro from './pages/Cadastro.jsx';
import Usuario from './pages/Usuario.jsx';
import Adm from './pages/Adm.jsx';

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
          <Route path="/adm" element={<Adm />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <footer className="site-footer wrap">
        Protótipo MVP — dados fictícios. Nenhum pagamento é processado.
      </footer>
    </ToastProvider>
  );
}