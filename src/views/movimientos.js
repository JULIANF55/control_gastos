import { icon } from '../utils/icons.js';
import {
  formatCOP,
  formatNumberDots,
  parseMoneyInput,
  getMonthShortLabel,
  getMonthLongLabel,
  formatDayMonth,
  formatISODate,
  getTodayISO,
  getWeekdayLabel,
  getWeekdayDatesInMonth,
  shiftMonth,
  getDaysInMonth,
  getFirstWeekdayMonday,
  clampDayToMonth,
} from '../utils/format.js';
import {
  getAccounts,
  getCategories,
  getPlannedItems,
  getTransactionsByMonth,
  addTransaction,
  updateTransaction,
  deleteTransaction,
} from '../db/database.js';
import { openCdtContributeModal, openCdtYieldModal } from './patrimonio.js';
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

function buildMonthData(year, monthIndex, plannedItems, transactions, categories, accounts) {
  const catMap = new Map(categories.map((c) => [c.id, c]));
  const accMap = new Map(accounts.map((a) => [a.id, a]));
  const monthPeriodKey = `${year}-${String(monthIndex + 1).padStart(2, '0')}`;

  // Conjunto de (planned_item_id + planned_period) ya marcados como pagados/recibidos
  const settledKeys = new Set(
    transactions
      .filter((t) => t.planned_item_id && t.planned_period)
      .map((t) => `${t.planned_item_id}::${t.planned_period}`)
  );

  const today = new Date();
  const isCurrentMonth = today.getFullYear() === year && today.getMonth() === monthIndex;
  const isPastMonth = year < today.getFullYear() || (year === today.getFullYear() && monthIndex < today.getMonth());
  const todayDay = today.getDate();

  const datedItems = [];
  const undatedPlanned = [];

  // 1. Movimientos reales del mes (solo personales; is_business se muestra en Julifor3D)
  for (const tx of transactions) {
    if (tx.is_business) continue;
    const cat = catMap.get(tx.category_id) || { name: 'Movimiento', color: '#64748B', icon: 'wallet' };
    const acc = accMap.get(tx.account_id);
    const toAcc = tx.to_account_id ? accMap.get(tx.to_account_id) : null;
    const day = Number(String(tx.date || '').split('-')[2]) || 1;

    let detail = acc ? acc.name : 'Cuenta';
    if (tx.type === 'transfer') {
      detail = `Transferencia: ${acc?.name || 'Origen'} → ${toAcc?.name || 'Destino'}`;
    } else if (tx.type === 'expense' && acc?.type === 'credit_card') {
      detail = `${acc.name} · Gasto con tarjeta (aumenta deuda)`;
    } else if (tx.type === 'income') {
      detail = `${acc?.name || 'Cuenta'} · Recibido`;
    } else {
      detail = `${acc?.name || 'Cuenta'} · Pagado`;
    }

    datedItems.push({
      id: tx.id,
      txRecord: tx,
      categoryId: tx.category_id,
      kind: 'registered',
      type: tx.type,
      day,
      isoDate: tx.date,
      title: tx.note || cat.name,
      detail,
      amount: tx.type === 'income' ? Math.abs(tx.amount) : tx.type === 'expense' ? -Math.abs(tx.amount) : Math.abs(tx.amount),
      icon: tx.type === 'transfer' ? 'movements' : cat.icon,
      color: tx.type === 'transfer' ? '#1864EB' : cat.color,
      overdue: false,
    });
  }

  // 2. Ítems planeados (mensuales y semanales que aparecen CADA semana del mes)
  for (const item of plannedItems) {
    const cat = catMap.get(item.category_id) || { name: item.name, color: '#64748B', icon: 'wallet' };

    if (item.frequency === 'weekly') {
      const weeklyAmount = Math.round(Number(item.weekly_base) || Number(item.amount) / 4.33);
      const weekday = Number(item.weekday) || 1;
      const daysOfMonth = getWeekdayDatesInMonth(year, monthIndex, weekday);

      for (const day of daysOfMonth) {
        const occIso = formatISODate(year, monthIndex, day);
        const key = `${item.id}::${occIso}`;
        if (settledKeys.has(key)) continue;

        const isDueToday = isCurrentMonth && day === todayDay;
        const isDueOrOverdue = item.type === 'expense' && (isPastMonth || (isCurrentMonth && day <= todayDay));

        datedItems.push({
          id: `${item.id}_${occIso}`,
          plannedItem: item,
          plannedPeriod: occIso,
          kind: item.type === 'income' ? 'pending_income' : 'pending_expense',
          type: item.type,
          day,
          isoDate: occIso,
          title: item.name,
          detail: isDueToday
            ? `Semanal (${getWeekdayLabel(weekday)}) · Vence hoy`
            : isDueOrOverdue
              ? `Semanal (${getWeekdayLabel(weekday)}) · Vencido sin marcar`
              : `Semanal (${getWeekdayLabel(weekday)}) · Pendiente`,
          amount: item.type === 'income' ? Math.abs(weeklyAmount) : -Math.abs(weeklyAmount),
          icon: cat.icon,
          color: cat.color,
          overdue: isDueOrOverdue,
        });
      }
      continue;
    }

    // Ítem mensual
    const key = `${item.id}::${monthPeriodKey}`;
    if (settledKeys.has(key)) continue;

    if (item.pay_day !== null && item.pay_day !== undefined && item.pay_day !== '') {
      const clampedDay = clampDayToMonth(year, monthIndex, Number(item.pay_day));
      const occIso = formatISODate(year, monthIndex, clampedDay);
      const isExpense = item.type === 'expense';
      const isDueToday = isCurrentMonth && clampedDay === todayDay;
      const isDueOrOverdue = isExpense && (isPastMonth || (isCurrentMonth && clampedDay <= todayDay));

      datedItems.push({
        id: `${item.id}_${monthPeriodKey}`,
        plannedItem: item,
        plannedPeriod: monthPeriodKey,
        kind: item.type === 'income' ? 'pending_income' : 'pending_expense',
        type: item.type,
        day: clampedDay,
        isoDate: occIso,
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
        id: `${item.id}_${monthPeriodKey}`,
        plannedItem: item,
        plannedPeriod: monthPeriodKey,
        kind: item.type === 'income' ? 'pending_income' : 'pending_expense',
        type: item.type,
        day: null,
        isoDate: isCurrentMonth ? getTodayISO() : formatISODate(year, monthIndex, 1),
        title: item.name,
        detail: 'Planeado mensual · Sin fecha fija',
        amount: item.type === 'income' ? Math.abs(item.amount) : -Math.abs(item.amount),
        icon: cat.icon,
        color: cat.color,
        overdue: false,
      });
    }
  }

  // 3. Recordatorios de vencimiento real de cada CDT (fecha exacta del calendario)
  for (const acc of accounts) {
    if (acc.type !== 'cdt' || !acc.cdt_maturity_date) continue;
    const [cy, cm, cd] = String(acc.cdt_maturity_date).split('-').map(Number);
    if (cy === year && cm - 1 === monthIndex && cd) {
      const isDueToday = isCurrentMonth && cd === todayDay;
      const isDueOrOverdue = isPastMonth || (isCurrentMonth && cd <= todayDay);
      datedItems.push({
        id: `cdt_mat_${acc.id}_${acc.cdt_maturity_date}`,
        cdtAccount: acc,
        kind: 'cdt_maturity',
        type: 'transfer',
        day: cd,
        isoDate: acc.cdt_maturity_date,
        title: `Vencimiento ${acc.name}`,
        detail: isDueToday
          ? 'Vence hoy · Renovar y registrar rendimientos'
          : isDueOrOverdue
            ? 'Vencido · Renovar CDT y registrar rendimientos'
            : 'Vencimiento real 30 días · Renovar CDT',
        amount: Math.max(0, Number(acc.balance) || 0),
        icon: 'landmark',
        color: acc.color || '#0D8088',
        overdue: isDueOrOverdue,
      });
    }
  }

  return { datedItems, undatedPlanned, catMap, accMap };
}

function renderItemCard(item, monthIndex) {
  const dateSuffix = item.day ? ` · ${formatDayMonth(monthIndex, item.day)}` : '';
  const isAlert = (item.kind === 'pending_expense' || item.kind === 'cdt_maturity') && item.overdue;
  const isPendingIncome = item.kind === 'pending_income';
  const itemClass = isAlert
    ? 'tx-item tx-item--alert'
    : isPendingIncome
      ? 'tx-item tx-item--pending-income'
      : 'tx-item';

  const amountClass =
    item.type === 'income'
      ? 'tx-amount tx-amount--income'
      : isAlert
        ? 'tx-amount tx-amount--danger'
        : 'tx-amount tx-amount--expense';

  let actionBtnHtml = '';
  if (item.kind === 'pending_expense') {
    actionBtnHtml = `<button class="btn ${isAlert ? 'btn--danger' : 'btn--soft'} btn--sm" data-settle-id="${item.id}">Marcar como pagado</button>`;
  } else if (item.kind === 'pending_income') {
    actionBtnHtml = `<button class="btn btn--income btn--sm" data-settle-id="${item.id}">Marcar como recibido</button>`;
  } else if (item.kind === 'cdt_maturity') {
    actionBtnHtml = `
      <div style="display:flex;gap:4px;">
        <button class="btn btn--primary btn--sm" data-cdt-quick-contrib="${item.cdtAccount.id}">Aporte</button>
        <button class="btn btn--income btn--sm" data-cdt-quick-yield="${item.cdtAccount.id}">Rend.</button>
      </div>
    `;
  }

  const editableAttr = item.kind === 'registered' && item.type !== 'transfer' ? `data-edit-tx="${item.id}" style="cursor:pointer;"` : '';

  const isTransportItem =
    item.categoryId === 'transport' || item.plannedItem?.category_id === 'transport';

  return `
    <div class="${itemClass}" ${editableAttr}>
      <div class="tx-icon" style="background: ${item.color};">${icon(item.icon, { size: 20 })}</div>
      <div class="tx-body">
        <div class="tx-title">${item.title}${dateSuffix}</div>
        <div class="tx-sub ${isAlert ? 'tx-sub--danger' : ''}">${item.detail}</div>
        ${isTransportItem ? `<button type="button" class="day-group__badge day-group__badge--accent" data-open-moto-shortcut style="margin-top:4px;">Abrir Mi moto →</button>` : ''}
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
    return `<div class="card card--subtle" style="text-align:center;color:var(--text-secondary);font-size:0.86rem;">No hay pagos programados ni movimientos registrados en este mes. Usa <strong>+ Gasto</strong> o <strong>+ Ingreso</strong> para registrar uno.</div>`;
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
      <strong>Toca cualquier día</strong> para ver sus pagos, marcarlos o agregar un gasto/ingreso en esa fecha. Los días en rojo tienen pagos de hoy o vencidos sin marcar.
    </div>
  `;
}

function renderPresupuestoSubTab(plannedItems, transactions, categories) {
  const catMap = new Map(categories.map((c) => [c.id, c]));

  const plannedIncome = plannedItems
    .filter((p) => p.type === 'income')
    .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

  // Los rendimientos CDT se llevan aparte del salario
  const realPersonalIncome = transactions
    .filter((t) => !t.is_business && t.type === 'income' && t.category_id !== 'cdt_yield')
    .reduce((sum, t) => sum + Math.abs(Number(t.amount) || 0), 0);

  const byCategory = new Map();
  for (const p of plannedItems) {
    if (p.type !== 'expense') continue;
    const cat = catMap.get(p.category_id) || { id: p.category_id, name: p.name, color: '#64748B', icon: 'wallet' };
    if (!byCategory.has(cat.id)) {
      byCategory.set(cat.id, { id: cat.id, name: cat.name, color: cat.color, icon: cat.icon, planned: 0, spent: 0 });
    }
    byCategory.get(cat.id).planned += Number(p.amount) || 0;
  }

  for (const tx of transactions) {
    if (tx.is_business || tx.type !== 'expense') continue;
    const cat = catMap.get(tx.category_id) || { id: 'other_expense', name: 'Otros gastos', color: '#64748B', icon: 'wallet' };
    if (!byCategory.has(cat.id)) {
      byCategory.set(cat.id, { id: cat.id, name: cat.name, color: cat.color, icon: cat.icon, planned: 0, spent: 0 });
    }
    byCategory.get(cat.id).spent += Math.abs(Number(tx.amount) || 0);
  }

  const budgetRows = Array.from(byCategory.values()).filter((r) => r.planned > 0 || r.spent > 0);
  const totalPlanned = budgetRows.reduce((s, r) => s + r.planned, 0);
  const totalSpent = budgetRows.reduce((s, r) => s + r.spent, 0);

  const effectiveIncome = Math.max(plannedIncome, realPersonalIncome);
  const projectedExpense = budgetRows.reduce((s, r) => s + Math.max(r.planned, r.spent), 0);
  const projectedFree = effectiveIncome - projectedExpense;
  const plannedSavings = Math.max(0, effectiveIncome - totalPlanned);
  const base = Math.max(1, effectiveIncome || totalPlanned || 1);
  const savingsPct = effectiveIncome > 0 ? Math.max(0, Math.round((Math.max(0, projectedFree) / effectiveIncome) * 100)) : 0;

  const radius = 80;
  const C = 2 * Math.PI * radius;
  const segments = [
    ...budgetRows
      .filter((r) => Math.max(r.planned, r.spent) > 0)
      .map((r) => ({ name: r.name, icon: r.icon, color: r.color, value: Math.max(r.planned, r.spent) })),
    ...(projectedFree > 0 ? [{ name: 'Ahorro', icon: 'sparkles', color: '#2E8B57', value: projectedFree }] : []),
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
            const overBudget = c.planned > 0 && c.spent > c.planned;
            return `
          <div class="progress-row">
            <div class="progress-row__top">
              <span class="progress-row__name">
                <span class="cat-chip" style="background:${c.color};">${icon(c.icon, { size: 14 })}</span>
                ${c.name}
                ${c.id === 'transport' ? `<button type="button" class="day-group__badge day-group__badge--accent" data-open-moto-shortcut style="margin-left:4px;">Mi moto →</button>` : ''}
              </span>
              <span style="font-variant-numeric:tabular-nums;font-size:0.8rem;color:${overBudget ? 'var(--danger)' : 'inherit'};">
                <strong>${formatCOP(c.spent)}</strong> / ${formatCOP(c.planned)}
              </span>
            </div>
            <div class="progress-bar">
              <div class="progress-bar__fill" style="width:${pct}%;background:${overBudget ? 'var(--danger)' : c.color};"></div>
            </div>
          </div>
        `;
          })
          .join('')
      : `<div style="font-size:0.84rem;color:var(--text-secondary);">Aún no tienes gastos planeados ni registrados en este mes.</div>`;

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
          <span class="budget-ring-label">proyección ahorro</span>
          <span class="budget-ring-sub" style="color:${projectedFree < 0 ? 'var(--danger)' : 'var(--cat-income)'};">${formatCOP(projectedFree)}</span>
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

      <div class="kpi-pair" style="margin-bottom:0;">
        <div class="kpi-box">
          <div class="kpi-box__label">Ingresos recibidos</div>
          <div class="kpi-box__value" style="color:var(--cat-income);">${formatCOP(realPersonalIncome)}</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-box__label">Ahorro planeado</div>
          <div class="kpi-box__value">${formatCOP(plannedSavings)}</div>
        </div>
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

/**
 * Abre modal para crear o editar un gasto/ingreso real, o para confirmar "Marcar como pagado / recibido".
 */
function openTxSheet(overlayRoot, {
  mode, // 'add' | 'edit' | 'settle'
  type, // 'expense' | 'income'
  initialDate,
  existingTx = null,
  pendingItem = null,
  categories,
  accounts,
  onSaved,
  setCloseHook,
}) {
  overlayRoot.classList.add('is-open');
  overlayRoot.setAttribute('aria-hidden', 'false');

  const close = () => {
    overlayRoot.classList.remove('is-open');
    overlayRoot.setAttribute('aria-hidden', 'true');
    overlayRoot.innerHTML = '';
    setCloseHook?.(null);
  };
  setCloseHook?.(close);

  const isExpense = type === 'expense';
  const filteredCats = categories.filter((c) => c.type === type && !c.id.startsWith('j3d_'));
  // Para ingresos solo cuentas reales líquidas (no tarjeta de crédito ni CDT);
  // para gastos todas las cuentas líquidas + Tarjeta de crédito (aumenta deuda)
  const validAccounts = accounts.filter((a) =>
    isExpense ? a.type !== 'cdt' : a.type !== 'credit_card' && a.type !== 'cdt'
  );

  let amountVal = existingTx
    ? Math.abs(existingTx.amount)
    : pendingItem
      ? Math.abs(pendingItem.amount)
      : 0;

  let selectedCatId =
    existingTx?.category_id ||
    pendingItem?.plannedItem?.category_id ||
    filteredCats[0]?.id ||
    (isExpense ? 'other_expense' : 'other_income');

  let selectedAccId =
    existingTx?.account_id ||
    (pendingItem?.plannedItem?.account_id && validAccounts.some((a) => a.id === pendingItem.plannedItem.account_id)
      ? pendingItem.plannedItem.account_id
      : validAccounts[0]?.id || '');

  let dateVal = existingTx?.date || pendingItem?.isoDate || initialDate || getTodayISO();
  let noteVal = existingTx?.note || pendingItem?.title || '';

  const titleText =
    mode === 'edit'
      ? isExpense
        ? 'Editar gasto'
        : 'Editar ingreso'
      : mode === 'settle'
        ? isExpense
          ? 'Marcar como pagado'
          : 'Marcar como recibido'
        : isExpense
          ? 'Nuevo gasto'
          : 'Nuevo ingreso';

  const catOptionsHtml = filteredCats
    .map((c) => `<option value="${c.id}" ${c.id === selectedCatId ? 'selected' : ''}>${c.name}</option>`)
    .join('');

  const accOptionsHtml = validAccounts
    .map((a) => {
      const extra = a.type === 'credit_card' ? ' (Tarjeta · aumenta deuda)' : ` (${formatCOP(a.balance)})`;
      return `<option value="${a.id}" ${a.id === selectedAccId ? 'selected' : ''}>${a.name}${extra}</option>`;
    })
    .join('');

  const selectedAccObj = validAccounts.find((a) => a.id === selectedAccId);

  overlayRoot.innerHTML = `
    <div class="sheet-backdrop" data-tx-backdrop>
      <div class="sheet">
        <div class="sheet-header">
          <h2 class="sheet-title">${titleText}</h2>
          <button class="icon-btn" data-tx-close aria-label="Cerrar">${icon('x', { size: 18 })}</button>
        </div>

        <div class="field">
          <label>Valor (COP$)</label>
          <input id="tx-amount" class="input" type="text" inputmode="numeric" placeholder="0" value="${amountVal > 0 ? formatNumberDots(amountVal) : ''}" />
        </div>

        <div class="field">
          <label>Categoría</label>
          <select id="tx-category" class="input">${catOptionsHtml}</select>
        </div>

        <div class="field">
          <label>${isExpense ? 'Cuenta con la que pagas' : 'Cuenta donde entra el dinero'}</label>
          <select id="tx-account" class="input">${accOptionsHtml}</select>
          <span id="tx-tc-hint" class="field-hint" style="display:${selectedAccObj?.type === 'credit_card' ? 'block' : 'none'};color:var(--danger);font-weight:700;">
            Compra con tarjeta de crédito: se registra como gasto del mes y aumenta tu deuda.
          </span>
        </div>

        <div class="field">
          <label>Fecha</label>
          <input id="tx-date" class="input" type="date" value="${dateVal}" />
        </div>

        <div class="field">
          <label>Descripción (opcional)</label>
          <input id="tx-note" class="input" type="text" placeholder="Ej: Almuerzo, gasolina, nómina..." value="${noteVal.replace(/"/g, '&quot;')}" />
        </div>

        <div class="quick-actions" style="margin-bottom:0;margin-top:12px;">
          ${
            mode === 'edit'
              ? `<button type="button" class="btn btn--danger-outline" id="tx-delete-btn">${icon('trash', { size: 16 })} Borrar</button>`
              : `<button type="button" class="btn btn--soft" data-tx-close>Cancelar</button>`
          }
          <button type="button" class="btn ${isExpense ? 'btn--primary' : 'btn--income'}" id="tx-save-btn">
            ${icon('check', { size: 17 })} ${mode === 'settle' ? 'Confirmar' : 'Guardar'}
          </button>
        </div>
      </div>
    </div>
  `;

  overlayRoot.querySelectorAll('[data-tx-close]').forEach((el) => el.addEventListener('click', close));
  overlayRoot.querySelector('[data-tx-backdrop]')?.addEventListener('click', (e) => {
    if (e.target === e.currentTarget) close();
  });

  const amtInput = overlayRoot.querySelector('#tx-amount');
  amtInput?.addEventListener('input', () => {
    amountVal = parseMoneyInput(amtInput.value);
    amtInput.value = amountVal > 0 ? formatNumberDots(amountVal) : '';
  });

  const accSelect = overlayRoot.querySelector('#tx-account');
  const tcHint = overlayRoot.querySelector('#tx-tc-hint');
  accSelect?.addEventListener('change', () => {
    selectedAccId = accSelect.value;
    const accObj = validAccounts.find((a) => a.id === selectedAccId);
    if (tcHint) tcHint.style.display = accObj?.type === 'credit_card' ? 'block' : 'none';
  });

  overlayRoot.querySelector('#tx-delete-btn')?.addEventListener('click', async () => {
    if (!existingTx) return;
    await deleteTransaction(existingTx.id);
    close();
    showToast('Movimiento eliminado y saldo actualizado');
    await onSaved();
  });

  overlayRoot.querySelector('#tx-save-btn')?.addEventListener('click', async () => {
    const cleanAmt = parseMoneyInput(amtInput?.value);
    if (cleanAmt <= 0) {
      showToast('Ingresa un valor mayor a COP$0');
      amtInput?.focus();
      return;
    }
    const catId = overlayRoot.querySelector('#tx-category')?.value || selectedCatId;
    const accId = overlayRoot.querySelector('#tx-account')?.value || selectedAccId;
    const finalDate = overlayRoot.querySelector('#tx-date')?.value || getTodayISO();
    const finalNote = (overlayRoot.querySelector('#tx-note')?.value || '').trim();

    if (!accId) {
      showToast('No hay cuentas disponibles para registrar este movimiento');
      return;
    }

    if (mode === 'edit' && existingTx) {
      await updateTransaction(existingTx.id, {
        type,
        amount: cleanAmt,
        category_id: catId,
        account_id: accId,
        date: finalDate,
        note: finalNote,
      });
      close();
      showToast('Movimiento actualizado');
      await onSaved();
      return;
    }

    const res = await addTransaction({
      type,
      amount: cleanAmt,
      category_id: catId,
      account_id: accId,
      planned_item_id: pendingItem?.plannedItem?.id || null,
      planned_period: pendingItem?.plannedPeriod || null,
      date: finalDate,
      note: finalNote || pendingItem?.title || '',
      is_business: 0,
    });

    close();
    if (res.duplicate) {
      showToast('Este pago ya estaba marcado en este período');
    } else if (mode === 'settle') {
      showToast(isExpense ? 'Marcado como pagado y saldo actualizado' : 'Salario marcado como recibido');
    } else {
      showToast(isExpense ? 'Gasto registrado' : 'Ingreso registrado');
    }
    await onSaved();
  });
}

export async function renderMovimientosView(container, { openSettings, openMoto, overlayRoot, setCloseOverlay }) {
  const [plannedItems, transactions, categories, accounts] = await Promise.all([
    getPlannedItems(),
    getTransactionsByMonth(viewState.year, viewState.month),
    getCategories(),
    getAccounts(),
  ]);

  const monthData = buildMonthData(viewState.year, viewState.month, plannedItems, transactions, categories, accounts);
  const allItemsById = new Map([
    ...monthData.datedItems.map((it) => [it.id, it]),
    ...monthData.undatedPlanned.map((it) => [it.id, it]),
  ]);

  const reload = () => renderMovimientosView(container, { openSettings, openMoto, overlayRoot, setCloseOverlay });

  const openDaySheet = (day) => {
    const dayIso = formatISODate(viewState.year, viewState.month, day);
    const dayItems = monthData.datedItems.filter((it) => it.day === day);

    overlayRoot.classList.add('is-open');
    overlayRoot.setAttribute('aria-hidden', 'false');

    const close = () => {
      overlayRoot.classList.remove('is-open');
      overlayRoot.setAttribute('aria-hidden', 'true');
      overlayRoot.innerHTML = '';
      setCloseOverlay?.(null);
    };
    setCloseOverlay?.(close);

    const listHtml =
      dayItems.length > 0
        ? `<div class="tx-list" style="margin-bottom:14px;">${dayItems.map((it) => renderItemCard(it, viewState.month)).join('')}</div>`
        : `<p style="font-size:0.86rem;color:var(--text-secondary);margin:0 0 14px;">No hay pagos ni movimientos registrados en esta fecha.</p>`;

    overlayRoot.innerHTML = `
      <div class="sheet-backdrop" data-day-backdrop>
        <div class="sheet">
          <div class="sheet-header">
            <h2 class="sheet-title">${day} de ${getMonthLongLabel(viewState.year, viewState.month).toLowerCase()}</h2>
            <button class="icon-btn" data-day-close aria-label="Cerrar">${icon('x', { size: 18 })}</button>
          </div>
          ${listHtml}
          <div class="quick-actions" style="margin-bottom:0;">
            <button class="btn btn--expense" data-day-add="expense">${icon('minus', { size: 16 })} + Gasto</button>
            <button class="btn btn--income" data-day-add="income">${icon('plus', { size: 16 })} + Ingreso</button>
          </div>
        </div>
      </div>
    `;

    overlayRoot.querySelector('[data-day-close]')?.addEventListener('click', close);
    overlayRoot.querySelector('[data-day-backdrop]')?.addEventListener('click', (e) => {
      if (e.target === e.currentTarget) close();
    });

    overlayRoot.querySelectorAll('[data-day-add]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const txType = btn.dataset.dayAdd;
        openTxSheet(overlayRoot, {
          mode: 'add',
          type: txType,
          initialDate: dayIso,
          categories,
          accounts,
          onSaved: reload,
          setCloseHook: setCloseOverlay,
        });
      });
    });

    overlayRoot.querySelectorAll('[data-settle-id]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const item = allItemsById.get(btn.dataset.settleId);
        if (!item) return;
        openTxSheet(overlayRoot, {
          mode: 'settle',
          type: item.type,
          pendingItem: item,
          categories,
          accounts,
          onSaved: reload,
          setCloseHook: setCloseOverlay,
        });
      });
    });

    overlayRoot.querySelectorAll('[data-edit-tx]').forEach((el) => {
      el.addEventListener('click', () => {
        const item = allItemsById.get(el.dataset.editTx);
        if (!item?.txRecord) return;
        openTxSheet(overlayRoot, {
          mode: 'edit',
          type: item.txRecord.type,
          existingTx: item.txRecord,
          categories,
          accounts,
          onSaved: reload,
          setCloseHook: setCloseOverlay,
        });
      });
    });

    overlayRoot.querySelectorAll('[data-cdt-quick-contrib]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const cdt = monthData.accMap.get(btn.dataset.cdtQuickContrib);
        if (cdt) openCdtContributeModal(overlayRoot, { cdtAccount: cdt, accounts, onSaved: reload, setCloseOverlay });
      });
    });

    overlayRoot.querySelectorAll('[data-cdt-quick-yield]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const cdt = monthData.accMap.get(btn.dataset.cdtQuickYield);
        if (cdt) openCdtYieldModal(overlayRoot, { cdtAccount: cdt, onSaved: reload, setCloseOverlay });
      });
    });
  };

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
    reload();
  });
  container.querySelector('[data-action="month-next"]')?.addEventListener('click', () => {
    const next = shiftMonth(viewState.year, viewState.month, 1);
    viewState.year = next.year;
    viewState.month = next.month;
    reload();
  });

  container.querySelectorAll('[data-subtab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      viewState.subTab = btn.dataset.subtab;
      reload();
    });
  });

  const defaultDateForMonth = () => {
    const today = new Date();
    if (today.getFullYear() === viewState.year && today.getMonth() === viewState.month) {
      return getTodayISO();
    }
    return formatISODate(viewState.year, viewState.month, 1);
  };

  container.querySelector('[data-action="add-expense"]')?.addEventListener('click', () => {
    openTxSheet(overlayRoot, {
      mode: 'add',
      type: 'expense',
      initialDate: defaultDateForMonth(),
      categories,
      accounts,
      onSaved: reload,
      setCloseHook: setCloseOverlay,
    });
  });

  container.querySelector('[data-action="add-income"]')?.addEventListener('click', () => {
    openTxSheet(overlayRoot, {
      mode: 'add',
      type: 'income',
      initialDate: defaultDateForMonth(),
      categories,
      accounts,
      onSaved: reload,
      setCloseHook: setCloseOverlay,
    });
  });

  container.querySelectorAll('[data-settle-id]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const item = allItemsById.get(btn.dataset.settleId);
      if (!item) return;
      openTxSheet(overlayRoot, {
        mode: 'settle',
        type: item.type,
        pendingItem: item,
        categories,
        accounts,
        onSaved: reload,
        setCloseHook: setCloseOverlay,
      });
    });
  });

  container.querySelectorAll('[data-edit-tx]').forEach((el) => {
    el.addEventListener('click', () => {
      const item = allItemsById.get(el.dataset.editTx);
      if (!item?.txRecord) return;
      openTxSheet(overlayRoot, {
        mode: 'edit',
        type: item.txRecord.type,
        existingTx: item.txRecord,
        categories,
        accounts,
        onSaved: reload,
        setCloseHook: setCloseOverlay,
      });
    });
  });

  container.querySelectorAll('[data-cdt-quick-contrib]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const cdt = monthData.accMap.get(btn.dataset.cdtQuickContrib);
      if (cdt) openCdtContributeModal(overlayRoot, { cdtAccount: cdt, accounts, onSaved: reload, setCloseOverlay });
    });
  });

  container.querySelectorAll('[data-cdt-quick-yield]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const cdt = monthData.accMap.get(btn.dataset.cdtQuickYield);
      if (cdt) openCdtYieldModal(overlayRoot, { cdtAccount: cdt, onSaved: reload, setCloseOverlay });
    });
  });

  container.querySelectorAll('[data-open-moto-shortcut]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      openMoto?.();
    });
  });

  container.querySelectorAll('[data-cal-day]').forEach((dayBtn) => {
    dayBtn.addEventListener('click', () => {
      openDaySheet(Number(dayBtn.dataset.calDay));
    });
  });
}
