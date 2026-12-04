import { toast } from '../components.js';

export function renderLogin(app) {
  app.innerHTML = `
    <section class="auth">
      <img class="auth-foto" src="img/login.jpg" alt="Cachorro e gato brincando na grama"
           onerror="this.parentElement.classList.add('sem-foto'); this.remove()">
      <div class="auth-form">
        <h1>Uma ajuda pode<br>mudar uma vida.</h1>
        <form id="form-login" novalidate>
          <label class="field"><span>Login</span><input name="login" autocomplete="username"></label>
          <label class="field"><span>Senha</span><input name="senha" type="password" autocomplete="current-password"></label>
          <button class="btn btn-light" type="submit">Entrar</button>
        </form>
        <a class="btn btn-outline-light" href="#/cadastro">Não tenho uma conta. <strong>Criar conta</strong></a>
        <p class="auth-demo">Demonstração visual: o login ainda não está ligado ao back-end.</p>
      </div>
    </section>`;

  app.querySelector('#form-login').addEventListener('submit', (evento) => {
    evento.preventDefault();
    // TODO (grupo): ligar ao back-end de autenticação.
    toast('Login ainda não implementado (tela de demonstração).', 'erro');
  });
}