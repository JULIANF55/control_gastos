import { icon } from '../utils/icons.js';
import { formatCOP } from '../utils/format.js';
import { showToast } from '../components/toast.js';

const calcState = {
  mode: 'single', // 'single' | 'multi'
  colors: [
    { grams: 85, pricePerKg: 95000 },
    { grams: 25, pricePerKg: 105000 },
  ],
  purgeGrams: 18,
  purgePricePerKg: 95000,
  hours: 4,
  minutes: 30,
  watts: 150,
  kwhPrice: 920,
  wearPerHour: 1200,
  packaging: 3000,
  failurePct: 10,
  profitPct: 45,
};

function computeTotals() {
  const activeColors = calcState.mode === 'single' ? [calcState.colors[0]] : calcState.colors;
  const colorMat = activeColors.reduce((sum, c) => sum + ((Number(c.grams) || 0) * (Number(c.pricePerKg) || 0)) / 1000, 0);
  const purgeMat =
    calcState.mode === 'multi'
      ? ((Number(calcState.purgeGrams) || 0) * (Number(calcState.purgePricePerKg) || 0)) / 1000
      : 0;
  const material = colorMat + purgeMat;

  const totalHours = (Number(calcState.hours) || 0) + (Number(calcState.minutes) || 0) / 60;
  const energy = ((Number(calcState.watts) || 0) / 1000) * totalHours * (Number(calcState.kwhPrice) || 0);
  const wear = totalHours * (Number(calcState.wearPerHour) || 0);
  const packaging = Number(calcState.packaging) || 0;

  const subtotal = material + energy + wear + packaging;
  const cost = subtotal * (1 + (Number(calcState.failurePct) || 0) / 100);
  const suggested = cost * (1 + (Number(calcState.profitPct) || 0) / 100);

  return { material, energy, wear, packaging, cost, suggested };
}

export function renderCalculadoraView(container, { openSettings }) {
  const totals = computeTotals();
  const visibleColors = calcState.mode === 'single' ? [calcState.colors[0]] : calcState.colors;

  const colorsHtml = visibleColors
    .map(
      (c, idx) => `
      <div class="field-grid">
        <div class="field">
          <label>Color ${idx + 1} (gramos)</label>
          <input class="input" type="number" inputmode="decimal" min="0" data-color-grams="${idx}" value="${c.grams}" />
        </div>
        <div class="field">
          <label>Precio kg (COP$)</label>
          <input class="input" type="number" inputmode="numeric" min="0" data-color-price="${idx}" value="${c.pricePerKg}" />
        </div>
      </div>
    `
    )
    .join('');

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
        <button class="segmented__btn ${calcState.mode === 'single' ? 'is-active' : ''}" data-calc-mode="single">
          Un color
        </button>
        <button class="segmented__btn ${calcState.mode === 'multi' ? 'is-active' : ''}" data-calc-mode="multi">
          Multicolor
        </button>
      </div>

      <div class="calc-result">
        <div class="calc-result__row">
          <span>Material (con purga)</span>
          <strong id="calc-out-material">${formatCOP(totals.material)}</strong>
        </div>
        <div class="calc-result__row">
          <span>Energía + desgaste + empaque</span>
          <strong id="calc-out-ops">${formatCOP(totals.energy + totals.wear + totals.packaging)}</strong>
        </div>
        <div class="calc-result__row">
          <span>Costo total (con % fallos)</span>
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
          ${calcState.mode === 'multi' ? `<button class="btn btn--soft btn--sm" data-action="add-color">+ Color</button>` : ''}
        </div>
        ${colorsHtml}
        ${
          calcState.mode === 'multi'
            ? `
          <div class="field-grid">
            <div class="field">
              <label>Purga / desperdicio (g)</label>
              <input class="input" type="number" inputmode="decimal" min="0" data-field="purgeGrams" value="${calcState.purgeGrams}" />
            </div>
            <div class="field">
              <label>Precio kg purga</label>
              <input class="input" type="number" inputmode="numeric" min="0" data-field="purgePricePerKg" value="${calcState.purgePricePerKg}" />
            </div>
          </div>
        `
            : ''
        }
        <div class="field-grid">
          <div class="field">
            <label>Tiempo: horas</label>
            <input class="input" type="number" inputmode="numeric" min="0" data-field="hours" value="${calcState.hours}" />
          </div>
          <div class="field">
            <label>Tiempo: minutos</label>
            <input class="input" type="number" inputmode="numeric" min="0" max="59" data-field="minutes" value="${calcState.minutes}" />
          </div>
        </div>
      </div>

      <div class="card">
        <div class="section-header" style="margin-top:0;">
          <h2 class="section-title">Parámetros editables</h2>
          <span class="section-meta">Se guardan en Etapa 5</span>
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
          <div class="field">
            <label>% de fallos</label>
            <input class="input" type="number" inputmode="decimal" min="0" data-field="failurePct" value="${calcState.failurePct}" />
          </div>
          <div class="field">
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
    const elCost = container.querySelector('#calc-out-cost');
    const elSug = container.querySelector('#calc-out-suggested');
    if (elMat) elMat.textContent = formatCOP(t.material);
    if (elOps) elOps.textContent = formatCOP(t.energy + t.wear + t.packaging);
    if (elCost) elCost.textContent = formatCOP(t.cost);
    if (elSug) elSug.textContent = formatCOP(t.suggested);
  };

  container.querySelector('[data-action="open-settings"]')?.addEventListener('click', openSettings);
  container.querySelectorAll('[data-calc-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      calcState.mode = btn.dataset.calcMode;
      renderCalculadoraView(container, { openSettings });
    });
  });

  container.querySelector('[data-action="add-color"]')?.addEventListener('click', () => {
    calcState.colors.push({ grams: 15, pricePerKg: 95000 });
    renderCalculadoraView(container, { openSettings });
  });

  container.querySelectorAll('[data-color-grams]').forEach((inp) => {
    inp.addEventListener('input', () => {
      calcState.colors[Number(inp.dataset.colorGrams)].grams = Number(inp.value) || 0;
      updateLiveOutputs();
    });
  });

  container.querySelectorAll('[data-color-price]').forEach((inp) => {
    inp.addEventListener('input', () => {
      calcState.colors[Number(inp.dataset.colorPrice)].pricePerKg = Number(inp.value) || 0;
      updateLiveOutputs();
    });
  });

  container.querySelectorAll('[data-field]').forEach((inp) => {
    inp.addEventListener('input', () => {
      calcState[inp.dataset.field] = Number(inp.value) || 0;
      updateLiveOutputs();
    });
  });

  container.querySelector('[data-action="register-sale"]')?.addEventListener('click', () => {
    showToast('En la Etapa 5 podrás guardar esta venta en Julifor3D eligiendo tu cuenta real');
  });
}
