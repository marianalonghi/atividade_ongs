export function esc(valor) {
  return String(valor ?? '').replace(/[&<>"']/g, (caractere) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[caractere]));
}

export function iniciais(nome) {
  return String(nome || '?')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((parte) => parte[0])
    .join('')
    .toUpperCase();
}

export function fmtMoeda(valor) {
  return Number(valor || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function fmtData(valor) {
  if (!valor) return '—';
  const bruto = String(valor);
  const data = new Date(/^\d{4}-\d{2}-\d{2}$/.test(bruto) ? `${bruto}T12:00:00` : bruto);
  if (Number.isNaN(data.getTime())) return '—';
  return data.toLocaleDateString('pt-BR');
}

export function statusBadge(status) {
  return status === 'ATIVO'
    ? '<span class="badge badge-ok">Ativo</span>'
    : '<span class="badge badge-muted">Inativo</span>';
}

export function barraProgresso(animal) {
  const percentual = animal.percentual ?? 0;
  return `
    <div class="progress-block">
      <div class="progress-info">
        <strong>${fmtMoeda(animal.arrecadado)}</strong>
        <span class="muted">de ${fmtMoeda(animal.meta)}</span>
        <span class="pct">${percentual}%</span>
      </div>
      <div class="progress ${percentual >= 100 ? 'full' : ''}" role="progressbar"
           aria-valuenow="${percentual}" aria-valuemin="0" aria-valuemax="100">
        <span style="width:${percentual}%"></span>
      </div>
    </div>`;
}

export function slugNome(nome) {
  return String(nome || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export const ICONE_PATA = `
  <svg viewBox="0 0 64 64" aria-hidden="true">
    <g fill="currentColor">
      <ellipse cx="32" cy="42" rx="14" ry="11"/>
      <ellipse cx="14" cy="28" rx="6" ry="8"/>
      <ellipse cx="26" cy="16" rx="6" ry="8"/>
      <ellipse cx="38" cy="16" rx="6" ry="8"/>
      <ellipse cx="50" cy="28" rx="6" ry="8"/>
    </g>
  </svg>`;

const MAX_CHIPS = 4;

function chipsNecessidades(necessidades) {
  if (!Array.isArray(necessidades) || !necessidades.length) return '';
  const visiveis = necessidades.slice(0, MAX_CHIPS);
  const extras = necessidades.length - visiveis.length;
  return `
    <div class="animal-needs">
      <span class="animal-needs-label">Precisa de</span>
      <ul class="chips-lista">
        ${visiveis.map((item) => `<li class="chip-need">${esc(item)}</li>`).join('')}
        ${extras > 0 ? `<li class="chip-need chip-more">+${extras}</li>` : ''}
      </ul>
    </div>`;
}

export function animalCard(animal, { acoes = '' } = {}) {
  const slug = slugNome(animal.nome);
  const foto = animal.foto
    ? `<img src="${esc(animal.foto)}" alt="Foto de ${esc(animal.nome)}" loading="lazy">`
    : slug
      ? `<img src="img/animais/${slug}.jpg" data-slug="${slug}" data-tentativa="jpg" alt="Foto de ${esc(animal.nome)}" loading="lazy">`
      : ICONE_PATA;
  const urgente = animal.urgente ? '<span class="badge badge-urgente">Urgente</span>' : '';
  const responsavel = animal.ongNome ? `<p class="animal-meta">${esc(animal.ongNome)}</p>` : '';
  const publicado = animal.publicadoEm
    ? `<p class="animal-meta">Publicado em ${fmtData(animal.publicadoEm)}</p>`
    : '';

  return `
    <article class="card animal-card">
      <div class="animal-photo">
        ${foto}
        ${urgente}
      </div>
      <div class="animal-body">
        <div class="animal-head">
          <div class="animal-id">
            <h3>${esc(animal.nome)}</h3>
            <p class="muted">${esc(animal.especie)} · ${esc(animal.idade)}</p>
          </div>
          ${statusBadge(animal.status)}
        </div>
        ${responsavel}
        ${publicado}
        <p class="animal-desc">${esc(animal.descricao)}</p>
        ${chipsNecessidades(animal.necessidades)}
        ${barraProgresso(animal)}
        ${acoes ? `<div class="card-actions">${acoes}</div>` : ''}
      </div>
    </article>`;
}

// Foto não encontrada: tenta .png e, se também falhar, mostra a pata.
document.addEventListener('error', (evento) => {
  const img = evento.target;
  if (!(img instanceof HTMLImageElement) || !img.dataset.slug) return;

  if (img.dataset.tentativa === 'jpg') {
    img.dataset.tentativa = 'png';
    img.src = `img/animais/${img.dataset.slug}.png`;
  } else {
    img.outerHTML = ICONE_PATA;
  }
}, true);

export function abrirModal({ titulo, conteudo, largo = false, onMount }) {
  const root = document.getElementById('modal-root');
  root.innerHTML = `
    <div class="modal-overlay">
      <div class="modal ${largo ? 'modal-lg' : ''}" role="dialog" aria-modal="true" aria-labelledby="modal-titulo">
        <div class="modal-head">
          <h2 id="modal-titulo">${esc(titulo)}</h2>
          <button class="icon-btn" type="button" data-fechar aria-label="Fechar">&times;</button>
        </div>
        <div class="modal-body">${conteudo}</div>
      </div>
    </div>`;

  const overlay = root.querySelector('.modal-overlay');
  overlay.addEventListener('click', (evento) => {
    if (evento.target === overlay) fecharModal();
  });
  root.querySelector('[data-fechar]').addEventListener('click', fecharModal);
  document.body.classList.add('modal-aberto');

  if (typeof onMount === 'function') onMount(root.querySelector('.modal'));
}

export function fecharModal() {
  document.getElementById('modal-root').innerHTML = '';
  document.body.classList.remove('modal-aberto');
}

document.addEventListener('keydown', (evento) => {
  if (evento.key === 'Escape') fecharModal();
});

export function confirmar({ titulo = 'Confirmar', mensagem = '', textoConfirmar = 'Confirmar', perigo = false }) {
  return new Promise((resolver) => {
    abrirModal({
      titulo,
      conteudo: `
        <p>${esc(mensagem)}</p>
        <div class="modal-actions">
          <button class="btn btn-ghost" type="button" data-cancelar>Cancelar</button>
          <button class="btn ${perigo ? 'btn-danger' : 'btn-primary'}" type="button" data-ok>${esc(textoConfirmar)}</button>
        </div>`,
      onMount(modal) {
        modal.querySelector('[data-cancelar]').addEventListener('click', () => {
          fecharModal();
          resolver(false);
        });
        modal.querySelector('[data-ok]').addEventListener('click', () => {
          fecharModal();
          resolver(true);
        });
      }
    });
  });
}

export function toast(mensagem, tipo = 'ok') {
  const root = document.getElementById('toast-root');
  const elemento = document.createElement('div');
  elemento.className = `toast toast-${tipo}`;
  elemento.textContent = mensagem;
  root.appendChild(elemento);

  setTimeout(() => {
    elemento.classList.add('toast-out');
    setTimeout(() => elemento.remove(), 250);
  }, 3200);
}