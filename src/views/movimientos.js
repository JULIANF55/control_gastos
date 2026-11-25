import { icon } from '../utils/icons.js';
import {
  formatCOP,
  getMonthShortLabel,
  getMonthLongLabel,
  shiftMonth,
  getDaysInMonth,
  getFirstWeekdayMonday,
  clampDayToMonth,
} from '../utils/format.js';
import { showToast } from '../components/toast.js';

const now = new Date();
const viewState = {
  year: now.getFullYear(),
  month: now.getMonth(),
  subTab: 'movimientos', // 'calendario' | 'movimientos' | 'presupuesto'
};

// Datos visuales de demostración para Etapa 1 (en Etapa 2 y 3 vienen 100% de SQLite)
const DEMO_BUDGET = [
  { name: 'Alquiler', icon: 'home', color: 'var(--cat-rent)', planned: 700000, spent: 700000, day: 5 },
  { name: 'Alimentación', icon: 'utensils', color: 'var(--cat-food)', planned: 550000, spent: 310000, day: 15 },
  { name: 'Transporte (moto)', icon: 'bike', color: 'var(--cat-transport)', planned: 260000, spent: 185000, day: null },
  { name: 'Servicios', icon: 'zap', color: 'var(--cat-services)', planned: 220000, spent: 0, day: 25 },
  { name: 'Suscripciones', icon: 'tv', color: 'var(--cat-subs)', planned: 120000, spent: 85000, day: 18 },
];

const DEMO_SALARY = 3000000;

function renderTopHeader(onOpenSettings) {
  const prev = shiftMonth(viewState.year, viewState.month, -1);
  const next = shiftMonth(viewState.year, viewState.month, 1);

  return `
    <div class="top-bar">
      <div class="top-bar__brand">
        <h1 class="top-bar__title">JFinanzas</h1>
        <span class="top-bar__subtitle">100% offline · Finanzas personales</span>
      </div>
      <button class="avatar-btn" data-action="open-settings" aria-label="Abrir Ajustes">
        <img src="./assets/wolf-avatar.png" alt="Logo JFinanzas" />
        <span class="avatar-btn__gear">${icon('settings', { size: 11, strokeWidth: 2.5 })}</span>
      </button>
    </div>

    <div class="month-switcher" role="group" aria-label="Selector de mes">
      <button class="month-btn month-btn--prev" data-action="month-prev">${getMonthShortLabel(prev.year, prev.month)}</button>
      <div class="month-btn month-btn--current">${getMonthShortLabel(viewState.year, viewState.month)}</div>
      <button class="month-btn month-btn--next" data-action="month-next">${getMonthShortLabel(next.year, next.month)}</button>
    </div>

    <div class="segmented" role="tablist">
      <button class="segmented__btn ${viewState.subTab === 'calendario' ? 'is-active' : ''}" data-subtab="calendario" role="tab">
        ${icon('calendar', { size: 15 })} Calendario
      </button>
      <button class="segmented__btn ${viewState.subTab === 'movimientos' ? 'is-active' : ''}" data-subtab="movimientos" role="tab">
        ${icon('list', { size: 15 })} Movimientos
      </button>
      <button class="segmented__btn ${viewState.subTab === 'presupuesto' ? 'is-active' : ''}" data-subtab="presupuesto" role="tab">
        ${icon('pie', { size: 15 })} Presupuesto
      </button>
    </div>
  `;
}

function renderMovimientosSubTab() {
  return `
    <div class="stage-pill">${icon('sparkles', { size: 13 })} Etapa 1 · Vista previa de diseño (datos reales en Etapas 2–3)</div>

    <div class="quick-actions">
      <button class="btn btn--expense" data-action="demo-expense">
        ${icon('minus', { size: 18 })} + Gasto
      </button>
      <button class="btn btn--income" data-action="demo-income">
        ${icon('plus', { size: 18 })} + Ingreso
      </button>
    </div>

    <div class="section-header">
      <h2 class="section-title">Pendientes y alertas</h2>
      <span class="section-meta">Planeado</span>
    </div>

    <div class="tx-list">
      <div class="tx-item tx-item--alert">
        <div class="tx-icon" style="background: var(--cat-services);">${icon('zap', { size: 20 })}</div>
        <div class="tx-body">
          <div class="tx-title">Servicios · Gas y energía</div>
          <div class="tx-sub tx-sub--danger">Vence hoy · Sin marcar</div>
        </div>
        <div class="tx-right">
          <span class="tx-amount tx-amount--danger">${formatCOP(-220000)}</span>
          <button class="btn btn--danger btn--sm" data-action="demo-paid">Marcar como pagado</button>
        </div>
      </div>

      <div class="tx-item tx-item--pending-income">
        <div class="tx-icon" style="background: var(--cat-income);">${icon('banknote', { size: 20 })}</div>
        <div class="tx-body">
          <div class="tx-title">Salario mensual</div>
          <div class="tx-sub">Pendiente · Día de pago</div>
        </div>
        <div class="tx-right">
          <span class="tx-amount tx-amount--income">${formatCOP(DEMO_SALARY, { signed: true })}</span>
          <button class="btn btn--income btn--sm" data-action="demo-salary">Marcar como recibido</button>
        </div>
      </div>
    </div>

    <div class="section-header">
      <h2 class="section-title">Registrados en ${getMonthShortLabel(viewState.year, viewState.month)}</h2>
      <span class="section-meta">3 mov.</span>
    </div>

    <div class="tx-list">
      <div class="tx-item">
        <div class="tx-icon" style="background: var(--cat-rent);">${icon('home', { size: 20 })}</div>
        <div class="tx-body">
          <div class="tx-title">Alquiler</div>
          <div class="tx-sub">Bancolombia · Pagado</div>
        </div>
        <div class="tx-right">
          <span class="tx-amount tx-amount--expense">${formatCOP(-700000)}</span>
        </div>
      </div>

      <div class="tx-item">
        <div class="tx-icon" style="background: var(--cat-subs);">${icon('tv', { size: 20 })}</div>
        <div class="tx-body">
          <div class="tx-title">Gemini Pro & Claro</div>
          <div class="tx-sub">Tarjeta Banco de Bogotá · Aumenta deuda</div>
        </div>
        <div class="tx-right">
          <span class="tx-amount tx-amount--expense">${formatCOP(-85000)}</span>
        </div>
      </div>

      <div class="tx-item">
        <div class="tx-icon" style="background: var(--cat-transport);">${icon('bike', { size: 20 })}</div>
        <div class="tx-body">
          <div class="tx-title">Gasolina moto</div>
          <div class="tx-sub">Efectivo · Semanal</div>
        </div>
        <div class="tx-right">
          <span class="tx-amount tx-amount--expense">${formatCOP(-45000)}</span>
        </div>
      </div>
    </div>
  `;
}

function renderCalendarioSubTab() {
  const daysCount = getDaysInMonth(viewState.year, viewState.month);
  const startOffset = getFirstWeekdayMonday(viewState.year, viewState.month);
  const today = new Date();
  const isCurrentMonth = today.getFullYear() === viewState.year && today.getMonth() === viewState.month;
  const todayDay = today.getDate();

  const salaryDay = clampDayToMonth(viewState.year, viewState.month, 30);
  const eventsByDay = {
    5: [{ icon: 'home', color: 'var(--cat-rent)', label: 'Alquiler', amount: -700000, overdue: false }],
    18: [{ icon: 'tv', color: 'var(--cat-subs)', label: 'Suscripciones', amount: -85000, overdue: false }],
    [clampDayToMonth(viewState.year, viewState.month, todayDay)]: [
      { icon: 'zap', color: 'var(--cat-services)', label: 'Servicios (vence hoy)', amount: -220000, overdue: true },
    ],
    [salaryDay]: [{ icon: 'banknote', color: 'var(--cat-income)', label: 'Salario (pendiente)', amount: DEMO_SALARY, overdue: false }],
  };

  let cells = '';
  for (let i = 0; i < startOffset; i++) {
    cells += `<div class="cal-day cal-day--empty"></div>`;
  }

  for (let d = 1; d <= daysCount; d++) {
    const items = eventsByDay[d] || [];
    const hasOverdue = items.some((it) => it.overdue);
    const isToday = isCurrentMonth && d === todayDay;

    const iconsHtml = items
      .map(
        (it) =>
          `<span class="cal-dot-icon ${it.overdue ? 'cal-dot-icon--danger' : ''}" style="background:${it.color};">${icon(it.icon, { size: 11, strokeWidth: 2.3 })}</span>`
      )
      .join('');

    cells += `
      <button class="cal-day ${isToday ? 'cal-day--today' : ''} ${hasOverdue ? 'cal-day--overdue' : ''}" data-cal-day="${d}">
        <span class="cal-day__num">${d}</span>
        <span class="cal-day__icons">${iconsHtml}</span>
      </button>
    `;
  }

  return `
    <div class="card">
      <div class="cal-weekdays">
        <span>L</span><span>M</span><span>M</span><span>J</span><span>V</span><span>S</span><span>D</span>
      </div>
      <div class="cal-grid">${cells}</div>
    </div>

    <div class="card card--subtle" style="font-size:0.82rem;color:var(--text-secondary);">
      <strong>Toca cualquier día</strong> para consultar lo planeado y agregar un gasto o ingreso en esa fecha (activo completo en Etapa 3). Los días en rojo indican pagos de hoy o vencidos sin marcar.
    </div>
  `;
}

function renderPresupuestoSubTab() {
  const totalPlanned = DEMO_BUDGET.reduce((acc, c) => acc + c.planned, 0);
  const totalSpent = DEMO_BUDGET.reduce((acc, c) => acc + c.spent, 0);
  const plannedSavings = Math.max(0, DEMO_SALARY - totalPlanned);
  const savingsPct = Math.round((plannedSavings / DEMO_SALARY) * 100);

  // Segmentos SVG del anillo (radio 80, circunferencia = 2 * pi * 80 ≈ 502.65)
  const radius = 80;
  const C = 2 * Math.PI * radius;
  const segments = [
    ...DEMO_BUDGET.map((c) => ({ ...c, value: c.planned })),
    { name: 'Ahorro', icon: 'sparkles', color: 'var(--cat-income)', value: plannedSavings },
  ];

  let offset = 0;
  const circlesHtml = segments
    .map((seg) => {
      const frac = seg.value / DEMO_SALARY;
      const segLen = Math.max(0, frac * C - 3);
      const circle = `<circle cx="102" cy="102" r="${radius}" fill="none" stroke="${seg.color}" stroke-width="18" stroke-dasharray="${segLen} ${C}" stroke-dashoffset="${-offset}" stroke-linecap="butt" />`;
      offset += frac * C;
      return circle;
    })
    .join('');

  // Íconos satelitales alrededor del anillo
  let midAngleAcc = -Math.PI / 2;
  const orbitHtml = segments
    .map((seg) => {
      const frac = seg.value / DEMO_SALARY;
      const midAngle = midAngleAcc + frac * Math.PI;
      midAngleAcc += frac * 2 * Math.PI;
      const orbitR = 112;
      const x = 122 + Math.cos(midAngle) * orbitR - 15;
      const y = 122 + Math.sin(midAngle) * orbitR - 15;
      return `<div class="orbit-icon" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;background:${seg.color};">${icon(seg.icon, { size: 14 })}</div>`;
    })
    .join('');

  const rowsHtml = DEMO_BUDGET.map((c) => {
    const pct = Math.min(100, Math.round((c.spent / c.planned) * 100));
    return `
      <div class="progress-row">
        <div class="progress-row__top">
          <span class="progress-row__name">
            <span class="cat-chip" style="background:${c.color};">${icon(c.icon, { size: 14 })}</span>
            ${c.name}
          </span>
          <span style="font-variant-numeric:tabular-nums;font-size:0.8rem;">
            <strong>${formatCOP(c.spent)}</strong> / ${formatCOP(c.planned)}
          </span>
        </div>
        <div class="progress-bar">
          <div class="progress-bar__fill" style="width:${pct}%;background:${c.color};"></div>
        </div>
      </div>
    `;
  }).join('');

  return `
    <div class="card">
      <div class="budget-ring-wrap">
        <svg class="budget-ring-svg" viewBox="0 0 204 204">
          <circle cx="102" cy="102" r="${radius}" fill="none" stroke="var(--ring-track)" stroke-width="18" />
          ${circlesHtml}
        </svg>
        ${orbitHtml}
        <div class="budget-ring-center">
          <span class="budget-ring-pct">${savingsPct}%</span>
          <span class="budget-ring-label">disponible ahorro</span>
          <span class="budget-ring-sub">${formatCOP(plannedSavings)}</span>
        </div>
      </div>

      <div class="kpi-pair">
        <div class="kpi-box">
          <div class="kpi-box__label">Planeado del mes</div>
          <div class="kpi-box__value">${formatCOP(totalPlanned)}</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-box__label">Gastado real</div>
          <div class="kpi-box__value" style="color:var(--accent-text);">${formatCOP(totalSpent)}</div>
        </div>
      </div>

      <div style="font-size:0.8rem;color:var(--text-secondary);text-align:center;">
        Proyección fin de mes: <strong>${formatCOP(DEMO_SALARY - totalPlanned)}</strong> libres (sin mezclar Julifor3D)
      </div>
    </div>

    <div class="card">
      <div class="section-header" style="margin-top:0;">
        <h2 class="section-title">Planeado vs Gastado</h2>
        <span class="section-meta">${getMonthLongLabel(viewState.year, viewState.month)}</span>
      </div>
      ${rowsHtml}
    </div>
  `;
}

export function renderMovimientosView(container, { openSettings, openDayPreview }) {
  const bodyHtml =
    viewState.subTab === 'calendario'
      ? renderCalendarioSubTab()
      : viewState.subTab === 'presupuesto'
        ? renderPresupuestoSubTab()
        : renderMovimientosSubTab();

  container.innerHTML = `<section class="screen">${renderTopHeader(openSettings)}${bodyHtml}</section>`;

  container.querySelector('[data-action="open-settings"]')?.addEventListener('click', openSettings);
  container.querySelector('[data-action="month-prev"]')?.addEventListener('click', () => {
    const prev = shiftMonth(viewState.year, viewState.month, -1);
    viewState.year = prev.year;
    viewState.month = prev.month;
    renderMovimientosView(container, { openSettings, openDayPreview });
  });
  container.querySelector('[data-action="month-next"]')?.addEventListener('click', () => {
    const next = shiftMonth(viewState.year, viewState.month, 1);
    viewState.year = next.year;
    viewState.month = next.month;
    renderMovimientosView(container, { openSettings, openDayPreview });
  });

  container.querySelectorAll('[data-subtab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      viewState.subTab = btn.dataset.subtab;
      renderMovimientosView(container, { openSettings, openDayPreview });
    });
  });

  container.querySelector('[data-action="demo-expense"]')?.addEventListener('click', () => {
    showToast('Registro de gastos reales disponible en la Etapa 3');
  });
  container.querySelector('[data-action="demo-income"]')?.addEventListener('click', () => {
    showToast('Registro de ingresos reales disponible en la Etapa 3');
  });
  container.querySelector('[data-action="demo-paid"]')?.addEventListener('click', () => {
    showToast('En Etapa 3 esto registrará el pago, descontará la cuenta y quitará el rojo');
  });
  container.querySelector('[data-action="demo-salary"]')?.addEventListener('click', () => {
    showToast('En Etapa 3 sumará el salario a tu cuenta elegida sin duplicar');
  });

  container.querySelectorAll('[data-cal-day]').forEach((dayBtn) => {
    dayBtn.addEventListener('click', () => {
      const day = Number(dayBtn.dataset.calDay);
      openDayPreview({ year: viewState.year, month: viewState.month, day });
    });
  });
}
