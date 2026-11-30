import * as api from '../api.js';
import { esc, animalCard, abrirModal, barraProgresso, fmtData, ICONE_PATA } from '../components.js';
import { abrirDoacao } from '../doacao-modal.js';
import { mesmoId } from '../ids.js';

function normalizar(texto) {
  return String(texto ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export async function renderUsuario(app) {
  const [ong, animais] = await Promise.all([
    api.getOng(),
    api.listarAnimais({ status: 'ATIVO' })
  ]);

  const filtros = { busca: '', ordem: 'padrao', urgentes: false };

  app.innerHTML = `
    <div class="page-head">
      <div>
        <h1>Doar</h1>
        <p class="muted">Escolha um animal e faça sua doação via PIX. <span id="resumo"></span></p>
      </div>
    </div>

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

    <div id="lista"></div>

    <p class="hint">A doação é registrada como “doada” por confiança — não há confirmação real de pagamento neste MVP.</p>`;

  const lista = app.querySelector('#lista');
  const resumo = app.querySelector('#resumo');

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
            <button class="btn btn-primary btn-sm" type="button" data-doar="${esc(animal.id)}">Doar para ${esc(animal.nome)}</button>`
        })).join('')}</div>`
      : '<div class="empty-state"><p>Nenhum animal encontrado com esses filtros.</p></div>';

    lista.querySelectorAll('[data-doar]').forEach((botao) => {
      botao.addEventListener('click', () => {
        const animal = animais.find((item) => mesmoId(item.id, botao.dataset.doar));
        if (animal) doar(animal);
      });
    });

    lista.querySelectorAll('[data-detalhes]').forEach((botao) => {
      botao.addEventListener('click', () => {
        const animal = animais.find((item) => mesmoId(item.id, botao.dataset.detalhes));
        if (animal) abrirDetalhes(animal);
      });
    });
  }

  app.querySelector('#filtro-busca').addEventListener('input', (evento) => {
    filtros.busca = evento.target.value;
    desenhar();
  });
  app.querySelector('#filtro-ordem').addEventListener('change', (evento) => {
    filtros.ordem = evento.target.value;
    desenhar();
  });
  app.querySelector('#filtro-urgentes').addEventListener('change', (evento) => {
    filtros.urgentes = evento.target.checked;
    desenhar();
  });
  app.querySelector('#filtro-limpar').addEventListener('click', () => {
    filtros.busca = '';
    filtros.ordem = 'padrao';
    filtros.urgentes = false;
    app.querySelector('#filtro-busca').value = '';
    app.querySelector('#filtro-ordem').value = 'padrao';
    app.querySelector('#filtro-urgentes').checked = false;
    desenhar();
  });

  desenhar();
}