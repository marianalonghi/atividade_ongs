import { useState } from 'react';
import * as api from '../lib/api.js';
import { fmtMoeda } from '../utils.js';
import Modal from './Modal.jsx';
import { useToast } from './Toast.jsx';

const VALORES_RAPIDOS = [20, 50, 100, 200];

export default function DoacaoModal({ animal, ong, onFechar, onConcluir }) {
  const toast = useToast();
  const [valor, setValor] = useState('');
  const [doadorNome, setDoadorNome] = useState('');
  const [modalidade, setModalidade] = useState('AVULSA');
  const [enviando, setEnviando] = useState(false);
  const necessidades = animal.necessidades || [];

  async function copiarChave() {
    try {
      await navigator.clipboard.writeText(ong.chavePix);
      toast('Chave PIX copiada.');
    } catch {
      toast('Não foi possível copiar. Selecione a chave manualmente.', 'erro');
    }
  }

  async function enviar(evento) {
    evento.preventDefault();
    const numero = Number(valor);

    if (!(numero > 0)) {
      toast('Informe um valor de doação válido.', 'erro');
      return;
    }

    setEnviando(true);
    try {
      await api.criarDoacao({
        animalId: animal.id,
        perfil: 'USUARIO',
        padrinhoId: null,
        doadorNome: doadorNome.trim() || 'Doador anônimo',
        valor: numero,
        // TODO (grupo): o back-end precisa aceitar o campo modalidade (AVULSA ou PADRINHO).
        modalidade
      });
      toast(`Doação de ${fmtMoeda(numero)} registrada. Obrigado!`);
      if (onConcluir) await onConcluir();
      onFechar();
    } catch (erro) {
      toast(erro.message, 'erro');
      setEnviando(false);
    }
  }

  return (
    <Modal titulo={`Doar para ${animal.nome}`} onFechar={onFechar} largo>
      <div className="donation-detail">
        <div>
          <p className="muted">{animal.especie} · {animal.idade}</p>
          <p>{animal.descricao}</p>
          {necessidades.length > 0 && (
            <div className="needs">
              <h4>Necessidades</h4>
              <ul className="needs-list">
                {necessidades.map((item) => <li key={item}>{item}</li>)}
              </ul>
            </div>
          )}
          <div className="pix-box">
            <span className="muted">Chave PIX — {ong.nome}</span>
            <div className="pix-key">
              <code>{ong.chavePix}</code>
              <button type="button" className="btn btn-sm" onClick={copiarChave}>Copiar</button>
            </div>
            <span className="muted">
              {ong.tipoChavePix}{ong.telefone ? ` · ${ong.telefone}` : ''}
            </span>
          </div>
        </div>

        <form className="donation-form" onSubmit={enviar}>
          <label className="field">
            <span>Doador</span>
            <input
              value={doadorNome}
              onChange={(evento) => setDoadorNome(evento.target.value)}
              placeholder="Doador anônimo"
            />
          </label>

          <div className="chips">
            {VALORES_RAPIDOS.map((item) => (
              <button
                key={item}
                type="button"
                className={`chip ${Number(valor) === item ? 'active' : ''}`}
                onClick={() => setValor(item)}
              >
                {fmtMoeda(item)}
              </button>
            ))}
          </div>

          <label className="field">
            <span>Valor (R$)</span>
            <input
              type="number"
              min="1"
              step="0.01"
              required
              value={valor}
              onChange={(evento) => setValor(evento.target.value)}
              placeholder="Digite o valor"
            />
          </label>

          <fieldset className="opcoes">
            <legend>Modalidade</legend>
            <label className="opcao">
              <input
                type="radio"
                name="modalidade"
                checked={modalidade === 'AVULSA'}
                onChange={() => setModalidade('AVULSA')}
              />
              Doação avulsa
            </label>
            <label className="opcao">
              <input
                type="radio"
                name="modalidade"
                checked={modalidade === 'PADRINHO'}
                onChange={() => setModalidade('PADRINHO')}
              />
              Ser padrinho ou madrinha (doação mensal do valor escolhido acima)
            </label>
          </fieldset>

          <fieldset className="opcoes">
            <legend>Forma de pagamento</legend>
            <label className="opcao">
              <input type="radio" name="forma" defaultChecked />
              Pix (apenas para doações avulsas)
            </label>
            <label className="opcao">
              <input type="radio" name="forma" disabled />
              Cartão de crédito (demonstração)
            </label>
          </fieldset>

          <fieldset className="opcoes cartao" disabled>
            <label className="field"><span>Nome do titular</span><input placeholder="Como impresso no cartão" /></label>
            <label className="field"><span>Nº do cartão</span><input placeholder="0000 0000 0000 0000" /></label>
            <div className="form-grid">
              <label className="field"><span>Validade</span><input placeholder="MM/AA" /></label>
              <label className="field"><span>Nº de parcelas</span><input placeholder="1x" /></label>
            </div>
          </fieldset>

          <button className="btn btn-primary btn-block" type="submit" disabled={enviando}>
            {enviando ? 'Registrando...' : 'Concluir'}
          </button>
          <p className="hint small">
            Sem confirmação real de pagamento — o registro é feito por confiança (MVP).
          </p>
        </form>
      </div>
    </Modal>
  );
}