import { useCallback, useEffect, useMemo, useState } from 'react';
import { Navigate } from 'react-router-dom';
import * as api from '../lib/api.js';
import { getPerfil } from '../lib/state.js';
import AbaApadrinhamentos from '../components/AbaApadrinhamentos.jsx';
import AnimalCard from '../components/AnimalCard.jsx';
import DetalhesAnimal from '../components/DetalhesAnimal.jsx';
import DoacaoModal from '../components/DoacaoModal.jsx';
import { fmtData, fmtMoeda } from '../utils.js';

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

function normalizar(texto) {
  return String(texto ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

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

  const visiveis = useMemo(() => {
    const termo = normalizar(busca);
    let lista = ativos.filter((animal) => {
      if (urgentes && !animal.urgente) return false;
      if (!termo) return true;
      return normalizar(`${animal.nome} ${animal.descricao} ${animal.ongNome || ''}`).includes(termo);
    });

    if (ordem === 'nome') {
      lista = [...lista].sort((a, b) => String(a.nome).localeCompare(String(b.nome), 'pt-BR'));
    } else if (ordem === 'menor') {
      lista = [...lista].sort((a, b) => (a.percentual ?? 0) - (b.percentual ?? 0));
    } else if (ordem === 'meta') {
      lista = [...lista].sort((a, b) => (b.meta ?? 0) - (a.meta ?? 0));
    }
    return lista;
  }, [ativos, busca, ordem, urgentes]);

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
              <span>Buscar</span>
              <input
                type="search"
                placeholder="Nome, descrição ou campanha"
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
            <button className="btn btn-ghost btn-sm" type="button" onClick={limparFiltros}>
              Limpar filtros
            </button>
          </div>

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
            <div className="stat">
              <div className="stat-label">Doações avulsas</div>
              <div className="stat-value">{minhas.length}</div>
            </div>
          </div>

          {minhas.length > 0 ? (
            <div className="card table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Data</th>
                    <th>Cód</th>
                    <th>Animal</th>
                    <th>Campanha</th>
                    <th>Forma de pagamento</th>
                    <th>Valor (R$)</th>
                  </tr>
                </thead>
                <tbody>
                  {minhas.map((doacao) => {
                    const animal = mapaAnimais.get(String(doacao.animalId));
                    return (
                      <tr key={doacao.id}>
                        <td>{fmtData(doacao.data)}</td>
                        <td>{doacao.id}</td>
                        <td>{animal?.nome || '—'}</td>
                        <td>{animal?.campanha || '—'}</td>
                        <td>{rotuloForma(doacao)}</td>
                        <td className="valor">{fmtMoeda(doacao.valor)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state">
              <p>Você ainda não fez nenhuma doação avulsa.</p>
            </div>
          )}

          <p className="hint small">
            Os apadrinhamentos (doações mensais) aparecem na aba Meus apadrinhamentos. Demonstração: sem login,
            aparecem todas as doações avulsas dos dados de exemplo.
          </p>
        </section>
      )}

      {aba === 'apadrinhamentos' && <AbaApadrinhamentos />}

      {detalhes && (
        <DetalhesAnimal
          animal={detalhes}
          ong={ong}
          onFechar={() => setDetalhes(null)}
          onDoar={() => {
            setDoando(detalhes);
            setDetalhes(null);
          }}
        />
      )}

      {doando && (
        <DoacaoModal
          animal={doando}
          ong={ong}
          onFechar={() => setDoando(null)}
          onConcluir={carregar}
        />
      )}
    </>
  );
}