import { useCallback, useEffect, useMemo, useState } from 'react';
import { Navigate } from 'react-router-dom';
import * as api from '../lib/api.js';
import { getPerfil } from '../lib/state.js';
import AbaApadrinhamentos from '../components/AbaApadrinhamentos.jsx';
import AnimalCard from '../components/AnimalCard.jsx';
import DetalhesAnimal from '../components/DetalhesAnimal.jsx';
import DoacaoModal from '../components/DoacaoModal.jsx';
import Modal from '../components/Modal.jsx';
import { fmtData, fmtMoeda } from '../utils.js';
import { especiesAnunciadas, filtrarEOrdenar } from '../filtros.js';

const ROTULOS_ABA = {
  animais: 'Animais para ajudar',
  doacoes: 'Minhas doações',
  apadrinhamentos: 'Meus apadrinhamentos'
};

const SUBTITULOS = {
  animais: 'Escolha um animal e faça sua doação via PIX.',
  doacoes: 'Acompanhe aqui suas doações avulsas.',
  apadrinhamentos: 'Acompanhe os animais que você apadrinha.'
};

function ehAvulsa(doacao) {
  if (doacao.modalidade) return doacao.modalidade === 'AVULSA';
  // Dados antigos: deduz pelo perfil da doação.
  return doacao.perfil !== 'PADRINHO';
}

function rotuloForma(doacao) {
  return doacao.formaPagamento === 'CARTAO' ? 'Cartão de crédito' : 'Pix';
}

export default function Usuario() {
  const [aba, setAba] = useState('animais');
  const [dados, setDados] = useState(null);
  const [erro, setErro] = useState('');
  const [busca, setBusca] = useState('');
  const [ordem, setOrdem] = useState('padrao');
  const [urgentes, setUrgentes] = useState(false);
  const [especie, setEspecie] = useState('');
  const [ongSelecionada, setOngSelecionada] = useState('');
  const [buscandoOng, setBuscandoOng] = useState(false);
  const [detalhes, setDetalhes] = useState(null);
  const [doando, setDoando] = useState(null);

  const carregar = useCallback(async () => {
    const [ong, todos, doacoes] = await Promise.all([
      api.getOng(),
      api.listarAnimais(),
      api.listarDoacoes()
    ]);
    setDados({ ong, todos, doacoes });
  }, []);

  useEffect(() => {
    carregar().catch((e) => setErro(e.message));
  }, [carregar]);

  const ativos = useMemo(
    () => (dados ? dados.todos.filter((animal) => animal.status === 'ATIVO') : []),
    [dados]
  );

  const especies = useMemo(() => especiesAnunciadas(ativos), [ativos]);

  const ongsComAnuncios = useMemo(() => {
    const contagem = new Map();
    ativos.forEach((animal) => {
      if (!animal.ongNome) return;
      contagem.set(animal.ongNome, (contagem.get(animal.ongNome) || 0) + 1);
    });
    return [...contagem.entries()]
      .map(([nome, total]) => ({ nome, total }))
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  }, [ativos]);

  const visiveis = useMemo(
    () =>
      filtrarEOrdenar(ativos, { busca, ordem, urgentes, especie }).filter(
        (animal) => !ongSelecionada || animal.ongNome === ongSelecionada
      ),
    [ativos, busca, ordem, urgentes, especie, ongSelecionada]
  );

  if (getPerfil() !== 'USUARIO') return <Navigate to="/" replace />;

  if (erro) {
    return (
      <div className="empty-state">
        <h2>Não foi possível carregar</h2>
        <p className="muted">{erro}</p>
      </div>
    );
  }

  if (!dados) return <div className="loading">Carregando…</div>;

  const { ong, todos, doacoes } = dados;
  const mapaAnimais = new Map(todos.map((animal) => [String(animal.id), animal]));
  // TODO (grupo): filtrar pelas doações do doador logado (hoje não há login).
  const minhas = doacoes.filter((doacao) => doacao.status !== 'CANCELADA' && ehAvulsa(doacao));
  const totalDoado = minhas.reduce((soma, doacao) => soma + Number(doacao.valor || 0), 0);

  function limparFiltros() {
    setBusca('');
    setOrdem('padrao');
    setUrgentes(false);
    setEspecie('');
    setOngSelecionada('');
  }

  function escolherOng(nome) {
    setOngSelecionada(nome);
    setBuscandoOng(false);
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Doador</h1>
          <p className="muted">{SUBTITULOS[aba]}</p>
        </div>
      </div>

      <nav className="tabs">
        {Object.entries(ROTULOS_ABA).map(([chave, rotulo]) => (
          <button
            key={chave}
            className={`tab ${aba === chave ? 'active' : ''}`}
            type="button"
            onClick={() => setAba(chave)}
          >
            {rotulo}
          </button>
        ))}
      </nav>

      {aba === 'animais' && (
        <section>
          <div className="filtros">
            <label className="field">
              <span>Buscar por nome</span>
              <input
                type="search"
                placeholder="Nome do animal"
                value={busca}
                onChange={(evento) => setBusca(evento.target.value)}
              />
            </label>
            <label className="field">
              <span>Ordenar por</span>
              <select value={ordem} onChange={(evento) => setOrdem(evento.target.value)}>
                <option value="padrao">Padrão</option>
                <option value="nome">Nome (A–Z)</option>
                <option value="menor">Menos arrecadado primeiro</option>
                <option value="meta">Maior meta</option>
                <option value="urgentes">Casos urgentes</option>
                <option value="recentes">Anúncios mais recentes</option>
                <option value="antigos">Anúncios mais antigos</option>
              </select>
            </label>
            <label className="field">
              <span>Espécie</span>
              <select value={especie} onChange={(evento) => setEspecie(evento.target.value)}>
                <option value="">Todas</option>
                {especies.map((e) => <option key={e} value={e}>{e}</option>)}
              </select>
            </label>
            <label className="filtro-check">
              <input
                type="checkbox"
                checked={urgentes}
                onChange={(evento) => setUrgentes(evento.target.checked)}
              />
              Só casos urgentes
            </label>
            <button className="btn btn-ghost btn-sm" type="button" onClick={() => setBuscandoOng(true)}>
              Buscar por ONG/Tutor
            </button>
            <button className="btn btn-ghost btn-sm" type="button" onClick={limparFiltros}>
              Limpar filtros
            </button>
          </div>

          {ongSelecionada && (
            <p className="muted">
              Mostrando animais de <strong>{ongSelecionada}</strong>{' '}
              <button className="btn btn-ghost btn-sm" type="button" onClick={() => setOngSelecionada('')}>
                Remover filtro
              </button>
            </p>
          )}

          <p className="muted">
            {visiveis.length
              ? `${visiveis.length} ${visiveis.length === 1 ? 'animal precisa' : 'animais precisam'} de ajuda.`
              : 'Nenhum animal encontrado.'}
          </p>

          {visiveis.length > 0 ? (
            <div className="grid">
              {visiveis.map((animal) => (
                <AnimalCard key={animal.id} animal={animal}>
                  <button className="btn btn-ghost btn-sm" type="button" onClick={() => setDetalhes(animal)}>
                    Ver detalhes
                  </button>
                  <button className="btn btn-primary btn-sm" type="button" onClick={() => setDoando(animal)}>
                    Doar para {animal.nome}
                  </button>
                </AnimalCard>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <p>Nenhum animal encontrado com esses filtros.</p>
            </div>
          )}

          <p className="hint">
            A doação é registrada como “doada” por confiança — não há confirmação real de pagamento neste MVP.
          </p>
        </section>
      )}

      {aba === 'doacoes' && (
        <section>
          <div className="stats">
            <div className="stat">
              <div className="stat-label">Total doado (R$)</div>
              <div className="stat-value">{fmtMoeda(totalDoado)}</div>
            </div>