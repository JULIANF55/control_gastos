import { icon } from '../utils/icons.js';
import { formatCOP, getMonthLongLabel } from '../utils/format.js';
import { getGoals } from '../db/database.js';
import { showToast } from '../components/toast.js';

const GOAL_IMAGE_MAP = {
  ahorro: './assets/goals/ahorro.jpg',
  moto: './assets/goals/moto.jpg',
  tech3d: './assets/goals/tech3d.jpg',
  viaje: './assets/goals/viaje.jpg',
};

function formatTargetDate(iso) {
  if (!iso) return 'Sin fecha límite';
  const [y, m] = String(iso).split('-').map(Number);
  if (!y || !m) return iso;
  return `Para llegar antes de ${getMonthLongLabel(y, m - 1).toLowerCase()}`;
}

export async function renderMetasView(container, { openSettings }) {
  const goals = await getGoals();

  const cardsHtml =
    goals.length > 0
      ? goals
          .map((g) => {
            const target = Number(g.target_amount) || 0;
            const saved = Number(g.saved_amount) || 0;
            const remaining = Math.max(0, target - saved);
            const pct = target > 0 ? Math.min(100, Math.round((saved / target) * 100)) : 0;
            const bgSrc = GOAL_IMAGE_MAP[g.image_key] || GOAL_IMAGE_MAP.ahorro;

            return `
              <article class="goal-card">
                <img class="goal-card__bg" src="${bgSrc}" alt="${g.name}" loading="lazy" />
                <div class="goal-card__scrim"></div>

                <div class="goal-card__top">
                  <div class="goal-card__name">${g.name}</div>
                  <div class="goal-card__target">${formatCOP(target)}</div>
                  <div class="goal-card__date">${formatTargetDate(g.target_date)}</div>
                </div>

                <div class="goal-card__bottom">
                  <div class="goal-card__pct">${pct}%</div>
                  <div class="goal-progress">
                    <div class="goal-progress__fill" style="width:${pct}%;"></div>
                  </div>
                  <div class="goal-stats">
                    <div class="goal-stat">
                      <div class="goal-stat__label">AHORRADO</div>
                      <div class="goal-stat__val">${formatCOP(saved)}</div>
                    </div>
                    <div class="goal-stat">
                      <div class="goal-stat__label">RESTANTE</div>
                      <div class="goal-stat__val">${formatCOP(remaining)}</div>
                    </div>
                  </div>
                </div>
              </article>
            `;
          })
          .join('')
      : `
        <div class="card card--subtle" style="text-align:center;padding:28px 18px;">
          <div style="font-size:1rem;font-weight:800;margin-bottom:6px;">Todavía no tienes metas</div>
          <div style="font-size:0.84rem;color:var(--text-secondary);">Omitiste la meta en la configuración inicial. En la Etapa 4 podrás agregar y gestionar múltiples metas aquí.</div>
        </div>
      `;

  container.innerHTML = `
    <section class="screen">
      <div class="top-bar">
        <div class="top-bar__brand">
          <h1 class="top-bar__title">Metas</h1>
          <span class="top-bar__subtitle">Fondos 100% locales · Guardadas en SQLite</span>
        </div>
        <button class="avatar-btn" data-action="open-settings" aria-label="Abrir Ajustes">
          <img src="./assets/wolf-avatar.png" alt="Logo JFinanzas" />
          <span class="avatar-btn__gear">${icon('settings', { size: 11, strokeWidth: 2.5 })}</span>
        </button>
      </div>

      <div class="goals-stack">${cardsHtml}</div>

      <button class="btn btn--primary btn--block" data-action="add-goal">
        ${icon('plus', { size: 18 })} Añadir una meta
      </button>
    </section>
  `;

  container.querySelector('[data-action="open-settings"]')?.addEventListener('click', openSettings);
  container.querySelector('[data-action="add-goal"]')?.addEventListener('click', () => {
    showToast('Agregar múltiples metas y registrar aportes se activa en la Etapa 4');
  });
}
