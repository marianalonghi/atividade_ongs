import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import * as api from '../lib/api.js';
import { PERFIS, getPerfil, setPerfil } from '../lib/state.js';
import { ESPECIES_PLURAL } from '../constantes.js';
import { especiesAnunciadas } from '../filtros.js';
import AnimalCard from '../components/AnimalCard.jsx';

const ICONES = {
  ADM: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16" />
      <path d="M16 9h2a2 2 0 0 1 2 2v10" />
      <path d="M2 21h20" />
      <path d="M8 7h4M8 11h4M8 15h4" />
    </svg>
  ),
  USUARIO: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M19.5 12.6 12 20l-7.5-7.4a5 5 0 0 1 7.1-7.1l.4.4.4-.4a5 5 0 0 1 7.1 7.1z" />
    </svg>
  )
};

function rolarPara(id) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
}

// Define o nome exibido nas categorias de espécies.
function nomeCategoria(especie) {
  if (especie === 'Todos') return 'Todos';

  // Mantém os plurais já definidos nas constantes.
  if (ESPECIES_PLURAL[especie]) {
    return ESPECIES_PLURAL[especie];
  }

  // Permite exibir novas espécies cadastradas pelas ONGs.
  const nome = especie.trim();
  const plural = /[aeiou]$/i.test(nome) ? `${nome}s` : nome;

  return plural.charAt(0).toUpperCase() + plural.slice(1);
}

export default function Home() {
  const navigate = useNavigate();
  const atual = getPerfil();
  const [animais, setAnimais] = useState([]);
  const [filtro, setFiltro] = useState('Todos');

  useEffect(() => {
    let ativo = true;

    api.listarAnimais({ status: 'ATIVO' })
      .then((lista) => {
        if (!ativo) return;

        const urgentesPrimeiro = [...lista].sort(
          (a, b) => Number(Boolean(b.urgente)) - Number(Boolean(a.urgente))
        );

        setAnimais(urgentesPrimeiro);
      })
      .catch(() => {});

    return () => { ativo = false; };
  }, []);

  function escolherPerfil(chave) {
    setPerfil(chave);
    navigate(`/${chave.toLowerCase()}`);
  }

  // Gera dinamicamente as categorias dos animais ativos.
  const especiesAtivas = especiesAnunciadas(animais);

  // Filtra os animais pela categoria selecionada.
  const visiveis = filtro === 'Todos'
    ? animais
    : animais.filter((a) => a.especie === filtro);

  return (
    <>
      <section className="hero">
        <div>
          <h1>Ajude animais que precisam de tratamento</h1>
          <p>Aqui, ONGs e tutores publicam pedidos de ajuda, dando voz a quem não pode pedir. Escolha uma história e transforme uma vida com a sua doação.</p>

          <div className="hero-acoes">
            <button
              className="btn btn-light"
              type="button"
              onClick={() => rolarPara('aguardando')}
            >
              Quero doar
            </button>

            <Link className="btn btn-outline-light" to="/login">
              Publicar pedido de ajuda
            </Link>
          </div>
        </div>
      </section>

      <section className="como" id="como-funciona">
        <h2>Como funciona</h2>

        <div className="como-grid">
          <article className="como-card">
            <h3>Para doadores</h3>
            <ul>
              <li>Explore os casos e veja o que cada animal precisa.</li>
              <li>Doe um valor financeiro ou itens (ração, remédios, etc).</li>
              <li>Acompanhe o status do tratamento e a meta.</li>
            </ul>
          </article>

          <article className="como-card">
            <h3>Para ONGs e tutores</h3>
            <ul>
              <li>Crie sua conta e cadastre o perfil do animal.</li>
              <li>Informe a situação, a meta e os itens necessários.</li>
              <li>Publique o pedido e receba apoio direto.</li>
            </ul>
          </article>
        </div>
      </section>

      {animais.length > 0 && (
        <section className="aguardando" id="aguardando">
          <h2>Aguardando sua ajuda</h2>

          <div className="filtro-especies">
            {['Todos', ...especiesAtivas].map((e) => (
              <button
                key={e}
                type="button"
                className={`chip ${filtro === e ? 'ativo' : ''}`}
                onClick={() => setFiltro(e)}
              >
                {nomeCategoria(e)}
              </button>
            ))}
          </div>

          <div className="grid">
            {visiveis.map((animal) => (
              <AnimalCard key={animal.id} animal={animal}>
                <Link className="btn btn-primary btn-sm" to="/login">
                  Quero ajudar
                </Link>
              </AnimalCard>
            ))}
          </div>
        </section>
      )}

      <section className="perfil-hero" id="escolher-perfil">
        <h1>Qual perfil você é?</h1>
        <p className="muted">Escolha um perfil para explorar as funcionalidades. Este protótipo não possui login nem cadastro.</p>
      </section>

      <div className="perfil-grid">
        {Object.entries(PERFIS)
          .filter(([chave]) => chave !== 'PADRINHO')
          .map(([chave, perfil]) => (
            <button
              key={chave}
              className="perfil-card"
              type="button"
              onClick={() => escolherPerfil(chave)}
            >
              <span className="perfil-icon">{ICONES[chave]}</span>
              <span className="perfil-nome">{perfil.label}</span>
              <span className="perfil-desc">{perfil.descricao}</span>

              <span className="perfil-cta">
                {atual === chave ? 'Continuar' : 'Entrar'} →
              </span>
            </button>
          ))}
      </div>

      <div className="perfil-foot">
        <p className="muted small">Prototype MVP: o perfil ativo fica salvo apenas neste navegador.</p>
      </div>
    </>
  );
}