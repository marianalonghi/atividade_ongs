import { abrirModal, fecharModal } from '../components.js';

export function renderCadastro(app) {
  app.innerHTML = `
    <section class="cadastro">
      <h1>Criar Conta</h1>
      <p class="muted">*Se ONG, digite os dados da ONG</p>
      <form id="form-cadastro" class="form-grid" novalidate>
        <label class="field full">
          <span>Selecione seu perfil</span>
          <select name="perfil">
            <option value="">Selecione</option>
            <option value="PROTETOR">ONG/Protetor/Tutor (para anunciar animais que precisam de ajuda)</option>
            <option value="DOADOR">Doador</option>
          </select>
        </label>
        <label class="field"><span>Nome completo</span><input name="nome"></label>
        <label class="field"><span>CPF ou CNPJ</span><input name="documento"></label>
        <label class="field"><span>E-mail</span><input name="email" type="email"></label>
        <label class="field"><span>Senha</span><input name="senha" type="password" autocomplete="new-password"></label>
        <label class="field"><span>Rua</span><input name="rua"></label>
        <label class="field"><span>Nº</span><input name="numero"></label>
        <label class="field"><span>Complemento</span><input name="complemento"></label>
        <label class="field"><span>Cidade</span><input name="cidade"></label>
        <label class="field"><span>UF</span><input name="uf" maxlength="2"></label>
        <label class="field"><span>CEP</span><input name="cep"></label>
        <label class="field pix-campo" hidden>
          <span>Tipo da chave PIX para receber doações</span>
          <select name="tipoChavePix">
            <option value="">Selecione</option>
            <option>E-mail</option>
            <option>Telefone</option>
            <option>CPF</option>
            <option>CNPJ</option>
            <option>Chave aleatória</option>
          </select>
        </label>
        <label class="field pix-campo" hidden><span>Chave PIX para receber as doações</span><input name="chavePix"></label>
        <div class="form-actions">
          <button class="btn btn-primary" type="submit">Enviar</button>
        </div>
      </form>
      <p class="hint">Demonstração visual: os dados digitados não são salvos.</p>
    </section>`;

  const seletorPerfil = app.querySelector('select[name="perfil"]');
  const camposPix = app.querySelectorAll('.pix-campo');

  seletorPerfil.addEventListener('change', () => {
    const mostrar = seletorPerfil.value === 'PROTETOR';
    camposPix.forEach((campo) => {
      campo.hidden = !mostrar;
      if (!mostrar) {
        campo.querySelectorAll('input, select').forEach((item) => { item.value = ''; });
      }
    });
  });

  app.querySelector('#form-cadastro').addEventListener('submit', (evento) => {
    evento.preventDefault();
    // TODO (grupo): enviar os dados ao back-end e só então mostrar o sucesso.
    abrirModal({
      titulo: 'Cadastro realizado.',
      conteudo: `
        <p class="muted">Demonstração visual: nenhum dado foi salvo.</p>
        <div class="modal-actions">
          <button class="btn btn-primary" type="button" data-ok>OK</button>
        </div>`,
      onMount(modal) {
        modal.querySelector('[data-ok]').addEventListener('click', () => {
          fecharModal();
          location.hash = '#/login';
        });
      }
    });
  });
}