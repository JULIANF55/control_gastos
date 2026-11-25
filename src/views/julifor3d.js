import { icon } from '../utils/icons.js';
import { formatCOP } from '../utils/format.js';
import { showToast } from '../components/toast.js';

export function renderJulifor3DView(container, { openSettings }) {
  const sales = 680000;
  const expenses = 215000;
  const profit = sales - expenses;

  container.innerHTML = `
    <section class="screen">
      <div class="top-bar">
        <div class="top-bar__brand">
          <h1 class="top-bar__title">Julifor3D</h1>
          <span class="top-bar__subtitle">Negocio separado del presupuesto personal</span>
        </div>
        <button class="avatar-btn" data-action="open-settings" aria-label="Abrir Ajustes">
          <img src="./assets/wolf-avatar.png" alt="Logo JFinanzas" />
          <span class="avatar-btn__gear">${icon('settings', { size: 11, strokeWidth: 2.5 })}</span>
        </button>
      </div>

      <div class="j3d-banner">
        <img class="j3d-banner__logo" src="./assets/julifor3d-logo.jpg" alt="Logo completo JuliFor3D" />
        <div>
          <h2 class="j3d-banner__title">JuliFor3D</h2>
          <div class="j3d-banner__sub">Ideas · Diseño · Impresión 3D<br />Usa tus cuentas reales (Nequi, Bancolombia o Efectivo)</div>
        </div>
      </div>

      <div class="stage-pill">${icon('sparkles', { size: 13 })} Etapa 1 · Registro real de ventas e insumos en Etapa 5</div>

      <div class="kpi-triple">
        <div class="kpi-box">
          <div class="kpi-box__label">Ventas</div>
          <div class="kpi-box__value" style="color:var(--cat-income);font-size:0.92rem;">${formatCOP(sales)}</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-box__label">Gastos</div>
          <div class="kpi-box__value" style="color:var(--danger);font-size:0.92rem;">${formatCOP(expenses)}</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-box__label">Ganancia</div>
          <div class="kpi-box__value" style="color:var(--accent-text);font-size:0.92rem;">${formatCOP(profit)}</div>
        </div>
      </div>

      <div class="quick-actions">
        <button class="btn btn--income" data-action="j3d-sale">${icon('plus', { size: 18 })} Venta 3D</button>
        <button class="btn btn--expense" data-action="j3d-expense">${icon('minus', { size: 18 })} Filamento / Insumo</button>
      </div>

      <div class="section-header">
        <h2 class="section-title">Movimientos del negocio (ejemplo)</h2>
        <span class="section-meta">is_business</span>
      </div>

      <div class="tx-list">
        <div class="tx-item">
          <div class="tx-icon" style="background:var(--accent);">${icon('box', { size: 20 })}</div>
          <div class="tx-body">
            <div class="tx-title">Figura articulada multicolor</div>
            <div class="tx-sub">Entró a Nequi · No altera presupuesto personal</div>
          </div>
          <div class="tx-right">
            <span class="tx-amount tx-amount--income">${formatCOP(145000, { signed: true })}</span>
          </div>
        </div>

        <div class="tx-item">
          <div class="tx-icon" style="background:var(--cat-subs);">${icon('layers', { size: 20 })}</div>
          <div class="tx-body">
            <div class="tx-title">Filamento PLA+ 1 kg</div>
            <div class="tx-sub">Pagado desde Bancolombia · Insumo</div>
          </div>
          <div class="tx-right">
            <span class="tx-amount tx-amount--expense">${formatCOP(-95000)}</span>
          </div>
        </div>
      </div>
    </section>
  `;

  container.querySelector('[data-action="open-settings"]')?.addEventListener('click', openSettings);
  container.querySelector('[data-action="j3d-sale"]')?.addEventListener('click', () => {
    showToast('Registro de ventas Julifor3D en cuentas reales se activa en Etapa 5');
  });
  container.querySelector('[data-action="j3d-expense"]')?.addEventListener('click', () => {
    showToast('Registro de filamento e insumos se activa en Etapa 5');
  });
}
