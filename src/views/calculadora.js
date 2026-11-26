import { icon } from '../utils/icons.js';
import { formatCOP } from '../utils/format.js';
import { showToast } from '../components/toast.js';

const STORAGE_CALC_KEY = 'jfinanzas_calc3d_prefs';
const STORAGE_PROFIT150_MIGRATED_KEY = 'jfinanzas_calc3d_profit150_v1';

const DEFAULT_CALC_STATE = {
  mode: 'single', // 'single' | 'multi'
  totalGrams: 85,
  pricePerKg: 95000,
  hours: 4,
  minutes: 30,
  watts: 150,
  kwhPrice: 920,
  wearPerHour: 1200,
  packaging: 3000,
  failurePctSingle: 5,
  failurePctMulti: 10,
  profitPct: 150,
};

function loadCalcState() {
  try {
    const raw = localStorage.getItem(STORAGE_CALC_KEY);
    const alreadyMigrated = localStorage.getItem(STORAGE_PROFIT150_MIGRATED_KEY) === '1';
    if (!raw) {
      localStorage.setItem(STORAGE_PROFIT150_MIGRATED_KEY, '1');
      return { ...DEFAULT_CALC_STATE };
    }
    const parsed = JSON.parse(raw);
    const state = {
      ...DEFAULT_CALC_STATE,
      ...parsed,
      mode: parsed.mode === 'multi' ? 'multi' : 'single',
    };
    if (!alreadyMigrated) {
      // Fuerza 150% (precio = costo x 2,5) también si ya había otro valor guardado
      state.profitPct = 150;
      localStorage.setItem(STORAGE_PROFIT150_MIGRATED_KEY, '1');
      localStorage.setItem(STORAGE_CALC_KEY, JSON.stringify(state));
    }
    return state;
  } catch {
    return { ...DEFAULT_CALC_STATE };
  }
}

const calcState = loadCalcState();

function persistCalcState() {
  try {
    localStorage.setItem(STORAGE_CALC_KEY, JSON.stringify(calcState));
  } catch {
    // Ignorar errores de almacenamiento
  }
}

function getActiveFailurePct() {
  return calcState.mode === 'multi'
    ? Number(calcState.failurePctMulti) || 0
    : Number(calcState.failurePctSingle) || 0;
}

function computeTotals() {
  // Material = gramos totales x precio por kg / 1000 (purga incluida en gramos totales)
  const material = ((Number(calcState.totalGrams) || 0) * (Number(calcState.pricePerKg) || 0)) / 1000;

  const totalHours = (Number(calcState.hours) || 0) + (Number(calcState.minutes) || 0) / 60;
  const energy = ((Number(calcState.watts) || 0) / 1000) * totalHours * (Number(calcState.kwhPrice) || 0);
  const wear = totalHours * (Number(calcState.wearPerHour) || 0);
  const packaging = Number(calcState.packaging) || 0;

  const failurePct = getActiveFailurePct();
  const cost = (material + energy + wear + packaging) * (1 + failurePct / 100);
  const suggested = cost * (1 + (Number(calcState.profitPct) || 0) / 100);

  return { material, energy, wear, packaging, failurePct, cost, suggested };
}

export function renderCalculadoraView(container, { openSettings }) {
  if (!localStorage.getItem(STORAGE_CALC_KEY)) {
    Object.assign(calcState, DEFAULT_CALC_STATE);
  }
  const totals = computeTotals();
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
          <span>Material (gramos totales × kg / 1000)</span>
          <strong id="calc-out-material">${formatCOP(totals.material)}</strong>
        </div>
        <div class="calc-result__row">
          <span>Energía + desgaste + empaque</span>
          <strong id="calc-out-ops">${formatCOP(totals.energy + totals.wear + totals.packaging)}</strong>
        </div>
        <div class="calc-result__row">
          <span id="calc-out-cost-label">Costo total (${totals.failurePct}% fallos · ${isMulti ? 'multicolor' : 'un color'})</span>
          <strong id="calc-out-cost">${formatCOP(totals.cost)}</strong>
        </div>
        <div style="border-top:1px solid rgba(255,255,255,0.24);margin-top:8px;padding-top:8px;">
          <div style="font-size:0.78rem;opacity:0.9;">Precio sugerido de venta</div>
          <div class="calc-result__price" id="calc-out-suggested">${formatCOP(totals.suggested)}</div>
        </div>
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
          <label for="calc-price-kg">${isMulti ? 'Precio por kg promedio (COP$)' : 'Precio por kg (COP$)'}</label>
          <input id="calc-price-kg" class="input" type="number" inputmode="numeric" min="0" data-field="pricePerKg" value="${calcState.pricePerKg}" />
          ${
            isMulti
              ? `<span class="field-hint">Si usas filamentos de distinto precio, ingresa aquí el precio promedio por kilo.</span>`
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
          <span class="section-meta">Recordados localmente</span>
        </div>
        <div class="field-grid">
          <div class="field">
            <label>Consumo impresora (W)</label>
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
                ? `Un color guardado: ${calcState.failurePctSingle}%`
                : `Multicolor guardado: ${calcState.failurePctMulti}%`
            }</span>
          </div>
          <div class="field" style="margin-bottom:0;">
            <label>% de ganancia</label>
            <input class="input" type="number" inputmode="decimal" min="0" data-field="profitPct" value="${calcState.profitPct}" />
          </div>
        </div>
      </div>

      <button class="btn btn--primary btn--block" data-action="register-sale">
        ${icon('box', { size: 18 })} Registrar como venta en Julifor3D
      </button>
    </section>
  `;

  const updateLiveOutputs = () => {
    const t = computeTotals();
    const elMat = container.querySelector('#calc-out-material');
    const elOps = container.querySelector('#calc-out-ops');
    const elCostLabel = container.querySelector('#calc-out-cost-label');
    const elCost = container.querySelector('#calc-out-cost');
    const elSug = container.querySelector('#calc-out-suggested');
    if (elMat) elMat.textContent = formatCOP(t.material);
    if (elOps) elOps.textContent = formatCOP(t.energy + t.wear + t.packaging);
    if (elCostLabel) {
      elCostLabel.textContent = `Costo total (${t.failurePct}% fallos · ${calcState.mode === 'multi' ? 'multicolor' : 'un color'})`;
    }
    if (elCost) elCost.textContent = formatCOP(t.cost);
    if (elSug) elSug.textContent = formatCOP(t.suggested);
  };

  container.querySelector('[data-action="open-settings"]')?.addEventListener('click', openSettings);
  container.querySelectorAll('[data-calc-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      calcState.mode = btn.dataset.calcMode;
      persistCalcState();
      renderCalculadoraView(container, { openSettings });
    });
  });

  container.querySelectorAll('[data-field]').forEach((inp) => {
    inp.addEventListener('input', () => {
      calcState[inp.dataset.field] = Number(inp.value) || 0;
      persistCalcState();
      updateLiveOutputs();
    });
  });

  container.querySelector('[data-action="register-sale"]')?.addEventListener('click', () => {
    showToast('En la Etapa 5 podrás guardar esta venta en Julifor3D eligiendo tu cuenta real');
  });
}
