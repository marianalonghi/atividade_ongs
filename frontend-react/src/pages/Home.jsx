import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import * as api from '../lib/api.js';
import { PERFIS, getPerfil, setPerfil } from '../lib/state.js';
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

export default function Home() {
  const navigate = useNavigate();
  const atual = getPerfil();
  const [destaques, setDestaques] = useState([]);

  useEffect(() => {
    let ativo = true;
    api.listarAnimais({ status: 'ATIVO' })
      .then((lista) => { if (ativo) setDestaques(lista.slice(0, 3)); })
      .catch(() => {});
    return () => { ativo = false; };
  }, []);

  function escolherPerfil(chave) {
    setPerfil(chave);
    navigate(`/${chave.toLowerCase()}`);
  }

  return (
    <>
      <section className="hero">
        <div>
          <h1>Pedidos e doações em um só lugar</h1>
          <p>Reunimos em um único site os pedidos de ajuda financeira para o tratamento de animais.</p>
          <div className="hero-acoes">
            <button className="btn btn-light" type="button" onClick={() => rolarPara('sobre')}>Sobre</button>
            <Link className="btn btn-outline-light" to="/login">Login / Criar conta</Link>
          </div>
        </div>
      </section>

      <section className="galeria">
        <img src="/img/hero-cachorro.jpg" alt="Filhote de cachorro branco deitado na grama" />
        <img src="/img/hero-gato.jpg" alt="Gatinho laranja sentado" />
        <img src="/img/hero-coelho.jpg" alt="Coelho cinza" />
      </section>

      <section className="sobre" id="sobre">
        <img className="sobre-foto" src="/img/sobre.jpg" alt="Cachorro e gato dormindo juntos" />
        <div>
          <h2>Sobre</h2>
          <p>A Central Pets tem o propósito de reunir em um único site pedidos de ajuda financeira para tratar animais. Por meio de um cadastro e fornecimento de informações, diversos agentes do bem como ONGs, abrigos, protetores independentes e tutores de animais podem fazer seus pedidos para captar recursos e proporcionar o tratamento que seus animaizinhos precisam.</p>
          <p>Pessoas interessadas em contribuir financeiramente têm a oportunidade de visualizar os pedidos concentrados no mesmo site, facilitando o processo de doação.</p>
        </div>
      </section>

      <section className="como" id="como-funciona">
        <h2>Como funciona</h2>
        <div className="como-grid">
          <article className="como-card">
            <h3>Doador</h3>
            <p>Acesse o site e visualize cards de alguns animais que precisam de ajuda.</p>
            <p>Para doar ou visualizar mais anúncios, clique no botão Login / Criar Conta, logo no início desta página. Selecione o perfil Doador e complete o cadastro.</p>
            <p>Ao abrir a página com os pedidos de ajuda, escolha o card correspondente ao animal que você deseja ajudar e clique sobre o botão Doar. Em seguida, siga os passos para pagamento.</p>
          </article>
          <article className="como-card">
            <h3>ONG/Protetor/Tutor</h3>
            <p>Para fazer um pedido de ajuda com o objetivo de tratar um animal, cadastre-se clicando em Criar Conta, no início desta página. Selecione o perfil ONG/Protetor/Tutor e digite os dados solicitados.</p>
            <p>Em seguida, preencha a aba referente às informações do animal que precisa de ajuda e pronto! É só publicar!</p>
          </article>
        </div>
      </section>

      {destaques.length > 0 && (
        <section className="aguardando" id="aguardando">
          <h2>Aguardando ajuda</h2>
          <div className="grid">
            {destaques.map((animal) => (
              <AnimalCard key={animal.id} animal={animal}>
                <Link className="btn btn-primary btn-sm" to="/login">Quero ajudar</Link>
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
              <span className="perfil-cta">{atual === chave ? 'Continuar' : 'Entrar'} →</span>
            </button>
          ))}
      </div>

      <div className="perfil-foot">
        <p className="muted small">Prototype MVP: o perfil ativo fica salvo apenas neste navegador.</p>
      </div>
    </>
  );
}