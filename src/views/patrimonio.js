import { icon } from '../utils/icons.js';
import { formatCOP } from '../utils/format.js';
import { getCustomLogoUrl } from '../utils/logos.js';
import { showToast } from '../components/toast.js';

// Cuentas reales únicamente (sin cuenta virtual Julifor3D)
const DEMO_ACCOUNTS = [
  {
    id: 'nequi',
    name: 'Nequi',
    tag: 'Billetera',
    balance: 1450000,
    gradient: 'linear-gradient(135deg, #210049 0%, #DA0081 100%)',
    meta: 'Cuenta real',
  },
  {
    id: 'bancolombia',
    name: 'Bancolombia',
    tag: 'Ahorros',
    balance: 3820000,
    gradient: 'linear-gradient(135deg, #1E242B 0%, #3E4A59 55%, #FDDA24 160%)',
    meta: 'Cuenta real',
  },
  {
    id: 'efectivo',
    name: 'Efectivo',
    tag: 'Bolsillo',
    balance: 280000,
    gradient: 'linear-gradient(135deg, #1D5E3A 0%, #34A064 100%)',
    meta: 'Disponible',
  },
  {
    id: 'cdt-bancolombia',
    name: 'CDT Bancolombia',
    tag: 'Inversión',
    balance: 0,
    gradient: 'linear-gradient(135deg, #0D3B66 0%, #1E75A8 100%)',
    meta: 'Sin abrir aún · Transferencia',
  },
  {
    id: 'banco-de-bogota',
    name: 'Banco de Bogotá',
    tag: 'T. Crédito',
    balance: -640000,
    gradient: 'linear-gradient(135deg, #0A2563 0%, #1B4FD8 75%, #E11D48 150%)',
    meta: 'Corte 15 · Pago 30 (resta)',
  },
];

export function renderPatrimonioView(container, { openSettings }) {
  const totalNet = DEMO_ACCOUNTS.reduce((acc, a) => acc + a.balance, 0);

  const cardsHtml = DEMO_ACCOUNTS.map((acc) => {
    const customLogo = getCustomLogoUrl(acc.name);
    const logoBadge = customLogo
      ? `<img src="${customLogo}" alt="${acc.name}" style="width:24px;height:24px;border-radius:6px;object-fit:contain;background:#fff;padding:2px;" />`
      : `<span class="bank-card__tag">${acc.tag}</span>`;

    return `
      <button class="bank-card" style="background:${acc.gradient};text-align:left;" data-account="${acc.id}">
        <div class="bank-card__top">
          <div class="bank-card__name">${acc.name}</div>
          ${logoBadge}
        </div>
        <div>
          <div class="bank-card__balance">${formatCOP(acc.balance)}</div>
          <div class="bank-card__meta">${acc.meta}</div>
        </div>
      </button>
    `;
  }).join('');

  container.innerHTML = `
    <section class="screen">
      <div class="top-bar">
        <div class="top-bar__brand">
          <h1 class="top-bar__title">Patrimonio</h1>
          <span class="top-bar__subtitle">Solo cuentas reales · Tarjeta resta</span>
        </div>
        <button class="avatar-btn" data-action="open-settings" aria-label="Abrir Ajustes">
          <img src="./assets/wolf-avatar.png" alt="Logo JFinanzas" />
          <span class="avatar-btn__gear">${icon('settings', { size: 11, strokeWidth: 2.5 })}</span>
        </button>
      </div>

      <div class="stage-pill">${icon('sparkles', { size: 13 })} Etapa 1 · Saldos reales y transferencias en Etapas 2 y 4</div>

      <div class="hero-total">
        <div class="hero-total__label">Patrimonio total neto</div>
        <div class="hero-total__amount">${formatCOP(totalNet)}</div>
        <div class="hero-total__note">La deuda de la tarjeta de crédito se descuenta automáticamente</div>
      </div>

      <div class="accounts-grid">
        ${cardsHtml}
        <button class="bank-card bank-card--add" data-action="add-account">
          ${icon('plus', { size: 22 })}
          <span style="font-size:0.84rem;font-weight:700;">Agregar cuenta</span>
        </button>
      </div>

      <button class="btn btn--primary btn--block" data-action="transfer-preview">
        ${icon('movements', { size: 18 })} Transferencia entre cuentas / Pagar tarjeta / CDT
      </button>

      <div class="card card--subtle" style="margin-top:12px;font-size:0.8rem;color:var(--text-secondary);">
        <strong>Reglas activas:</strong> Pagar la tarjeta de crédito y abrir o aportar al CDT se registran como <strong>transferencia</strong>, nunca como gasto.
      </div>
    </section>
  `;

  container.querySelector('[data-action="open-settings"]')?.addEventListener('click', openSettings);
  container.querySelector('[data-action="add-account"]')?.addEventListener('click', () => {
    showToast('Creación y edición de cuentas se activa en la Etapa 4');
  });
  container.querySelector('[data-action="transfer-preview"]')?.addEventListener('click', () => {
    showToast('Transferencias, pago de tarjeta y aportes a CDT disponibles en Etapa 4');
  });
  container.querySelectorAll('[data-account]').forEach((btn) => {
    btn.addEventListener('click', () => {
      showToast('Detalle y edición de cuenta disponible en Etapa 4');
    });
  });
}
