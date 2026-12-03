import { icon } from '../utils/icons.js';
import { formatCOP, formatNumberDots, parseMoneyInput, getTodayISO } from '../utils/format.js';
import { getAccounts, addTransaction, saveProduct3D } from '../db/database.js';
import { showToast } from '../components/toast.js';

const STORAGE_CALC_KEY = 'jfinanzas_calc3d_prefs';
const STORAGE_V3_MIGRATED_KEY = 'jfinanzas_calc3d_v3_defaults';

export const DEFAULT_CALC_STATE = {
  mode: 'single', // 'single' | 'multi'
  totalGrams: 24,
  pricePerKg: 80000,
  hours: 2,
  minutes: 39,
  watts: 150,
  kwhPrice: 900,
  wearPerHour: 500,
  packaging: 1000,
  failurePctSingle: 5,
  failurePctMulti: 10,
  profitPct: 150,
};

/**
 * Fórmula pura y verificable de la Calculadora de impresión 3D.
 */
export function compute3DPrintCost({
  mode = 'single',
  totalGrams = 0,
  pricePerKg = 0,
  hours = 0,
  minutes = 0,
  watts = 150,
  kwhPrice = 900,
  wearPerHour = 500,
  packaging = 1000,
  failurePctSingle = 5,
  failurePctMulti = 10,
  profitPct = 150,
}) {
  const grams = Math.max(0, Number(totalGrams) || 0);
  const kgPrice = Math.max(0, Number(pricePerKg) || 0);
  const material = (grams * kgPrice) / 1000;

  const totalHours = Math.max(0, Number(hours) || 0) + Math.max(0, Number(minutes) || 0) / 60;
  const energy = (Math.max(0, Number(watts) || 0) / 1000) * totalHours * Math.max(0, Number(kwhPrice) || 0);
  const wear = totalHours * Math.max(0, Number(wearPerHour) || 0);
  const pack = Math.max(0, Number(packaging) || 0);

  const failurePct = mode === 'multi' ? Math.max(0, Number(failurePctMulti) || 0) : Math.max(0, Number(failurePctSingle) || 0);
  const cost = (material + energy + wear + pack) * (1 + failurePct / 100);
  const minPrice = cost * (1 + Math.max(0, Number(profitPct) || 0) / 100);
  const defaultSalePrice = minPrice > 0 ? Math.ceil(minPrice / 1000) * 1000 : 0;

  return {
    material,
    energy,
    wear,
    packaging: pack,
    failurePct,
    cost,
    minPrice,
    defaultSalePrice,
  };
}

function loadCalcState() {
  try {
    const raw = localStorage.getItem(STORAGE_CALC_KEY);
    const v3Migrated = localStorage.getItem(STORAGE_V3_MIGRATED_KEY) === '1';
    if (!raw) {
      localStorage.setItem(STORAGE_V3_MIGRATED_KEY, '1');
      return { ...DEFAULT_CALC_STATE };
    }
    const parsed = JSON.parse(raw);
    const state = {
      ...DEFAULT_CALC_STATE,
      ...parsed,
      mode: parsed.mode === 'multi' ? 'multi' : 'single',
    };
    if (!v3Migrated) {
      // Aplicar los nuevos valores editables por defecto en actualización
      state.watts = 150;
      state.kwhPrice = 900;
      state.wearPerHour = 500;
      state.packaging = 1000;
      state.failurePctSingle = 5;
      state.failurePctMulti = 10;
      state.profitPct = 150;
      localStorage.setItem(STORAGE_V3_MIGRATED_KEY, '1');
      localStorage.setItem(STORAGE_CALC_KEY, JSON.stringify(state));
    }
    return state;
  } catch {
    return { ...DEFAULT_CALC_STATE };
  }
}

const calcState = loadCalcState();
let customSalePrice = null; // null = usa automáticamente defaultSalePrice (redondeado hacia arriba a $1.000)

function persistCalcState() {
  try {
    localStorage.setItem(STORAGE_CALC_KEY, JSON.stringify(calcState));
  } catch {
    // Ignorar errores de almacenamiento
  }
}

function openSaveProductModal(overlayRoot, { totals, salePrice, realProfit, setCloseOverlay }) {
  overlayRoot.classList.add('is-open');
  overlayRoot.setAttribute('aria-hidden', 'false');
  const close = () => {
    overlayRoot.classList.remove('is-open');
    overlayRoot.setAttribute('aria-hidden', 'true');
    overlayRoot.innerHTML = '';
    setCloseOverlay?.(null);
  };
  setCloseOverlay?.(close);

  overlayRoot.innerHTML = `
    <div class="sheet-backdrop" data-sp-close>
      <div class="sheet" data-sp-stop>
        <div class="sheet-header">
          <h2 class="sheet-title">Guardar como producto 3D</h2>
          <button class="icon-btn" data-sp-close aria-label="Cerrar">${icon('x', { size: 18 })}</button>
        </div>

        <div class="field">
          <label>Nombre del producto</label>
          <input id="sp-name" class="input" type="text" placeholder="Ej: Llavero lobo, Dragón articulado..." />
        </div>

        <div class="kpi-pair">
          <div class="kpi-box">
            <div class="kpi-box__label">Costo · Mínimo</div>
            <div class="kpi-box__value" style="font-size:0.84rem;">${formatCOP(totals.cost)} · ${formatCOP(totals.minPrice)}</div>
          </div>
          <div class="kpi-box">
            <div class="kpi-box__label">Precio venta · Ganancia</div>
            <div class="kpi-box__value" style="font-size:0.84rem;color:var(--cat-income);">${formatCOP(salePrice)} (${formatCOP(realProfit)})</div>
          </div>
        </div>

        <div class="quick-actions" style="margin-bottom:0;margin-top:12px;">
          <button class="btn btn--soft" data-sp-close>Cancelar</button>
          <button class="btn btn--primary" id="sp-save">${icon('check', { size: 17 })} Guardar en Julifor3D</button>
        </div>
      </div>
    </div>
  `;

  overlayRoot.querySelectorAll('[data-sp-close]').forEach((el) => el.addEventListener('click', close));
  overlayRoot.querySelector('[data-sp-stop]')?.addEventListener('click', (e) => e.stopPropagation());
  setTimeout(() => overlayRoot.querySelector('#sp-name')?.focus(), 80);

  overlayRoot.querySelector('#sp-save')?.addEventListener('click', async () => {
    const name = (overlayRoot.querySelector('#sp-name')?.value || '').trim();
    if (!name) {
      showToast('Escribe un nombre para el producto');
      return;
    }
    await saveProduct3D({
      name,
      mode: calcState.mode,
      total_grams: calcState.totalGrams,
      price_per_kg: calcState.pricePerKg,
      hours: calcState.hours,
      minutes: calcState.minutes,
      cost: Math.round(totals.cost),
      min_price: Math.round(totals.minPrice),
      sale_price: Math.round(salePrice),
      profit: Math.round(realProfit),
    });
    close();
    showToast(`"${name}" guardado en Julifor3D`);
  });
}

async function openRegisterSaleModal(overlayRoot, { salePrice, setCloseOverlay }) {
  const accounts = await getAccounts();
  const realAccounts = accounts.filter((a) => a.type !== 'credit_card' && a.type !== 'cdt');
  if (realAccounts.length === 0) {
    showToast('No hay cuentas reales disponibles');
    return;
  }

  overlayRoot.classList.add('is-open');
  overlayRoot.setAttribute('aria-hidden', 'false');
  const close = () => {
    overlayRoot.classList.remove('is-open');
    overlayRoot.setAttribute('aria-hidden', 'true');
    overlayRoot.innerHTML = '';
    setCloseOverlay?.(null);
  };
  setCloseOverlay?.(close);

  const today = getTodayISO();

  overlayRoot.innerHTML = `
    <div class="sheet-backdrop" data-rs-close>
      <div class="sheet" data-rs-stop>
        <div class="sheet-header">
          <h2 class="sheet-title">Registrar venta · Julifor3D</h2>
          <button class="icon-btn" data-rs-close aria-label="Cerrar">${icon('x', { size: 18 })}</button>
        </div>

        <p style="font-size:0.8rem;color:var(--text-secondary);margin:0 0 12px;">
          Suma el dinero a tu cuenta real elegida y queda marcada como negocio (<strong>Julifor3D</strong>), sin mezclarse con tu presupuesto personal.
        </p>

        <div class="field">
          <label>Producto / descripción</label>
          <input id="rs-name" class="input" type="text" placeholder="Ej: Figura articulada 3D..." />
        </div>

        <div class="field">
          <label>Precio de venta final (COP$)</label>
          <input id="rs-price" class="input" type="text" inputmode="numeric" value="${salePrice > 0 ? formatNumberDots(salePrice) : ''}" />
        </div>

        <div class="field">
          <label>Cuenta real donde entró el dinero</label>
          <select id="rs-acc" class="input">
            ${realAccounts.map((a) => `<option value="${a.id}">${a.name} (${formatCOP(a.balance)})</option>`).join('')}
          </select>
        </div>

        <div class="field">
          <label>Fecha</label>
          <input id="rs-date" class="input" type="date" value="${today}" />
        </div>

        <div class="quick-actions" style="margin-bottom:0;margin-top:12px;">
          <button class="btn btn--soft" data-rs-close>Cancelar</button>
          <button class="btn btn--income" id="rs-save">${icon('check', { size: 17 })} Registrar venta</button>
        </div>
      </div>
    </div>
  `;

  overlayRoot.querySelectorAll('[data-rs-close]').forEach((el) => el.addEventListener('click', close));
  overlayRoot.querySelector('[data-rs-stop]')?.addEventListener('click', (e) => e.stopPropagation());

  const priceInp = overlayRoot.querySelector('#rs-price');
  priceInp?.addEventListener('input', () => {
    const v = parseMoneyInput(priceInp.value);
    priceInp.value = v > 0 ? formatNumberDots(v) : '';
  });

  overlayRoot.querySelector('#rs-save')?.addEventListener('click', async () => {
    const finalAmt = parseMoneyInput(priceInp?.value);
    const name = (overlayRoot.querySelector('#rs-name')?.value || '').trim() || 'Venta impresión 3D';
    const accId = overlayRoot.querySelector('#rs-acc')?.value;
    const dateVal = overlayRoot.querySelector('#rs-date')?.value || today;

    if (finalAmt <= 0) {
      showToast('Ingresa un precio de venta mayor a COP$0');
      return;
    }

    await addTransaction({
      type: 'income',
      amount: finalAmt,
      category_id: 'j3d_sale',
      account_id: accId,
      date: dateVal,
      note: name,
      is_business: 1,
    });
    close();
    showToast('Venta registrada en Julifor3D y saldo actualizado');
  });
}

export function renderCalculadoraView(container, { openSettings, overlayRoot, setCloseOverlay }) {
  if (!localStorage.getItem(STORAGE_CALC_KEY)) {
    Object.assign(calcState, DEFAULT_CALC_STATE);
    customSalePrice = null;
  }

  const totals = compute3DPrintCost(calcState);
  const salePrice = customSalePrice !== null ? customSalePrice : totals.defaultSalePrice;
  const realProfit = salePrice - totals.cost;
  const isMulti = calcState.mode === 'multi';
  const activeFailureField = isMulti ? 'failurePctMulti' : 'failurePctSingle';
  const activeFailureValue = isMulti ? calcState.failurePctMulti : calcState.failurePctSingle;

  container.innerHTML = `
    <section class="screen">
      <div class="top-bar">
        <div class="top-bar__brand">
          <h1 class="top-bar__title">Calculadora 3D</h1>
          <span class="top-bar__subtitle">Datos desde Creality Print</span>
        </div>
        <button class="avatar-btn" data-action="open-settings" aria-label="Abrir Ajustes">
          <img src="./assets/wolf-avatar.png" alt="Logo JFinanzas" />
          <span class="avatar-btn__gear">${icon('settings', { size: 11, strokeWidth: 2.5 })}</span>
        </button>
      </div>

      <div class="segmented segmented--two" role="tablist">
        <button class="segmented__btn ${!isMulti ? 'is-active' : ''}" data-calc-mode="single" role="tab">
          Un color
        </button>
        <button class="segmented__btn ${isMulti ? 'is-active' : ''}" data-calc-mode="multi" role="tab">
          Multicolor
        </button>
      </div>

      <div class="calc-result">
        <div class="calc-result__row">
          <span>Material (gramos × precio / 1000)</span>
          <strong id="calc-out-material">${formatCOP(totals.material)}</strong>
        </div>
        <div class="calc-result__row">
          <span>Energía + desgaste + empaque</span>
          <strong id="calc-out-ops">${formatCOP(totals.energy + totals.wear + totals.packaging)}</strong>
        </div>
        <div class="calc-result__row">
          <span id="calc-out-cost-label">Costo (${totals.failurePct}% fallos · ${isMulti ? 'multicolor' : 'un color'})</span>
          <strong id="calc-out-cost">${formatCOP(totals.cost)}</strong>
        </div>
        <div class="calc-result__row" style="border-top:1px solid rgba(255,255,255,0.22);padding-top:6px;margin-top:6px;">
          <span>Precio mínimo (${calcState.profitPct}% ganancia)</span>
          <strong id="calc-out-min">${formatCOP(totals.minPrice)}</strong>
        </div>

        <div style="margin-top:10px;background:rgba(0,0,0,0.2);border-radius:14px;padding:10px 12px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
            <label for="calc-sale-price" style="font-size:0.76rem;font-weight:700;opacity:0.95;">Precio de venta editable (COP$)</label>
            <button type="button" id="calc-reset-sale" style="font-size:0.72rem;font-weight:800;color:#fff;text-decoration:underline;display:${customSalePrice !== null ? 'inline' : 'none'};">
              Usar sugerido
            </button>
          </div>
          <input
            id="calc-sale-price"
            class="input"
            type="text"
            inputmode="numeric"
            style="background:rgba(255,255,255,0.95);color:#111827;border-color:transparent;font-size:1.25rem;text-align:center;"
            value="${salePrice > 0 ? formatNumberDots(salePrice) : ''}"
          />
          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;font-size:0.86rem;">
            <span>Ganancia real en pesos</span>
            <strong id="calc-out-profit" style="font-size:1.05rem;">${formatCOP(realProfit)}</strong>
          </div>
        </div>
      </div>

      <div class="quick-actions">
        <button class="btn btn--soft" data-action="save-product">
          ${icon('layers', { size: 17 })} Guardar como producto
        </button>
        <button class="btn btn--income" data-action="register-sale">
          ${icon('box', { size: 17 })} Registrar venta
        </button>
      </div>

      <div class="card">
        <div class="section-header" style="margin-top:0;">
          <h2 class="section-title">Filamento y tiempo</h2>
          <span class="section-meta">${isMulti ? 'Modo multicolor' : 'Modo un color'}</span>
        </div>

        <div class="field">
          <label for="calc-total-grams">Gramos totales (según la impresora, purga incluida)</label>
          <input id="calc-total-grams" class="input" type="number" inputmode="decimal" min="0" data-field="totalGrams" value="${calcState.totalGrams}" />
        </div>

        <div class="field">
          <label for="calc-price-kg">${isMulti ? 'Precio del kilo promedio (COP$)' : 'Precio del kilo (COP$)'}</label>
          <input id="calc-price-kg" class="input" type="number" inputmode="numeric" min="0" data-field="pricePerKg" value="${calcState.pricePerKg}" />
          ${
            isMulti
              ? `<span class="field-hint">En multicolor, ingresa el precio promedio por kilo si los filamentos cuestan distinto.</span>`
              : ''
          }
        </div>

        <div class="field-grid">
          <div class="field" style="margin-bottom:0;">
            <label for="calc-hours">Tiempo: horas</label>
            <input id="calc-hours" class="input" type="number" inputmode="numeric" min="0" data-field="hours" value="${calcState.hours}" />
          </div>
          <div class="field" style="margin-bottom:0;">
            <label for="calc-minutes">Tiempo: minutos</label>
            <input id="calc-minutes" class="input" type="number" inputmode="numeric" min="0" max="59" data-field="minutes" value="${calcState.minutes}" />
          </div>
        </div>
      </div>

      <div class="card">
        <div class="section-header" style="margin-top:0;">
          <h2 class="section-title">Parámetros editables</h2>
          <span class="section-meta">Se recuerdan solos</span>
        </div>
        <div class="field-grid">
          <div class="field">
            <label>Consumo (W)</label>
            <input class="input" type="number" inputmode="numeric" min="0" data-field="watts" value="${calcState.watts}" />
          </div>
          <div class="field">
            <label>Precio kWh (COP$)</label>
            <input class="input" type="number" inputmode="numeric" min="0" data-field="kwhPrice" value="${calcState.kwhPrice}" />
          </div>
          <div class="field">
            <label>Desgaste / hora (COP$)</label>
            <input class="input" type="number" inputmode="numeric" min="0" data-field="wearPerHour" value="${calcState.wearPerHour}" />
          </div>
          <div class="field">
            <label>Empaque (COP$)</label>
            <input class="input" type="number" inputmode="numeric" min="0" data-field="packaging" value="${calcState.packaging}" />
          </div>
          <div class="field" style="margin-bottom:0;">
            <label>% fallos (${isMulti ? 'multicolor' : 'un color'})</label>
            <input class="input" type="number" inputmode="decimal" min="0" data-field="${activeFailureField}" value="${activeFailureValue}" />
            <span class="field-hint">${
              isMulti
                ? `Un color: ${calcState.failurePctSingle}%`
                : `Multicolor: ${calcState.failurePctMulti}%`
            }</span>
          </div>
          <div class="field" style="margin-bottom:0;">
            <label>% de ganancia</label>
            <input class="input" type="number" inputmode="decimal" min="0" data-field="profitPct" value="${calcState.profitPct}" />
          </div>
        </div>
      </div>
    </section>
  `;

  const saleInput = container.querySelector('#calc-sale-price');
  const resetSaleBtn = container.querySelector('#calc-reset-sale');

  const updateLiveOutputs = ({ syncSaleFromDefault = false } = {}) => {
    const t = compute3DPrintCost(calcState);
    if (syncSaleFromDefault) {
      customSalePrice = null;
      if (saleInput) saleInput.value = t.defaultSalePrice > 0 ? formatNumberDots(t.defaultSalePrice) : '';
      if (resetSaleBtn) resetSaleBtn.style.display = 'none';
    }
    const activeSale = customSalePrice !== null ? customSalePrice : t.defaultSalePrice;
    const profit = activeSale - t.cost;

    const elMat = container.querySelector('#calc-out-material');
    const elOps = container.querySelector('#calc-out-ops');
    const elCostLabel = container.querySelector('#calc-out-cost-label');
    const elCost = container.querySelector('#calc-out-cost');
    const elMin = container.querySelector('#calc-out-min');
    const elProfit = container.querySelector('#calc-out-profit');

    if (elMat) elMat.textContent = formatCOP(t.material);
    if (elOps) elOps.textContent = formatCOP(t.energy + t.wear + t.packaging);
    if (elCostLabel) {
      elCostLabel.textContent = `Costo (${t.failurePct}% fallos · ${calcState.mode === 'multi' ? 'multicolor' : 'un color'})`;
    }
    if (elCost) elCost.textContent = formatCOP(t.cost);
    if (elMin) elMin.textContent = formatCOP(t.minPrice);
    if (elProfit) elProfit.textContent = formatCOP(profit);
  };

  container.querySelector('[data-action="open-settings"]')?.addEventListener('click', openSettings);

  container.querySelectorAll('[data-calc-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      calcState.mode = btn.dataset.calcMode;
      customSalePrice = null;
      persistCalcState();
      renderCalculadoraView(container, { openSettings, overlayRoot, setCloseOverlay });
    });
  });

  container.querySelectorAll('[data-field]').forEach((inp) => {
    inp.addEventListener('input', () => {
      calcState[inp.dataset.field] = Number(inp.value) || 0;
      persistCalcState();
      updateLiveOutputs({ syncSaleFromDefault: true });
    });
  });

  saleInput?.addEventListener('input', () => {
    const val = parseMoneyInput(saleInput.value);
    customSalePrice = val;
    saleInput.value = val > 0 ? formatNumberDots(val) : '';
    if (resetSaleBtn) resetSaleBtn.style.display = 'inline';
    updateLiveOutputs({ syncSaleFromDefault: false });
  });

  resetSaleBtn?.addEventListener('click', () => {
    updateLiveOutputs({ syncSaleFromDefault: true });
  });

  container.querySelector('[data-action="save-product"]')?.addEventListener('click', () => {
    const t = compute3DPrintCost(calcState);
    const activeSale = customSalePrice !== null ? customSalePrice : t.defaultSalePrice;
    openSaveProductModal(overlayRoot, {
      totals: t,
      salePrice: activeSale,
      realProfit: activeSale - t.cost,
      setCloseOverlay,
    });
  });

  container.querySelector('[data-action="register-sale"]')?.addEventListener('click', () => {
    const t = compute3DPrintCost(calcState);
    const activeSale = customSalePrice !== null ? customSalePrice : t.defaultSalePrice;
    openRegisterSaleModal(overlayRoot, { salePrice: activeSale, setCloseOverlay });
  });
}
