import { icon } from '../utils/icons.js';
import { formatCOP } from '../utils/format.js';
import { getCustomLogoUrl } from '../utils/logos.js';
import { getAccounts } from '../db/database.js';
import { showToast } from '../components/toast.js';

function getAccountMeta(acc) {
  if (acc.type === 'credit_card') {
    const cut = acc.cut_day || 15;
    const pay = acc.pay_day || 30;
    const limit = Number(acc.credit_limit) || 0;
    const debt = Math.max(0, -(Number(acc.balance) || 0));
    const avail = Math.max(0, limit - debt);
    return limit > 0
      ? `Disp: ${formatCOP(avail)} · Corte ${cut} · Pago ${pay}`
      : `Corte ${cut} · Pago ${pay} (resta)`;
  }
  if (acc.type === 'cdt') {
    if (!acc.cdt_opened && Number(acc.balance) === 0) {
      return 'Sin abrir aún · Transferencia';
    }
    const parts = [];
    if (acc.cdt_term_months) parts.push(`${acc.cdt_term_months}m`);
    if (acc.cdt_rate) parts.push(`${acc.cdt_rate}% E.A.`);
    if (acc.cdt_maturity_date) parts.push(`Vence ${acc.cdt_maturity_date}`);
    return parts.length > 0 ? parts.join(' · ') : 'CDT activo';
  }
  return 'Cuenta real';
}

export async function renderPatrimonioView(container, { openSettings }) {
  const accounts = await getAccounts();
  const totalNet = accounts.reduce((acc, a) => acc + (Number(a.balance) || 0), 0);

  const cardsHtml = accounts
    .map((acc) => {
      const customLogo = getCustomLogoUrl(acc.name);
      const logoBadge = customLogo
        ? `<img src="${customLogo}" alt="${acc.name}" style="width:24px;height:24px;border-radius:6px;object-fit:contain;background:#fff;padding:2px;" />`
        : `<span class="bank-card__tag">${acc.tag || acc.type}</span>`;

      const bg = acc.gradient || 'linear-gradient(135deg, #1E293B 0%, #334155 100%)';

      return `
        <button class="bank-card" style="background:${bg};text-align:left;" data-account="${acc.id}">
          <div class="bank-card__top">
            <div class="bank-card__name">${acc.name}</div>
            ${logoBadge}
          </div>
          <div>
            <div class="bank-card__balance">${formatCOP(acc.balance)}</div>
            <div class="bank-card__meta">${getAccountMeta(acc)}</div>
          </div>
        </button>
      `;
    })
    .join('');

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
        <strong>Reglas activas:</strong> Una compra con tarjeta se registra como gasto y aumenta la deuda. <strong>Solo</strong> pagar la tarjeta y abrir o aportar al CDT son transferencias.
      </div>
    </section>
  `;

  container.querySelector('[data-action="open-settings"]')?.addEventListener('click', openSettings);
  container.querySelector('[data-action="add-account"]')?.addEventListener('click', () => {
    showToast('Agregar y editar cuentas se activa en la Etapa 4');
  });
  container.querySelector('[data-action="transfer-preview"]')?.addEventListener('click', () => {
    showToast('Transferencias, pago de tarjeta y aportes al CDT disponibles en Etapa 4');
  });
  container.querySelectorAll('[data-account]').forEach((btn) => {
    btn.addEventListener('click', () => {
      showToast('Detalle y edición de cuenta disponible en Etapa 4');
    });
  });
}
