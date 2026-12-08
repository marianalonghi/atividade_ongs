import * as api from '../api.js';
import { mesmoId } from '../ids.js';
import {
  esc, fmtMoeda, fmtData, animalCard, abrirModal, fecharModal,
  toast, confirmar
} from '../components.js';

const ROTULOS_ABA = {
  animais: 'Animais',
  novo: 'Novo animal',
  doacoes: 'Doações',
  perfil: 'Perfil da ONG'
};

let abaAtiva = 'animais';

function normalizar(texto) {
  return String(texto ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function dataLocal(valor) {
  const bruto = String(valor ?? '');
  return new Date(/^\d{4}-\d{2}-\d{2}$/.test(bruto) ? `${bruto}T12:00:00` : bruto);
}

function modalidade(doacao) {
  return doacao.perfil === 'PADRINHO' ? 'Padrinho' : 'Doação avulsa';
}

export async function renderAdm(app) {
  const [ong, animais, doacoes] = await Promise.all([
    api.getOng(),
    api.listarAnimais(),
    api.listarDoacoes()
  ]);

  app.innerHTML = `
    <div class="page-head">
      <div>
        <h1>Painel da ONG</h1>
        <p class="muted">${esc(ong.nome)} · gestão de animais, necessidades e doações</p>
      </div>
    </div>

    <nav class="tabs">
      ${Object.keys(ROTULOS_ABA).map((aba) => `<button class="tab" type="button" data-aba="${aba}">${ROTULOS_ABA[aba]}</button>`).join('')}
    </nav>

    <section id="aba-conteudo"></section>`;

  const conteudo = app.querySelector('#aba-conteudo');
  const abas = [...app.querySelectorAll('.tab')];
  const contexto = { ong, animais, doacoes, app };

  const ativar = (aba) => {
    abaAtiva = aba;
    abas.forEach((botao) => botao.classList.toggle('active', botao.dataset.aba === aba));
    renderAba(conteudo, aba, contexto);
  };

  abas.forEach((botao) => botao.addEventListener('click', () => ativar(botao.dataset.aba)));
  ativar(abaAtiva);
}

function renderAba(container, aba, contexto) {
  if (aba === 'animais') return renderAnimais(container, contexto);
  if (aba === 'novo') return renderNovoAnimal(container, contexto);
  if (aba === 'doacoes') return renderDoacoes(container, contexto);
  return renderPerfilOng(container, contexto);
}

function linhaItem(nome = '') {
  return `
    <div class="item-linha">
      <input name="item" maxlength="80" placeholder="Ex.: Ração 10 kg" value="${esc(nome)}">
      <button class="icon-btn" type="button" data-item-remover aria-label="Remover item">&times;</button>
    </div>`;
}

function campoItens(itens = []) {
  const linhas = (itens.length ? itens : [''])
    .map((item) => linhaItem(typeof item === 'string' ? item : item.nome))
    .join('');
  return `
    <div class="field full" data-itens-campo>
      <span>Itens para doação (o doador escolhe o que quer levar)</span>
      <div class="itens-editor" data-itens-lista>${linhas}</div>
      <button class="btn btn-ghost btn-sm" type="button" data-item-adicionar>+ Adicionar item</button>
    </div>`;
}

function ligarCampoItens(raiz) {
  const campo = raiz.querySelector('[data-itens-campo]');
  if (!campo) return;
  const lista = campo.querySelector('[data-itens-lista]');

  campo.querySelector('[data-item-adicionar]').addEventListener('click', () => {
    lista.insertAdjacentHTML('beforeend', linhaItem());
    lista.lastElementChild.querySelector('input').focus();
  });

  lista.addEventListener('click', (evento) => {
    const botao = evento.target.closest('[data-item-remover]');
    if (botao) botao.closest('.item-linha').remove();
  });
}

function lerItens(raiz) {
  return [...raiz.querySelectorAll('input[name="item"]')]
    .map((campo) => campo.value.trim())
    .filter(Boolean)
    .map((nome) => ({ nome, status: 'DISPONIVEL' }));
}

function abrirEdicao(animal) {
  abrirModal({
    titulo: `Editar ${animal.nome}`,
    largo: true,
    conteudo: `
      <form id="form-editar" class="form-grid">
        <label class="field"><span>Nome</span><input name="nome" required maxlength="60" value="${esc(animal.nome)}"></label>
        <label class="field"><span>Espécie</span><input name="especie" required maxlength="40" value="${esc(animal.especie)}"></label>
        <label class="field"><span>Idade</span><input name="idade" maxlength="30" value="${esc(animal.idade)}"></label>
        <label class="field"><span>Meta de arrecadação (R$)</span><input name="meta" type="number" min="1" step="0.01" required value="${esc(animal.meta)}"></label>
        <label class="field full"><span>Descrição</span><textarea name="descricao" required>${esc(animal.descricao)}</textarea></label>
        <label class="field full"><span>Necessidades (separadas por vírgula)</span><input name="necessidades" value="${esc((animal.necessidades || []).join(', '))}"></label>
        ${campoItens(animal.itens || [])}
        <label class="filtro-check full"><input type="checkbox" name="urgente" ${animal.urgente ? 'checked' : ''}> Caso urgente</label>
        <label class="field full"><span>Foto do animal (opcional)</span><input name="foto" type="file" accept="image/*"></label>
        <div class="modal-actions full">
          <button class="btn btn-ghost" type="button" data-cancelar>Cancelar</button>
          <button class="btn btn-primary" type="submit">Salvar</button>
        </div>
      </form>`,
    onMount(modal) {
      ligarCampoItens(modal);
      modal.querySelector('[data-cancelar]').addEventListener('click', fecharModal);
      modal.querySelector('#form-editar').addEventListener('submit', (evento) => {
        evento.preventDefault();
        // TODO (back-end): salvar os itens com lerItens(modal), que devolve { nome, status } para cada item.
        // TODO (grupo): criar api.atualizarAnimal (PUT /animais/{id}) e salvar aqui.
        toast('Edição ainda não implementada (tela de demonstração).', 'erro');
      });
    }
  });
}

function renderAnimais(container, contexto) {
  const { animais, doacoes } = contexto;

  if (!animais.length) {
    container.innerHTML = '<div class="empty-state"><p>Nenhum animal cadastrado ainda.</p></div>';
    return;
  }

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
    <div id="lista-animais"></div>`;

  const lista = container.querySelector('#lista-animais');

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

    lista.innerHTML = visiveis.length
      ? `<div class="grid">${visiveis.map((animal) => animalCard(animal, {
          acoes: `
            <button class="btn btn-sm btn-ghost" type="button" data-ver="${esc(animal.id)}">Ver doações</button>
            <button class="btn btn-sm btn-ghost" type="button" data-editar="${esc(animal.id)}">Editar</button>
            ${animal.status === 'ATIVO'
              ? `<button class="btn btn-sm btn-danger" type="button" data-inativar="${esc(animal.id)}">Inativar</button>`
              : `<button class="btn btn-sm btn-primary" type="button" data-reativar="${esc(animal.id)}">Reativar</button>`}`
        })).join('')}</div>`
      : '<div class="empty-state"><p>Nenhum animal encontrado com esses filtros.</p></div>';

    lista.querySelectorAll('[data-ver]').forEach((botao) => {
      botao.addEventListener('click', () => {
        const animal = animais.find((item) => mesmoId(item.id, botao.dataset.ver));
        if (!animal) return;
        const doacoesDoAnimal = doacoes.filter((doacao) => mesmoId(doacao.animalId, animal.id));
        abrirModal({
          titulo: `Doações para ${animal.nome}`,
          largo: true,
          conteudo: doacoesDoAnimal.length
            ? tabelaDoacoes(doacoesDoAnimal)
            : '<div class="empty-state"><p>Nenhuma doação registrada para este animal.</p></div>'
        });
      });
    });

    lista.querySelectorAll('[data-editar]').forEach((botao) => {
      botao.addEventListener('click', () => {
        const animal = animais.find((item) => mesmoId(item.id, botao.dataset.editar));
        if (animal) abrirEdicao(animal);
      });
    });

    lista.querySelectorAll('[data-inativar]').forEach((botao) => {
      botao.addEventListener('click', async () => {
        const animal = animais.find((item) => mesmoId(item.id, botao.dataset.inativar));
        if (!animal) return;
        const confirmou = await confirmar({
          titulo: 'Inativar animal',
          mensagem: animal.metaAtingida
            ? `Inativar ${animal.nome}? Ele deixará de aparecer para novas doações, mas o histórico permanece.`
            : `${animal.nome} ainda não atingiu a meta. Inativar mesmo assim? Ele deixará de aparecer para novas doações, mas o histórico permanece e você pode reativá-lo depois.`,
          textoConfirmar: 'Inativar',
          perigo: true
        });
        if (!confirmou) return;

        try {
          await api.inativarAnimal(animal.id);
          toast(`${animal.nome} foi inativado.`);
          await renderAdm(contexto.app);
        } catch (erro) {
          toast(erro.message, 'erro');
        }
      });
    });

    lista.querySelectorAll('[data-reativar]').forEach((botao) => {
      botao.addEventListener('click', async () => {
        const animal = animais.find((item) => mesmoId(item.id, botao.dataset.reativar));
        if (!animal) return;
        const confirmou = await confirmar({
          titulo: 'Reativar animal',
          mensagem: `Reativar ${animal.nome}? Ele voltará a aparecer para novas doações.`,
          textoConfirmar: 'Reativar'
        });
        if (!confirmou) return;

        try {
          await api.reativarAnimal(animal.id);
          toast(`${animal.nome} foi reativado.`);
          await renderAdm(contexto.app);
        } catch (erro) {
          toast(erro.message, 'erro');
        }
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

function renderNovoAnimal(container, contexto) {
  container.innerHTML = `
    <form class="card form" id="form-animal">
      <div class="form-grid">
        <label class="field"><span>Nome</span><input name="nome" required maxlength="60" placeholder="Ex.: Mel"></label>
        <label class="field"><span>Espécie</span><input name="especie" required maxlength="40" placeholder="Cachorro, Gato..."></label>
        <label class="field"><span>Idade</span><input name="idade" maxlength="30" placeholder="Ex.: 3 anos"></label>
        <label class="field"><span>Meta de arrecadação (R$)</span><input name="meta" type="number" min="1" step="0.01" required placeholder="1200"></label>
        <label class="field full"><span>Descrição</span><textarea name="descricao" required placeholder="História e situação do animal"></textarea></label>
        <label class="field full"><span>Necessidades (separadas por vírgula)</span><input name="necessidades" placeholder="Ração, consultas, castração"></label>
        ${campoItens()}
        <label class="filtro-check full"><input type="checkbox" name="urgente"> Caso urgente</label>
        <label class="field full"><span>Foto do animal (opcional)</span><input name="foto" type="file" accept="image/*"></label>
      </div>
      <div class="form-actions">
        <button class="btn btn-primary" type="submit">Cadastrar animal</button>
      </div>
    </form>`;

  ligarCampoItens(container);

  container.querySelector('#form-animal').addEventListener('submit', async (evento) => {
    evento.preventDefault();
    const dados = Object.fromEntries(new FormData(evento.target));

    try {
      await api.criarAnimal({
        nome: dados.nome.trim(),
        especie: dados.especie.trim(),
        idade: String(dados.idade || '').trim() || 'Não informada',
        descricao: dados.descricao.trim(),
        meta: Number(dados.meta),
        necessidades: String(dados.necessidades || '')
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean),
        urgente: dados.urgente === 'on',
        // TODO (back-end): salvar os itens do animal. O front envia { nome, status } para cada item.
        itens: lerItens(container),
        // TODO (grupo): enviar a foto (dados.foto) para o back-end.
        mensalidadeSugerida: 50
      });
      toast('Animal cadastrado com sucesso.');
      abaAtiva = 'animais';
      await renderAdm(contexto.app);
    } catch (erro) {
      toast(erro.message, 'erro');
    }
  });
}

function renderDoacoes(container, contexto) {
  const { doacoes, animais } = contexto;
  const ativos = animais.filter((animal) => animal.status === 'ATIVO').length;
  const mapaAnimais = new Map(animais.map((animal) => [String(animal.id), animal.nome]));
  const filtros = { periodo: 'todo', de: '', ate: '' };

  container.innerHTML = `
    <div class="filtros">
      <label class="field">
        <span>Período</span>
        <select id="filtro-periodo">
          <option value="todo">Todo o período</option>
          <option value="7">Últimos 7 dias</option>
          <option value="30">Últimos 30 dias</option>
          <option value="90">Últimos 90 dias</option>
        </select>
      </label>
      <label class="field"><span>De</span><input id="filtro-de" type="date"></label>
      <label class="field"><span>Até</span><input id="filtro-ate" type="date"></label>
      <button id="filtro-limpar-doacoes" class="btn btn-ghost btn-sm" type="button">Limpar filtros</button>
    </div>
    <p class="hint small">Se você preencher De ou Até, o período acima é ignorado.</p>

    <div class="stats">
      <div class="stat"><div class="stat-label">Total no período</div><div class="stat-value" id="stat-total"></div></div>
      <div class="stat"><div class="stat-label">Doações</div><div class="stat-value" id="stat-qtd"></div></div>
      <div class="stat"><div class="stat-label">Animais ativos</div><div class="stat-value">${ativos}</div></div>
    </div>
    <div id="lista-doacoes"></div>`;

  const lista = container.querySelector('#lista-doacoes');

  function desenhar() {
    let inicio = null;
    let fim = null;

    if (filtros.de || filtros.ate) {
      if (filtros.de) inicio = new Date(`${filtros.de}T00:00:00`);
      if (filtros.ate) fim = new Date(`${filtros.ate}T23:59:59`);
    } else if (filtros.periodo !== 'todo') {
      inicio = new Date(Date.now() - Number(filtros.periodo) * 86400000);
    }

    const visiveis = doacoes.filter((doacao) => {
      const data = dataLocal(doacao.data);
      if (inicio && data < inicio) return false;
      if (fim && data > fim) return false;
      return true;
    });

    const total = visiveis
      .filter((doacao) => doacao.status !== 'CANCELADA')
      .reduce((soma, doacao) => soma + Number(doacao.valor || 0), 0);

    container.querySelector('#stat-total').textContent = fmtMoeda(total);
    container.querySelector('#stat-qtd').textContent = visiveis.length;

    lista.innerHTML = visiveis.length
      ? tabelaDoacoes(visiveis, mapaAnimais)
      : '<div class="empty-state"><p>Nenhuma doação encontrada neste período.</p></div>';
  }

  container.querySelector('#filtro-periodo').addEventListener('change', (evento) => {
    filtros.periodo = evento.target.value;
    desenhar();
  });
  container.querySelector('#filtro-de').addEventListener('change', (evento) => {
    filtros.de = evento.target.value;
    desenhar();
  });
  container.querySelector('#filtro-ate').addEventListener('change', (evento) => {
    filtros.ate = evento.target.value;
    desenhar();
  });
  container.querySelector('#filtro-limpar-doacoes').addEventListener('click', () => {
    filtros.periodo = 'todo';
    filtros.de = '';
    filtros.ate = '';
    container.querySelector('#filtro-periodo').value = 'todo';
    container.querySelector('#filtro-de').value = '';
    container.querySelector('#filtro-ate').value = '';
    desenhar();
  });

  desenhar();
}

function tabelaDoacoes(doacoes, mapaAnimais = null) {
  return `
    <div class="card table-wrap">
      <table class="table">
        <thead>
          <tr>
            <th>Data</th>
            <th>Cód</th>
            ${mapaAnimais ? '<th>Animal</th>' : ''}
            <th>Doador</th>
            <th>Modalidade</th>
            <th>Forma de pagamento</th>
            <th>Valor</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          ${doacoes.map((doacao) => `
            <tr>
              <td>${fmtData(doacao.data)}</td>
              <td>${esc(doacao.id)}</td>
              ${mapaAnimais ? `<td>${esc(mapaAnimais.get(String(doacao.animalId)) || '—')}</td>` : ''}
              <td>${esc(doacao.doadorNome || 'Anônimo')}</td>
              <td>${modalidade(doacao)}</td>
              <td>Pix</td>
              <td class="valor">${fmtMoeda(doacao.valor)}</td>
              <td><span class="badge badge-ok">${doacao.status === 'DOADO' ? 'Doado' : esc(doacao.status)}</span></td>
            </tr>`).join('')}
        </tbody>
      </table>
    </div>`;
}

function renderPerfilOng(container, contexto) {
  const { ong } = contexto;
  const tipos = ['CPF/CNPJ', 'E-mail', 'Telefone', 'Chave aleatória'];

  container.innerHTML = `
    <form class="card form" id="form-ong">
      <div class="form-grid">
        <label class="field"><span>Nome (ONG, protetor ou pessoa)</span><input name="nome" required value="${esc(ong.nome)}"></label>
        <label class="field"><span>Telefone</span><input name="telefone" value="${esc(ong.telefone || '')}"></label>
        <label class="field full"><span>Descrição</span><textarea name="descricao">${esc(ong.descricao || '')}</textarea></label>
        <label class="field"><span>Chave PIX</span><input name="chavePix" required value="${esc(ong.chavePix || '')}"></label>
        <label class="field">
          <span>Tipo de chave PIX</span>
          <select name="tipoChavePix">
            ${tipos.map((tipo) => `<option ${ong.tipoChavePix === tipo ? 'selected' : ''}>${tipo}</option>`).join('')}
          </select>
        </label>
        <label class="field full"><span>Endereço</span><input name="endereco" value="${esc(ong.endereco || '')}"></label>
      </div>
      <div class="form-actions">
        <button class="btn btn-primary" type="submit">Salvar dados da ONG</button>
      </div>
    </form>`;

  container.querySelector('#form-ong').addEventListener('submit', async (evento) => {
    evento.preventDefault();
    const dados = Object.fromEntries(new FormData(evento.target));

    try {
      await api.atualizarOng(dados);
      toast('Dados da ONG atualizados.');
      await renderAdm(contexto.app);
    } catch (erro) {
      toast(erro.message, 'erro');
    }
  });
}