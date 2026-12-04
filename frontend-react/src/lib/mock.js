import { CONFIG } from './config.js';

const MUTACOES_KEY = 'ong_mock_mutacoes_v1';
const cache = {};

async function carregarJson(nome) {
  if (!cache[nome]) {
    const resposta = await fetch(`${CONFIG.MOCK_DIR}/${nome}.json`, { cache: 'no-store' });
    if (!resposta.ok) {
      throw new Error(`Falha ao carregar ${nome}.json (${resposta.status}).`);
    }
    cache[nome] = await resposta.json();
  }
  return cache[nome];
}

function lerMutacoes() {
  const vazio = { animais: [], doacoes: [], statusAnimais: {}, edicoes: {}, assinaturas: {}, ong: null };
  try {
    const bruto = localStorage.getItem(MUTACOES_KEY);
    return bruto ? { ...vazio, ...JSON.parse(bruto) } : vazio;
  } catch {
    return vazio;
  }
}

function salvarMutacoes(mutacoes) {
  try {
    localStorage.setItem(MUTACOES_KEY, JSON.stringify(mutacoes));
  } catch {
    throw new Error('Não foi possível salvar (armazenamento cheio). Tente uma foto menor.');
  }
}

export function resetarMutacoes() {
  localStorage.removeItem(MUTACOES_KEY);
}

export async function obterOng() {
  const base = await carregarJson('ong');
  const mutacoes = lerMutacoes();
  return mutacoes.ong ? { ...base, ...mutacoes.ong } : { ...base };
}

export async function atualizarOng(dados) {
  const mutacoes = lerMutacoes();
  mutacoes.ong = { ...(mutacoes.ong || {}), ...dados };
  salvarMutacoes(mutacoes);
  return obterOng();
}

export async function obterUsuarios() {
  return carregarJson('usuarios');
}

export async function obterAnimaisBrutos() {
  const base = await carregarJson('animais');
  const mutacoes = lerMutacoes();
  return [...base, ...(mutacoes.animais || [])].map((animal) => {
    const editado = { ...animal, ...(mutacoes.edicoes?.[animal.id] || {}) };
    const statusForcado = mutacoes.statusAnimais?.[animal.id];
    return statusForcado ? { ...editado, status: statusForcado } : editado;
  });
}

export async function obterDoacoesBrutas() {
  const base = await carregarJson('doacoes');
  const mutacoes = lerMutacoes();
  return [...(mutacoes.doacoes || []), ...base].map((doacao) => ({ ...doacao }));
}

export async function inserirAnimal(animal) {
  const mutacoes = lerMutacoes();
  mutacoes.animais = [animal, ...(mutacoes.animais || [])];
  salvarMutacoes(mutacoes);
  return animal;
}

export async function atualizarAnimal(id, dados) {
  const mutacoes = lerMutacoes();
  mutacoes.edicoes = {
    ...(mutacoes.edicoes || {}),
    [id]: { ...(mutacoes.edicoes?.[id] || {}), ...dados }
  };
  salvarMutacoes(mutacoes);
}

export async function alterarStatusAnimal(id, status) {
  const mutacoes = lerMutacoes();
  mutacoes.statusAnimais = { ...(mutacoes.statusAnimais || {}), [id]: status };
  salvarMutacoes(mutacoes);
}

export async function inserirDoacao(doacao) {
  const mutacoes = lerMutacoes();
  mutacoes.doacoes = [doacao, ...(mutacoes.doacoes || [])];
  salvarMutacoes(mutacoes);
  return doacao;
}

// ===== Assinaturas (apadrinhamentos mensais) =====

export async function obterAssinaturas(padrinhoId) {
  const base = await carregarJson('animais');
  const mutacoes = lerMutacoes();

  const original = base.flatMap((animal) =>
    (animal.padrinhoIds || []).map((pid) => ({
      id: `ass-${animal.id}-${pid}`,
      animalId: animal.id,
      padrinhoId: pid,
      valor: Number(animal.mensalidadeSugerida ?? 50),
      inicio: '2026-09-10',
      status: 'ATIVA',
      canceladoEm: null
    }))
  );

  const alteracoes = mutacoes.assinaturas || {};
  const idsOriginais = new Set(original.map((item) => item.id));
  const todas = [
    ...original.map((item) => ({ ...item, ...(alteracoes[item.id] || {}) })),
    ...Object.values(alteracoes).filter((item) => !idsOriginais.has(item.id))
  ];

  return todas.filter((item) => String(item.padrinhoId) === String(padrinhoId));
}

export async function criarAssinatura({ animalId, padrinhoId, valor }) {
  const mutacoes = lerMutacoes();
  const id = `ass-${animalId}-${padrinhoId}`;
  mutacoes.assinaturas = {
    ...(mutacoes.assinaturas || {}),
    [id]: {
      id,
      animalId,
      padrinhoId,
      valor: Number(valor),
      inicio: new Date().toISOString().slice(0, 10),
      status: 'ATIVA',
      canceladoEm: null
    }
  };
  salvarMutacoes(mutacoes);
  return id;
}

export async function cancelarAssinatura(id) {
  const mutacoes = lerMutacoes();
  mutacoes.assinaturas = {
    ...(mutacoes.assinaturas || {}),
    [id]: {
      ...(mutacoes.assinaturas?.[id] || {}),
      id,
      status: 'CANCELADA',
      canceladoEm: new Date().toISOString().slice(0, 10)
    }
  };
  salvarMutacoes(mutacoes);
}