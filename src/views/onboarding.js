import { icon } from '../utils/icons.js';
import {
  formatCOP,
  formatNumberDots,
  parseMoneyInput,
  formatCompactCOP,
  addMonthsToDate,
} from '../utils/format.js';
import { renderBrandBadge } from '../utils/logos.js';
import { saveOnboardingData } from '../db/database.js';
import { showToast } from '../components/toast.js';

const SUBSCRIPTION_CATALOG = [
  { id: 'netflix', name: 'Netflix', bg: '#E50914', fg: '#FFFFFF', short: 'N' },
  { id: 'gemini-pro', name: 'Gemini Pro', bg: '#1A73E8', fg: '#FFFFFF', short: 'G' },
  { id: 'claro', name: 'Claro', bg: '#DA291C', fg: '#FFFFFF', short: 'CL' },
  { id: 'spotify', name: 'Spotify', bg: '#1DB954', fg: '#091E0F', short: 'SP' },
  { id: 'disney', name: 'Disney+', bg: '#113CCF', fg: '#FFFFFF', short: 'D+' },
  { id: 'youtube', name: 'YouTube', bg: '#FF0000', fg: '#FFFFFF', short: 'YT' },
  { id: 'prime', name: 'Prime Video', bg: '#00A8E1', fg: '#FFFFFF', short: 'PV' },
  { id: 'icloud', name: 'Google One', bg: '#4285F4', fg: '#FFFFFF', short: '1' },
  { id: 'gym', name: 'Gimnasio', bg: '#F59E0B', fg: '#1F1A15', short: 'GYM' },
];

const SERVICES_CATALOG = [
  { id: 'gas', name: 'Gas', bg: '#12919B', fg: '#FFFFFF', short: 'GAS' },
  { id: 'energia', name: 'Energía', bg: '#0E7490', fg: '#FFFFFF', short: 'LUZ' },
  { id: 'agua', name: 'Agua', bg: '#0284C7', fg: '#FFFFFF', short: 'H2O' },
  { id: 'internet', name: 'Internet', bg: '#0F766E', fg: '#FFFFFF', short: 'NET' },
  { id: 'celular', name: 'Plan móvil', bg: '#0D9488', fg: '#FFFFFF', short: 'MOV' },
  { id: 'administracion', name: 'Admin', bg: '#155E75', fg: '#FFFFFF', short: 'ADM' },
];

const GOAL_IMAGES = [
  { key: 'ahorro', label: 'Ahorro', src: './assets/goals/ahorro.jpg' },
  { key: 'moto', label: 'Moto', src: './assets/goals/moto.jpg' },
  { key: 'tech3d', label: '3D / Tech', src: './assets/goals/tech3d.jpg' },
  { key: 'viaje', label: 'Viaje', src: './assets/goals/viaje.jpg' },
];

const EXPENSE_STEPS_META = [
  { step: 1, key: 'salary', label: 'Salario', color: '#2E8B57', icon: 'banknote' },
  { step: 2, key: 'rent', label: 'Alquiler', color: '#9B6B1E', icon: 'home' },
  { step: 3, key: 'subs', label: 'Suscrip.', color: '#7B4FD4', icon: 'tv' },
  { step: 4, key: 'transport', label: 'Moto', color: '#2B60C9', icon: 'bike' },
  { step: 5, key: 'food', label: 'Comida', color: '#DC6A26', icon: 'utensils' },
  { step: 6, key: 'services', label: 'Servicios', color: '#12919B', icon: 'zap' },
];

function createInitialState() {
  return {
    step: 1,
    // Paso 1: Salario
    salary: 0,
    salaryDay: 30,
    // Paso 2: Alquiler
    rentAmount: 0,
    rentDay: 5,
    // Paso 3: Suscripciones [{ id, name, amount, day, bg, fg, short }]
    subscriptions: [],
    editingSubId: null,
    addingCustomSub: false,
    // Paso 4: Transporte (moto) — ingreso semanal, mensual = semanal * 4.33
    motoWeekly: 0,
    motoDay: null,
    // Paso 5: Alimentación
    foodAmount: 0,
    foodDay: null,
    // Paso 6: Servicios [{ id, name, amount, day, bg, fg, short }]
    services: [],
    editingServiceId: null,
    addingCustomService: false,
    // Paso 7: Saldos iniciales (solo cuentas reales)
    nequiBalance: 0,
    bancolombiaBalance: 0,
    efectivoBalance: 0,
    cdtOpened: false,
    cdtAmount: 0,
    cdtTermMonths: '',
    cdtRate: '',
    cdtMaturityDate: '',
    tcDebt: 0,
    tcCutDay: 15,
    tcPayDay: 30,
    // Paso 9: Meta
    goalName: 'Mi meta de ahorro',
    goalAmount: 0,
    goalMonths: 12,
    goalImage: 'ahorro',
    // Paso 10: Propuestas
    selectedPlan: 'balanced',
    julifor3dEstimate: '', // Opcional y editable; vacío = NO inventar valor
  };
}

function getCategoryTotals(st) {
  const subsTotal = st.subscriptions.reduce((s, item) => s + (Number(item.amount) || 0), 0);
  const motoMonthly = Math.round((Number(st.motoWeekly) || 0) * 4.33);
  const servicesTotal = st.services.reduce((s, item) => s + (Number(item.amount) || 0), 0);
  const totalExpenses = (Number(st.rentAmount) || 0) + subsTotal + motoMonthly + (Number(st.foodAmount) || 0) + servicesTotal;
  const remaining = (Number(st.salary) || 0) - totalExpenses;
  const available = Math.max(0, remaining);

  return {
    rent: Number(st.rentAmount) || 0,
    subs: subsTotal,
    transport: motoMonthly,
    food: Number(st.foodAmount) || 0,
    services: servicesTotal,
    totalExpenses,
    remaining,
    available,
  };
}

function getSliderColor(amount) {
  if (amount <= 0) return '#94A3B8';
  if (amount < 3000000) return '#2B60C9';
  if (amount < 8000000) return '#12919B';
  if (amount < 15000000) return '#2E8B57';
  return '#B87400';
}

function renderDayGrid(selectedDay, { optional = false, dataAttr = 'data-pick-day' } = {}) {
  let pills = '';
  for (let d = 1; d <= 31; d++) {
    pills += `<button type="button" class="day-pill ${selectedDay === d ? 'is-selected' : ''}" ${dataAttr}="${d}">${d}</button>`;
  }
  if (optional) {
    pills += `<button type="button" class="day-pill day-pill--none ${selectedDay === null ? 'is-selected' : ''}" ${dataAttr}="none">Sin fecha fija</button>`;
  }
  return `<div class="day-picker-grid">${pills}</div>`;
}

function renderProgressHeader(st) {
  const totals = getCategoryTotals(st);
  const values = {
    salary: st.salary,
    rent: totals.rent,
    subs: totals.subs,
    transport: totals.transport,
    food: totals.food,
    services: totals.services,
  };

  const iconsHtml = EXPENSE_STEPS_META.map((m) => {
    const val = values[m.key];
    const isActive = st.step === m.step;
    const isDone = st.step > m.step && val > 0;
    const circleStyle = isActive || isDone ? `background:${m.color};` : '';

    return `
      <div class="ob-icon-node ${isActive ? 'is-active' : ''} ${isDone ? 'is-done' : ''}">
        <div class="ob-icon-circle" style="${circleStyle}">${icon(m.icon, { size: 16 })}</div>
        <span class="ob-icon-val">${(isDone || (m.step === 1 && val > 0)) ? formatCompactCOP(val) : m.label}</span>
      </div>
    `;
  }).join('');

  // Anillo central restante actualizado en vivo
  const r = 62;
  const C = 2 * Math.PI * r;
  const base = Math.max(1, st.salary || 1);
  const segs = [
    { val: totals.rent, color: '#9B6B1E' },
    { val: totals.subs, color: '#7B4FD4' },
    { val: totals.transport, color: '#2B60C9' },
    { val: totals.food, color: '#DC6A26' },
    { val: totals.services, color: '#12919B' },
  ];

  let accLen = 0;
  const segCircles = segs
    .filter((s) => s.val > 0)
    .map((s) => {
      const ratio = Math.min(1, s.val / base);
      const drawLen = Math.min(Math.max(0, C - accLen), ratio * C);
      const circle = `<circle cx="76" cy="76" r="${r}" fill="none" stroke="${s.color}" stroke-width="14" stroke-dasharray="${drawLen} ${C}" stroke-dashoffset="${-accLen}" />`;
      accLen += drawLen;
      return circle;
    })
    .join('');

  const remColor = totals.remaining < 0 ? 'var(--danger)' : 'var(--text-primary)';

  return `
    <div class="ob-icons-row">${iconsHtml}</div>
    <div class="ob-rem-ring-wrap">
      <svg class="ob-rem-svg" viewBox="0 0 152 152">
        <circle cx="76" cy="76" r="${r}" fill="none" stroke="var(--ring-track)" stroke-width="14" />
        <g id="ob-live-ring-segments">${segCircles}</g>
      </svg>
      <div class="ob-rem-center">
        <div class="ob-rem-amount" id="ob-live-remaining" style="color:${remColor};">${formatCOP(totals.remaining)}</div>
        <div class="ob-rem-label">${totals.remaining < 0 ? 'excedido' : 'restante'}</div>
      </div>
    </div>
  `;
}

function updateLiveRingDOM(root, st) {
  const totals = getCategoryTotals(st);
  const r = 62;
  const C = 2 * Math.PI * r;
  const base = Math.max(1, st.salary || 1);
  const segs = [
    { val: totals.rent, color: '#9B6B1E' },
    { val: totals.subs, color: '#7B4FD4' },
    { val: totals.transport, color: '#2B60C9' },
    { val: totals.food, color: '#DC6A26' },
    { val: totals.services, color: '#12919B' },
  ];

  let accLen = 0;
  const segCircles = segs
    .filter((s) => s.val > 0)
    .map((s) => {
      const ratio = Math.min(1, s.val / base);
      const drawLen = Math.min(Math.max(0, C - accLen), ratio * C);
      const circle = `<circle cx="76" cy="76" r="${r}" fill="none" stroke="${s.color}" stroke-width="14" stroke-dasharray="${drawLen} ${C}" stroke-dashoffset="${-accLen}" />`;
      accLen += drawLen;
      return circle;
    })
    .join('');

  const segGroup = root.querySelector('#ob-live-ring-segments');
  const remEl = root.querySelector('#ob-live-remaining');
  if (segGroup) segGroup.innerHTML = segCircles;
  if (remEl) {
    remEl.textContent = formatCOP(totals.remaining);
    remEl.style.color = totals.remaining < 0 ? 'var(--danger)' : 'var(--text-primary)';
  }
}

function buildProposals(st) {
  const { available } = getCategoryTotals(st);
  const target = Number(st.goalAmount) || 0;
  const j3dRaw = String(st.julifor3dEstimate || '').trim();
  const j3dExtra = j3dRaw !== '' ? parseMoneyInput(j3dRaw) : null;

  const makePlan = (id, name, tag, monthly, { requiresEstimate = false } = {}) => {
    if (requiresEstimate && (j3dExtra === null || j3dExtra <= 0)) {
      return {
        id,
        name,
        tag,
        monthly: null,
        monthsNeeded: null,
        etaLabel: null,
        meetsDeadline: false,
        emptyEstimate: true,
      };
    }
    const cleanMonthly = Math.max(0, Math.round(monthly));
    const monthsNeeded = target > 0 && cleanMonthly > 0 ? Math.ceil(target / cleanMonthly) : null;
    const eta = monthsNeeded ? addMonthsToDate(monthsNeeded) : null;
    const meetsDeadline = monthsNeeded !== null && monthsNeeded <= st.goalMonths;

    return {
      id,
      name,
      tag,
      monthly: cleanMonthly,
      monthsNeeded,
      etaLabel: eta ? eta.label : null,
      etaIso: eta ? eta.iso : null,
      meetsDeadline,
      emptyEstimate: false,
    };
  };

  const relaxedMonthly = Math.round(available * 0.5);
  const balancedMonthly = Math.round(available * 0.75);
  const intensiveMonthly = Math.round(available * 0.95);
  const j3dMonthly = j3dExtra !== null ? balancedMonthly + j3dExtra : null;

  return {
    available,
    j3dExtra,
    plans: [
      makePlan('relaxed', 'Relajado', '50% disponible', relaxedMonthly),
      makePlan('balanced', 'Equilibrado', '75% disponible', balancedMonthly),
      makePlan('intensive', 'Intensivo', '95% disponible', intensiveMonthly),
      makePlan('julifor3d', 'Con ventas de Julifor3D', 'Equilibrado + 3D', j3dMonthly, { requiresEstimate: true }),
    ],
  };
}

export function mountOnboarding(hostEl, { onCompleted }) {
  const st = createInitialState();
  let isAnimatingSplash = false;

  const renderStep1 = () => {
    const hasSalary = st.salary > 0;
    const r = 96;
    const C = 2 * Math.PI * r;
    const droplets = Array.from({ length: 12 }, (_, i) => {
      const angle = (i / 12) * Math.PI * 2;
      const dist = 108 + (i % 3) * 18;
      const dx = `${Math.round(Math.cos(angle) * dist)}px`;
      const dy = `${Math.round(Math.sin(angle) * dist)}px`;
      return `<span class="ob-splash-drop" style="--dx:${dx};--dy:${dy};"></span>`;
    }).join('');

    return `
      <div class="ob-step-anim" style="--active-cat-color:#2E8B57;">
        <div class="ob-emoji" aria-hidden="true">💵</div>
        <h1 class="ob-title">Para empezar, ingresa tu salario</h1>
        <p class="ob-subtitle">Podrás cambiar este importe y el día de pago más tarde</p>

        <div class="ob-salary-ring-box">
          <svg class="ob-salary-svg" viewBox="0 0 224 224">
            <circle cx="112" cy="112" r="${r}" fill="none" stroke="var(--ring-track)" stroke-width="18" />
            <circle
              id="ob-salary-circle"
              class="ob-salary-progress"
              cx="112" cy="112" r="${r}"
              fill="none"
              stroke="${hasSalary ? '#2E8B57' : 'var(--ring-track)'}"
              stroke-width="18"
              stroke-linecap="round"
              stroke-dasharray="${C}"
              stroke-dashoffset="${hasSalary ? C * 0.65 : C}"
            />
          </svg>
          <div class="ob-salary-center">
            <div id="ob-salary-ring-text" class="ob-money-display ${hasSalary ? 'ob-money-display--green' : 'ob-money-display--pale'}">
              ${formatCOP(st.salary)}
            </div>
            <div style="font-size:0.74rem;color:var(--text-muted);font-weight:700;margin-top:4px;">Salario mensual</div>
          </div>
          <div id="ob-splash-layer" class="ob-splash-layer">
            <div class="ob-splash-ring-pulse"></div>
            ${droplets}
          </div>
        </div>

        <div class="ob-expense-card">
          <div style="font-size:0.8rem;font-weight:700;color:var(--text-secondary);text-align:center;">Monto mensual</div>
          <div class="ob-money-input-wrap">
            <span id="ob-salary-prefix" class="ob-money-prefix ${hasSalary ? '' : 'ob-money-prefix--pale'}" style="color:${hasSalary ? '#2E8B57' : ''};">COP$</span>
            <input
              id="ob-salary-input"
              class="ob-money-input ${hasSalary ? '' : 'ob-money-input--pale'}"
              style="color:${hasSalary ? '#2E8B57' : ''};"
              type="text"
              inputmode="numeric"
              placeholder="0"
              value="${hasSalary ? formatNumberDots(st.salary) : ''}"
            />
          </div>

          <div class="day-picker-title">¿Qué día del mes te pagan? (Día ${st.salaryDay})</div>
          ${renderDayGrid(st.salaryDay, { optional: false, dataAttr: 'data-salary-day' })}
        </div>
      </div>
    `;
  };

  const renderStep2Rent = () => {
    const hasVal = st.rentAmount > 0;
    return `
      <div class="ob-step-anim" style="--active-cat-color:#9B6B1E;">
        ${renderProgressHeader(st)}
        <div class="ob-expense-card">
          <div class="ob-expense-head">
            <div class="ob-expense-badge" style="background:#9B6B1E;">${icon('home', { size: 22 })}</div>
            <div>
              <div style="font-size:1.05rem;font-weight:900;">Alquiler</div>
              <div style="font-size:0.78rem;color:var(--text-muted);">Monto mensual</div>
            </div>
          </div>

          <div class="ob-money-input-wrap">
            <span id="ob-cat-prefix" class="ob-money-prefix ${hasVal ? '' : 'ob-money-prefix--pale'}" style="color:${hasVal ? '#9B6B1E' : ''};">COP$</span>
            <input
              id="ob-rent-input"
              class="ob-money-input ${hasVal ? '' : 'ob-money-input--pale'}"
              style="color:${hasVal ? '#9B6B1E' : ''};"
              type="text"
              inputmode="numeric"
              placeholder="0"
              value="${hasVal ? formatNumberDots(st.rentAmount) : ''}"
            />
          </div>

          <div class="day-picker-title">¿Qué día del mes pagas el alquiler?</div>
          ${renderDayGrid(st.rentDay, { optional: false, dataAttr: 'data-rent-day' })}
        </div>
      </div>
    `;
  };

  const renderCatalogExpenseStep = ({
    color,
    iconName,
    title,
    subtitle,
    catalog,
    items,
    editingId,
    addingCustom,
    addBtnLabel,
    kind,
  }) => {
    const total = items.reduce((s, x) => s + (Number(x.amount) || 0), 0);
    const activeItem = editingId ? items.find((x) => x.id === editingId) : null;
    const catalogMeta = editingId ? catalog.find((c) => c.id === editingId) : null;

    const tilesHtml = catalog
      .map((c) => {
        const added = items.find((x) => x.id === c.id);
        return `
          <button type="button" class="catalog-tile ${added ? 'is-added' : ''}" data-cat-pick="${c.id}">
            ${renderBrandBadge(c.name, { bg: c.bg, fg: c.fg, shortLabel: c.short, size: 38 })}
            <span class="catalog-tile__name">${c.name}</span>
            ${added ? `<span class="catalog-tile__val">${formatCompactCOP(added.amount)} · Día ${added.day}</span>` : ''}
          </button>
        `;
      })
      .join('');

    const customItemsHtml = items
      .filter((x) => !catalog.some((c) => c.id === x.id))
      .map(
        (x) => `
        <button type="button" class="catalog-tile is-added" data-cat-pick="${x.id}">
          ${renderBrandBadge(x.name, { bg: color, fg: '#FFFFFF', shortLabel: x.name.slice(0, 2).toUpperCase(), size: 38 })}
          <span class="catalog-tile__name">${x.name}</span>
          <span class="catalog-tile__val">${formatCompactCOP(x.amount)} · Día ${x.day}</span>
        </button>
      `
      )
      .join('');

    let editorHtml = '';
    if (editingId || addingCustom) {
      const itemName = activeItem?.name || catalogMeta?.name || '';
      const itemAmt = activeItem?.amount || 0;
      const itemDay = activeItem?.day || 15;
      const hasAmt = itemAmt > 0;

      editorHtml = `
        <div class="card" style="border:2px solid ${color};margin-top:12px;">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
            <strong style="color:${color};">${addingCustom ? addBtnLabel : itemName}</strong>
            <button type="button" class="icon-btn" style="width:32px;height:32px;" data-cat-editor-close>${icon('x', { size: 16 })}</button>
          </div>
          ${
            addingCustom
              ? `<div class="field"><label>Nombre</label><input id="ob-item-name" class="input" type="text" placeholder="Ej: HBO Max, Gym, Acueducto..." value="${itemName}" /></div>`
              : ''
          }
          <div style="font-size:0.78rem;font-weight:700;color:var(--text-secondary);">Monto mensual</div>
          <div class="ob-money-input-wrap">
            <span class="ob-money-prefix ${hasAmt ? '' : 'ob-money-prefix--pale'}" id="ob-item-prefix" style="color:${hasAmt ? color : ''};">COP$</span>
            <input
              id="ob-item-amount"
              class="ob-money-input ${hasAmt ? '' : 'ob-money-input--pale'}"
              style="color:${hasAmt ? color : ''};"
              type="text"
              inputmode="numeric"
              placeholder="0"
              value="${hasAmt ? formatNumberDots(itemAmt) : ''}"
            />
          </div>
          <div class="day-picker-title">Día de pago (Día <span id="ob-item-day-label">${itemDay}</span>)</div>
          ${renderDayGrid(itemDay, { optional: false, dataAttr: 'data-item-day' })}
          <div class="quick-actions" style="margin-top:12px;margin-bottom:0;">
            ${
              activeItem
                ? `<button type="button" class="btn btn--danger-outline" data-cat-item-remove="${activeItem.id}">Quitar</button>`
                : `<button type="button" class="btn btn--soft" data-cat-editor-close>Cancelar</button>`
            }
            <button type="button" class="btn btn--primary" style="background:${color};" data-cat-item-save="${kind}">Guardar</button>
          </div>
        </div>
      `;
    }

    return `
      <div class="ob-step-anim" style="--active-cat-color:${color};">
        ${renderProgressHeader(st)}
        <div class="ob-expense-card">
          <div class="ob-expense-head">
            <div class="ob-expense-badge" style="background:${color};">${icon(iconName, { size: 22 })}</div>
            <div style="flex:1;">
              <div style="font-size:1.05rem;font-weight:900;">${title}</div>
              <div style="font-size:0.78rem;color:var(--text-muted);">${subtitle}</div>
            </div>
            <div style="font-weight:900;font-size:0.92rem;color:${total > 0 ? color : 'var(--text-muted)'};">
              ${formatCOP(total)}
            </div>
          </div>

          <div class="catalog-grid">
            ${tilesHtml}
            ${customItemsHtml}
            <button type="button" class="catalog-tile" data-cat-add-custom>
              <span class="brand-badge" style="width:38px;height:38px;background:var(--surface-elevated);color:${color};border:1.5px dashed ${color};">+</span>
              <span class="catalog-tile__name">${addBtnLabel}</span>
            </button>
          </div>

          ${editorHtml}
        </div>
      </div>
    `;
  };

  const renderStep4Moto = () => {
    const hasVal = st.motoWeekly > 0;
    const monthlyCalc = Math.round(st.motoWeekly * 4.33);
    return `
      <div class="ob-step-anim" style="--active-cat-color:#2B60C9;">
        ${renderProgressHeader(st)}
        <div class="ob-expense-card">
          <div class="ob-expense-head">
            <div class="ob-expense-badge" style="background:#2B60C9;">${icon('bike', { size: 22 })}</div>
            <div>
              <div style="font-size:1.05rem;font-weight:900;">Transporte (moto)</div>
              <div style="font-size:0.78rem;color:var(--text-muted);">Ingresa tu promedio SEMANAL</div>
            </div>
          </div>

          <div class="ob-money-input-wrap">
            <span id="ob-moto-prefix" class="ob-money-prefix ${hasVal ? '' : 'ob-money-prefix--pale'}" style="color:${hasVal ? '#2B60C9' : ''};">COP$</span>
            <input
              id="ob-moto-input"
              class="ob-money-input ${hasVal ? '' : 'ob-money-input--pale'}"
              style="color:${hasVal ? '#2B60C9' : ''};"
              type="text"
              inputmode="numeric"
              placeholder="0"
              value="${hasVal ? formatNumberDots(st.motoWeekly) : ''}"
            />
          </div>

          <div class="kpi-box" style="text-align:center;margin-bottom:10px;">
            <div class="kpi-box__label">Equivalente mensual (semanal × 4,33)</div>
            <div class="kpi-box__value" id="ob-moto-monthly" style="color:#2B60C9;">${formatCOP(monthlyCalc)}</div>
          </div>

          <div class="day-picker-title">Día de referencia (opcional)</div>
          ${renderDayGrid(st.motoDay, { optional: true, dataAttr: 'data-moto-day' })}
        </div>
      </div>
    `;
  };

  const renderStep5Food = () => {
    const hasVal = st.foodAmount > 0;
    return `
      <div class="ob-step-anim" style="--active-cat-color:#DC6A26;">
        ${renderProgressHeader(st)}
        <div class="ob-expense-card">
          <div class="ob-expense-head">
            <div class="ob-expense-badge" style="background:#DC6A26;">${icon('utensils', { size: 22 })}</div>
            <div>
              <div style="font-size:1.05rem;font-weight:900;">Alimentación</div>
              <div style="font-size:0.78rem;color:var(--text-muted);">Monto mensual (fecha opcional)</div>
            </div>
          </div>

          <div class="ob-money-input-wrap">
            <span id="ob-food-prefix" class="ob-money-prefix ${hasVal ? '' : 'ob-money-prefix--pale'}" style="color:${hasVal ? '#DC6A26' : ''};">COP$</span>
            <input
              id="ob-food-input"
              class="ob-money-input ${hasVal ? '' : 'ob-money-input--pale'}"
              style="color:${hasVal ? '#DC6A26' : ''};"
              type="text"
              inputmode="numeric"
              placeholder="0"
              value="${hasVal ? formatNumberDots(st.foodAmount) : ''}"
            />
          </div>

          <div class="day-picker-title">Día opcional de mercado/pago</div>
          ${renderDayGrid(st.foodDay, { optional: true, dataAttr: 'data-food-day' })}
        </div>
      </div>
    `;
  };

  const renderStep7Balances = () => {
    const totalAssets =
      (Number(st.nequiBalance) || 0) +
      (Number(st.bancolombiaBalance) || 0) +
      (Number(st.efectivoBalance) || 0) +
      (st.cdtOpened ? Number(st.cdtAmount) || 0 : 0);
    const netWorth = totalAssets - (Number(st.tcDebt) || 0);

    return `
      <div class="ob-step-anim">
        <h1 class="ob-title">Saldos iniciales</h1>
        <p class="ob-subtitle">Solo tus cuentas reales. La deuda de la tarjeta resta al patrimonio.</p>

        <div class="kpi-box" style="text-align:center;margin-bottom:12px;">
          <div class="kpi-box__label">Patrimonio inicial calculado</div>
          <div class="kpi-box__value" id="ob-net-worth-live" style="font-size:1.35rem;color:var(--accent-text);">${formatCOP(netWorth)}</div>
        </div>

        <div class="card">
          <div class="field">
            <label>Nequi (COP$)</label>
            <input class="input" type="text" inputmode="numeric" data-bal="nequiBalance" placeholder="0" value="${st.nequiBalance ? formatNumberDots(st.nequiBalance) : ''}" />
          </div>
          <div class="field">
            <label>Bancolombia (COP$)</label>
            <input class="input" type="text" inputmode="numeric" data-bal="bancolombiaBalance" placeholder="0" value="${st.bancolombiaBalance ? formatNumberDots(st.bancolombiaBalance) : ''}" />
          </div>
          <div class="field" style="margin-bottom:0;">
            <label>Efectivo (COP$)</label>
            <input class="input" type="text" inputmode="numeric" data-bal="efectivoBalance" placeholder="0" value="${st.efectivoBalance ? formatNumberDots(st.efectivoBalance) : ''}" />
          </div>
        </div>

        <div class="card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">
            <div>
              <div style="font-weight:800;font-size:0.95rem;">CDT Bancolombia</div>
              <div style="font-size:0.75rem;color:var(--text-muted);">Opcional · Aún puedes dejarlo sin abrir</div>
            </div>
            <button type="button" class="btn btn--soft btn--sm" data-toggle-cdt>
              ${st.cdtOpened ? 'Ya lo tengo' : 'Aún no lo abro'}
            </button>
          </div>
          ${
            st.cdtOpened
              ? `
            <div class="field">
              <label>Monto del CDT (COP$)</label>
              <input class="input" type="text" inputmode="numeric" data-bal="cdtAmount" placeholder="0" value="${st.cdtAmount ? formatNumberDots(st.cdtAmount) : ''}" />
            </div>
            <div class="field-grid">
              <div class="field">
                <label>Plazo (meses, opcional)</label>
                <input class="input" type="number" inputmode="numeric" data-text="cdtTermMonths" placeholder="Ej: 6" value="${st.cdtTermMonths}" />
              </div>
              <div class="field">
                <label>Tasa % E.A. (opcional)</label>
                <input class="input" type="number" inputmode="decimal" step="0.1" data-text="cdtRate" placeholder="Ej: 10.5" value="${st.cdtRate}" />
              </div>
            </div>
            <div class="field" style="margin-bottom:0;">
              <label>Fecha de vencimiento (opcional)</label>
              <input class="input" type="date" data-text="cdtMaturityDate" value="${st.cdtMaturityDate}" />
            </div>
          `
              : `<div style="font-size:0.78rem;color:var(--text-secondary);">Cuando decidas abrirlo o aportarle en el futuro, se registrará como transferencia sin contarse como gasto.</div>`
          }
        </div>

        <div class="card">
          <div style="font-weight:800;font-size:0.95rem;margin-bottom:8px;">Tarjeta de crédito Banco de Bogotá</div>
          <div class="field">
            <label>Deuda actual (COP$ · resta al patrimonio)</label>
            <input class="input" type="text" inputmode="numeric" data-bal="tcDebt" placeholder="0" value="${st.tcDebt ? formatNumberDots(st.tcDebt) : ''}" />
          </div>
          <div class="field-grid">
            <div class="field" style="margin-bottom:0;">
              <label>Día de corte (1-31)</label>
              <input class="input" type="number" inputmode="numeric" min="1" max="31" data-day-num="tcCutDay" value="${st.tcCutDay}" />
            </div>
            <div class="field" style="margin-bottom:0;">
              <label>Día de pago (1-31)</label>
              <input class="input" type="number" inputmode="numeric" min="1" max="31" data-day-num="tcPayDay" value="${st.tcPayDay}" />
            </div>
          </div>
        </div>
      </div>
    `;
  };

  const renderStep8Analysis = () => {
    const totals = getCategoryTotals(st);
    const base = Math.max(1, st.salary || totals.totalExpenses || 1);
    const expensesPct = st.salary > 0 ? Math.round((totals.totalExpenses / st.salary) * 100) : 0;
    const availPct = st.salary > 0 ? Math.max(0, Math.round((totals.available / st.salary) * 100)) : 0;

    const rows = [
      { name: 'Alquiler', val: totals.rent, color: '#9B6B1E', icon: 'home' },
      { name: 'Suscripciones', val: totals.subs, color: '#7B4FD4', icon: 'tv' },
      { name: 'Transporte (moto)', val: totals.transport, color: '#2B60C9', icon: 'bike' },
      { name: 'Alimentación', val: totals.food, color: '#DC6A26', icon: 'utensils' },
      { name: 'Servicios', val: totals.services, color: '#12919B', icon: 'zap' },
    ];

    const barSegs = [
      ...rows.filter((r) => r.val > 0).map((r) => ({ pct: (r.val / base) * 100, color: r.color })),
      ...(totals.available > 0 ? [{ pct: (totals.available / base) * 100, color: '#2E8B57' }] : []),
    ]
      .map((s) => `<div class="stacked-bar__seg" style="width:${s.pct.toFixed(2)}%;background:${s.color};"></div>`)
      .join('');

    const rowsHtml = rows
      .map((r) => {
        const pct = st.salary > 0 ? Math.round((r.val / st.salary) * 100) : 0;
        return `
          <div class="progress-row">
            <div class="progress-row__top">
              <span class="progress-row__name">
                <span class="cat-chip" style="background:${r.color};">${icon(r.icon, { size: 14 })}</span>
                ${r.name}
              </span>
              <span style="font-variant-numeric:tabular-nums;font-size:0.84rem;">
                <strong>${formatCOP(r.val)}</strong> <span style="color:var(--text-muted);">(${pct}%)</span>
              </span>
            </div>
            <div class="progress-bar">
              <div class="progress-bar__fill" style="width:${Math.min(100, pct)}%;background:${r.color};"></div>
            </div>
          </div>
        `;
      })
      .join('');

    return `
      <div class="ob-step-anim">
        <h1 class="ob-title">Análisis de tu presupuesto</h1>
        <p class="ob-subtitle">Basado en tu salario planeado de ${formatCOP(st.salary)}</p>

        ${
          totals.remaining < 0
            ? `<div class="ob-warning-box"><strong>Atención:</strong> Tus gastos planeados superan tu salario por <strong>${formatCOP(Math.abs(totals.remaining))}</strong> al mes. Puedes volver y ajustar cualquier monto.</div>`
            : ''
        }

        <div class="card">
          <div class="stacked-bar">${barSegs}</div>
          <div class="kpi-pair" style="margin-bottom:0;">
            <div class="kpi-box">
              <div class="kpi-box__label">Gastos planeados (${expensesPct}%)</div>
              <div class="kpi-box__value" style="color:var(--danger);">${formatCOP(totals.totalExpenses)}</div>
            </div>
            <div class="kpi-box">
              <div class="kpi-box__label">Disponible ahorro (${availPct}%)</div>
              <div class="kpi-box__value" style="color:var(--cat-income);">${formatCOP(totals.available)}</div>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="section-header" style="margin-top:0;">
            <h2 class="section-title">Desglose mensual</h2>
            <span class="section-meta">% del salario</span>
          </div>
          ${rowsHtml}
        </div>
      </div>
    `;
  };

  const renderStep9Goal = () => {
    const sliderMax = 30000000;
    const sliderVal = Math.min(sliderMax, st.goalAmount);
    const sliderPct = Math.round((sliderVal / sliderMax) * 100);
    const sliderColor = getSliderColor(st.goalAmount);
    const targetEta = addMonthsToDate(st.goalMonths);

    const imgsHtml = GOAL_IMAGES.map(
      (img) => `
      <button type="button" class="goal-img-opt ${st.goalImage === img.key ? 'is-selected' : ''}" data-goal-img="${img.key}">
        <img src="${img.src}" alt="${img.label}" />
        <span>${img.label}</span>
      </button>
    `
    ).join('');

    return `
      <div class="ob-step-anim">
        <h1 class="ob-title">¿Cuánto quieres lograr ahorrar?</h1>
        <p class="ob-subtitle">Mueve la barra o escribe el monto exacto de tu meta</p>

        <div class="card">
          <div style="text-align:center;">
            <div id="ob-goal-display" style="font-size:1.85rem;font-weight:900;font-variant-numeric:tabular-nums;color:${sliderColor};transition:color 180ms;">
              ${formatCOP(st.goalAmount)}
            </div>
            <div style="font-size:0.78rem;color:var(--text-muted);" id="ob-goal-eta-hint">
              Plazo objetivo: ${st.goalMonths} meses (${targetEta.label})
            </div>
          </div>

          <input
            id="ob-goal-slider"
            class="goal-slider"
            type="range"
            min="0"
            max="${sliderMax}"
            step="100000"
            value="${sliderVal}"
            style="--slider-color:${sliderColor};background:linear-gradient(90deg, ${sliderColor} ${sliderPct}%, var(--ring-track) ${sliderPct}%);"
          />

          <div class="ob-money-input-wrap" style="--active-cat-color:${sliderColor};">
            <span id="ob-goal-prefix" class="ob-money-prefix ${st.goalAmount > 0 ? '' : 'ob-money-prefix--pale'}" style="color:${st.goalAmount > 0 ? sliderColor : ''};">COP$</span>
            <input
              id="ob-goal-amount-input"
              class="ob-money-input ${st.goalAmount > 0 ? '' : 'ob-money-input--pale'}"
              style="color:${st.goalAmount > 0 ? sliderColor : ''};"
              type="text"
              inputmode="numeric"
              placeholder="0"
              value="${st.goalAmount > 0 ? formatNumberDots(st.goalAmount) : ''}"
            />
          </div>

          <div class="field">
            <label>Nombre de la meta</label>
            <input id="ob-goal-name" class="input" type="text" placeholder="Ej: Fondo de tranquilidad, Moto, Viaje..." value="${st.goalName}" />
          </div>

          <div class="field">
            <label>Plazo (meses)</label>
            <input id="ob-goal-months" class="input" type="number" inputmode="numeric" min="1" max="120" value="${st.goalMonths}" />
          </div>

          <div style="font-size:0.76rem;font-weight:700;color:var(--text-secondary);">Fondo local de la tarjeta</div>
          <div class="goal-img-grid">${imgsHtml}</div>
        </div>
      </div>
    `;
  };

  const renderStep10Proposals = () => {
    const { available, plans } = buildProposals(st);
    const target = Number(st.goalAmount) || 0;
    const neededPerMonth = target > 0 ? Math.ceil(target / Math.max(1, st.goalMonths)) : 0;
    const cantReachWithAvailable = target > 0 && (available <= 0 || Math.round(available * 0.95) < neededPerMonth);

    const cardsHtml = plans
      .map((plan) => {
        const isSelected = st.selectedPlan === plan.id && !plan.emptyEstimate;
        let detailsHtml = '';

        if (plan.emptyEstimate) {
          detailsHtml = `
            <div class="plan-card__meta" style="margin-bottom:8px;">
              Campo opcional: escribe abajo tu ganancia mensual estimada de Julifor3D para calcular este plan. Si lo dejas vacío no se inventará ningún valor.
            </div>
          `;
        } else if (target <= 0) {
          detailsHtml = `<div class="plan-card__meta">Ahorro sugerido: <strong>${formatCOP(plan.monthly)}/mes</strong> (sin meta definida).</div>`;
        } else if (plan.monthly <= 0) {
          detailsHtml = `<div class="plan-card__meta" style="color:var(--danger);">Sin disponible mensual suficiente para calcular fecha.</div>`;
        } else {
          detailsHtml = `
            <div class="plan-card__meta">
              Ahorro mensual: <strong>${formatCOP(plan.monthly)}</strong><br />
              Fecha estimada: <strong>${plan.etaLabel}</strong> (${plan.monthsNeeded} ${plan.monthsNeeded === 1 ? 'mes' : 'meses'})
              ${
                plan.meetsDeadline
                  ? ` · <span style="color:var(--cat-income);font-weight:800;">Cumple tu plazo</span>`
                  : ` · <span style="color:var(--warning);font-weight:800;">Supera tu plazo de ${st.goalMonths} m</span>`
              }
            </div>
          `;
        }

        return `
          <div class="plan-card ${isSelected ? 'is-selected' : ''}" data-plan-pick="${plan.id}" role="button" tabindex="0">
            <div class="plan-card__head">
              <span class="plan-card__name">${plan.name}</span>
              <span class="plan-card__tag">${plan.tag}</span>
            </div>
            ${detailsHtml}
            ${
              plan.id === 'julifor3d'
                ? `
              <div class="field" style="margin-top:10px;margin-bottom:0;" data-stop-plan-click>
                <label>Ganancia mensual estimada Julifor3D (opcional)</label>
                <input
                  id="ob-j3d-estimate"
                  class="input"
                  type="text"
                  inputmode="numeric"
                  placeholder="Déjalo vacío si prefieres no estimar"
                  value="${st.julifor3dEstimate ? formatNumberDots(parseMoneyInput(st.julifor3dEstimate)) : ''}"
                />
              </div>
            `
                : ''
            }
          </div>
        `;
      })
      .join('');

    return `
      <div class="ob-step-anim">
        <h1 class="ob-title">Propuestas para tu meta</h1>
        <p class="ob-subtitle">
          ${target > 0 ? `Meta: ${formatCOP(target)} en ${st.goalMonths} meses · Disponible: ${formatCOP(available)}/mes` : `Disponible mensual: ${formatCOP(available)}`}
        </p>

        ${
          cantReachWithAvailable
            ? `
          <div class="ob-warning-box">
            <strong>Aviso:</strong> Para lograr <strong>${formatCOP(target)}</strong> en ${st.goalMonths} meses necesitas <strong>${formatCOP(neededPerMonth)}/mes</strong>, pero tu disponible actual es <strong>${formatCOP(available)}/mes</strong> (te faltan <strong>${formatCOP(Math.max(0, neededPerMonth - available))}/mes</strong>). Puedes elegir un plazo más realista o sumar un estimado de Julifor3D.
          </div>
        `
            : ''
        }

        ${cardsHtml}
      </div>
    `;
  };

  const renderStep11Projection = () => {
    const { plans } = buildProposals(st);
    const chosen =
      plans.find((p) => p.id === st.selectedPlan && !p.emptyEstimate) ||
      plans.find((p) => p.id === 'balanced') ||
      plans[0];

    const liquidNow = (Number(st.nequiBalance) || 0) + (Number(st.bancolombiaBalance) || 0) + (Number(st.efectivoBalance) || 0);
    const cdtNow = st.cdtOpened ? Number(st.cdtAmount) || 0 : 0;
    const debtNow = Number(st.tcDebt) || 0;
    const currentNet = liquidNow + cdtNow - debtNow;

    const horizonMonths = st.goalAmount > 0 && chosen?.monthsNeeded ? Math.min(60, chosen.monthsNeeded) : 12;
    const monthlySave = chosen?.monthly || 0;
    const projectedSavings = monthlySave * horizonMonths;
    const projectedNet = currentNet + projectedSavings;
    const totalPositive = Math.max(1, liquidNow + cdtNow + projectedSavings);

    const liquidPct = Math.round((liquidNow / totalPositive) * 100);
    const cdtPct = Math.round((cdtNow / totalPositive) * 100);
    const newSavingsPct = Math.round((projectedSavings / totalPositive) * 100);
    const growthPct = currentNet > 0 ? Math.round((projectedSavings / currentNet) * 100) : projectedSavings > 0 ? 100 : 0;

    return `
      <div class="ob-step-anim">
        <div style="text-align:center;margin-bottom:6px;">
          <img src="./assets/wolf-avatar.png" alt="JFinanzas" style="width:62px;height:62px;border-radius:50%;object-fit:cover;box-shadow:var(--shadow-md);" />
        </div>
        <h1 class="ob-title">Así podría ser tu patrimonio</h1>
        <p class="ob-subtitle">Proyección a ${horizonMonths} meses con el plan <strong>${chosen?.name || 'Equilibrado'}</strong></p>

        <div class="card" style="text-align:center;">
          <div style="font-size:0.78rem;font-weight:700;color:var(--text-muted);">Patrimonio proyectado</div>
          <div style="font-size:2rem;font-weight:900;color:var(--cat-income);margin:4px 0;font-variant-numeric:tabular-nums;">
            ${formatCOP(projectedNet)}
          </div>
          <div style="font-size:0.82rem;color:var(--text-secondary);">
            Hoy: <strong>${formatCOP(currentNet)}</strong> · Crecimiento estimado: <strong style="color:var(--cat-income);">+${growthPct}%</strong>
          </div>

          <div class="stacked-bar" style="margin-top:14px;">
            ${liquidPct > 0 ? `<div class="stacked-bar__seg" style="width:${liquidPct}%;background:#1864EB;"></div>` : ''}
            ${cdtPct > 0 ? `<div class="stacked-bar__seg" style="width:${cdtPct}%;background:#12919B;"></div>` : ''}
            ${newSavingsPct > 0 ? `<div class="stacked-bar__seg" style="width:${newSavingsPct}%;background:#2E8B57;"></div>` : ''}
          </div>
        </div>

        <div class="card">
          <div class="progress-row">
            <div class="progress-row__top">
              <span class="progress-row__name"><span class="cat-chip" style="background:#1864EB;">${icon('wallet', { size: 14 })}</span>Cuentas actuales</span>
              <span><strong>${formatCOP(liquidNow)}</strong> (${liquidPct}%)</span>
            </div>
            <div class="progress-bar"><div class="progress-bar__fill" style="width:${liquidPct}%;background:#1864EB;"></div></div>
          </div>

          <div class="progress-row">
            <div class="progress-row__top">
              <span class="progress-row__name"><span class="cat-chip" style="background:#12919B;">${icon('landmark', { size: 14 })}</span>CDT Bancolombia</span>
              <span><strong>${formatCOP(cdtNow)}</strong> (${cdtPct}%)</span>
            </div>
            <div class="progress-bar"><div class="progress-bar__fill" style="width:${cdtPct}%;background:#12919B;"></div></div>
          </div>

          <div class="progress-row">
            <div class="progress-row__top">
              <span class="progress-row__name"><span class="cat-chip" style="background:#2E8B57;">${icon('trending', { size: 14 })}</span>Ahorro acumulado (${horizonMonths}m)</span>
              <span><strong>${formatCOP(projectedSavings)}</strong> (${newSavingsPct}%)</span>
            </div>
            <div class="progress-bar"><div class="progress-bar__fill" style="width:${newSavingsPct}%;background:#2E8B57;"></div></div>
          </div>

          ${
            debtNow > 0
              ? `<div style="font-size:0.78rem;color:var(--danger);font-weight:700;margin-top:10px;">Deuda actual tarjeta Banco de Bogotá descontada: ${formatCOP(-debtNow)}</div>`
              : ''
          }
        </div>
      </div>
    `;
  };

  const persistAndFinish = async () => {
    const accounts = [
      {
        id: 'acc_nequi',
        name: 'Nequi',
        type: 'wallet',
        balance: Math.round(st.nequiBalance || 0),
        tag: 'Billetera',
        color: '#DA0081',
        gradient: 'linear-gradient(135deg, #210049 0%, #DA0081 100%)',
      },
      {
        id: 'acc_bancolombia',
        name: 'Bancolombia',
        type: 'bank',
        balance: Math.round(st.bancolombiaBalance || 0),
        tag: 'Ahorros',
        color: '#2C3540',
        gradient: 'linear-gradient(135deg, #1E242B 0%, #3E4A59 55%, #FDDA24 160%)',
      },
      {
        id: 'acc_efectivo',
        name: 'Efectivo',
        type: 'cash',
        balance: Math.round(st.efectivoBalance || 0),
        tag: 'Bolsillo',
        color: '#2E8B57',
        gradient: 'linear-gradient(135deg, #1D5E3A 0%, #34A064 100%)',
      },
      {
        id: 'acc_cdt_bancolombia',
        name: 'CDT Bancolombia',
        type: 'cdt',
        balance: st.cdtOpened ? Math.round(st.cdtAmount || 0) : 0,
        tag: 'CDT',
        color: '#1E75A8',
        gradient: 'linear-gradient(135deg, #0D3B66 0%, #1E75A8 100%)',
        cdt_opened: st.cdtOpened ? 1 : 0,
        cdt_term_months: st.cdtTermMonths ? Number(st.cdtTermMonths) : null,
        cdt_rate: st.cdtRate ? Number(st.cdtRate) : null,
        cdt_maturity_date: st.cdtMaturityDate || null,
      },
      {
        id: 'acc_tc_bogota',
        name: 'Banco de Bogotá',
        type: 'credit_card',
        // La deuda se guarda negativa para que SUM(balance) sea siempre el patrimonio neto exacto
        balance: -Math.abs(Math.round(st.tcDebt || 0)),
        tag: 'T. Crédito',
        color: '#1B4FD8',
        gradient: 'linear-gradient(135deg, #0A2563 0%, #1B4FD8 75%, #E11D48 150%)',
        cut_day: Math.min(31, Math.max(1, Number(st.tcCutDay) || 15)),
        pay_day: Math.min(31, Math.max(1, Number(st.tcPayDay) || 30)),
      },
    ];

    const plannedItems = [];
    if (st.salary > 0) {
      plannedItems.push({
        id: 'plan_salary',
        name: 'Salario mensual',
        category_id: 'salary',
        type: 'income',
        amount: st.salary,
        frequency: 'monthly',
        pay_day: st.salaryDay,
        account_id: 'acc_bancolombia',
      });
    }
    if (st.rentAmount > 0) {
      plannedItems.push({
        id: 'plan_rent',
        name: 'Alquiler',
        category_id: 'rent',
        type: 'expense',
        amount: st.rentAmount,
        frequency: 'monthly',
        pay_day: st.rentDay,
      });
    }
    for (const sub of st.subscriptions) {
      if (sub.amount > 0) {
        plannedItems.push({
          id: `plan_sub_${sub.id}`,
          name: sub.name,
          category_id: 'subs',
          type: 'expense',
          amount: sub.amount,
          frequency: 'monthly',
          pay_day: sub.day,
          subscription_brand: sub.name,
        });
      }
    }
    if (st.motoWeekly > 0) {
      plannedItems.push({
        id: 'plan_transport_moto',
        name: 'Transporte (moto)',
        category_id: 'transport',
        type: 'expense',
        amount: Math.round(st.motoWeekly * 4.33),
        frequency: 'weekly',
        weekly_base: st.motoWeekly,
        pay_day: st.motoDay,
      });
    }
    if (st.foodAmount > 0) {
      plannedItems.push({
        id: 'plan_food',
        name: 'Alimentación',
        category_id: 'food',
        type: 'expense',
        amount: st.foodAmount,
        frequency: 'monthly',
        pay_day: st.foodDay,
      });
    }
    for (const srv of st.services) {
      if (srv.amount > 0) {
        plannedItems.push({
          id: `plan_srv_${srv.id}`,
          name: srv.name,
          category_id: 'services',
          type: 'expense',
          amount: srv.amount,
          frequency: 'monthly',
          pay_day: srv.day,
        });
      }
    }

    const { plans, j3dExtra } = buildProposals(st);
    const chosen =
      plans.find((p) => p.id === st.selectedPlan && !p.emptyEstimate) ||
      plans.find((p) => p.id === 'balanced') ||
      plans[0];

    const goalTargetDate = addMonthsToDate(st.goalMonths).iso;
    const goal =
      st.goalAmount > 0
        ? {
            id: 'goal_primary',
            name: (st.goalName || 'Mi meta de ahorro').trim(),
            target_amount: st.goalAmount,
            saved_amount: 0,
            target_date: goalTargetDate,
            image_key: st.goalImage || 'ahorro',
            plan_type: chosen?.id || 'balanced',
            monthly_contribution: chosen?.monthly || 0,
          }
        : null;

    await saveOnboardingData({
      accounts,
      plannedItems,
      goal,
      julifor3dEstimate: j3dExtra,
      selectedPlan: chosen?.id || 'balanced',
    });

    showToast('¡Configuración guardada en SQLite!');
    onCompleted();
  };

  const render = () => {
    let bodyHtml = '';
    switch (st.step) {
      case 1:
        bodyHtml = renderStep1();
        break;
      case 2:
        bodyHtml = renderStep2Rent();
        break;
      case 3:
        bodyHtml = renderCatalogExpenseStep({
          color: '#7B4FD4',
          iconName: 'tv',
          title: 'Suscripciones',
          subtitle: 'Toca cada servicio para ingresar monto y día',
          catalog: SUBSCRIPTION_CATALOG,
          items: st.subscriptions,
          editingId: st.editingSubId,
          addingCustom: st.addingCustomSub,
          addBtnLabel: 'Otra',
          kind: 'sub',
        });
        break;
      case 4:
        bodyHtml = renderStep4Moto();
        break;
      case 5:
        bodyHtml = renderStep5Food();
        break;
      case 6:
        bodyHtml = renderCatalogExpenseStep({
          color: '#12919B',
          iconName: 'zap',
          title: 'Servicios',
          subtitle: 'Gas y otros servicios con su día de pago',
          catalog: SERVICES_CATALOG,
          items: st.services,
          editingId: st.editingServiceId,
          addingCustom: st.addingCustomService,
          addBtnLabel: 'Otro',
          kind: 'srv',
        });
        break;
      case 7:
        bodyHtml = renderStep7Balances();
        break;
      case 8:
        bodyHtml = renderStep8Analysis();
        break;
      case 9:
        bodyHtml = renderStep9Goal();
        break;
      case 10:
        bodyHtml = renderStep10Proposals();
        break;
      case 11:
      default:
        bodyHtml = renderStep11Projection();
        break;
    }

    const showBack = st.step > 1;
    // Después del salario (pasos 2 a 10) mostrar botón Omitir
    const showSkip = st.step >= 2 && st.step <= 10;
    const btnColor =
      st.step === 1
        ? '#2E8B57'
        : st.step === 2
          ? '#9B6B1E'
          : st.step === 3
            ? '#7B4FD4'
            : st.step === 4
              ? '#2B60C9'
              : st.step === 5
                ? '#DC6A26'
                : st.step === 6
                  ? '#12919B'
                  : 'var(--accent)';

    hostEl.innerHTML = `
      <div class="ob-shell">
        <div class="ob-topbar">
          <button type="button" class="ob-back-btn ${showBack ? '' : 'ob-back-btn--hidden'}" data-ob-back aria-label="Regresar">
            ${icon('chevron-left', { size: 22 })}
          </button>
          <span class="ob-step-indicator">Paso ${st.step} de 11</span>
          <button type="button" class="ob-skip-btn ${showSkip ? '' : 'ob-skip-btn--hidden'}" data-ob-skip>Omitir</button>
        </div>

        <div class="ob-scroll" id="ob-scroll">${bodyHtml}</div>

        <div class="ob-footer">
          <button type="button" class="btn btn--primary btn--block" id="ob-continue-btn" style="background:${btnColor};">
            ${st.step === 11 ? 'Continuar a Movimientos' : 'Continuar'}
          </button>
        </div>
      </div>
    `;

    bindEvents();
  };

  const bindEvents = () => {
    // Regresar
    hostEl.querySelector('[data-ob-back]')?.addEventListener('click', () => {
      if (isAnimatingSplash || st.step <= 1) return;
      st.editingSubId = null;
      st.addingCustomSub = false;
      st.editingServiceId = null;
      st.addingCustomService = false;
      st.step -= 1;
      render();
    });

    // Omitir (pasos 2 a 10)
    hostEl.querySelector('[data-ob-skip]')?.addEventListener('click', () => {
      if (st.step === 2) st.rentAmount = 0;
      if (st.step === 3) st.subscriptions = [];
      if (st.step === 4) st.motoWeekly = 0;
      if (st.step === 5) st.foodAmount = 0;
      if (st.step === 6) st.services = [];
      if (st.step === 9) st.goalAmount = 0;
      st.editingSubId = null;
      st.addingCustomSub = false;
      st.editingServiceId = null;
      st.addingCustomService = false;
      st.step = Math.min(11, st.step + 1);
      render();
    });

    // Continuar
    hostEl.querySelector('#ob-continue-btn')?.addEventListener('click', async () => {
      if (isAnimatingSplash) return;

      if (st.step === 1) {
        if (st.salary <= 0) {
          showToast('Ingresa tu salario mensual para comenzar');
          hostEl.querySelector('#ob-salary-input')?.focus();
          return;
        }
        // Animación de anillo llenándose de verde + efecto de salpicadura
        isAnimatingSplash = true;
        const circle = hostEl.querySelector('#ob-salary-circle');
        const splash = hostEl.querySelector('#ob-splash-layer');
        if (circle) {
          circle.setAttribute('stroke', '#2E8B57');
          circle.setAttribute('stroke-dashoffset', '0');
        }
        setTimeout(() => {
          splash?.classList.add('is-bursting');
        }, 280);
        setTimeout(() => {
          isAnimatingSplash = false;
          st.step = 2;
          render();
        }, 880);
        return;
      }

      if (st.step === 11) {
        await persistAndFinish();
        return;
      }

      st.editingSubId = null;
      st.addingCustomSub = false;
      st.editingServiceId = null;
      st.addingCustomService = false;
      st.step += 1;
      render();
    });

    // --- Eventos específicos por paso ---
    if (st.step === 1) {
      const inp = hostEl.querySelector('#ob-salary-input');
      const prefix = hostEl.querySelector('#ob-salary-prefix');
      const ringText = hostEl.querySelector('#ob-salary-ring-text');
      const circle = hostEl.querySelector('#ob-salary-circle');
      const C = 2 * Math.PI * 96;

      inp?.addEventListener('input', () => {
        st.salary = parseMoneyInput(inp.value);
        inp.value = st.salary > 0 ? formatNumberDots(st.salary) : '';
        const active = st.salary > 0;
        inp.classList.toggle('ob-money-input--pale', !active);
        prefix?.classList.toggle('ob-money-prefix--pale', !active);
        inp.style.color = active ? '#2E8B57' : '';
        if (prefix) prefix.style.color = active ? '#2E8B57' : '';
        if (ringText) {
          ringText.textContent = formatCOP(st.salary);
          ringText.className = `ob-money-display ${active ? 'ob-money-display--green' : 'ob-money-display--pale'}`;
        }
        if (circle) {
          circle.setAttribute('stroke', active ? '#2E8B57' : 'var(--ring-track)');
          circle.setAttribute('stroke-dashoffset', String(active ? C * 0.65 : C));
        }
      });

      hostEl.querySelectorAll('[data-salary-day]').forEach((btn) => {
        btn.addEventListener('click', () => {
          st.salaryDay = Number(btn.dataset.salaryDay);
          render();
        });
      });
    }

    if (st.step === 2) {
      const inp = hostEl.querySelector('#ob-rent-input');
      const prefix = hostEl.querySelector('#ob-cat-prefix');
      inp?.addEventListener('input', () => {
        st.rentAmount = parseMoneyInput(inp.value);
        inp.value = st.rentAmount > 0 ? formatNumberDots(st.rentAmount) : '';
        const active = st.rentAmount > 0;
        inp.classList.toggle('ob-money-input--pale', !active);
        prefix?.classList.toggle('ob-money-prefix--pale', !active);
        inp.style.color = active ? '#9B6B1E' : '';
        if (prefix) prefix.style.color = active ? '#9B6B1E' : '';
        updateLiveRingDOM(hostEl, st);
      });
      hostEl.querySelectorAll('[data-rent-day]').forEach((btn) => {
        btn.addEventListener('click', () => {
          st.rentDay = Number(btn.dataset.rentDay);
          render();
        });
      });
    }

    if (st.step === 3 || st.step === 6) {
      const isSub = st.step === 3;
      const list = isSub ? st.subscriptions : st.services;
      const catalog = isSub ? SUBSCRIPTION_CATALOG : SERVICES_CATALOG;
      const catColor = isSub ? '#7B4FD4' : '#12919B';

      let tempDay = 15;
      const curEditId = isSub ? st.editingSubId : st.editingServiceId;
      if (curEditId) {
        const existing = list.find((x) => x.id === curEditId);
        if (existing) tempDay = existing.day;
      }

      hostEl.querySelectorAll('[data-cat-pick]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (isSub) {
            st.editingSubId = btn.dataset.catPick;
            st.addingCustomSub = false;
          } else {
            st.editingServiceId = btn.dataset.catPick;
            st.addingCustomService = false;
          }
          render();
        });
      });

      hostEl.querySelector('[data-cat-add-custom]')?.addEventListener('click', () => {
        if (isSub) {
          st.editingSubId = null;
          st.addingCustomSub = true;
        } else {
          st.editingServiceId = null;
          st.addingCustomService = true;
        }
        render();
      });

      hostEl.querySelectorAll('[data-cat-editor-close]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (isSub) {
            st.editingSubId = null;
            st.addingCustomSub = false;
          } else {
            st.editingServiceId = null;
            st.addingCustomService = false;
          }
          render();
        });
      });

      const amtInput = hostEl.querySelector('#ob-item-amount');
      const amtPrefix = hostEl.querySelector('#ob-item-prefix');
      amtInput?.addEventListener('input', () => {
        const val = parseMoneyInput(amtInput.value);
        amtInput.value = val > 0 ? formatNumberDots(val) : '';
        const active = val > 0;
        amtInput.classList.toggle('ob-money-input--pale', !active);
        amtPrefix?.classList.toggle('ob-money-prefix--pale', !active);
        amtInput.style.color = active ? catColor : '';
        if (amtPrefix) amtPrefix.style.color = active ? catColor : '';
      });

      hostEl.querySelectorAll('[data-item-day]').forEach((btn) => {
        btn.addEventListener('click', () => {
          tempDay = Number(btn.dataset.itemDay);
          hostEl.querySelectorAll('[data-item-day]').forEach((b) => b.classList.remove('is-selected'));
          btn.classList.add('is-selected');
          const lbl = hostEl.querySelector('#ob-item-day-label');
          if (lbl) lbl.textContent = String(tempDay);
        });
      });

      hostEl.querySelector('[data-cat-item-remove]')?.addEventListener('click', (e) => {
        const removeId = e.currentTarget.dataset.catItemRemove;
        const idx = list.findIndex((x) => x.id === removeId);
        if (idx >= 0) list.splice(idx, 1);
        if (isSub) st.editingSubId = null;
        else st.editingServiceId = null;
        render();
      });

      hostEl.querySelector('[data-cat-item-save]')?.addEventListener('click', () => {
        const amount = parseMoneyInput(hostEl.querySelector('#ob-item-amount')?.value);
        if (amount <= 0) {
          showToast('Ingresa un monto mayor a COP$0');
          return;
        }
        const isCustom = isSub ? st.addingCustomSub : st.addingCustomService;
        if (isCustom) {
          const customName = (hostEl.querySelector('#ob-item-name')?.value || '').trim();
          if (!customName) {
            showToast('Escribe un nombre para agregarlo');
            return;
          }
          list.push({
            id: `custom_${Date.now()}`,
            name: customName,
            amount,
            day: tempDay,
            bg: catColor,
            fg: '#FFFFFF',
            short: customName.slice(0, 2).toUpperCase(),
          });
          if (isSub) st.addingCustomSub = false;
          else st.addingCustomService = false;
        } else if (curEditId) {
          const existing = list.find((x) => x.id === curEditId);
          if (existing) {
            existing.amount = amount;
            existing.day = tempDay;
          } else {
            const meta = catalog.find((c) => c.id === curEditId);
            if (meta) {
              list.push({ ...meta, amount, day: tempDay });
            }
          }
          if (isSub) st.editingSubId = null;
          else st.editingServiceId = null;
        }
        render();
      });
    }

    if (st.step === 4) {
      const inp = hostEl.querySelector('#ob-moto-input');
      const prefix = hostEl.querySelector('#ob-moto-prefix');
      const outMonthly = hostEl.querySelector('#ob-moto-monthly');
      inp?.addEventListener('input', () => {
        st.motoWeekly = parseMoneyInput(inp.value);
        inp.value = st.motoWeekly > 0 ? formatNumberDots(st.motoWeekly) : '';
        const active = st.motoWeekly > 0;
        inp.classList.toggle('ob-money-input--pale', !active);
        prefix?.classList.toggle('ob-money-prefix--pale', !active);
        inp.style.color = active ? '#2B60C9' : '';
        if (prefix) prefix.style.color = active ? '#2B60C9' : '';
        if (outMonthly) outMonthly.textContent = formatCOP(Math.round(st.motoWeekly * 4.33));
        updateLiveRingDOM(hostEl, st);
      });
      hostEl.querySelectorAll('[data-moto-day]').forEach((btn) => {
        btn.addEventListener('click', () => {
          st.motoDay = btn.dataset.motoDay === 'none' ? null : Number(btn.dataset.motoDay);
          render();
        });
      });
    }

    if (st.step === 5) {
      const inp = hostEl.querySelector('#ob-food-input');
      const prefix = hostEl.querySelector('#ob-food-prefix');
      inp?.addEventListener('input', () => {
        st.foodAmount = parseMoneyInput(inp.value);
        inp.value = st.foodAmount > 0 ? formatNumberDots(st.foodAmount) : '';
        const active = st.foodAmount > 0;
        inp.classList.toggle('ob-money-input--pale', !active);
        prefix?.classList.toggle('ob-money-prefix--pale', !active);
        inp.style.color = active ? '#DC6A26' : '';
        if (prefix) prefix.style.color = active ? '#DC6A26' : '';
        updateLiveRingDOM(hostEl, st);
      });
      hostEl.querySelectorAll('[data-food-day]').forEach((btn) => {
        btn.addEventListener('click', () => {
          st.foodDay = btn.dataset.foodDay === 'none' ? null : Number(btn.dataset.foodDay);
          render();
        });
      });
    }

    if (st.step === 7) {
      const updateNetWorth = () => {
        const total =
          (Number(st.nequiBalance) || 0) +
          (Number(st.bancolombiaBalance) || 0) +
          (Number(st.efectivoBalance) || 0) +
          (st.cdtOpened ? Number(st.cdtAmount) || 0 : 0) -
          (Number(st.tcDebt) || 0);
        const el = hostEl.querySelector('#ob-net-worth-live');
        if (el) el.textContent = formatCOP(total);
      };

      hostEl.querySelectorAll('[data-bal]').forEach((inp) => {
        inp.addEventListener('input', () => {
          const val = parseMoneyInput(inp.value);
          st[inp.dataset.bal] = val;
          inp.value = val > 0 ? formatNumberDots(val) : '';
          updateNetWorth();
        });
      });

      hostEl.querySelectorAll('[data-text]').forEach((inp) => {
        inp.addEventListener('input', () => {
          st[inp.dataset.text] = inp.value;
        });
      });

      hostEl.querySelectorAll('[data-day-num]').forEach((inp) => {
        inp.addEventListener('input', () => {
          const n = Math.min(31, Math.max(1, Number(inp.value) || 1));
          st[inp.dataset.dayNum] = n;
        });
      });

      hostEl.querySelector('[data-toggle-cdt]')?.addEventListener('click', () => {
        st.cdtOpened = !st.cdtOpened;
        if (!st.cdtOpened) st.cdtAmount = 0;
        render();
      });
    }

    if (st.step === 9) {
      const slider = hostEl.querySelector('#ob-goal-slider');
      const amtInput = hostEl.querySelector('#ob-goal-amount-input');
      const prefix = hostEl.querySelector('#ob-goal-prefix');
      const display = hostEl.querySelector('#ob-goal-display');
      const monthsInput = hostEl.querySelector('#ob-goal-months');
      const etaHint = hostEl.querySelector('#ob-goal-eta-hint');
      const sliderMax = 30000000;

      const syncGoalVisuals = (fromSlider) => {
        const color = getSliderColor(st.goalAmount);
        const clamped = Math.min(sliderMax, st.goalAmount);
        const pct = Math.round((clamped / sliderMax) * 100);
        const active = st.goalAmount > 0;

        if (display) {
          display.textContent = formatCOP(st.goalAmount);
          display.style.color = color;
        }
        if (slider && !fromSlider) slider.value = String(clamped);
        if (slider) {
          slider.style.setProperty('--slider-color', color);
          slider.style.background = `linear-gradient(90deg, ${color} ${pct}%, var(--ring-track) ${pct}%)`;
        }
        if (amtInput) {
          if (fromSlider) amtInput.value = active ? formatNumberDots(st.goalAmount) : '';
          amtInput.classList.toggle('ob-money-input--pale', !active);
          amtInput.style.color = active ? color : '';
        }
        if (prefix) {
          prefix.classList.toggle('ob-money-prefix--pale', !active);
          prefix.style.color = active ? color : '';
        }
      };

      slider?.addEventListener('input', () => {
        st.goalAmount = Number(slider.value) || 0;
        syncGoalVisuals(true);
      });

      amtInput?.addEventListener('input', () => {
        st.goalAmount = parseMoneyInput(amtInput.value);
        amtInput.value = st.goalAmount > 0 ? formatNumberDots(st.goalAmount) : '';
        syncGoalVisuals(false);
      });

      hostEl.querySelector('#ob-goal-name')?.addEventListener('input', (e) => {
        st.goalName = e.target.value;
      });

      monthsInput?.addEventListener('input', () => {
        st.goalMonths = Math.min(120, Math.max(1, Number(monthsInput.value) || 1));
        if (etaHint) {
          etaHint.textContent = `Plazo objetivo: ${st.goalMonths} meses (${addMonthsToDate(st.goalMonths).label})`;
        }
      });

      hostEl.querySelectorAll('[data-goal-img]').forEach((btn) => {
        btn.addEventListener('click', () => {
          st.goalImage = btn.dataset.goalImg;
          render();
        });
      });
    }

    if (st.step === 10) {
      hostEl.querySelectorAll('[data-stop-plan-click]').forEach((el) => {
        el.addEventListener('click', (e) => e.stopPropagation());
      });

      hostEl.querySelectorAll('[data-plan-pick]').forEach((card) => {
        card.addEventListener('click', () => {
          const planId = card.dataset.planPick;
          if (planId === 'julifor3d' && parseMoneyInput(st.julifor3dEstimate) <= 0) {
            showToast('Escribe tu ganancia mensual estimada de Julifor3D para elegir este plan');
            hostEl.querySelector('#ob-j3d-estimate')?.focus();
            return;
          }
          st.selectedPlan = planId;
          render();
        });
      });

      const j3dInp = hostEl.querySelector('#ob-j3d-estimate');
      j3dInp?.addEventListener('input', () => {
        const val = parseMoneyInput(j3dInp.value);
        st.julifor3dEstimate = val > 0 ? String(val) : '';
        if (val > 0) st.selectedPlan = 'julifor3d';
        else if (st.selectedPlan === 'julifor3d') st.selectedPlan = 'balanced';
        render();
        // Restaurar foco tras re-render
        const nextInp = hostEl.querySelector('#ob-j3d-estimate');
        if (nextInp) {
          nextInp.focus();
          const len = nextInp.value.length;
          nextInp.setSelectionRange(len, len);
        }
      });
    }
  };

  render();
}
