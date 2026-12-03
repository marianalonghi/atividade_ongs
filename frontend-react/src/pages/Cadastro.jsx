import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Modal from '../components/Modal.jsx';

export default function Cadastro() {
  const navigate = useNavigate();
  const [tipoPerfil, setTipoPerfil] = useState('');
  const [sucesso, setSucesso] = useState(false);

  function enviar(evento) {
    evento.preventDefault();
    // TODO (grupo): enviar os dados ao back-end e só então mostrar o sucesso.
    setSucesso(true);
  }

  function concluir() {
    setSucesso(false);
    navigate('/login');
  }

  return (
    <section className="cadastro">
      <h1>Criar Conta</h1>
      <p className="muted">*Se ONG, digite os dados da ONG</p>

      <form className="form-grid" onSubmit={enviar} noValidate>
        <label className="field full">
          <span>Selecione seu perfil</span>
          <select
            name="perfil"
            value={tipoPerfil}
            onChange={(evento) => setTipoPerfil(evento.target.value)}
          >
            <option value="">Selecione</option>
            <option value="PROTETOR">ONG/Protetor/Tutor (para anunciar animais que precisam de ajuda)</option>
            <option value="DOADOR">Doador</option>
          </select>
        </label>
        <label className="field"><span>Nome completo</span><input name="nome" /></label>
        <label className="field"><span>CPF ou CNPJ</span><input name="documento" /></label>
        <label className="field"><span>E-mail</span><input name="email" type="email" /></label>
        <label className="field">
          <span>Senha</span>
          <input name="senha" type="password" autoComplete="new-password" />
        </label>
        <label className="field"><span>Rua</span><input name="rua" /></label>
        <label className="field"><span>Nº</span><input name="numero" /></label>
        <label className="field"><span>Complemento</span><input name="complemento" /></label>
        <label className="field"><span>Cidade</span><input name="cidade" /></label>
        <label className="field"><span>UF</span><input name="uf" maxLength={2} /></label>
        <label className="field"><span>CEP</span><input name="cep" /></label>

        {tipoPerfil === 'PROTETOR' && (
          <>
            <label className="field">
              <span>Tipo da chave PIX para receber doações</span>
              <select name="tipoChavePix" defaultValue="">
                <option value="">Selecione</option>
                <option>E-mail</option>
                <option>Telefone</option>
                <option>CPF</option>
                <option>CNPJ</option>
                <option>Chave aleatória</option>
              </select>
            </label>
            <label className="field">
              <span>Chave PIX para receber as doações</span>
              <input name="chavePix" />
            </label>
          </>
        )}

        <div className="form-actions">
          <button className="btn btn-primary" type="submit">Enviar</button>
        </div>
      </form>

      <p className="hint">Demonstração visual: os dados digitados não são salvos.</p>

      {sucesso && (
        <Modal titulo="Cadastro realizado." onFechar={concluir}>
          <p className="muted">Demonstração visual: nenhum dado foi salvo.</p>
          <div className="modal-actions">
            <button className="btn btn-primary" type="button" onClick={concluir}>OK</button>
          </div>
        </Modal>
      )}
    </section>
  );
}