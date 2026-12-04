import { CONFIG } from './config.js';
import * as mock from './mock.js';
import { mesmoId } from './ids.js';

const USAR_MOCK = CONFIG.USE_MOCK;

async function http(caminho, opcoes = {}) {
  const requisicao = { ...opcoes };

  if (opcoes.body !== undefined) {
    requisicao.headers = {
      'Content-Type': 'application/json',
      ...(opcoes.headers || {})
    };
  }

  const resposta = await fetch(`${CONFIG.BASE_URL}${caminho}`, requisicao);

  if (!resposta.ok) {
    let mensagem = `Erro ${resposta.status} ao chamar ${caminho}.`;
    try {
      const corpo = await resposta.json();
      mensagem = corpo.mensagem || corpo.message || corpo.detail || mensagem;
    } catch {
      /* resposta sem corpo JSON */
    }
    throw new Error(mensagem);
  }

  if (resposta.status === 204) return null;
  return resposta.json();
}

function enriquecerAnimal(animal, doacoes) {
  const arrecadado = doacoes
    .filter((d) => mesmoId(d.animalId, animal.id) && d.status !== 'CANCELADA')
    .reduce((soma, d) => soma + Number(d.valor || 0), 0);
  const meta = Number(animal.meta || 0);
  const percentual = meta > 0 ? Math.min(100, Math.round((arrecadado / meta) * 100)) : 0;

  return {
    ...animal,
    arrecadado,
    percentual,
    metaAtingida: meta > 0 && arrecadado >= meta
  };
}

export async function getOng() {
  return USAR_MOCK ? mock.obterOng() : http('/ong');
}

export async function atualizarOng(dados) {
  return USAR_MOCK
    ? mock.atualizarOng(dados)
    : http('/ong', { method: 'PUT', body: JSON.stringify(dados) });
}

export async function getUsuarios() {
  return USAR_MOCK ? mock.obterUsuarios() : http('/usuarios');
}

export async function listarAnimais(filtro = {}) {
  let animais;
  let doacoes;

  if (USAR_MOCK) {
    animais = await mock.obterAnimaisBrutos();
    doacoes = await mock.obterDoacoesBrutas();
  } else {
    animais = await http('/animais');
    doacoes = await http('/doacoes');
  }

  let lista = animais.map((animal) => enriquecerAnimal(animal, doacoes));
  if (filtro.status) lista = lista.filter((animal) => animal.status === filtro.status);
  return lista;
}

export async function obterAnimal(id) {
  const animais = await listarAnimais();
  return animais.find((animal) => mesmoId(animal.id, id)) || null;
}

export async function criarAnimal(dados) {
  const payload = { ...dados, status: 'ATIVO' };

  if (USAR_MOCK) {
    const animal = { id: `animal-${Date.now()}`, ...payload };
    return mock.inserirAnimal(animal);
  }

  return http('/animais', { method: 'POST', body: JSON.stringify(payload) });
}

export async function inativarAnimal(id) {
  const animal = await obterAnimal(id);
  if (!animal) throw new Error('Animal não encontrado.');
  
  return USAR_MOCK
    ? mock.alterarStatusAnimal(id, 'INATIVO')
    : http(`/animais/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status: 'INATIVO' }) });
}

export async function listarDoacoes(filtro = {}) {
  let doacoes = USAR_MOCK ? await mock.obterDoacoesBrutas() : await http('/doacoes');

  doacoes = [...doacoes].sort((a, b) => new Date(b.data) - new Date(a.data));
  if (filtro.animalId != null) {
    doacoes = doacoes.filter((d) => mesmoId(d.animalId, filtro.animalId));
  }
  if (filtro.padrinhoId != null) {
    doacoes = doacoes.filter((d) => mesmoId(d.padrinhoId, filtro.padrinhoId));
  }
  return doacoes;
}

export async function criarDoacao(dados) {
  const payload = { ...dados };

  if (USAR_MOCK) {
    const doacao = { id: `doacao-${Date.now()}`, data: new Date().toISOString(), ...payload };
    return mock.inserirDoacao(doacao);
  }

  return http('/doacoes', { method: 'POST', body: JSON.stringify(payload) });
}

export async function listarAfilhados(padrinhoId) {
  if (padrinhoId == null) return [];

  const animais = await listarAnimais();
  return animais.filter((animal) =>
    (animal.padrinhoIds || []).some((id) => mesmoId(id, padrinhoId))
  );
}

export async function apadrinharAnimal(animalId, padrinhoId) {
  if (USAR_MOCK) {
    throw new Error('O apadrinhamento está disponível apenas com a API real.');
  }

  return http(`/animais/${animalId}/padrinhos`, {
    method: 'POST',
    body: JSON.stringify({ usuarioId: padrinhoId })
  });
}

export async function desapadrinharAnimal(animalId, padrinhoId) {
  if (USAR_MOCK) {
    throw new Error('O apadrinhamento está disponível apenas com a API real.');
  }

  return http(`/animais/${animalId}/padrinhos/${padrinhoId}`, { method: 'DELETE' });
}

export async function atualizarAnimal(id, dados) {
  return USAR_MOCK
    ? mock.atualizarAnimal(id, dados)
    : http(`/animais/${id}`, { method: 'PUT', body: JSON.stringify(dados) });
}

export async function reativarAnimal(id) {
  return USAR_MOCK
    ? mock.alterarStatusAnimal(id, 'ATIVO')
    : http(`/animais/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status: 'ATIVO' }) });
}

export async function obterPadrinhoId() {
  const usuarios = await getUsuarios();
  // TODO (grupo): usar o doador logado quando houver login.
  return usuarios?.padrinhoAtual?.id ?? 'padrinho-1';
}

export async function listarAssinaturas(padrinhoId) {
  if (USAR_MOCK) return mock.obterAssinaturas(padrinhoId);

  // TODO (grupo): trocar por um endpoint que devolva valor mensal, próxima cobrança e situação reais.
  const afilhados = await listarAfilhados(padrinhoId);
  return afilhados.map((animal) => ({
    id: `ass-${animal.id}-${padrinhoId}`,
    animalId: animal.id,
    padrinhoId,
    valor: Number(animal.mensalidadeSugerida ?? 0),
    inicio: null,
    status: 'ATIVA',
    canceladoEm: null
  }));
}

export async function iniciarApadrinhamento({ animalId, padrinhoId, valor }) {
  if (USAR_MOCK) return mock.criarAssinatura({ animalId, padrinhoId, valor });
  return apadrinharAnimal(animalId, padrinhoId);
}

export async function cancelarApadrinhamento(assinatura) {
  if (USAR_MOCK) return mock.cancelarAssinatura(assinatura.id);
  return desapadrinharAnimal(assinatura.animalId, assinatura.padrinhoId);
}