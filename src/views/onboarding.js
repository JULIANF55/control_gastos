import { icon } from '../utils/icons.js';
import { IS_PUBLIC_WEB } from '../config/edition.js';
import {
  formatCOP,
  formatNumberDots,
  parseMoneyInput,
  formatCompactCOP,
  addMonthsToDate,
  addDaysISO,
  getTodayISO,
} from '../utils/format.js';
import { renderBrandBadge } from '../utils/logos.js';
import { saveOnboardingData } from '../db/database.js';
import { showToast } from '../components/toast.js';

// Claro removido de Suscripciones (el plan móvil queda en Servicios)
export const SUBSCRIPTION_CATALOG = [
  { id: 'netflix', name: 'Netflix', bg: '#E50914', fg: '#FFFFFF', short: 'N' },
  { id: 'gemini-pro', name: 'Gemini Pro', bg: '#1A73E8', fg: '#FFFFFF', short: 'G' },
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
  { id: 'plan-movil', name: 'Plan móvil', bg: '#0D9488', fg: '#FFFFFF', short: 'MOV' },
  { id: 'administracion', name: 'Admin', bg: '#155E75', fg: '#FFFFFF', short: 'ADM' },
];

const WEEKDAYS = [
  { id: 1, short: 'Lun', name: 'Lunes' },
  { id: 2, short: 'Mar', name: 'Martes' },
  { id: 3, short: 'Mié', name: 'Miércoles' },
  { id: 4, short: 'Jue', name: 'Jueves' },
  { id: 5, short: 'Vie', name: 'Viernes' },
  { id: 6, short: 'Sáb', name: 'Sábado' },
  { id: 7, short: 'Dom', name: 'Domingo' },
];

const GOAL_IMAGES = IS_PUBLIC_WEB
  ? [
      { key: 'estudio', label: 'Estudio', src: './assets/goals/estudio.jpg' },
      { key: 'emergencias', label: 'Emergencias', src: './assets/goals/emergencias.jpg' },
      { key: 'apartamento', label: 'Apartamento', src: './assets/goals/apartamento.jpg' },
      { key: 'ahorro', label: 'Ahorro', src: './assets/goals/ahorro.jpg' },
      { key: 'moto', label: 'Moto', src: './assets/goals/moto.jpg' },
      { key: 'viaje', label: 'Viaje', src: './assets/goals/viaje.jpg' },
    ]
  : [
      { key: 'estudio', label: 'Estudio', src: './assets/goals/estudio.jpg' },
      { key: 'empresa', label: 'Empresa', src: './assets/goals/empresa.jpg' },
      { key: 'emergencias', label: 'Emergencias', src: './assets/goals/emergencias.jpg' },
      { key: 'apartamento', label: 'Apartamento', src: './assets/goals/apartamento.jpg' },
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
    // Paso 1: Salario (sin calendario inline; se elige en ventana superpuesta)
    salary: 0,
    salaryDay: 30,
    // Paso 2: Alquiler
    rentAmount: 0,
    rentDay: 5,
    // Paso 3: Suscripciones [{ id, name, amount, day, bg, fg, short }]
    subscriptions: [],
    // Paso 4: Transporte (moto) — primero valor, luego frecuencia (semanal x4.33 o mensual)
    motoAmount: 0,
    motoFrequency: 'weekly', // 'weekly' | 'monthly'
    motoWeekday: 1, // 1=Lunes .. 7=Domingo (cuando es semanal)
    motoDay: null, // 1..31 o null (cuando es mensual)
    // Paso 5: Alimentación
    foodAmount: 0,
    foodDay: null,
    // Paso 6: Servicios [{ id, name, amount, day, bg, fg, short }]
    services: [],
    // Paso 7: Saldos iniciales (solo cuentas reales; 2 CDT de 30 días + TC por cupo total y disponible)
    nequiBalance: 0,
    bancolombiaBalance: 0,
    efectivoBalance: 0,
    cdtNegOpened: false,
    cdtNegAmount: 0,
    cdtNegRate: '',
    cdtNegMaturityDate: '',
    cdtEstOpened: false,
    cdtEstAmount: 0,
    cdtEstRate: '',
    cdtEstMaturityDate: '',
    tcLimit: 0,
    tcAvailable: 0,
    tcCutDay: 15,
    tcPayDay: 30,
    // Paso 9: Metas de ahorro
    goalName: IS_PUBLIC_WEB ? 'Meta de ahorro' : 'Meta Negocio',
    goalAmount: 0,
    goalMonths: 12,
    goalImage: IS_PUBLIC_WEB ? 'ahorro' : 'empresa',
    studyEnabled: true,
    studyName: 'Semestre Estudio',
    studyAmount: 0,
    studyImage: 'ahorro',
    // Paso 10: Propuestas
    selectedPlan: 'balanced',
    julifor3dEstimate: '',
    // Ventana superpuesta activa: null | { type: 'salary-day'|'rent-day'|'food-day'|'moto-freq'|'catalog-item', ... }
    modal: null,
  };
}

function getMotoMonthly(st) {
  const val = Number(st.motoAmount) || 0;
  if (val <= 0) return 0;
  return st.motoFrequency === 'weekly' ? Math.round(val * 4.33) : val;
}

function getTcDebt(st) {
  const limit = Number(st.tcLimit) || 0;
  const avail = Number(st.tcAvailable) || 0;
  if (limit <= 0 && avail <= 0) return 0;
  return Math.max(0, limit - avail);
}

function isTcInvalid(st) {
  const limit = Number(st.tcLimit) || 0;
  const avail = Number(st.tcAvailable) || 0;
  return avail > limit;
}

function getCategoryTotals(st) {
  const subsTotal = st.subscriptions.reduce((s, item) => s + (Number(item.amount) || 0), 0);
  const motoMonthly = getMotoMonthly(st);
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

function getWeekdayName(id) {
  return WEEKDAYS.find((w) => w.id === id)?.name || 'Lunes';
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
      ...(!IS_PUBLIC_WEB
        ? [makePlan('julifor3d', 'Con ventas de Julifor3D', 'Equilibrado + 3D', j3dMonthly, { requiresEstimate: true })]
        : []),
    ],
  };
}

export function mountOnboarding(hostEl, { onCompleted }) {
  const st = createInitialState();
  let isAnimatingSplash = false;

  const triggerSalarySplashAndAdvance = () => {
    isAnimatingSplash = true;
    const circle = hostEl.querySelector('#ob-salary-circle');
    const splash = hostEl.querySelector('#ob-splash-layer');
    if (circle) {
      circle.setAttribute('stroke', '#2E8B57');
      circle.setAttribute('stroke-dashoffset', '0');
    }
    setTimeout(() => {
      splash?.classList.add('is-bursting');
    }, 300);
    setTimeout(() => {
      isAnimatingSplash = false;
      st.step = 2;
      render();
    }, 900);
  };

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

    // Regla 1: el anillo NO se llena mientras escribo (stroke-dashoffset permanece en C hasta Continuar)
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
              stroke="var(--ring-track)"
              stroke-width="18"
              stroke-linecap="round"
              stroke-dasharray="${C}"
              stroke-dashoffset="${C}"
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

        <div class="ob-expense-card" style="text-align:center;">
          <div style="font-size:0.8rem;font-weight:700;color:var(--text-secondary);">Monto mensual</div>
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
          <button type="button" class="ob-modal-chip" data-open-modal="salary-day">
            ${icon('calendar', { size: 14 })} Día de pago: Día ${st.salaryDay}
          </button>
        </div>
      </div>
    `;
  };

  const renderStep2Rent = () => {
    const hasVal = st.rentAmount > 0;
    return `
      <div class="ob-step-anim" style="--active-cat-color:#9B6B1E;">
        ${renderProgressHeader(st)}
        <div class="ob-expense-card" style="text-align:center;">
          <div class="ob-expense-head" style="text-align:left;">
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

          <button type="button" class="ob-modal-chip" data-open-modal="rent-day">
            ${icon('calendar', { size: 14 })} Día de pago: Día ${st.rentDay}
          </button>
        </div>
      </div>
    `;
  };

  const renderCatalogExpenseStep = ({ color, iconName, title, subtitle, catalog, items, addBtnLabel, kind }) => {
    const total = items.reduce((s, x) => s + (Number(x.amount) || 0), 0);

    const tilesHtml = catalog
      .map((c) => {
        const added = items.find((x) => x.id === c.id);
        return `
          <button type="button" class="catalog-tile ${added ? 'is-added' : ''}" data-cat-pick="${c.id}" data-cat-kind="${kind}">
            ${renderBrandBadge(c.name, { bg: c.bg, fg: c.fg, shortLabel: c.short, size: 42 })}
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
        <button type="button" class="catalog-tile is-added" data-cat-pick="${x.id}" data-cat-kind="${kind}">
          ${renderBrandBadge(x.name, { bg: color, fg: '#FFFFFF', shortLabel: x.name.slice(0, 2).toUpperCase(), size: 42 })}
          <span class="catalog-tile__name">${x.name}</span>
          <span class="catalog-tile__val">${formatCompactCOP(x.amount)} · Día ${x.day}</span>
        </button>
      `
      )
      .join('');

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
            <button type="button" class="catalog-tile" data-cat-add-custom="${kind}">
              <span class="brand-badge" style="width:42px;height:42px;background:var(--surface-elevated);color:${color};border:1.5px dashed ${color};">+</span>
              <span class="catalog-tile__name">${addBtnLabel}</span>
            </button>
          </div>
        </div>
      </div>
    `;
  };

  const renderStep4Moto = () => {
    const hasVal = st.motoAmount > 0;
    const monthlyCalc = getMotoMonthly(st);
    const freqSummary =
      st.motoFrequency === 'weekly'
        ? `Semanal · Cada ${getWeekdayName(st.motoWeekday)} (× 4,33 = ${formatCOP(monthlyCalc)}/mes)`
        : `Mensual · ${st.motoDay ? `Día ${st.motoDay}` : 'Sin fecha fija'} (sin multiplicar)`;

    return `
      <div class="ob-step-anim" style="--active-cat-color:#2B60C9;">
        ${renderProgressHeader(st)}
        <div class="ob-expense-card" style="text-align:center;">
          <div class="ob-expense-head" style="text-align:left;">
            <div class="ob-expense-badge" style="background:#2B60C9;">${icon('bike', { size: 22 })}</div>
            <div>
              <div style="font-size:1.05rem;font-weight:900;">Transporte (moto)</div>
              <div style="font-size:0.78rem;color:var(--text-muted);">Primero ingresa el valor; luego elegirás si es semanal o mensual</div>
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
              value="${hasVal ? formatNumberDots(st.motoAmount) : ''}"
            />
          </div>

          <div class="kpi-box" style="text-align:center;margin-bottom:8px;">
            <div class="kpi-box__label" id="ob-moto-calc-label">
              ${st.motoFrequency === 'weekly' ? 'Proyección mensual (valor × 4,33)' : 'Monto mensual (sin multiplicar)'}
            </div>
            <div class="kpi-box__value" id="ob-moto-monthly" style="color:#2B60C9;">${formatCOP(monthlyCalc)}</div>
          </div>

          <button type="button" class="ob-modal-chip" data-open-modal="moto-freq">
            ${icon('calendar', { size: 14 })} ${freqSummary}
          </button>
        </div>
      </div>
    `;
  };

  const renderStep5Food = () => {
    const hasVal = st.foodAmount > 0;
    return `
      <div class="ob-step-anim" style="--active-cat-color:#DC6A26;">
        ${renderProgressHeader(st)}
        <div class="ob-expense-card" style="text-align:center;">
          <div class="ob-expense-head" style="text-align:left;">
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

          <button type="button" class="ob-modal-chip" data-open-modal="food-day">
            ${icon('calendar', { size: 14 })} ${st.foodDay ? `Día ${st.foodDay}` : 'Sin fecha fija (opcional)'}
          </button>
        </div>
      </div>
    `;
  };

  const renderStep7Balances = () => {
    const tcDebt = getTcDebt(st);
    const tcErr = isTcInvalid(st);
    const cdtTotal =
      (st.cdtNegOpened ? Number(st.cdtNegAmount) || 0 : 0) +
      (st.cdtEstOpened ? Number(st.cdtEstAmount) || 0 : 0);
    const liquidAssets =
      (Number(st.nequiBalance) || 0) +
      (Number(st.bancolombiaBalance) || 0) +
      (Number(st.efectivoBalance) || 0);
    const netWorth = liquidAssets + cdtTotal - tcDebt;

    return `
      <div class="ob-step-anim">
        <h1 class="ob-title">Saldos iniciales</h1>
        <p class="ob-subtitle">${IS_PUBLIC_WEB ? 'Ingresa el saldo actual de tus cuentas para empezar.' : 'Solo cuentas reales. Tus metas se vincularán a tus CDT si los abres.'}</p>

        <div class="kpi-box" style="text-align:center;margin-bottom:12px;">
          <div class="kpi-box__label">Patrimonio inicial calculado</div>
          <div class="kpi-box__value" id="ob-net-worth-live" style="font-size:1.35rem;color:var(--accent-text);">${formatCOP(netWorth)}</div>
          <div style="font-size:0.72rem;color:var(--text-muted);margin-top:2px;">
            Disponible (sin CDT): <strong>${formatCOP(liquidAssets - tcDebt)}</strong> · Inmovilizado CDT: <strong>${formatCOP(cdtTotal)}</strong>
          </div>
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
              <div style="font-weight:800;font-size:0.95rem;">${IS_PUBLIC_WEB ? 'CDT de ahorro (30 días)' : 'CDT Negocio (30 días)'}</div>
              <div style="font-size:0.74rem;color:var(--text-muted);">Inversión Virtual · Desde COP$500.000</div>
            </div>
            <button type="button" class="btn btn--soft btn--sm" data-toggle-cdt="neg">
              ${st.cdtNegOpened ? 'Ya lo tengo' : 'Aún no lo abro'}
            </button>
          </div>
          ${
            st.cdtNegOpened
              ? `
            <div class="field">
              <label>Monto actual CDT Negocio (COP$)</label>
              <input class="input" type="text" inputmode="numeric" data-bal="cdtNegAmount" placeholder="0" value="${st.cdtNegAmount ? formatNumberDots(st.cdtNegAmount) : ''}" />
            </div>
            <div class="field-grid">
              <div class="field" style="margin-bottom:0;">
                <label>Tasa % E.A. (opcional)</label>
                <input class="input" type="number" inputmode="decimal" step="0.01" data-text="cdtNegRate" placeholder="Ver en app" value="${st.cdtNegRate}" />
              </div>
              <div class="field" style="margin-bottom:0;">
                <label>Vencimiento real</label>
                <input class="input" type="date" data-text="cdtNegMaturityDate" value="${st.cdtNegMaturityDate || addDaysISO(getTodayISO(), 30)}" />
              </div>
            </div>
          `
              : `<div style="font-size:0.77rem;color:var(--text-secondary);">Se creará en COP$0 para vincularlo a tu Meta Negocio. Cada aporte mensual se registra como transferencia.</div>`
          }
        </div>

        <div class="card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">
            <div>
              <div style="font-weight:800;font-size:0.95rem;">CDT Estudio (30 días)</div>
              <div style="font-size:0.74rem;color:var(--text-muted);">Inversión Virtual · Desde COP$500.000</div>
            </div>
            <button type="button" class="btn btn--soft btn--sm" data-toggle-cdt="est">
              ${st.cdtEstOpened ? 'Ya lo tengo' : 'Aún no lo abro'}
            </button>
          </div>
          ${
            st.cdtEstOpened
              ? `
            <div class="field">
              <label>Monto actual CDT Estudio (COP$)</label>
              <input class="input" type="text" inputmode="numeric" data-bal="cdtEstAmount" placeholder="0" value="${st.cdtEstAmount ? formatNumberDots(st.cdtEstAmount) : ''}" />
            </div>
            <div class="field-grid">
              <div class="field" style="margin-bottom:0;">
                <label>Tasa % E.A. (opcional)</label>
                <input class="input" type="number" inputmode="decimal" step="0.01" data-text="cdtEstRate" placeholder="Ver en app" value="${st.cdtEstRate}" />
              </div>
              <div class="field" style="margin-bottom:0;">
                <label>Vencimiento real</label>
                <input class="input" type="date" data-text="cdtEstMaturityDate" value="${st.cdtEstMaturityDate || addDaysISO(getTodayISO(), 30)}" />
              </div>
            </div>
          `
              : `<div style="font-size:0.77rem;color:var(--text-secondary);">Se creará en COP$0 para vincularlo a tu Meta Estudio (ciclo cada 6 meses).</div>`
          }
        </div>

        <div class="card">
          <div style="font-weight:800;font-size:0.95rem;margin-bottom:8px;">Tarjeta de crédito Banco de Bogotá</div>
          <div class="field-grid">
            <div class="field">
              <label>Cupo total (COP$)</label>
              <input class="input" type="text" inputmode="numeric" data-bal="tcLimit" placeholder="0" value="${st.tcLimit ? formatNumberDots(st.tcLimit) : ''}" />
            </div>
            <div class="field">
              <label>Cupo disponible (COP$)</label>
              <input class="input" type="text" inputmode="numeric" data-bal="tcAvailable" placeholder="0" value="${st.tcAvailable ? formatNumberDots(st.tcAvailable) : ''}" />
            </div>
          </div>

          <div class="kpi-box" style="margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;">
            <span class="kpi-box__label">Deuda calculada (total − disponible)</span>
            <strong id="ob-tc-debt-live" style="font-size:1rem;color:${tcDebt > 0 ? 'var(--danger)' : 'var(--cat-income)'};font-variant-numeric:tabular-nums;">
              ${formatCOP(tcDebt)}
            </strong>
          </div>

          <div id="ob-tc-error" class="ob-error-box" style="display:${tcErr ? 'block' : 'none'};margin-bottom:10px;">
            El cupo disponible no puede ser mayor que el cupo total.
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

    const { available } = getCategoryTotals(st);
    const negSaved = st.cdtNegOpened ? Number(st.cdtNegAmount) || 0 : 0;
    const negMonthly = st.goalAmount > 0 ? Math.ceil(Math.max(0, st.goalAmount - negSaved) / Math.max(1, st.goalMonths)) : 0;
    const studyMonthly = st.studyAmount > 0 ? Math.ceil(st.studyAmount / 6) : 0;
    const totalMonthlyGoals = negMonthly + studyMonthly;
    const exceedsAvailable = totalMonthlyGoals > 0 && totalMonthlyGoals > available;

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
        <p class="ob-subtitle">${IS_PUBLIC_WEB ? 'Define tu meta principal de ahorro y opcionalmente tu meta de estudio.' : 'Puedes crear tus dos metas de ahorro.'}</p>

        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <strong style="font-size:0.95rem;">${IS_PUBLIC_WEB ? '1. Meta de ahorro' : '1. Meta Negocio'}</strong>
            <span class="day-group__badge day-group__badge--accent">${IS_PUBLIC_WEB ? 'Ahorro' : 'Empresa'}</span>
          </div>

          <div style="text-align:center;">
            <div id="ob-goal-display" style="font-size:1.7rem;font-weight:900;font-variant-numeric:tabular-nums;color:${sliderColor};transition:color 180ms;">
              ${formatCOP(st.goalAmount)}
            </div>
            <div style="font-size:0.76rem;color:var(--text-muted);" id="ob-goal-eta-hint">
              Plazo: ${st.goalMonths} meses (${targetEta.label}) · Aporte sugerido: ${formatCOP(negMonthly)}/mes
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

          <div class="field-grid">
            <div class="field">
              <label>Nombre</label>
              <input id="ob-goal-name" class="input" type="text" placeholder="Meta Negocio" value="${st.goalName}" />
            </div>
            <div class="field">
              <label>Plazo (meses)</label>
              <input id="ob-goal-months" class="input" type="number" inputmode="numeric" min="1" max="120" value="${st.goalMonths}" />
            </div>
          </div>

          <div style="font-size:0.74rem;font-weight:700;color:var(--text-secondary);">${IS_PUBLIC_WEB ? 'Imagen de la meta' : 'Fondo de Meta Negocio'}</div>
          <div class="goal-img-grid">${imgsHtml}</div>
        </div>

        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <strong style="font-size:0.95rem;">2. Meta Estudio (cada 6 meses)</strong>
            <span class="day-group__badge">CDT Estudio</span>
          </div>
          <div class="field">
            <label>Valor del semestre (estimado editable después)</label>
            <input id="ob-study-amount" class="input" type="text" inputmode="numeric" placeholder="Ej: 2.400.000 (opcional)" value="${st.studyAmount > 0 ? formatNumberDots(st.studyAmount) : ''}" />
          </div>
          <div style="font-size:0.78rem;color:var(--text-secondary);" id="ob-study-monthly-hint">
            Aporte mensual sugerido (valor ÷ 6): <strong>${formatCOP(studyMonthly)}/mes</strong>
          </div>
        </div>

        <div class="kpi-box" style="margin-bottom:10px;">
          <div style="display:flex;justify-content:space-between;font-size:0.82rem;margin-bottom:4px;">
            <span>Ahorro planeado metas (no gasto)</span>
            <strong id="ob-goals-sum-live">${formatCOP(totalMonthlyGoals)}/mes</strong>
          </div>
          <div style="display:flex;justify-content:space-between;font-size:0.78rem;color:var(--text-muted);">
            <span>Disponible para ahorrar (Paso 8)</span>
            <strong>${formatCOP(available)}/mes</strong>
          </div>
        </div>

        <div id="ob-goals-warn" class="ob-warning-box" style="display:${exceedsAvailable ? 'block' : 'none'};">
          <strong>Atención:</strong> La suma de aportes (${formatCOP(totalMonthlyGoals)}/mes) supera tu disponible para ahorrar (${formatCOP(available)}/mes). Puedes ajustar plazos o valores.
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
    const cdtNow =
      (st.cdtNegOpened ? Number(st.cdtNegAmount) || 0 : 0) +
      (st.cdtEstOpened ? Number(st.cdtEstAmount) || 0 : 0);
    const debtNow = getTcDebt(st);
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

  /**
   * Renderiza la ventana superpuesta elegante para fechas, suscripciones/servicios y frecuencia de transporte.
   */
  const renderActiveModal = () => {
    const m = st.modal;
    if (!m) return '';

    if (m.type === 'salary-day' || m.type === 'rent-day' || m.type === 'food-day') {
      const cfg =
        m.type === 'salary-day'
          ? { title: '¿Qué día del mes te pagan?', color: '#2E8B57', selected: st.salaryDay, optional: false, amount: st.salary, label: 'Salario mensual' }
          : m.type === 'rent-day'
            ? { title: '¿Qué día del mes pagas el alquiler?', color: '#9B6B1E', selected: st.rentDay, optional: false, amount: st.rentAmount, label: 'Alquiler' }
            : { title: '¿Qué día del mes? (opcional)', color: '#DC6A26', selected: st.foodDay, optional: true, amount: st.foodAmount, label: 'Alimentación' };

      return `
        <div class="ob-modal-backdrop" data-modal-close style="--active-cat-color:${cfg.color};">
          <div class="ob-modal-card" data-modal-stop>
            <div class="ob-modal-handle"></div>
            <div class="ob-modal-head">
              <div>
                <div style="font-size:0.76rem;font-weight:700;color:var(--text-muted);">${cfg.label} · ${formatCOP(cfg.amount)}</div>
                <div style="font-size:1.05rem;font-weight:900;">${cfg.title}</div>
              </div>
              <button type="button" class="icon-btn" data-modal-close aria-label="Cerrar">${icon('x', { size: 18 })}</button>
            </div>
            ${renderDayGrid(cfg.selected, { optional: cfg.optional, dataAttr: 'data-modal-day' })}
            <button type="button" class="btn btn--primary btn--block" style="background:${cfg.color};margin-top:16px;" data-modal-confirm-day>
              ${icon('check', { size: 18 })} ¡Listo!
            </button>
          </div>
        </div>
      `;
    }

    if (m.type === 'moto-freq') {
      const isWeekly = st.motoFrequency === 'weekly';
      const monthlyVal = getMotoMonthly(st);
      const weekdayBtns = WEEKDAYS.map(
        (w) => `
        <button type="button" class="weekday-pill ${st.motoWeekday === w.id ? 'is-selected' : ''}" data-modal-weekday="${w.id}">
          ${w.short}
        </button>
      `
      ).join('');

      return `
        <div class="ob-modal-backdrop" data-modal-close style="--active-cat-color:#2B60C9;">
          <div class="ob-modal-card" data-modal-stop>
            <div class="ob-modal-handle"></div>
            <div class="ob-modal-head">
              <div>
                <div style="font-size:0.76rem;font-weight:700;color:var(--text-muted);">Transporte (moto) · ${formatCOP(st.motoAmount)}</div>
                <div style="font-size:1.05rem;font-weight:900;">¿Con qué frecuencia pagas?</div>
              </div>
              <button type="button" class="icon-btn" data-modal-close aria-label="Cerrar">${icon('x', { size: 18 })}</button>
            </div>

            <div class="segmented segmented--two" style="margin-bottom:12px;">
              <button type="button" class="segmented__btn ${isWeekly ? 'is-active' : ''}" data-modal-freq="weekly">Semanal</button>
              <button type="button" class="segmented__btn ${!isWeekly ? 'is-active' : ''}" data-modal-freq="monthly">Mensual</button>
            </div>

            <div class="kpi-box" style="text-align:center;margin-bottom:12px;">
              <div class="kpi-box__label">${isWeekly ? 'Total mensual (valor × 4,33)' : 'Total mensual (sin multiplicar)'}</div>
              <div class="kpi-box__value" style="color:#2B60C9;">${formatCOP(monthlyVal)}</div>
            </div>

            ${
              isWeekly
                ? `
              <div class="day-picker-title">¿Qué día de la semana suele ser?</div>
              <div class="weekday-grid">${weekdayBtns}</div>
            `
                : `
              <div class="day-picker-title">¿Qué día del mes? (opcional)</div>
              ${renderDayGrid(st.motoDay, { optional: true, dataAttr: 'data-modal-moto-day' })}
            `
            }

            <button type="button" class="btn btn--primary btn--block" style="background:#2B60C9;margin-top:16px;" data-modal-confirm-moto>
              ${icon('check', { size: 18 })} Confirmar transporte
            </button>
          </div>
        </div>
      `;
    }

    if (m.type === 'catalog-item') {
      const isSub = m.kind === 'sub';
      const color = isSub ? '#7B4FD4' : '#12919B';
      const hasAmt = (m.draftAmount || 0) > 0;
      const badge = m.isCustom
        ? `<span class="brand-badge" style="width:38px;height:38px;background:${color};color:#fff;">+</span>`
        : renderBrandBadge(m.draftName, { bg: m.bg || color, fg: m.fg || '#FFFFFF', shortLabel: m.short || '', size: 38 });

      return `
        <div class="ob-modal-backdrop" data-modal-close style="--active-cat-color:${color};">
          <div class="ob-modal-card" data-modal-stop>
            <div class="ob-modal-handle"></div>
            <div class="ob-modal-head">
              <div style="display:flex;align-items:center;gap:10px;">
                ${badge}
                <div>
                  <div style="font-size:1.05rem;font-weight:900;">${m.isCustom ? (isSub ? 'Nueva suscripción' : 'Nuevo servicio') : m.draftName}</div>
                  <div style="font-size:0.76rem;color:var(--text-muted);">Valor mensual y día de pago</div>
                </div>
              </div>
              <button type="button" class="icon-btn" data-modal-close aria-label="Cerrar">${icon('x', { size: 18 })}</button>
            </div>

            ${
              m.isCustom
                ? `<div class="field"><label>Nombre</label><input id="ob-modal-item-name" class="input" type="text" placeholder="${isSub ? 'Ej: HBO Max, Crunchyroll...' : 'Ej: Parabólica, Seguro...'}" value="${m.draftName || ''}" /></div>`
                : ''
            }

            <div style="font-size:0.78rem;font-weight:700;color:var(--text-secondary);text-align:center;">Monto mensual</div>
            <div class="ob-money-input-wrap">
              <span id="ob-modal-amt-prefix" class="ob-money-prefix ${hasAmt ? '' : 'ob-money-prefix--pale'}" style="color:${hasAmt ? color : ''};">COP$</span>
              <input
                id="ob-modal-item-amt"
                class="ob-money-input ${hasAmt ? '' : 'ob-money-input--pale'}"
                style="color:${hasAmt ? color : ''};"
                type="text"
                inputmode="numeric"
                placeholder="0"
                value="${hasAmt ? formatNumberDots(m.draftAmount) : ''}"
              />
            </div>

            <div class="day-picker-title">¿Qué día del mes se cobra? (Día ${m.draftDay})</div>
            ${renderDayGrid(m.draftDay, { optional: false, dataAttr: 'data-modal-item-day' })}

            <div class="quick-actions" style="margin-top:16px;margin-bottom:0;">
              ${
                m.existingId
                  ? `<button type="button" class="btn btn--danger-outline" data-modal-item-remove>Quitar</button>`
                  : `<button type="button" class="btn btn--soft" data-modal-close>Cancelar</button>`
              }
              <button type="button" class="btn btn--primary" style="background:${color};" data-modal-item-save>
                ${icon('check', { size: 17 })} Guardar
              </button>
            </div>
          </div>
        </div>
      `;
    }

    return '';
  };

  const persistAndFinish = async () => {
    const tcDebt = getTcDebt(st);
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
      ...(st.cdtNegOpened
        ? [
            {
              id: 'acc_cdt_negocio',
              name: 'CDT Negocio',
              type: 'cdt',
              balance: Math.round(st.cdtNegAmount || 0),
              tag: 'CDT 30d',
              color: '#0D8088',
              gradient: 'linear-gradient(135deg, #094D5C 0%, #1496A6 100%)',
              cdt_opened: 1,
              cdt_term_months: 1,
              cdt_rate: st.cdtNegRate ? Number(st.cdtNegRate) : null,
              cdt_maturity_date: st.cdtNegMaturityDate || addDaysISO(getTodayISO(), 30),
            },
          ]
        : []),
      ...(st.cdtEstOpened
        ? [
            {
              id: 'acc_cdt_estudio',
              name: 'CDT Estudio',
              type: 'cdt',
              balance: Math.round(st.cdtEstAmount || 0),
              tag: 'CDT 30d',
              color: '#1E60A8',
              gradient: 'linear-gradient(135deg, #0D3B66 0%, #2563EB 100%)',
              cdt_opened: 1,
              cdt_term_months: 1,
              cdt_rate: st.cdtEstRate ? Number(st.cdtEstRate) : null,
              cdt_maturity_date: st.cdtEstMaturityDate || addDaysISO(getTodayISO(), 30),
            },
          ]
        : []),
      {
        id: 'acc_tc_bogota',
        name: 'Banco de Bogotá',
        type: 'credit_card',
        balance: -Math.abs(Math.round(tcDebt)),
        credit_limit: Math.round(st.tcLimit || 0),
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
    if (st.motoAmount > 0) {
      const isWeekly = st.motoFrequency === 'weekly';
      plannedItems.push({
        id: 'plan_transport_moto',
        name: 'Transporte (moto)',
        category_id: 'transport',
        type: 'expense',
        amount: getMotoMonthly(st),
        frequency: isWeekly ? 'weekly' : 'monthly',
        weekly_base: isWeekly ? st.motoAmount : null,
        pay_day: isWeekly ? null : st.motoDay,
        weekday: isWeekly ? st.motoWeekday : null,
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

    const goals = [];
    if (st.goalAmount > 0) {
      const negSaved = st.cdtNegOpened ? Math.round(st.cdtNegAmount || 0) : 0;
      const negMonthly = Math.ceil(Math.max(0, st.goalAmount - negSaved) / Math.max(1, st.goalMonths));
      goals.push({
        id: IS_PUBLIC_WEB ? 'goal_ahorro' : 'goal_negocio',
        name: (st.goalName || (IS_PUBLIC_WEB ? 'Meta de ahorro' : 'Meta Negocio')).trim(),
        target_amount: st.goalAmount,
        saved_amount: negSaved,
        target_date: addMonthsToDate(st.goalMonths).iso,
        image_key: st.goalImage || (IS_PUBLIC_WEB ? 'ahorro' : 'empresa'),
        plan_type: chosen?.id || 'balanced',
        monthly_contribution: negMonthly,
        account_id: st.cdtNegOpened ? 'acc_cdt_negocio' : null,
        goal_type: IS_PUBLIC_WEB ? 'general' : 'empresa',
        recurring_months: 0,
        cycle_number: 1,
      });
    }
    if (st.studyAmount > 0) {
      const estSaved = st.cdtEstOpened ? Math.round(st.cdtEstAmount || 0) : 0;
      goals.push({
        id: 'goal_estudio',
        name: (st.studyName || 'Semestre Estudio').trim(),
        target_amount: st.studyAmount,
        saved_amount: estSaved,
        target_date: addMonthsToDate(6).iso,
        image_key: st.studyImage || 'estudio',
        plan_type: chosen?.id || 'balanced',
        monthly_contribution: Math.ceil(st.studyAmount / 6),
        account_id: st.cdtEstOpened ? 'acc_cdt_estudio' : null,
        goal_type: 'estudio',
        recurring_months: 6,
        cycle_number: 1,
      });
    }

    await saveOnboardingData({
      accounts,
      plannedItems,
      goals,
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
          subtitle: 'Toca cada suscripción para ingresar valor y día',
          catalog: SUBSCRIPTION_CATALOG,
          items: st.subscriptions,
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
          subtitle: 'Gas, plan móvil y otros servicios con día de pago',
          catalog: SERVICES_CATALOG,
          items: st.services,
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
        ${renderActiveModal()}
      </div>
    `;

    bindEvents();
  };

  const bindEvents = () => {
    // Regresar
    hostEl.querySelector('[data-ob-back]')?.addEventListener('click', () => {
      if (isAnimatingSplash || st.step <= 1) return;
      if (st.modal) {
        st.modal = null;
        render();
        return;
      }
      st.step -= 1;
      render();
    });

    // Omitir (pasos 2 a 10)
    hostEl.querySelector('[data-ob-skip]')?.addEventListener('click', () => {
      if (st.step === 2) st.rentAmount = 0;
      if (st.step === 3) st.subscriptions = [];
      if (st.step === 4) st.motoAmount = 0;
      if (st.step === 5) st.foodAmount = 0;
      if (st.step === 6) st.services = [];
      if (st.step === 9) st.goalAmount = 0;
      st.modal = null;
      st.step = Math.min(11, st.step + 1);
      render();
    });

    // Abrir ventana superpuesta desde chip
    hostEl.querySelectorAll('[data-open-modal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        st.modal = { type: btn.dataset.openModal, advanceOnConfirm: false };
        render();
      });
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
        // Abre primero la ventana superpuesta para confirmar el día de pago y luego anima el anillo + salpicadura
        st.modal = { type: 'salary-day', advanceOnConfirm: true };
        render();
        return;
      }

      if (st.step === 2 && st.rentAmount > 0) {
        st.modal = { type: 'rent-day', advanceOnConfirm: true };
        render();
        return;
      }

      if (st.step === 4 && st.motoAmount > 0) {
        st.modal = { type: 'moto-freq', advanceOnConfirm: true };
        render();
        return;
      }

      if (st.step === 5 && st.foodAmount > 0) {
        st.modal = { type: 'food-day', advanceOnConfirm: true };
        render();
        return;
      }

      if (st.step === 7 && isTcInvalid(st)) {
        showToast('El cupo disponible no puede ser mayor que el cupo total');
        return;
      }

      if (st.step === 11) {
        await persistAndFinish();
        return;
      }

      st.modal = null;
      st.step += 1;
      render();
    });

    // --- Eventos de ventanas superpuestas ---
    if (st.modal) {
      hostEl.querySelectorAll('[data-modal-close]').forEach((el) => {
        el.addEventListener('click', () => {
          st.modal = null;
          render();
        });
      });
      hostEl.querySelector('[data-modal-stop]')?.addEventListener('click', (e) => e.stopPropagation());

      // Calendarios superpuestos (Salario, Alquiler, Alimentación)
      hostEl.querySelectorAll('[data-modal-day]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const val = btn.dataset.modalDay === 'none' ? null : Number(btn.dataset.modalDay);
          if (st.modal.type === 'salary-day') st.salaryDay = val || 30;
          if (st.modal.type === 'rent-day') st.rentDay = val || 5;
          if (st.modal.type === 'food-day') st.foodDay = val;
          render();
        });
      });

      hostEl.querySelector('[data-modal-confirm-day]')?.addEventListener('click', () => {
        const { type, advanceOnConfirm } = st.modal;
        st.modal = null;
        if (type === 'salary-day' && advanceOnConfirm) {
          render();
          requestAnimationFrame(() => triggerSalarySplashAndAdvance());
          return;
        }
        if (advanceOnConfirm) {
          st.step += 1;
        }
        render();
      });

      // Ventana superpuesta de Frecuencia Transporte (Semanal / Mensual)
      hostEl.querySelectorAll('[data-modal-freq]').forEach((btn) => {
        btn.addEventListener('click', () => {
          st.motoFrequency = btn.dataset.modalFreq;
          render();
        });
      });

      hostEl.querySelectorAll('[data-modal-weekday]').forEach((btn) => {
        btn.addEventListener('click', () => {
          st.motoWeekday = Number(btn.dataset.modalWeekday);
          render();
        });
      });

      hostEl.querySelectorAll('[data-modal-moto-day]').forEach((btn) => {
        btn.addEventListener('click', () => {
          st.motoDay = btn.dataset.modalMotoDay === 'none' ? null : Number(btn.dataset.modalMotoDay);
          render();
        });
      });

      hostEl.querySelector('[data-modal-confirm-moto]')?.addEventListener('click', () => {
        const advance = st.modal?.advanceOnConfirm;
        st.modal = null;
        if (advance) st.step = 5;
        render();
      });

      // Ventana superpuesta de Suscripción o Servicio
      if (st.modal.type === 'catalog-item') {
        const isSub = st.modal.kind === 'sub';
        const color = isSub ? '#7B4FD4' : '#12919B';
        const list = isSub ? st.subscriptions : st.services;

        const nameInp = hostEl.querySelector('#ob-modal-item-name');
        nameInp?.addEventListener('input', () => {
          st.modal.draftName = nameInp.value;
        });

        const amtInp = hostEl.querySelector('#ob-modal-item-amt');
        const amtPre = hostEl.querySelector('#ob-modal-amt-prefix');
        amtInp?.addEventListener('input', () => {
          const val = parseMoneyInput(amtInp.value);
          st.modal.draftAmount = val;
          amtInp.value = val > 0 ? formatNumberDots(val) : '';
          const active = val > 0;
          amtInp.classList.toggle('ob-money-input--pale', !active);
          amtPre?.classList.toggle('ob-money-prefix--pale', !active);
          amtInp.style.color = active ? color : '';
          if (amtPre) amtPre.style.color = active ? color : '';
        });

        hostEl.querySelectorAll('[data-modal-item-day]').forEach((btn) => {
          btn.addEventListener('click', () => {
            st.modal.draftDay = Number(btn.dataset.modalItemDay);
            render();
          });
        });

        hostEl.querySelector('[data-modal-item-remove]')?.addEventListener('click', () => {
          const idx = list.findIndex((x) => x.id === st.modal.existingId);
          if (idx >= 0) list.splice(idx, 1);
          st.modal = null;
          render();
        });

        hostEl.querySelector('[data-modal-item-save]')?.addEventListener('click', () => {
          const amount = Number(st.modal.draftAmount) || 0;
          const name = (st.modal.draftName || '').trim();
          if (!name) {
            showToast('Escribe un nombre para guardarlo');
            return;
          }
          if (amount <= 0) {
            showToast('Ingresa un monto mayor a COP$0');
            return;
          }

          if (st.modal.existingId) {
            const existing = list.find((x) => x.id === st.modal.existingId);
            if (existing) {
              existing.name = name;
              existing.amount = amount;
              existing.day = st.modal.draftDay;
            }
          } else {
            list.push({
              id: st.modal.catalogId || `custom_${Date.now()}`,
              name,
              amount,
              day: st.modal.draftDay,
              bg: st.modal.bg || color,
              fg: st.modal.fg || '#FFFFFF',
              short: st.modal.short || name.slice(0, 2).toUpperCase(),
            });
          }

          st.modal = null;
          render();
        });
      }
    }

    // --- Eventos por paso ---
    if (st.step === 1) {
      const inp = hostEl.querySelector('#ob-salary-input');
      const prefix = hostEl.querySelector('#ob-salary-prefix');
      const ringText = hostEl.querySelector('#ob-salary-ring-text');

      // Regla 1: el anillo NO se llena mientras escribo; solo cambia el texto a verde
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
    }

    if (st.step === 3 || st.step === 6) {
      const isSub = st.step === 3;
      const list = isSub ? st.subscriptions : st.services;
      const catalog = isSub ? SUBSCRIPTION_CATALOG : SERVICES_CATALOG;

      hostEl.querySelectorAll('[data-cat-pick]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const pickId = btn.dataset.catPick;
          const existing = list.find((x) => x.id === pickId);
          const meta = catalog.find((c) => c.id === pickId);
          st.modal = {
            type: 'catalog-item',
            kind: isSub ? 'sub' : 'srv',
            isCustom: !meta,
            catalogId: meta?.id || null,
            existingId: existing?.id || null,
            draftName: existing?.name || meta?.name || '',
            draftAmount: existing?.amount || 0,
            draftDay: existing?.day || 15,
            bg: meta?.bg || existing?.bg,
            fg: meta?.fg || existing?.fg,
            short: meta?.short || existing?.short,
          };
          render();
          setTimeout(() => hostEl.querySelector('#ob-modal-item-amt')?.focus(), 80);
        });
      });

      hostEl.querySelector('[data-cat-add-custom]')?.addEventListener('click', () => {
        st.modal = {
          type: 'catalog-item',
          kind: isSub ? 'sub' : 'srv',
          isCustom: true,
          catalogId: null,
          existingId: null,
          draftName: '',
          draftAmount: 0,
          draftDay: 15,
        };
        render();
        setTimeout(() => hostEl.querySelector('#ob-modal-item-name')?.focus(), 80);
      });
    }

    if (st.step === 4) {
      const inp = hostEl.querySelector('#ob-moto-input');
      const prefix = hostEl.querySelector('#ob-moto-prefix');
      const outMonthly = hostEl.querySelector('#ob-moto-monthly');
      inp?.addEventListener('input', () => {
        st.motoAmount = parseMoneyInput(inp.value);
        inp.value = st.motoAmount > 0 ? formatNumberDots(st.motoAmount) : '';
        const active = st.motoAmount > 0;
        inp.classList.toggle('ob-money-input--pale', !active);
        prefix?.classList.toggle('ob-money-prefix--pale', !active);
        inp.style.color = active ? '#2B60C9' : '';
        if (prefix) prefix.style.color = active ? '#2B60C9' : '';
        if (outMonthly) outMonthly.textContent = formatCOP(getMotoMonthly(st));
        updateLiveRingDOM(hostEl, st);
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
    }

    if (st.step === 7) {
      const updateBalancesUI = () => {
        const debt = getTcDebt(st);
        const invalid = isTcInvalid(st);
        const cdtSum =
          (st.cdtNegOpened ? Number(st.cdtNegAmount) || 0 : 0) +
          (st.cdtEstOpened ? Number(st.cdtEstAmount) || 0 : 0);
        const total =
          (Number(st.nequiBalance) || 0) +
          (Number(st.bancolombiaBalance) || 0) +
          (Number(st.efectivoBalance) || 0) +
          cdtSum -
          debt;

        const netEl = hostEl.querySelector('#ob-net-worth-live');
        const debtEl = hostEl.querySelector('#ob-tc-debt-live');
        const errEl = hostEl.querySelector('#ob-tc-error');
        const contBtn = hostEl.querySelector('#ob-continue-btn');

        if (netEl) netEl.textContent = formatCOP(total);
        if (debtEl) {
          debtEl.textContent = formatCOP(debt);
          debtEl.style.color = debt > 0 ? 'var(--danger)' : 'var(--cat-income)';
        }
        if (errEl) errEl.style.display = invalid ? 'block' : 'none';
        if (contBtn) contBtn.style.opacity = invalid ? '0.5' : '1';
      };

      hostEl.querySelectorAll('[data-bal]').forEach((inp) => {
        inp.addEventListener('input', () => {
          const val = parseMoneyInput(inp.value);
          st[inp.dataset.bal] = val;
          inp.value = val > 0 ? formatNumberDots(val) : '';
          updateBalancesUI();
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

      hostEl.querySelectorAll('[data-toggle-cdt]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (btn.dataset.toggleCdt === 'neg') {
            st.cdtNegOpened = !st.cdtNegOpened;
            if (!st.cdtNegOpened) st.cdtNegAmount = 0;
            else if (!st.cdtNegMaturityDate) st.cdtNegMaturityDate = addDaysISO(getTodayISO(), 30);
          } else {
            st.cdtEstOpened = !st.cdtEstOpened;
            if (!st.cdtEstOpened) st.cdtEstAmount = 0;
            else if (!st.cdtEstMaturityDate) st.cdtEstMaturityDate = addDaysISO(getTodayISO(), 30);
          }
          render();
        });
      });
    }

    if (st.step === 9) {
      const slider = hostEl.querySelector('#ob-goal-slider');
      const amtInput = hostEl.querySelector('#ob-goal-amount-input');
      const prefix = hostEl.querySelector('#ob-goal-prefix');
      const display = hostEl.querySelector('#ob-goal-display');
      const monthsInput = hostEl.querySelector('#ob-goal-months');
      const etaHint = hostEl.querySelector('#ob-goal-eta-hint');
      const studyInput = hostEl.querySelector('#ob-study-amount');
      const studyHint = hostEl.querySelector('#ob-study-monthly-hint');
      const sumLive = hostEl.querySelector('#ob-goals-sum-live');
      const warnBox = hostEl.querySelector('#ob-goals-warn');
      const sliderMax = 30000000;

      const updateGoalsSummary = () => {
        const { available } = getCategoryTotals(st);
        const negSaved = st.cdtNegOpened ? Number(st.cdtNegAmount) || 0 : 0;
        const negMonthly = st.goalAmount > 0 ? Math.ceil(Math.max(0, st.goalAmount - negSaved) / Math.max(1, st.goalMonths)) : 0;
        const studyMonthly = st.studyAmount > 0 ? Math.ceil(st.studyAmount / 6) : 0;
        const totalMonthly = negMonthly + studyMonthly;
        if (etaHint) {
          etaHint.textContent = `Plazo: ${st.goalMonths} meses (${addMonthsToDate(st.goalMonths).label}) · Aporte sugerido: ${formatCOP(negMonthly)}/mes`;
        }
        if (studyHint) {
          studyHint.innerHTML = `Aporte mensual sugerido (valor ÷ 6): <strong>${formatCOP(studyMonthly)}/mes</strong>`;
        }
        if (sumLive) sumLive.textContent = `${formatCOP(totalMonthly)}/mes`;
        if (warnBox) {
          const over = totalMonthly > 0 && totalMonthly > available;
          warnBox.style.display = over ? 'block' : 'none';
          if (over) {
            warnBox.innerHTML = `<strong>Atención:</strong> La suma de aportes (${formatCOP(totalMonthly)}/mes) supera tu disponible para ahorrar (${formatCOP(available)}/mes). Puedes ajustar plazos o valores.`;
          }
        }
      };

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
        updateGoalsSummary();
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

      studyInput?.addEventListener('input', () => {
        st.studyAmount = parseMoneyInput(studyInput.value);
        studyInput.value = st.studyAmount > 0 ? formatNumberDots(st.studyAmount) : '';
        updateGoalsSummary();
      });

      hostEl.querySelector('#ob-goal-name')?.addEventListener('input', (e) => {
        st.goalName = e.target.value;
      });

      monthsInput?.addEventListener('input', () => {
        st.goalMonths = Math.min(120, Math.max(1, Number(monthsInput.value) || 1));
        updateGoalsSummary();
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
