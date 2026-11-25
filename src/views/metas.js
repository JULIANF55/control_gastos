import { icon } from '../utils/icons.js';
import { formatCOP } from '../utils/format.js';
import { showToast } from '../components/toast.js';

const DEMO_GOALS = [
  {
    name: 'Fondo de tranquilidad',
    target: 10000000,
    saved: 3600000,
    date: 'Para llegar antes de diciembre de 2027',
    image: './assets/goals/ahorro.jpg',
  },
  {
    name: 'Mejora para la moto',
    target: 4500000,
    saved: 1800000,
    date: 'Para llegar antes de agosto de 2027',
    image: './assets/goals/moto.jpg',
  },
  {
    name: 'Nueva impresora 3D',
    target: 3200000,
    saved: 1120000,
    date: 'Para llegar antes de junio de 2027',
    image: './assets/goals/tech3d.jpg',
  },
  {
    name: 'Viaje a la costa',
    target: 2800000,
    saved: 700000,
    date: 'Para llegar antes de enero de 2028',
    image: './assets/goals/viaje.jpg',
  },
];

export function renderMetasView(container, { openSettings }) {
  const cardsHtml = DEMO_GOALS.map((g) => {
    const remaining = Math.max(0, g.target - g.saved);
    const pct = Math.min(100, Math.round((g.saved / g.target) * 100));
    return `
      <article class="goal-card">
        <img class="goal-card__bg" src="${g.image}" alt="${g.name}" loading="lazy" />
        <div class="goal-card__scrim"></div>

        <div class="goal-card__top">
          <div class="goal-card__name">${g.name}</div>
          <div class="goal-card__target">${formatCOP(g.target)}</div>
          <div class="goal-card__date">${g.date}</div>
        </div>

        <div class="goal-card__bottom">
          <div class="goal-card__pct">${pct}%</div>
          <div class="goal-progress">
            <div class="goal-progress__fill" style="width:${pct}%;"></div>
          </div>
          <div class="goal-stats">
            <div class="goal-stat">
              <div class="goal-stat__label">AHORRADO</div>
              <div class="goal-stat__val">${formatCOP(g.saved)}</div>
            </div>
            <div class="goal-stat">
              <div class="goal-stat__label">RESTANTE</div>
              <div class="goal-stat__val">${formatCOP(remaining)}</div>
            </div>
          </div>
        </div>
      </article>
    `;
  }).join('');

  container.innerHTML = `
    <section class="screen">
      <div class="top-bar">
        <div class="top-bar__brand">
          <h1 class="top-bar__title">Metas</h1>
          <span class="top-bar__subtitle">Fondos 100% locales · Múltiples metas</span>
        </div>
        <button class="avatar-btn" data-action="open-settings" aria-label="Abrir Ajustes">
          <img src="./assets/wolf-avatar.png" alt="Logo JFinanzas" />
          <span class="avatar-btn__gear">${icon('settings', { size: 11, strokeWidth: 2.5 })}</span>
        </button>
      </div>

      <div class="stage-pill">${icon('sparkles', { size: 13 })} Etapa 1 · Creación y abonos de metas en Etapas 2 y 4</div>

      <div class="goals-stack">${cardsHtml}</div>

      <button class="btn btn--primary btn--block" data-action="add-goal">
        ${icon('plus', { size: 18 })} Añadir una meta
      </button>
    </section>
  `;

  container.querySelector('[data-action="open-settings"]')?.addEventListener('click', openSettings);
  container.querySelector('[data-action="add-goal"]')?.addEventListener('click', () => {
    showToast('La creación y gestión de metas se activa en la Etapa 4');
  });
}
