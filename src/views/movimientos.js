import { icon } from '../utils/icons.js';
import {
  formatCOP,
  getMonthShortLabel,
  getMonthLongLabel,
  formatDayMonth,
  shiftMonth,
  getDaysInMonth,
  getFirstWeekdayMonday,
  clampDayToMonth,
} from '../utils/format.js';
import { getCategories, getPlannedItems, getTransactionsByMonth } from '../db/database.js';
import { showToast } from '../components/toast.js';

const now = new Date();
const viewState = {
  year: now.getFullYear(),
  month: now.getMonth(),
  subTab: 'movimientos', // 'calendario' | 'movimientos' | 'presupuesto'
};

function renderTopHeader() {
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

function buildMonthData(year, monthIndex, plannedItems, transactions, categories) {
  const catMap = new Map(categories.map((c) => [c.id, c]));
  const periodKey = `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
  const paidPlannedIds = new Set(
    transactions
      .filter((t) => t.planned_item_id && t.planned_period === periodKey)
      .map((t) => t.planned_item_id)
  );

  const today = new Date();
  const isCurrentMonth = today.getFullYear() === year && today.getMonth() === monthIndex;
  const isPastMonth = year < today.getFullYear() || (year === today.getFullYear() && monthIndex < today.getMonth());
  const todayDay = today.getDate();

  const datedItems = [];
  const undatedPlanned = [];

  // 1. Movimientos reales del mes (solo personales en esta vista; negocio va en Julifor3D)
  for (const tx of transactions) {
    if (tx.is_business) continue;
    const cat = catMap.get(tx.category_id) || { name: 'Movimiento', color: '#64748B', icon: 'wallet' };
    const day = Number(String(tx.date || '').split('-')[2]) || 1;
    datedItems.push({
      id: tx.id,
      kind: 'registered',
      type: tx.type,
      day,
      title: tx.note || cat.name,
      detail: tx.type === 'transfer' ? 'Transferencia' : 'Movimiento registrado',
      amount: tx.type === 'income' ? Math.abs(tx.amount) : -Math.abs(tx.amount),
      icon: cat.icon,
      color: cat.color,
      overdue: false,
    });
  }

  // 2. Ítems planeados pendientes (no alteran saldo hasta marcarse pagados/recibidos)
  for (const item of plannedItems) {
    if (paidPlannedIds.has(item.id)) continue;
    const cat = catMap.get(item.category_id) || { name: item.name, color: '#64748B', icon: 'wallet' };

    if (item.pay_day !== null && item.pay_day !== undefined && item.pay_day !== '') {
      const clampedDay = clampDayToMonth(year, monthIndex, Number(item.pay_day));
      const isExpense = item.type === 'expense';
      const isDueOrOverdue =
        isExpense && (isPastMonth || (isCurrentMonth && clampedDay <= todayDay));
      const isDueToday = isCurrentMonth && clampedDay === todayDay;

      datedItems.push({
        id: item.id,
        kind: item.type === 'income' ? 'pending_income' : 'pending_expense',
        type: item.type,
        day: clampedDay,
        title: item.name,
        detail:
          item.type === 'income'
            ? isDueToday
              ? 'Día de pago · Pendiente por recibir'
              : 'Planeado · Ingreso pendiente'
            : isDueToday
              ? 'Vence hoy · Sin marcar'
              : isDueOrOverdue
                ? 'Vencido · Sin marcar'
                : 'Pago planeado pendiente',
        amount: item.type === 'income' ? Math.abs(item.amount) : -Math.abs(item.amount),
        icon: cat.icon,
        color: cat.color,
        overdue: isDueOrOverdue,
      });
    } else {
      undatedPlanned.push({
        id: item.id,
        kind: item.type === 'income' ? 'pending_income' : 'pending_expense',
        type: item.type,
        day: null,
        title: item.name,
        detail:
          item.frequency === 'weekly' && item.weekly_base
            ? `Planeado (${formatCOP(item.weekly_base)}/sem × 4,33) · Sin fecha fija`
            : 'Planeado mensual · Sin fecha fija',
        amount: item.type === 'income' ? Math.abs(item.amount) : -Math.abs(item.amount),
        icon: cat.icon,
        color: cat.color,
        overdue: false,
      });
    }
  }

  return { datedItems, undatedPlanned, catMap };
}

function renderItemCard(item, monthIndex) {
  const dateSuffix = item.day ? ` · ${formatDayMonth(monthIndex, item.day)}` : '';
  const isAlert = item.kind === 'pending_expense' && item.overdue;
  const isPendingIncome = item.kind === 'pending_income';
  const itemClass = isAlert ? 'tx-item tx-item--alert' : isPendingIncome ? 'tx-item tx-item--pending-income' : 'tx-item';

  const amountClass =
    item.type === 'income'
      ? 'tx-amount tx-amount--income'
      : isAlert
        ? 'tx-amount tx-amount--danger'
        : 'tx-amount tx-amount--expense';

  let actionBtnHtml = '';
  if (item.kind === 'pending_expense') {
    actionBtnHtml = `<button class="btn ${isAlert ? 'btn--danger' : 'btn--soft'} btn--sm" data-action="mark-paid">Marcar como pagado</button>`;
  } else if (item.kind === 'pending_income') {
    actionBtnHtml = `<button class="btn btn--income btn--sm" data-action="mark-received">Marcar como recibido</button>`;
  }

  return `
    <div class="${itemClass}">
      <div class="tx-icon" style="background: ${item.color};">${icon(item.icon, { size: 20 })}</div>
      <div class="tx-body">
        <div class="tx-title">${item.title}${dateSuffix}</div>
        <div class="tx-sub ${isAlert ? 'tx-sub--danger' : ''}">${item.detail}</div>
      </div>
      <div class="tx-right">
        <span class="${amountClass}">${formatCOP(item.amount, { signed: item.type === 'income' })}</span>
        ${actionBtnHtml}
      </div>
    </div>
  `;
}

function renderGroupedByDay(items, year, monthIndex) {
  if (items.length === 0) {
    return `<div class="card card--subtle" style="text-align:center;color:var(--text-secondary);font-size:0.86rem;">No hay pagos con fecha fija ni movimientos registrados en este mes todavía.</div>`;
  }

  const today = new Date();
  const isCurrentMonth = today.getFullYear() === year && today.getMonth() === monthIndex;
  const todayDay = today.getDate();

  const sorted = [...items].sort((a, b) => a.day - b.day);
  const groups = new Map();
  for (const item of sorted) {
    if (!groups.has(item.day)) groups.set(item.day, []);
    groups.get(item.day).push(item);
  }

  return Array.from(groups.entries())
    .map(([day, dayItems]) => {
      const dateHeading = formatDayMonth(monthIndex, day);
      const isToday = isCurrentMonth && day === todayDay;
      const hasOverdue = dayItems.some((it) => it.overdue);
      const hasPending = dayItems.some((it) => it.kind !== 'registered');

      let badgeHtml = '';
      if (hasOverdue) {
        badgeHtml = `<span class="day-group__badge day-group__badge--danger">${isToday ? 'Vence hoy' : 'Vencido'}</span>`;
      } else if (isToday) {
        badgeHtml = `<span class="day-group__badge day-group__badge--accent">Hoy</span>`;
      } else if (hasPending) {
        badgeHtml = `<span class="day-group__badge">Pendiente</span>`;
      }

      return `
        <div class="day-group">
          <div class="day-group__header">
            <span>${dateHeading}</span>
            ${badgeHtml}
          </div>
          <div class="tx-list">
            ${dayItems.map((it) => renderItemCard(it, monthIndex)).join('')}
          </div>
        </div>
      `;
    })
    .join('');
}

function renderMovimientosSubTab(monthData) {
  const { datedItems, undatedPlanned } = monthData;
  const groupedHtml = renderGroupedByDay(datedItems, viewState.year, viewState.month);

  const undatedHtml =
    undatedPlanned.length > 0
      ? `
      <div class="section-header">
        <h2 class="section-title">Planeados sin fecha fija</h2>
        <span class="section-meta">${undatedPlanned.length} ítems</span>
      </div>
      <div class="tx-list">
        ${undatedPlanned.map((it) => renderItemCard(it, viewState.month)).join('')}
      </div>
    `
      : '';

  return `
    <div class="quick-actions">
      <button class="btn btn--expense" data-action="add-expense">
        ${icon('minus', { size: 18 })} + Gasto
      </button>
      <button class="btn btn--income" data-action="add-income">
        ${icon('plus', { size: 18 })} + Ingreso
      </button>
    </div>

    <div class="section-header">
      <h2 class="section-title">Movimientos y pendientes · ${getMonthShortLabel(viewState.year, viewState.month)}</h2>
      <span class="section-meta">${datedItems.length} con fecha</span>
    </div>

    ${groupedHtml}
    ${undatedHtml}
  `;
}

function renderCalendarioSubTab(monthData) {
  const daysCount = getDaysInMonth(viewState.year, viewState.month);
  const startOffset = getFirstWeekdayMonday(viewState.year, viewState.month);
  const today = new Date();
  const isCurrentMonth = today.getFullYear() === viewState.year && today.getMonth() === viewState.month;
  const todayDay = today.getDate();

  const eventsByDay = {};
  for (const item of monthData.datedItems) {
    if (!eventsByDay[item.day]) eventsByDay[item.day] = [];
    eventsByDay[item.day].push(item);
  }

  let cells = '';
  for (let i = 0; i < startOffset; i++) {
    cells += `<div class="cal-day cal-day--empty"></div>`;
  }

  for (let d = 1; d <= daysCount; d++) {
    const items = eventsByDay[d] || [];
    const hasOverdue = items.some((it) => it.overdue);
    const isToday = isCurrentMonth && d === todayDay;

    const iconsHtml = items
      .slice(0, 4)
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
      <strong>Toca cualquier día</strong> para ver los ítems configurados en esa fecha. El registro rápido desde el calendario se habilita en la Etapa 3.
    </div>
  `;
}

function renderPresupuestoSubTab(plannedItems, transactions, categories) {
  const catMap = new Map(categories.map((c) => [c.id, c]));

  const plannedIncome = plannedItems
    .filter((p) => p.type === 'income')
    .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

  // Agrupar gastos planeados y reales por categoría (solo personal, sin is_business)
  const byCategory = new Map();
  for (const p of plannedItems) {
    if (p.type !== 'expense') continue;
    const cat = catMap.get(p.category_id) || { id: p.category_id, name: p.name, color: '#64748B', icon: 'wallet' };
    if (!byCategory.has(cat.id)) {
      byCategory.set(cat.id, { name: cat.name, color: cat.color, icon: cat.icon, planned: 0, spent: 0 });
    }
    byCategory.get(cat.id).planned += Number(p.amount) || 0;
  }

  for (const tx of transactions) {
    if (tx.is_business || tx.type !== 'expense') continue;
    const cat = catMap.get(tx.category_id) || { id: 'other_expense', name: 'Otros gastos', color: '#64748B', icon: 'wallet' };
    if (!byCategory.has(cat.id)) {
      byCategory.set(cat.id, { name: cat.name, color: cat.color, icon: cat.icon, planned: 0, spent: 0 });
    }
    byCategory.get(cat.id).spent += Math.abs(Number(tx.amount) || 0);
  }

  const budgetRows = Array.from(byCategory.values()).filter((r) => r.planned > 0 || r.spent > 0);
  const totalPlanned = budgetRows.reduce((s, r) => s + r.planned, 0);
  const totalSpent = budgetRows.reduce((s, r) => s + r.spent, 0);
  const plannedSavings = Math.max(0, plannedIncome - totalPlanned);
  const base = Math.max(1, plannedIncome || totalPlanned || 1);
  const savingsPct = plannedIncome > 0 ? Math.max(0, Math.round((plannedSavings / plannedIncome) * 100)) : 0;

  const radius = 80;
  const C = 2 * Math.PI * radius;
  const segments = [
    ...budgetRows.filter((r) => r.planned > 0).map((r) => ({ name: r.name, icon: r.icon, color: r.color, value: r.planned })),
    ...(plannedSavings > 0 ? [{ name: 'Ahorro', icon: 'sparkles', color: '#2E8B57', value: plannedSavings }] : []),
  ];

  let offset = 0;
  const circlesHtml = segments
    .map((seg) => {
      const frac = seg.value / base;
      const segLen = Math.max(0, frac * C - 3);
      const circle = `<circle cx="102" cy="102" r="${radius}" fill="none" stroke="${seg.color}" stroke-width="18" stroke-dasharray="${segLen} ${C}" stroke-dashoffset="${-offset}" stroke-linecap="butt" />`;
      offset += frac * C;
      return circle;
    })
    .join('');

  let midAngleAcc = -Math.PI / 2;
  const orbitHtml = segments
    .map((seg) => {
      const frac = seg.value / base;
      const midAngle = midAngleAcc + frac * Math.PI;
      midAngleAcc += frac * 2 * Math.PI;
      const orbitR = 112;
      const x = 122 + Math.cos(midAngle) * orbitR - 15;
      const y = 122 + Math.sin(midAngle) * orbitR - 15;
      return `<div class="orbit-icon" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;background:${seg.color};">${icon(seg.icon, { size: 14 })}</div>`;
    })
    .join('');

  const rowsHtml =
    budgetRows.length > 0
      ? budgetRows
          .map((c) => {
            const pct = c.planned > 0 ? Math.min(100, Math.round((c.spent / c.planned) * 100)) : 100;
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
          })
          .join('')
      : `<div style="font-size:0.84rem;color:var(--text-secondary);">Aún no tienes gastos planeados configurados.</div>`;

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
        Proyección fin de mes: <strong>${formatCOP(plannedIncome - Math.max(totalPlanned, totalSpent))}</strong> libres (sin mezclar Julifor3D)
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

export async function renderMovimientosView(container, { openSettings, openDayPreview }) {
  const [plannedItems, transactions, categories] = await Promise.all([
    getPlannedItems(),
    getTransactionsByMonth(viewState.year, viewState.month),
    getCategories(),
  ]);

  const monthData = buildMonthData(viewState.year, viewState.month, plannedItems, transactions, categories);

  const bodyHtml =
    viewState.subTab === 'calendario'
      ? renderCalendarioSubTab(monthData)
      : viewState.subTab === 'presupuesto'
        ? renderPresupuestoSubTab(plannedItems, transactions, categories)
        : renderMovimientosSubTab(monthData);

  container.innerHTML = `<section class="screen">${renderTopHeader()}${bodyHtml}</section>`;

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

  container.querySelector('[data-action="add-expense"]')?.addEventListener('click', () => {
    showToast('Registro de gastos reales se activa en la Etapa 3');
  });
  container.querySelector('[data-action="add-income"]')?.addEventListener('click', () => {
    showToast('Registro de ingresos reales se activa en la Etapa 3');
  });
  container.querySelectorAll('[data-action="mark-paid"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      showToast('Marcar como pagado y descontar de cuenta real se activa en la Etapa 3');
    });
  });
  container.querySelectorAll('[data-action="mark-received"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      showToast('Marcar salario como recibido en tu cuenta elegida se activa en la Etapa 3');
    });
  });

  container.querySelectorAll('[data-cal-day]').forEach((dayBtn) => {
    dayBtn.addEventListener('click', () => {
      const day = Number(dayBtn.dataset.calDay);
      const dayItems = monthData.datedItems.filter((it) => it.day === day);
      openDayPreview({ year: viewState.year, month: viewState.month, day, items: dayItems });
    });
  });
}
