import * as api from '../api.js';
import { PERFIS, getPerfil, setPerfil } from '../state.js';
import { esc, animalCard } from '../components.js';

const ICONES = {
  ADM: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16"/><path d="M16 9h2a2 2 0 0 1 2 2v10"/><path d="M2 21h20"/><path d="M8 7h4M8 11h4M8 15h4"/></svg>`,
  USUARIO: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19.5 12.6 12 20l-7.5-7.4a5 5 0 0 1 7.1-7.1l.4.4.4-.4a5 5 0 0 1 7.1 7.1z"/></svg>`,
  PADRINHO: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9"/><path d="M16 3.1a4 4 0 0 1 0 7.8"/></svg>`
};

export async function renderPerfil(app) {
  const atual = getPerfil();

  let destaques = [];
  try {
    destaques = (await api.listarAnimais({ status: 'ATIVO' })).slice(0, 3);
  } catch {
    destaques = [];
  }

  app.innerHTML = `
    <section class="hero">
      <div>
        <h1>Pedidos e doações em um só lugar</h1>
        <p>Reunimos em um único site os pedidos de ajuda financeira para o tratamento de animais.</p>
        <div class="hero-acoes">
          <button class="btn btn-light" type="button" data-ir-sobre>Sobre</button>
                    <a class="btn btn-outline-light" href="#/login">Login / Criar conta</a>
        </div>
      </div>
    </section>

    <section class="galeria">
      <img src="img/hero-cachorro.jpg" alt="Filhote de cachorro branco deitado na grama">
      <img src="img/hero-gato.jpg" alt="Gatinho laranja sentado">
      <img src="img/hero-coelho.jpg" alt="Coelho cinza">
    </section>

    <section class="sobre" id="sobre">
      <img class="sobre-foto" src="img/sobre.jpg" alt="Cachorro e gato dormindo juntos">
      <div>
        <h2>Sobre</h2>
        <p>A Central Pets tem o propósito de reunir em um único site pedidos de ajuda financeira para tratar animais. Por meio de um cadastro e fornecimento de informações, diversos agentes do bem como ONGs, abrigos, protetores independentes e tutores de animais podem fazer seus pedidos para captar recursos e proporcionar o tratamento que seus animaizinhos precisam.</p>
        <p>Pessoas interessadas em contribuir financeiramente têm a oportunidade de visualizar os pedidos concentrados no mesmo site, facilitando o processo de doação.</p>
      </div>
    </section>

            <section class="como">
      <h2>Como funciona</h2>
      <div class="como-grid">
        <article class="como-card">
          <h3>Doador</h3>
          <p>Acesse o site e visualize cards de alguns animais que precisam de ajuda.</p>
          <p>Para doar ou visualizar mais anúncios, clique no botão Login / Criar Conta, logo no início desta página. Selecione o perfil Doador e complete o cadastro.</p>
          <p>Ao abrir a página com os pedidos de ajuda, escolha o card correspondente ao animal que você deseja ajudar e clique sobre o botão Doar. Em seguida, siga os passos para pagamento.</p>
        </article>
        <article class="como-card">
          <h3>ONG/Protetor/Tutor</h3>
          <p>Para fazer um pedido de ajuda com o objetivo de tratar um animal, cadastre-se clicando em Criar Conta, no início desta página. Selecione o perfil ONG/Protetor/Tutor e digite os dados solicitados.</p>
          <p>Em seguida, preencha a aba referente às informações do animal que precisa de ajuda e pronto! É só publicar!</p>
        </article>
      </div>
    </section>
    
    ${destaques.length ? `
    <section class="aguardando">
      <h2>Aguardando ajuda</h2>
      <div class="grid">
        ${destaques.map((animal) => animalCard(animal, {
          acoes: '<a class="btn btn-primary btn-sm" href="#/login">Quero ajudar</a>'
        })).join('')}
      </div>
    </section>` : ''}

    <section class="perfil-hero" id="escolher-perfil">
      <h1>Qual perfil você é?</h1>
      <p class="muted">Escolha um perfil para explorar as funcionalidades. Este protótipo não possui login nem cadastro.</p>
    </section>

    <div class="perfil-grid">
      ${Object.entries(PERFIS).filter(([chave]) => chave !== 'PADRINHO').map(([chave, perfil]) => `
        <button class="perfil-card" type="button" data-perfil="${chave}">
          <span class="perfil-icon">${ICONES[chave]}</span>
          <span class="perfil-nome">${esc(perfil.label)}</span>
          <span class="perfil-desc">${esc(perfil.descricao)}</span>
          <span class="perfil-cta">${atual === chave ? 'Continuar' : 'Entrar'} &rarr;</span>
        </button>`).join('')}
    </div>

    <div class="perfil-foot">
      <p class="muted small">Prototype MVP: o perfil ativo fica salvo apenas neste navegador.</p>
    </div>`;

  app.querySelectorAll('[data-perfil]').forEach((botao) => {
    botao.addEventListener('click', () => {
      setPerfil(botao.dataset.perfil);
      location.hash = `#/${botao.dataset.perfil.toLowerCase()}`;
    });
  });

   app.querySelectorAll('[data-ir-sobre]').forEach((botao) => {
    botao.addEventListener('click', () => {
      document.getElementById('sobre').scrollIntoView({ behavior: 'smooth' });
    });
  });
}