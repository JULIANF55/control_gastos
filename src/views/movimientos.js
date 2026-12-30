import { icon } from '../utils/icons.js';
import { IS_PUBLIC_WEB } from '../config/edition.js';
import {
  formatCOP,
  formatNumberDots,
  parseMoneyInput,
  getMonthShortLabel,
  getMonthLongLabel,
  formatDayMonth,
  formatFullDateISO,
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
  getSettledPlannedKeysForMonth,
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
  subTab: 'movimientos', // 'calendario' | 'movimientos' | 'proximos' | 'presupuesto'
};

function formatShortISO(iso) {
  if (!iso) return '';
  const [, m, d] = String(iso).split('-').map(Number);
  if (!m || !d) return iso;
  return formatDayMonth(m - 1, d);
}

function renderTopHeader(upcomingCount) {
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

    <div class="segmented segmented--four" role="tablist">
      <button class="segmented__btn ${viewState.subTab === 'calendario' ? 'is-active' : ''}" data-subtab="calendario" role="tab">
        ${icon('calendar', { size: 16 })}
        <span>Calendario</span>
      </button>
      <button class="segmented__btn ${viewState.subTab === 'movimientos' ? 'is-active' : ''}" data-subtab="movimientos" role="tab">
        ${icon('list', { size: 16 })}
        <span>Movimientos</span>
      </button>
      <button class="segmented__btn ${viewState.subTab === 'proximos' ? 'is-active' : ''}" data-subtab="proximos" role="tab">
        ${icon('clock', { size: 16 })}
        <span>Próximos</span>
        ${upcomingCount > 0 ? `<span class="seg-count-badge">${upcomingCount}</span>` : ''}
      </button>
      <button class="segmented__btn ${viewState.subTab === 'presupuesto' ? 'is-active' : ''}" data-subtab="presupuesto" role="tab">
        ${icon('pie', { size: 16 })}
        <span>Presupuesto</span>
      </button>
    </div>
  `;
}

function buildMonthData(year, monthIndex, plannedItems, transactions, settledKeys, categories, accounts) {
  const catMap = new Map(categories.map((c) => [c.id, c]));
  const accMap = new Map(accounts.map((a) => [a.id, a]));
  const monthPeriodKey = `${year}-${String(monthIndex + 1).padStart(2, '0')}`;

  const today = new Date();
  const isCurrentMonth = today.getFullYear() === year && today.getMonth() === monthIndex;
  const isPastMonth = year < today.getFullYear() || (year === today.getFullYear() && monthIndex < today.getMonth());
  const isFutureMonth = year > today.getFullYear() || (year === today.getFullYear() && monthIndex > today.getMonth());
  const todayDay = today.getDate();

  const registeredItems = [];
  const pendingDueOrOverdue = []; // Hoy o vencidos sin marcar
  const upcomingItems = []; // Futuros del mes (> hoy) o cualquier día en mes futuro
  const undatedPlanned = [];

  // 1. Movimientos reales del mes (solo personales; is_business se muestra en Julifor3D)
  for (const tx of transactions) {
    if (tx.is_business) continue;
    const cat = catMap.get(tx.category_id) || { name: 'Movimiento', color: '#64748B', icon: 'wallet' };
    const acc = accMap.get(tx.account_id);
    const toAcc = tx.to_account_id ? accMap.get(tx.to_account_id) : null;
    const day = Number(String(tx.date || '').split('-')[2]) || 1;
    const realDateShort = formatShortISO(tx.date);
    const schedShort = tx.scheduled_date ? formatShortISO(tx.scheduled_date) : null;

    let detail = acc ? acc.name : 'Cuenta';
    if (tx.type === 'transfer') {
      detail = `Transferencia: ${acc?.name || 'Origen'} → ${toAcc?.name || 'Destino'}`;
    } else if (tx.type === 'expense' && acc?.type === 'credit_card') {
      detail = `${acc.name} · Gasto con tarjeta (aumenta deuda)`;
    } else if (tx.type === 'income') {
      detail = `${acc?.name || 'Cuenta'} · Recibido el ${realDateShort}`;
    } else {
      detail = `${acc?.name || 'Cuenta'} · Pagado el ${realDateShort}`;
    }

    // Mostrar explícitamente para cuándo estaba programado si se marcó en una fecha distinta (o siempre que tenga scheduled_date)
    if (schedShort) {
      detail +=
        tx.scheduled_date !== tx.date
          ? ` · Programado: ${schedShort}`
          : ` · Programado para ese día`;
    }

    registeredItems.push({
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
      isFuture: false,
    });
  }

  // Helper para clasificar ítems pendientes entre vencidos/hoy vs próximos
  const pushPending = (entry) => {
    const isFutureDay = isFutureMonth || (isCurrentMonth && entry.day > todayDay);
    if (isFutureDay) {
      upcomingItems.push({ ...entry, isFuture: true, overdue: false });
    } else {
      pendingDueOrOverdue.push({ ...entry, isFuture: false });
    }
  };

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

        pushPending({
          id: `${item.id}_${occIso}`,
          plannedItem: item,
          plannedPeriod: occIso,
          categoryId: item.category_id,
          kind: item.type === 'income' ? 'pending_income' : 'pending_expense',
          type: item.type,
          day,
          isoDate: occIso,
          title: item.name,
          detail: isDueToday
            ? `Semanal (${getWeekdayLabel(weekday)}) · Programado hoy`
            : isDueOrOverdue
              ? `Semanal (${getWeekdayLabel(weekday)}) · Vencido sin marcar`
              : `Semanal (${getWeekdayLabel(weekday)}) · Programado`,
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

      pushPending({
        id: `${item.id}_${monthPeriodKey}`,
        plannedItem: item,
        plannedPeriod: monthPeriodKey,
        categoryId: item.category_id,
        kind: item.type === 'income' ? 'pending_income' : 'pending_expense',
        type: item.type,
        day: clampedDay,
        isoDate: occIso,
        title: item.name,
        detail:
          item.type === 'income'
            ? isDueToday
              ? 'Día de pago · Pendiente por recibir'
              : 'Ingreso programado pendiente'
            : isDueToday
              ? 'Vence hoy · Sin marcar'
              : isDueOrOverdue
                ? 'Vencido · Sin marcar'
                : 'Pago programado pendiente',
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
        categoryId: item.category_id,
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
      pushPending({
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

  const allCalendarItems = [...registeredItems, ...pendingDueOrOverdue, ...upcomingItems];
  const allPendingSettleable = [...pendingDueOrOverdue, ...upcomingItems, ...undatedPlanned].filter(
    (it) => it.kind === 'pending_expense' || it.kind === 'pending_income'
  );

  return {
    registeredItems,
    pendingDueOrOverdue,
    upcomingItems,
    undatedPlanned,
    allCalendarItems,
    allPendingSettleable,
    catMap,
    accMap,
    isCurrentMonth,
    todayDay,
  };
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

/**
 * Agrupa ítems por día en orden descendente (Hoy primero -> días anteriores)
 * o ascendente (para Próximos pagos: del más cercano al más lejano).
 */
function renderGroupedByDay(items, year, monthIndex, { direction = 'desc', emptyText = '' } = {}) {
  if (items.length === 0) {
    return `<div class="card card--subtle" style="text-align:center;color:var(--text-secondary);font-size:0.86rem;">${emptyText}</div>`;
  }

  const today = new Date();
  const isCurrentMonth = today.getFullYear() === year && today.getMonth() === monthIndex;
  const todayDay = today.getDate();

  const sorted = [...items].sort((a, b) => (direction === 'desc' ? b.day - a.day : a.day - b.day));
  const groups = new Map();
  for (const item of sorted) {
    if (!groups.has(item.day)) groups.set(item.day, []);
    groups.get(item.day).push(item);
  }

  const orderedEntries = Array.from(groups.entries());
  // En modo descendente dentro del mes actual, garantizar que HOY salga de primero incluso si hubo un registro con fecha posterior
  if (direction === 'desc' && isCurrentMonth) {
    orderedEntries.sort(([dayA], [dayB]) => {
      if (dayA === todayDay) return -1;
      if (dayB === todayDay) return 1;
      return dayB - dayA;
    });
  }

  return orderedEntries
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
        badgeHtml = `<span class="day-group__badge">Programado</span>`;
      }

      return `
        <div class="day-group">
          <div class="day-group__header">
            <span>${isToday ? `Hoy · ${dateHeading}` : dateHeading}</span>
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
  const { registeredItems, pendingDueOrOverdue, upcomingItems, isCurrentMonth, todayDay } = monthData;

  // En Movimientos: Hoy primero y bajando días anteriores (orden descendente).
  // Los pagos futuros viven en "Próximos" para mantener Hoy arriba limpio.
  const visibleNow = [...registeredItems, ...pendingDueOrOverdue];

  // Si hoy no tiene movimientos pero estamos en el mes actual, mostramos una tarjeta sutil "Hoy" primero para confirmar la posición
  const hasTodayItem = isCurrentMonth && visibleNow.some((it) => it.day === todayDay);
  const todayBannerHtml =
    isCurrentMonth && !hasTodayItem
      ? `
      <div class="day-group">
        <div class="day-group__header">
          <span>Hoy · ${formatDayMonth(viewState.month, todayDay)}</span>
          <span class="day-group__badge day-group__badge--accent">Hoy</span>
        </div>
        <div class="card card--subtle" style="margin-bottom:0;font-size:0.82rem;color:var(--text-secondary);text-align:center;">
          Sin movimientos ni pendientes para hoy.
        </div>
      </div>
    `
      : '';

  const groupedHtml = renderGroupedByDay(visibleNow, viewState.year, viewState.month, {
    direction: 'desc',
    emptyText:
      upcomingItems.length > 0
        ? `No hay movimientos anteriores todavía. Tienes <strong>${upcomingItems.length} próximos pagos</strong> en la pestaña <strong>Próximos</strong>.`
        : 'No hay movimientos registrados en este mes. Usa <strong>+ Gasto</strong> o <strong>+ Ingreso</strong>.',
  });

  const upcomingBannerHtml =
    upcomingItems.length > 0
      ? `
      <button type="button" class="card card--subtle" data-subtab="proximos" style="width:100%;display:flex;align-items:center;justify-content:space-between;gap:10px;text-align:left;margin-bottom:12px;">
        <span style="display:flex;align-items:center;gap:10px;">
          <span class="cat-chip" style="background:var(--accent);">${icon('clock', { size: 15 })}</span>
          <span>
            <strong style="font-size:0.88rem;display:block;color:var(--text-primary);">Próximos pagos (${upcomingItems.length})</strong>
            <span style="font-size:0.75rem;color:var(--text-secondary);">Ver pagos programados y marcarlos antes si ya pagaste</span>
          </span>
        </span>
        ${icon('chevron-right', { size: 18 })}
      </button>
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

    ${upcomingBannerHtml}

    <div class="section-header">
      <h2 class="section-title">Movimientos · Hoy y anteriores</h2>
      <span class="section-meta">${visibleNow.length} ítems</span>
    </div>

    ${todayBannerHtml}
    ${groupedHtml}
  `;
}

function renderProximosSubTab(monthData) {
  const { upcomingItems, pendingDueOrOverdue } = monthData;
  const overdueAlerts = pendingDueOrOverdue.filter((it) => it.overdue);

  const overdueHtml =
    overdueAlerts.length > 0
      ? `
      <div class="section-header" style="margin-top:0;">
        <h2 class="section-title" style="color:var(--danger);">Pendientes de hoy / vencidos</h2>
        <span class="section-meta">${overdueAlerts.length}</span>
      </div>
      ${renderGroupedByDay(overdueAlerts, viewState.year, viewState.month, { direction: 'asc' })}
    `
      : '';

  const upcomingHtml = renderGroupedByDay(upcomingItems, viewState.year, viewState.month, {
    direction: 'asc',
    emptyText: `No quedan próximos pagos programados en ${getMonthShortLabel(viewState.year, viewState.month)}.`,
  });

  return `
    ${overdueHtml}

    <div class="section-header">
      <h2 class="section-title">Próximos pagos · ${getMonthShortLabel(viewState.year, viewState.month)}</h2>
      <span class="section-meta">${upcomingItems.length}</span>
    </div>

    ${upcomingHtml}
  `;
}

function renderCalendarioSubTab(monthData) {
  const daysCount = getDaysInMonth(viewState.year, viewState.month);
  const startOffset = getFirstWeekdayMonday(viewState.year, viewState.month);
  const today = new Date();
  const isCurrentMonth = today.getFullYear() === viewState.year && today.getMonth() === viewState.month;
  const todayDay = today.getDate();

  const eventsByDay = {};
  for (const item of monthData.allCalendarItems) {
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
  `;
}

function renderPresupuestoSubTab(plannedItems, transactions, categories, accounts) {
  const catMap = new Map(categories.map((c) => [c.id, c]));
  const accMap = new Map(accounts.map((a) => [a.id, a]));

  // 1. Ingresos recibidos: salario marcado como recibido + otros ingresos personales reportados (sin rendimientos CDT ni negocio)
  const realPersonalIncome = transactions
    .filter((t) => !t.is_business && t.type === 'income' && t.category_id !== 'cdt_yield')
    .reduce((sum, t) => sum + Math.abs(Number(t.amount) || 0), 0);

  // 2. Gastos totales personales del mes
  const personalExpenseTxs = transactions.filter((t) => !t.is_business && t.type === 'expense');
  const totalSpent = personalExpenseTxs.reduce((sum, t) => sum + Math.abs(Number(t.amount) || 0), 0);

  // 3. Ahorro realizado: transferencias enviadas hacia cuentas CDT durante el mes
  const realSavings = transactions
    .filter((t) => !t.is_business && t.type === 'transfer' && accMap.get(t.to_account_id)?.type === 'cdt')
    .reduce((sum, t) => sum + Math.abs(Number(t.amount) || 0), 0);

  // 4. Saldo disponible: exactamente el mismo valor que Patrimonio total en Cuentas
  const availableBalance = accounts.reduce((sum, a) => sum + (Number(a.balance) || 0), 0);

  // Planeado vs Gastado: TODOS los gastos fijos individuales de "Salario y gastos planeados" SIN agrupar
  const plannedExpenseItems = plannedItems.filter((p) => p.type === 'expense');
  const spentByPlanId = new Map(plannedExpenseItems.map((p) => [p.id, 0]));
  const plansByCategory = new Map();
  for (const p of plannedExpenseItems) {
    if (!plansByCategory.has(p.category_id)) plansByCategory.set(p.category_id, []);
    plansByCategory.get(p.category_id).push(p);
  }

  let unallocatedSpent = 0;
  for (const tx of personalExpenseTxs) {
    const amt = Math.abs(Number(tx.amount) || 0);
    if (tx.planned_item_id && spentByPlanId.has(tx.planned_item_id)) {
      spentByPlanId.set(tx.planned_item_id, spentByPlanId.get(tx.planned_item_id) + amt);
      continue;
    }

    const catPlans = plansByCategory.get(tx.category_id) || [];
    if (catPlans.length === 1) {
      const targetPlan = catPlans[0];
      spentByPlanId.set(targetPlan.id, spentByPlanId.get(targetPlan.id) + amt);
      continue;
    }

    if (catPlans.length > 1) {
      const noteLower = String(tx.note || '').toLowerCase();
      const matchedByName = catPlans.find((p) => noteLower && noteLower.includes(String(p.name || '').toLowerCase()));
      const fallbackUndated = catPlans.find((p) => p.frequency === 'monthly' && !p.pay_day);
      const chosen = matchedByName || fallbackUndated;
      if (chosen) {
        spentByPlanId.set(chosen.id, spentByPlanId.get(chosen.id) + amt);
        continue;
      }
    }

    unallocatedSpent += amt;
  }

  const individualRows = plannedExpenseItems.map((p) => {
    const cat = catMap.get(p.category_id) || { color: '#64748B', icon: 'wallet' };
    let sortGroup = 0; // 0 = con fecha, 1 = sin fecha fija (ej: gasolina), 2 = otros gastos no planeados
    let sortDay = 999;
    let freqLabel = 'Sin fecha fija';

    if (p.frequency === 'weekly') {
      const weekday = Number(p.weekday) || 1;
      const dates = getWeekdayDatesInMonth(viewState.year, viewState.month, weekday);
      sortGroup = 0;
      sortDay = dates[0] || 1;
      freqLabel = `Semanal (${getWeekdayLabel(weekday)})`;
    } else if (p.pay_day !== null && p.pay_day !== undefined && p.pay_day !== '') {
      const clamped = clampDayToMonth(viewState.year, viewState.month, Number(p.pay_day));
      sortGroup = 0;
      sortDay = clamped;
      freqLabel = `Día ${clamped}`;
    } else {
      sortGroup = 1;
      sortDay = 999;
      freqLabel = 'Sin fecha fija';
    }

    return {
      id: p.id,
      name: p.name,
      subLabel: freqLabel,
      sortGroup,
      sortDay,
      color: cat.color,
      icon: cat.icon,
      planned: Math.max(0, Number(p.amount) || 0),
      spent: spentByPlanId.get(p.id) || 0,
    };
  });

  // Ordenar por fecha ascendente (1 -> 31), dejando los sin fecha (ej: gasolina) al final
  individualRows.sort((a, b) => {
    if (a.sortGroup !== b.sortGroup) return a.sortGroup - b.sortGroup;
    if (a.sortDay !== b.sortDay) return a.sortDay - b.sortDay;
    return String(a.name || '').localeCompare(String(b.name || ''), 'es');
  });

  if (unallocatedSpent > 0) {
    individualRows.push({
      id: '__unplanned__',
      name: 'Otros gastos no planeados',
      subLabel: 'Registrados en el mes',
      sortGroup: 2,
      sortDay: 1000,
      color: '#64748B',
      icon: 'wallet',
      planned: 0,
      spent: unallocatedSpent,
    });
  }

  // Círculo: gastos a la derecha (en sentido horario desde las 12) y Disponible en verde a la IZQUIERDA
  const positiveAvail = Math.max(0, availableBalance);
  const expenseSegments = individualRows
    .filter((item) => item.spent > 0)
    .map((item) => ({ name: item.name, icon: item.icon, color: item.color, value: item.spent }));

  const ringTotal = positiveAvail + expenseSegments.reduce((s, seg) => s + seg.value, 0);
  const base = Math.max(1, ringTotal);
  const availPct = ringTotal > 0 ? Math.max(0, Math.min(100, Math.round((positiveAvail / ringTotal) * 100))) : 0;

  const radius = 80;
  const C = 2 * Math.PI * radius;
  const ringSegments = [
    ...expenseSegments,
    ...(positiveAvail > 0 ? [{ name: 'Saldo disponible', icon: 'sparkles', color: '#2E8B57', value: positiveAvail }] : []),
  ];

  let offset = 0;
  const circlesHtml = ringSegments
    .map((seg) => {
      const frac = Math.min(1, seg.value / base);
      const segLen = Math.max(0, frac * C - 3);
      const circle = `<circle cx="102" cy="102" r="${radius}" fill="none" stroke="${seg.color}" stroke-width="18" stroke-dasharray="${segLen} ${C}" stroke-dashoffset="${-offset}" stroke-linecap="butt" />`;
      offset += frac * C;
      return circle;
    })
    .join('');

  let midAngleAcc = -Math.PI / 2;
  const orbitHtml = ringSegments
    .map((seg) => {
      const frac = Math.min(1, seg.value / base);
      const midAngle = midAngleAcc + frac * Math.PI;
      midAngleAcc += frac * 2 * Math.PI;
      const orbitR = 112;
      const x = 122 + Math.cos(midAngle) * orbitR - 15;
      const y = 122 + Math.sin(midAngle) * orbitR - 15;
      return `<div class="orbit-icon" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;background:${seg.color};">${icon(seg.icon, { size: 14 })}</div>`;
    })
    .join('');

  const rowsHtml =
    individualRows.length > 0
      ? individualRows
          .map((item) => {
            const pct = item.planned > 0 ? Math.min(100, Math.round((item.spent / item.planned) * 100)) : 100;
            const overBudget = item.planned > 0 && item.spent > item.planned;
            return `
          <div class="progress-row">
            <div class="progress-row__top">
              <span class="progress-row__name">
                <span class="cat-chip" style="background:${item.color};">${icon(item.icon, { size: 14 })}</span>
                <span>
                  <span style="display:block;line-height:1.2;">${item.name}</span>
                  <span style="font-size:0.7rem;font-weight:600;color:var(--text-muted);">${item.subLabel}</span>
                </span>
              </span>
              <span style="font-variant-numeric:tabular-nums;font-size:0.8rem;color:${overBudget ? 'var(--danger)' : 'inherit'};">
                <strong>${formatCOP(item.spent)}</strong>${item.planned > 0 ? ` / ${formatCOP(item.planned)}` : ''}
              </span>
            </div>
            <div class="progress-bar">
              <div class="progress-bar__fill" style="width:${pct}%;background:${overBudget ? 'var(--danger)' : item.color};"></div>
            </div>
          </div>
        `;
          })
          .join('')
      : `<div style="font-size:0.84rem;color:var(--text-secondary);">Aún no tienes gastos fijos planeados. Agrégalos desde <strong>Ajustes → Salario y gastos planeados</strong>.</div>`;

  return `
    <div class="card">
      <div class="budget-ring-wrap">
        <svg class="budget-ring-svg" viewBox="0 0 204 204">
          <circle cx="102" cy="102" r="${radius}" fill="none" stroke="var(--ring-track)" stroke-width="18" />
          ${circlesHtml}
        </svg>
        ${orbitHtml}
        <div class="budget-ring-center">
          <span class="budget-ring-pct">${availPct}%</span>
          <span class="budget-ring-label">saldo disponible</span>
          <span class="budget-ring-sub" style="color:${availableBalance < 0 ? 'var(--danger)' : 'var(--cat-income)'};">${formatCOP(availableBalance)}</span>
        </div>
      </div>

      <div class="kpi-pair">
        <div class="kpi-box">
          <div class="kpi-box__label">Ingresos recibidos</div>
          <div class="kpi-box__value" style="color:var(--cat-income);">${formatCOP(realPersonalIncome)}</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-box__label">Gastos totales</div>
          <div class="kpi-box__value" style="color:var(--danger);">${formatCOP(totalSpent)}</div>
        </div>
      </div>

      <div class="kpi-pair" style="margin-bottom:0;">
        <div class="kpi-box">
          <div class="kpi-box__label">Ahorro realizado</div>
          <div class="kpi-box__value" style="color:var(--accent-text);">${formatCOP(realSavings)}</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-box__label">Saldo disponible</div>
          <div class="kpi-box__value" style="color:${availableBalance < 0 ? 'var(--danger)' : 'var(--cat-income)'};">${formatCOP(availableBalance)}</div>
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
 * Regla clave al marcar un pago planeado (incluso adelantado):
 * - La fecha real por defecto es HOY (editable por si pagaste ayer),
 * - Se guarda scheduled_date = fecha programada original para mostrar ambas fechas y jamás duplicar.
 */
function openTxSheet(overlayRoot, {
  mode, // 'add' | 'edit' | 'settle'
  type, // 'expense' | 'income'
  initialDate,
  existingTx = null,
  pendingItem = null,
  availablePending = [],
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
  const filteredCats = categories.filter((c) => c.type === type && !c.id.startsWith('j3d_') && c.id !== 'cdt_yield');
  const validAccounts = accounts.filter((a) =>
    isExpense ? a.type !== 'cdt' : a.type !== 'credit_card' && a.type !== 'cdt'
  );

  let isBusiness = Boolean(existingTx?.is_business);
  let amountVal = existingTx
    ? Math.abs(existingTx.amount)
    : pendingItem
      ? Math.abs(pendingItem.amount)
      : 0;

  let selectedCatId = isBusiness
    ? '__julifor3d__'
    : existingTx?.category_id ||
      pendingItem?.plannedItem?.category_id ||
      filteredCats[0]?.id ||
      (isExpense ? 'other_expense' : 'other_income');

  let selectedAccId =
    existingTx?.account_id ||
    (pendingItem?.plannedItem?.account_id && validAccounts.some((a) => a.id === pendingItem.plannedItem.account_id)
      ? pendingItem.plannedItem.account_id
      : validAccounts[0]?.id || '');

  // Al marcar como pagado/recibido (mode === 'settle'), la fecha real por defecto es HOY (editable)
  const dateVal =
    mode === 'edit'
      ? existingTx?.date || getTodayISO()
      : mode === 'settle'
        ? getTodayISO()
        : initialDate || getTodayISO();

  const noteVal = existingTx?.note || pendingItem?.title || '';
  const scheduledDateForSettle = mode === 'settle' ? pendingItem?.isoDate || null : existingTx?.scheduled_date || null;

  // En modo + Gasto / + Ingreso manual, ofrecer vincular con pagos pendientes del mismo tipo para evitar duplicados
  const linkablePending = mode === 'add' ? availablePending.filter((p) => p.type === type) : [];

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

  const catOptionsHtml = [
    ...filteredCats.map((c) => `<option value="${c.id}" ${c.id === selectedCatId ? 'selected' : ''}>${c.name}</option>`),
    ...(!IS_PUBLIC_WEB && mode !== 'settle'
      ? [`<option value="__julifor3d__" ${selectedCatId === '__julifor3d__' ? 'selected' : ''}>JuliFor3D (Negocio 3D)</option>`]
      : []),
  ].join('');

  const accOptionsHtml = validAccounts
    .map((a) => {
      const extra = a.type === 'credit_card' ? ' (Tarjeta · aumenta deuda)' : ` (${formatCOP(a.balance)})`;
      return `<option value="${a.id}" ${a.id === selectedAccId ? 'selected' : ''}>${a.name}${extra}</option>`;
    })
    .join('');

  const selectedAccObj = validAccounts.find((a) => a.id === selectedAccId);

  const scheduledInfoHtml = scheduledDateForSettle
    ? `
      <div class="card card--subtle" style="font-size:0.8rem;color:var(--text-secondary);margin-bottom:12px;">
        <strong>Programado para:</strong> ${formatFullDateISO(scheduledDateForSettle)}<br />
        Elige abajo el <strong>día real</strong> en que ${isExpense ? 'pagaste' : 'recibiste'} (hoy por defecto). Se mostrarán ambas fechas y no se duplicará.
      </div>
    `
    : '';

  const linkPendingHtml =
    linkablePending.length > 0
      ? `
      <div class="field">
        <label>¿Corresponde a un pago programado? (evita duplicados)</label>
        <select id="tx-link-planned" class="input">
          <option value="">No, es un movimiento independiente</option>
          ${linkablePending
            .map(
              (p) =>
                `<option value="${p.id}">${p.title} · programado ${p.day ? formatShortISO(p.isoDate) : 'sin fecha'} (${formatCOP(Math.abs(p.amount))})</option>`
            )
            .join('')}
        </select>
      </div>
    `
      : '';

  overlayRoot.innerHTML = `
    <div class="sheet-backdrop" data-tx-backdrop>
      <div class="sheet">
        <div class="sheet-header">
          <h2 class="sheet-title">${titleText}</h2>
          <button class="icon-btn" data-tx-close aria-label="Cerrar">${icon('x', { size: 18 })}</button>
        </div>

        ${scheduledInfoHtml}
        ${linkPendingHtml}

        ${
          !IS_PUBLIC_WEB && mode !== 'settle'
            ? `
          <label class="tx-j3d-toggle">
            <input id="tx-is-j3d" type="checkbox" ${isBusiness ? 'checked' : ''} />
            <span>
              <strong>JuliFor3D</strong>
              <span class="tx-j3d-toggle__sub">Registrar en el negocio JuliFor3D (sin mezclar con presupuesto personal)</span>
            </span>
          </label>
        `
            : ''
        }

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
          <label>${mode === 'settle' ? (isExpense ? 'Fecha real del pago' : 'Fecha real en que te pagaron') : 'Fecha'}</label>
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
  const catSelect = overlayRoot.querySelector('#tx-category');
  const noteInput = overlayRoot.querySelector('#tx-note');
  const linkSelect = overlayRoot.querySelector('#tx-link-planned');
  const j3dCheck = overlayRoot.querySelector('#tx-is-j3d');

  amtInput?.addEventListener('input', () => {
    amountVal = parseMoneyInput(amtInput.value);
    amtInput.value = amountVal > 0 ? formatNumberDots(amountVal) : '';
  });

  // Sincronizar interruptor JuliFor3D con la categoría JuliFor3D
  j3dCheck?.addEventListener('change', () => {
    isBusiness = Boolean(j3dCheck.checked);
    if (isBusiness) {
      if (catSelect) catSelect.value = '__julifor3d__';
      if (linkSelect) linkSelect.value = '';
    } else if (catSelect && catSelect.value === '__julifor3d__') {
      catSelect.value = filteredCats[0]?.id || (isExpense ? 'other_expense' : 'other_income');
    }
  });

  catSelect?.addEventListener('change', () => {
    const pickedJ3d = catSelect.value === '__julifor3d__';
    isBusiness = pickedJ3d;
    if (j3dCheck) j3dCheck.checked = pickedJ3d;
    if (pickedJ3d && linkSelect) linkSelect.value = '';
  });

  // Si en + Gasto / + Ingreso el usuario selecciona un pago programado, autocompletar categoría, valor y nota
  linkSelect?.addEventListener('change', () => {
    const picked = linkablePending.find((p) => p.id === linkSelect.value);
    if (!picked) return;
    isBusiness = false;
    if (j3dCheck) j3dCheck.checked = false;
    if (amtInput && !parseMoneyInput(amtInput.value)) {
      amountVal = Math.abs(picked.amount);
      amtInput.value = formatNumberDots(amountVal);
    }
    if (catSelect && picked.plannedItem?.category_id) {
      catSelect.value = picked.plannedItem.category_id;
    }
    if (noteInput && !noteInput.value.trim()) {
      noteInput.value = picked.title;
    }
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
    const rawCatId = catSelect?.value || selectedCatId;
    const finalIsBusiness = !IS_PUBLIC_WEB && mode !== 'settle' && (Boolean(j3dCheck?.checked) || rawCatId === '__julifor3d__');
    const catId = finalIsBusiness
      ? isExpense
        ? 'j3d_supplies'
        : 'j3d_sale'
      : rawCatId;
    const accId = accSelect?.value || selectedAccId;
    const finalDate = overlayRoot.querySelector('#tx-date')?.value || getTodayISO();
    const finalNote = (noteInput?.value || '').trim();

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
        is_business: finalIsBusiness ? 1 : 0,
      });
      close();
      showToast('Movimiento actualizado');
      await onSaved();
      return;
    }

    const linkedPending =
      finalIsBusiness
        ? null
        : mode === 'settle'
          ? pendingItem
          : linkSelect?.value
            ? linkablePending.find((p) => p.id === linkSelect.value) || null
            : null;

    const res = await addTransaction({
      type,
      amount: cleanAmt,
      category_id: catId,
      account_id: accId,
      planned_item_id: linkedPending?.plannedItem?.id || null,
      planned_period: linkedPending?.plannedPeriod || null,
      scheduled_date: linkedPending?.isoDate || null,
      date: finalDate,
      note: finalNote || linkedPending?.title || (finalIsBusiness ? (isExpense ? 'Gasto JuliFor3D' : 'Venta JuliFor3D') : ''),
      is_business: finalIsBusiness ? 1 : 0,
    });

    close();
    if (res.duplicate) {
      showToast('Este pago ya estaba marcado en este período');
    } else if (finalIsBusiness) {
      showToast(isExpense ? 'Gasto registrado en JuliFor3D' : 'Ingreso registrado en JuliFor3D');
    } else if (linkedPending) {
      showToast(isExpense ? 'Pagado y vinculado sin duplicar' : 'Ingreso recibido y vinculado sin duplicar');
    } else {
      showToast(isExpense ? 'Gasto registrado' : 'Ingreso registrado');
    }
    await onSaved();
  });
}

export async function renderMovimientosView(container, { openSettings, openMoto, overlayRoot, setCloseOverlay }) {
  const [plannedItems, transactions, settledKeys, categories, accounts] = await Promise.all([
    getPlannedItems(),
    getTransactionsByMonth(viewState.year, viewState.month),
    getSettledPlannedKeysForMonth(viewState.year, viewState.month),
    getCategories(),
    getAccounts(),
  ]);

  const monthData = buildMonthData(
    viewState.year,
    viewState.month,
    plannedItems,
    transactions,
    settledKeys,
    categories,
    accounts
  );

  const allItemsById = new Map([
    ...monthData.allCalendarItems.map((it) => [it.id, it]),
    ...monthData.undatedPlanned.map((it) => [it.id, it]),
  ]);

  const reload = () => renderMovimientosView(container, { openSettings, openMoto, overlayRoot, setCloseOverlay });

  const openDaySheet = (day) => {
    const dayIso = formatISODate(viewState.year, viewState.month, day);
    const dayItems = monthData.allCalendarItems.filter((it) => it.day === day);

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
          availablePending: monthData.allPendingSettleable,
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

    overlayRoot.querySelectorAll('[data-open-moto-shortcut]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        close();
        openMoto?.();
      });
    });
  };

  const bodyHtml =
    viewState.subTab === 'calendario'
      ? renderCalendarioSubTab(monthData)
      : viewState.subTab === 'proximos'
        ? renderProximosSubTab(monthData)
        : viewState.subTab === 'presupuesto'
          ? renderPresupuestoSubTab(plannedItems, transactions, categories, accounts)
          : renderMovimientosSubTab(monthData);

  const upcomingCount = monthData.upcomingItems.length;
  container.innerHTML = `<section class="screen">${renderTopHeader(upcomingCount)}${bodyHtml}</section>`;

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
      availablePending: monthData.allPendingSettleable,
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
      availablePending: monthData.allPendingSettleable,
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
