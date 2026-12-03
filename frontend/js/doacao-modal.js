import * as api from './api.js';
import { abrirModal, fecharModal, esc, fmtMoeda, toast } from './components.js';

const VALORES_RAPIDOS = [20, 50, 100, 200];
const PARCELAS = Array.from({ length: 12 }, (_, indice) => indice + 1);

function soDigitos(texto, max) {
  return String(texto).replace(/\D/g, '').slice(0, max);
}

function mascaraCartao(texto) {
  return soDigitos(texto, 19).replace(/(\d{4})(?=\d)/g, '$1 ');
}

function mascaraValidade(texto) {
  const digitos = soDigitos(texto, 4);
  return digitos.length > 2 ? `${digitos.slice(0, 2)}/${digitos.slice(2)}` : digitos;
}

function validadeOk(texto) {
  const partes = /^(\d{2})\/(\d{2})$/.exec(texto);
  if (!partes) return false;
  const mes = Number(partes[1]);
  return mes >= 1 && mes <= 12;
}

export function abrirDoacao({ animal, ong, perfil, doador = null, valorSugerido = null, aoConcluir }) {
  const necessidades = (animal.necessidades || [])
    .map((item) => `<li>${esc(item)}</li>`)
    .join('');
  const comecaPadrinho = perfil === 'PADRINHO';

  abrirModal({
    titulo: `Doar para ${animal.nome}`,
    largo: true,
    conteudo: `
      <div class="donation-detail">
        <div>
          <p class="muted">${esc(animal.especie)} · ${esc(animal.idade)}</p>
          <p>${esc(animal.descricao)}</p>
          ${necessidades ? `<div class="needs"><h4>Necessidades</h4><ul class="needs-list">${necessidades}</ul></div>` : ''}
          <div class="pix-box" data-pix-box>
            <span class="muted">Chave PIX — ${esc(ong.nome)}</span>
            <div class="pix-key">
              <code>${esc(ong.chavePix)}</code>
              <button type="button" class="btn btn-sm" data-copiar>Copiar</button>
            </div>
            <span class="muted">${esc(ong.tipoChavePix)}${ong.telefone ? ` · ${esc(ong.telefone)}` : ''}</span>
          </div>
        </div>

        <form id="form-doacao" class="donation-form">
          <label class="field">
            <span>Doador</span>
            <input name="doadorNome" value="${esc(doador?.nome || '')}" placeholder="Doador anônimo">
          </label>

          <div class="chips">
            ${VALORES_RAPIDOS.map((valor) => `<button type="button" class="chip" data-valor="${valor}">${fmtMoeda(valor)}</button>`).join('')}
          </div>

          <label class="field">
            <span>Valor (R$)</span>
            <input name="valor" type="number" min="1" step="0.01" required
                   value="${valorSugerido ?? ''}" placeholder="Digite o valor">
          </label>

          <fieldset class="opcoes">
            <legend>Modalidade</legend>
            <label class="opcao"><input type="radio" name="modalidade" value="AVULSA" ${comecaPadrinho ? '' : 'checked'}> Doação avulsa</label>
            <label class="opcao"><input type="radio" name="modalidade" value="PADRINHO" ${comecaPadrinho ? 'checked' : ''}> Ser padrinho ou madrinha (doação mensal do valor escolhido acima)</label>
          </fieldset>

          <fieldset class="opcoes">
            <legend>Forma de pagamento</legend>
            <label class="opcao"><input type="radio" name="forma" value="PIX" checked> Pix (apenas para doações avulsas)</label>
            <label class="opcao"><input type="radio" name="forma" value="CARTAO"> Cartão de crédito (doações avulsas ou mensais)</label>
          </fieldset>

          <div class="cartao-campos" data-cartao hidden>
            <label class="field">
              <span>Nome do titular (conforme impresso no cartão)</span>
              <input name="titular" autocomplete="cc-name">
            </label>
            <label class="field">
              <span>Nº do cartão</span>
              <input name="numeroCartao" inputmode="numeric" autocomplete="cc-number" placeholder="0000 0000 0000 0000">
            </label>
            <div class="linha-dupla">
              <label class="field">
                <span>Validade (MM/AA)</span>
                <input name="validade" inputmode="numeric" autocomplete="cc-exp" placeholder="MM/AA">
              </label>
              <label class="field" data-parcelas>
                <span>Nº de parcelas</span>
                <select name="parcelas">
                  ${PARCELAS.map((numero) => `<option value="${numero}">${numero}x</option>`).join('')}
                </select>
              </label>
            </div>
            <p class="hint small">Demonstração: os dados do cartão não são enviados nem salvos. Use números fictícios.</p>
          </div>

          <button class="btn btn-primary btn-block" type="submit">Concluir</button>
          <p class="hint small">Sem confirmação real de pagamento — o registro é feito por confiança (MVP).</p>
        </form>
      </div>`,
    onMount(modal) {
      const form = modal.querySelector('#form-doacao');
      const botao = form.querySelector('button[type="submit"]');
      const pixBox = modal.querySelector('[data-pix-box]');
      const campoCartao = modal.querySelector('[data-cartao]');
      const blocoParcelas = modal.querySelector('[data-parcelas]');
      const radioPix = form.querySelector('input[name="forma"][value="PIX"]');
      const radioCartao = form.querySelector('input[name="forma"][value="CARTAO"]');
      const campoNumero = form.querySelector('input[name="numeroCartao"]');
      const campoValidade = form.querySelector('input[name="validade"]');

      const modalidadeAtual = () => form.querySelector('input[name="modalidade"]:checked').value;
      const formaAtual = () => form.querySelector('input[name="forma"]:checked').value;

      function atualizar() {
        const padrinho = modalidadeAtual() === 'PADRINHO';
        // Pix só vale para doação avulsa: no apadrinhamento o cartão é obrigatório.
        radioPix.disabled = padrinho;
        if (padrinho) radioCartao.checked = true;
        const cartao = formaAtual() === 'CARTAO';
        campoCartao.hidden = !cartao;
        pixBox.hidden = cartao;
        blocoParcelas.hidden = padrinho;
      }

      form.addEventListener('change', atualizar);
      atualizar();

      campoNumero.addEventListener('input', () => {
        campoNumero.value = mascaraCartao(campoNumero.value);
      });
      campoValidade.addEventListener('input', () => {
        campoValidade.value = mascaraValidade(campoValidade.value);
      });

      modal.querySelector('[data-copiar]')?.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(ong.chavePix);
          toast('Chave PIX copiada.');
        } catch {
          toast('Não foi possível copiar. Selecione a chave manualmente.', 'erro');
        }
      });

      modal.querySelectorAll('.chip').forEach((chip) => {
        chip.addEventListener('click', () => {
          form.querySelector('input[name="valor"]').value = chip.dataset.valor;
          modal.querySelectorAll('.chip').forEach((outro) => outro.classList.toggle('active', outro === chip));
        });
      });

      form.addEventListener('submit', async (evento) => {
        evento.preventDefault();
        const dados = new FormData(form);
        const valor = Number(dados.get('valor'));
        const modalidade = modalidadeAtual();
        const forma = formaAtual();

        if (!(valor > 0)) {
          toast('Informe um valor de doação válido.', 'erro');
          return;
        }

        if (forma === 'CARTAO') {
          if (!String(dados.get('titular') || '').trim()) {
            toast('Informe o nome do titular do cartão.', 'erro');
            return;
          }
          if (soDigitos(dados.get('numeroCartao'), 19).length < 13) {
            toast('Informe o número do cartão completo.', 'erro');
            return;
          }
          if (!validadeOk(String(dados.get('validade') || ''))) {
            toast('Informe a validade no formato MM/AA.', 'erro');
            return;
          }
        }

        botao.disabled = true;
        botao.textContent = 'Registrando...';

        try {
          // Os dados do cartão NÃO são enviados nem salvos: só a modalidade e a forma.
          await api.criarDoacao({
            animalId: animal.id,
            perfil,
            padrinhoId: perfil === 'PADRINHO' ? doador?.id ?? null : null,
            doadorNome: String(dados.get('doadorNome') || '').trim() || 'Doador anônimo',
            valor,
            // TODO (grupo): o back-end precisa aceitar modalidade (AVULSA ou PADRINHO) e formaPagamento (PIX ou CARTAO).
            modalidade,
            formaPagamento: forma
          });
          fecharModal();
          toast(`Doação de ${fmtMoeda(valor)} registrada. Obrigado!`);
          if (typeof aoConcluir === 'function') await aoConcluir();
        } catch (erro) {
          toast(erro.message, 'erro');
          botao.disabled = false;
          botao.textContent = 'Concluir';
        }
      });
    }
  });
}