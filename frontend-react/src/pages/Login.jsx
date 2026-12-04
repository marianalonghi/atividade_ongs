import { useState } from 'react';
import { Link } from 'react-router-dom';

export default function Login() {
  const [semFoto, setSemFoto] = useState(false);
  const [aviso, setAviso] = useState('');

  function entrar(evento) {
    evento.preventDefault();
    // TODO (grupo): ligar ao back-end de autenticação.
    setAviso('Login ainda não implementado (tela de demonstração).');
  }

  return (
    <section className={`auth ${semFoto ? 'sem-foto' : ''}`}>
      {!semFoto && (
        <img
          className="auth-foto"
          src="/img/login.jpg"
          alt="Cachorro e gato brincando na grama"
          onError={() => setSemFoto(true)}
        />
      )}
      <div className="auth-form">
        <h1>Uma ajuda pode<br />mudar uma vida.</h1>
        <form onSubmit={entrar} noValidate>
          <label className="field">
            <span>Login</span>
            <input name="login" autoComplete="username" />
          </label>
          <label className="field">
            <span>Senha</span>
            <input name="senha" type="password" autoComplete="current-password" />
          </label>
          <button className="btn btn-light" type="submit">Entrar</button>
        </form>
        {aviso && <p className="auth-demo" role="status">{aviso}</p>}
        <Link className="btn btn-outline-light" to="/cadastro">
          Não tenho uma conta. <strong>Criar conta</strong>
        </Link>
        <p className="auth-demo">Demonstração visual: o login ainda não está ligado ao back-end.</p>
      </div>
    </section>
  );
}