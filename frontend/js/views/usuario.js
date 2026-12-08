import * as api from '../api.js';
import {
  esc, fmtMoeda, fmtData, animalCard, abrirModal, fecharModal, toast, barraProgresso, ICONE_PATA
} from '../components.js';
import { abrirDoacao } from '../doacao-modal.js';
import { mesmoId } from '../ids.js';

const ROTULOS_ABA = {
  animais: 'Animais para ajudar',
  doacoes: 'Minhas doações'
};

let abaAtiva = 'animais';

function normalizar(texto) {
  return String(texto ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function modalidade(doacao) {
  // TODO (grupo): quando o back-end enviar a modalidade da doação, usar esse campo aqui.
  return doacao.perfil === 'PADRINHO' ? 'Padrinho' : 'Doação avulsa';
}

export async function renderUsuario(app) {
  const [ong, todos, doacoes] = await Promise.all([
    api.getOng(),
    api.listarAnimais(),
    api.listarDoacoes()
  ]);

  const animais = todos.filter((animal) => animal.status === 'ATIVO');
  const mapaAnimais = new Map(todos.map((animal) => [String(animal.id), animal]));
  // TODO (grupo): filtrar pelas doações do doador logado (hoje não há login).
  const minhas = doacoes.filter((doacao) => doacao.status !== 'CANCELADA');

  app.innerHTML = `
    <div class="page-head">
      <div>
        <h1>Doador</h1>
        <p class="muted" id="subtitulo"></p>
      </div>
    </div>

    <nav class="tabs">
      ${Object.keys(ROTULOS_ABA).map((aba) => `<button class="tab" type="button" data-aba="${aba}">${ROTULOS_ABA[aba]}</button>`).join('')}
    </nav>

    <section id="aba-conteudo"></section>`;

  const conteudo = app.querySelector('#aba-conteudo');
  const subtitulo = app.querySelector('#subtitulo');
  const abas = [...app.querySelectorAll('.tab')];

  function doar(animal) {
    abrirDoacao({
      animal,
      ong,
      perfil: 'USUARIO',
      aoConcluir: () => renderUsuario(app)
    });
  }

  function abrirDetalhes(animal) {
    const foto = animal.foto
      ? `<img src="${esc(animal.foto)}" alt="Foto de ${esc(animal.nome)}">`
      : ICONE_PATA;
    const necessidades = (animal.necessidades || [])
      .map((item) => `<li>${esc(item)}</li>`)
      .join('');
    const atualizacoes = (Array.isArray(animal.atualizacoes) ? animal.atualizacoes : [])
      .map((item) => (typeof item === 'string'
        ? `<li>${esc(item)}</li>`
        : `<li>${item.data ? `${fmtData(item.data)} — ` : ''}${esc(item.texto || item.descricao || '')}</li>`))
      .join('');

    abrirModal({
      titulo: animal.nome,
      conteudo: `
        <div class="detalhe-foto">${foto}</div>
        <p class="muted">${esc(animal.especie)} · ${esc(animal.idade)}${animal.publicadoEm ? ` · Publicado em ${fmtData(animal.publicadoEm)}` : ''}</p>
        ${animal.urgente ? '<span class="badge badge-urgente">Caso urgente</span>' : ''}
        ${barraProgresso(animal)}

        <div class="detalhe-bloco">
          <h4>Sobre ${esc(animal.nome)}</h4>
          <p>${esc(animal.descricao)}</p>
        </div>
        ${necessidades ? `<div class="detalhe-bloco"><h4>Do que precisa</h4><ul>${necessidades}</ul></div>` : ''}
        <div class="detalhe-bloco">
          <h4>Quem cuida</h4>
          <p>${esc(animal.ongNome || ong.nome)}</p>
          ${ong.telefone ? `<p>Tel: ${esc(ong.telefone)}</p>` : ''}
          ${ong.endereco ? `<p>${esc(ong.endereco)}</p>` : ''}
        </div>
        <div class="detalhe-bloco">
          <h4>Atualizações do tratamento</h4>
          ${atualizacoes ? `<ul>${atualizacoes}</ul>` : '<p class="muted">Nenhuma atualização publicada ainda.</p>'}
        </div>
        <div class="modal-actions">
          <button class="btn btn-primary" type="button" data-doar-modal>Doar para ${esc(animal.nome)}</button>
        </div>`,
      onMount(modal) {
        modal.querySelector('[data-doar-modal]').addEventListener('click', () => doar(animal));
      }
    });
  }

  function abrirItens(animal) {
    const lista = (Array.isArray(animal.itens) && animal.itens.length ? animal.itens : (animal.necessidades || []))
      .map((item) => (typeof item === 'string' ? { nome: item } : item))
      .filter((item) => item && item.nome && item.status !== 'DOADO');

    abrirModal({
      titulo: `Itens para ${animal.nome}`,
      conteudo: lista.length
        ? `
          <p class="muted">Escolha o que você quer levar para ${esc(animal.nome)}.</p>
          <form id="form-itens">
            <ul class="itens-lista">
              ${lista.map((item, indice) => `
                <li>
                  <label class="item-opcao">
                    <input type="checkbox" name="item" value="${indice}">
                    <span>${esc(item.nome)}</span>
                  </label>
                </li>`).join('')}
            </ul>
            <div class="detalhe-bloco">
              <h4>Como entregar</h4>
              <p>${esc(ong.nome)}</p>
              ${ong.telefone ? `<p>Tel: ${esc(ong.telefone)}</p>` : ''}
              ${ong.endereco ? `<p>${esc(ong.endereco)}</p>` : ''}
            </div>
            <div class="modal-actions">
              <button class="btn btn-ghost" type="button" data-cancelar>Cancelar</button>
              <button class="btn btn-primary" type="submit">Confirmar itens</button>
            </div>
          </form>`
        : '<div class="empty-state"><p>Nenhum item cadastrado para este animal.</p></div>',
      onMount(modal) {
        const form = modal.querySelector('#form-itens');
        if (!form) return;

        modal.querySelector('[data-cancelar]').addEventListener('click', fecharModal);

        form.addEventListener('submit', (evento) => {
          evento.preventDefault();
          const escolhidos = [...form.querySelectorAll('input[name="item"]:checked')]
            .map((campo) => lista[Number(campo.value)]);

          if (!escolhidos.length) {
            toast('Escolha pelo menos um item.', 'erro');
            return;
          }

          // TODO (back-end): enviar os itens escolhidos para a API.
          fecharModal();
          toast(`Obrigado! Você escolheu: ${escolhidos.map((item) => item.nome).join(', ')}.`);
        });
      }
    });
  }

  function renderAnimais(container) {
    const filtros = { busca: '', ordem: 'padrao', urgentes: false };

    container.innerHTML = `
      <div class="filtros">
        <label class="field">
          <span>Buscar</span>
          <input id="filtro-busca" type="search" placeholder="Nome, descrição ou campanha">
        </label>
        <label class="field">
          <span>Ordenar por</span>
          <select id="filtro-ordem">
            <option value="padrao">Padrão</option>
            <option value="nome">Nome (A–Z)</option>
            <option value="menor">Menos arrecadado primeiro</option>
            <option value="meta">Maior meta</option>
          </select>
        </label>
        <label class="filtro-check">
          <input id="filtro-urgentes" type="checkbox"> Só casos urgentes
        </label>
        <button id="filtro-limpar" class="btn btn-ghost btn-sm" type="button">Limpar filtros</button>
      </div>

      <p class="muted" id="resumo"></p>
      <div id="lista"></div>

      <p class="hint">A doação é registrada como “doada” por confiança — não há confirmação real de pagamento neste MVP.</p>`;

    const lista = container.querySelector('#lista');
    const resumo = container.querySelector('#resumo');

    function desenhar() {
      const termo = normalizar(filtros.busca);
      let visiveis = animais.filter((animal) => {
        if (filtros.urgentes && !animal.urgente) return false;
        if (!termo) return true;
        return normalizar(`${animal.nome} ${animal.descricao} ${animal.ongNome || ''}`).includes(termo);
      });

      if (filtros.ordem === 'nome') {
        visiveis = [...visiveis].sort((a, b) => String(a.nome).localeCompare(String(b.nome), 'pt-BR'));
      } else if (filtros.ordem === 'menor') {
        visiveis = [...visiveis].sort((a, b) => (a.percentual ?? 0) - (b.percentual ?? 0));
      } else if (filtros.ordem === 'meta') {
        visiveis = [...visiveis].sort((a, b) => (b.meta ?? 0) - (a.meta ?? 0));
      }

      resumo.textContent = visiveis.length
        ? `${visiveis.length} ${visiveis.length === 1 ? 'animal precisa' : 'animais precisam'} de ajuda.`
        : 'Nenhum animal encontrado.';

      lista.innerHTML = visiveis.length
        ? `<div class="grid">${visiveis.map((animal) => animalCard(animal, {
            acoes: `
              <button class="btn btn-ghost btn-sm" type="button" data-detalhes="${esc(animal.id)}">Ver detalhes</button>
              <button class="btn btn-ghost btn-sm" type="button" data-itens="${esc(animal.id)}">Ver itens</button>
              <button class="btn btn-primary btn-sm" type="button" data-doar="${esc(animal.id)}">Doar para ${esc(animal.nome)}</button>`
          })).join('')}</div>`
        : '<div class="empty-state"><p>Nenhum animal encontrado com esses filtros.</p></div>';

      lista.querySelectorAll('[data-doar]').forEach((botao) => {
        botao.addEventListener('click', () => {
          const animal = animais.find((item) => mesmoId(item.id, botao.dataset.doar));
          if (animal) doar(animal);
        });
      });

      lista.querySelectorAll('[data-itens]').forEach((botao) => {
        botao.addEventListener('click', () => {
          const animal = animais.find((item) => mesmoId(item.id, botao.dataset.itens));
          if (animal) abrirItens(animal);
        });
      });

      lista.querySelectorAll('[data-detalhes]').forEach((botao) => {
        botao.addEventListener('click', () => {
          const animal = animais.find((item) => mesmoId(item.id, botao.dataset.detalhes));
          if (animal) abrirDetalhes(animal);
        });
      });
    }

    container.querySelector('#filtro-busca').addEventListener('input', (evento) => {
      filtros.busca = evento.target.value;
      desenhar();
    });
    container.querySelector('#filtro-ordem').addEventListener('change', (evento) => {
      filtros.ordem = evento.target.value;
      desenhar();
    });
    container.querySelector('#filtro-urgentes').addEventListener('change', (evento) => {
      filtros.urgentes = evento.target.checked;
      desenhar();
    });
    container.querySelector('#filtro-limpar').addEventListener('click', () => {
      filtros.busca = '';
      filtros.ordem = 'padrao';
      filtros.urgentes = false;
      container.querySelector('#filtro-busca').value = '';
      container.querySelector('#filtro-ordem').value = 'padrao';
      container.querySelector('#filtro-urgentes').checked = false;
      desenhar();
    });

    desenhar();
  }

  function renderDoacoes(container) {
    const total = minhas.reduce((soma, doacao) => soma + Number(doacao.valor || 0), 0);

    container.innerHTML = `
      <div class="stats">
        <div class="stat"><div class="stat-label">Total doado (R$)</div><div class="stat-value">${fmtMoeda(total)}</div></div>
        <div class="stat"><div class="stat-label">Doações</div><div class="stat-value">${minhas.length}</div></div>
      </div>

      ${minhas.length ? `
        <div class="card table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th>Data</th>
                <th>Cód</th>
                <th>Animal</th>
                <th>Campanha</th>
                <th>Valor (R$)</th>
                <th>Modalidade</th>
              </tr>
            </thead>
            <tbody>
              ${minhas.map((doacao) => {
                const animal = mapaAnimais.get(String(doacao.animalId));
                return `
                <tr>
                  <td>${fmtData(doacao.data)}</td>
                  <td>${esc(doacao.id)}</td>
                  <td>${esc(animal?.nome || '—')}</td>
                  <td>${esc(animal?.campanha || '—')}</td>
                  <td class="valor">${fmtMoeda(doacao.valor)}</td>
                  <td><span class="badge badge-ok">${modalidade(doacao)}</span></td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>`
        : '<div class="empty-state"><p>Você ainda não fez nenhuma doação.</p></div>'}

      <p class="hint small">Demonstração: sem login, aparecem todas as doações dos dados de exemplo.</p>`;
  }

  function ativar(aba) {
    abaAtiva = aba;
    abas.forEach((botao) => botao.classList.toggle('active', botao.dataset.aba === aba));
    subtitulo.textContent = aba === 'animais'
      ? 'Escolha um animal e faça sua doação via PIX.'
      : 'Acompanhe aqui suas doações.';
    if (aba === 'animais') renderAnimais(conteudo);
    else renderDoacoes(conteudo);
  }

  abas.forEach((botao) => botao.addEventListener('click', () => ativar(botao.dataset.aba)));
  ativar(abaAtiva);
}