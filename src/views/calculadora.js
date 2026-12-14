import { icon } from '../utils/icons.js';
import { formatCOP, formatNumberDots, parseMoneyInput, getTodayISO } from '../utils/format.js';
import {
  getAccounts,
  addTransaction,
  saveProduct3D,
  getFilaments,
  saveFilament,
  deleteFilament,
} from '../db/database.js';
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

const FILAMENT_COLOR_PALETTE = [
  { name: 'Blanco', hex: '#F8FAFC' },
  { name: 'Negro', hex: '#1E242B' },
  { name: 'Gris', hex: '#6B7280' },
  { name: 'Plata', hex: '#CBD5E1' },
  { name: 'Rojo', hex: '#DC2626' },
  { name: 'Naranja', hex: '#F97316' },
  { name: 'Amarillo', hex: '#FACC15' },
  { name: 'Dorado', hex: '#CA8A04' },
  { name: 'Verde lima', hex: '#84CC16' },
  { name: 'Verde', hex: '#16A34A' },
  { name: 'Turquesa', hex: '#06B6D4' },
  { name: 'Azul', hex: '#2563EB' },
  { name: 'Azul marino', hex: '#1E3A8A' },
  { name: 'Morado', hex: '#7C3AED' },
  { name: 'Rosa', hex: '#EC4899' },
  { name: 'Café madera', hex: '#92400E' },
  { name: 'Beige piel', hex: '#E6C29F' },
  { name: 'Natural', hex: '#E2E8F0' },
];

/**
 * Dibuja un rollo de filamento realista en SVG con el color elegido,
 * con bordes nítidos para que incluso el filamento Blanco resalte en tema claro y oscuro.
 */
function renderSpoolSvg(colorHex = '#F8FAFC', size = 74) {
  const safeHex = /^#[0-9a-fA-F]{6}$/.test(colorHex) ? colorHex : '#F8FAFC';
  return `
    <svg class="spool-svg" width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true">
      <!-- Borde exterior oscuro del carrete -->
      <circle cx="50" cy="50" r="46" fill="#232B38" stroke="#0F172A" stroke-width="2" />
      <!-- Filamento enrollado con color real -->
      <circle cx="50" cy="50" r="39" fill="${safeHex}" stroke="rgba(15,23,42,0.38)" stroke-width="1.5" />
      <!-- Surcos concéntricos sutiles de las vueltas del filamento -->
      <circle cx="50" cy="50" r="34" fill="none" stroke="rgba(15,23,42,0.16)" stroke-width="1.2" />
      <circle cx="50" cy="50" r="29" fill="none" stroke="rgba(15,23,42,0.16)" stroke-width="1.2" />
      <circle cx="50" cy="50" r="24" fill="none" stroke="rgba(15,23,42,0.16)" stroke-width="1.2" />
      <!-- Brillo sutil superior -->
      <path d="M 22 36 A 32 32 0 0 1 78 36" fill="none" stroke="rgba(255,255,255,0.35)" stroke-width="3" stroke-linecap="round" />
      <!-- Brida frontal parcial / ventana del carrete -->
      <circle cx="50" cy="50" r="43" fill="none" stroke="#334155" stroke-width="4" stroke-dasharray="18 12" />
      <!-- Núcleo central del rollo -->
      <circle cx="50" cy="50" r="18" fill="#1E293B" stroke="#0F172A" stroke-width="2" />
      <circle cx="50" cy="50" r="10" fill="#0B111C" stroke="#475569" stroke-width="1.5" />
      <!-- Punta del filamento saliendo del rollo -->
      <path d="M 85 62 Q 94 70 92 84" fill="none" stroke="${safeHex}" stroke-width="4.5" stroke-linecap="round" />
      <path d="M 85 62 Q 94 70 92 84" fill="none" stroke="rgba(15,23,42,0.35)" stroke-width="1" stroke-linecap="round" />
    </svg>
  `;
}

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
let customSalePrice = null;
let filamentsExpanded = true;

function persistCalcState() {
  try {
    localStorage.setItem(STORAGE_CALC_KEY, JSON.stringify(calcState));
  } catch {
    // Ignorar errores de almacenamiento
  }
}

function openFilamentModal(overlayRoot, { filament = null, onSaved, onUsePrice, setCloseOverlay }) {
  overlayRoot.classList.add('is-open');
  overlayRoot.setAttribute('aria-hidden', 'false');
  const close = () => {
    overlayRoot.classList.remove('is-open');
    overlayRoot.setAttribute('aria-hidden', 'true');
    overlayRoot.innerHTML = '';
    setCloseOverlay?.(null);
  };
  setCloseOverlay?.(close);

  const isEdit = Boolean(filament?.id);
  let draftColorHex = filament?.color_hex || '#2563EB';
  let draftColorName = filament?.color_name || 'Azul';
  let draftName = filament?.name || '';
  let draftMaterial = filament?.material || 'PLA+';
  let draftBrand = filament?.brand || '';
  let draftPrice = filament?.price_per_kg || calcState.pricePerKg || 80000;
  let draftGrams = filament?.remaining_grams ?? 1000;

  const renderModal = () => {
    const swatchesHtml = FILAMENT_COLOR_PALETTE.map((c) => {
      const selected = c.hex.toLowerCase() === draftColorHex.toLowerCase();
      const checkColor = ['#F8FAFC', '#CBD5E1', '#FACC15', '#E6C29F', '#E2E8F0', '#84CC16'].includes(c.hex)
        ? '#111827'
        : '#FFFFFF';
      return `
        <button
          type="button"
          class="color-swatch-btn ${selected ? 'is-selected' : ''}"
          style="background:${c.hex};color:${checkColor};"
          data-fil-swatch="${c.hex}"
          data-fil-cname="${c.name}"
          title="${c.name}"
          aria-label="${c.name}"
        >
          ${selected ? icon('check', { size: 15, strokeWidth: 3 }) : ''}
        </button>
      `;
    }).join('');

    overlayRoot.innerHTML = `
      <div class="sheet-backdrop" data-fm-close>
        <div class="sheet" data-fm-stop>
          <div class="sheet-header">
            <h2 class="sheet-title">${isEdit ? 'Editar filamento' : 'Agregar filamento'}</h2>
            <button class="icon-btn" data-fm-close aria-label="Cerrar">${icon('x', { size: 18 })}</button>
          </div>

          <div class="spool-preview-box">
            <div id="fm-spool-preview">${renderSpoolSvg(draftColorHex, 68)}</div>
            <div style="flex:1;">
              <div style="font-weight:900;font-size:0.98rem;" id="fm-preview-title">${draftName || `${draftMaterial} ${draftColorName}`}</div>
              <div style="font-size:0.78rem;color:var(--text-secondary);" id="fm-preview-sub">
                Color: ${draftColorName} (${draftColorHex}) · ${formatCOP(draftPrice)}/kg
              </div>
            </div>
          </div>

          <div style="font-size:0.78rem;font-weight:800;color:var(--text-secondary);">Elige el color del filamento</div>
          <div class="color-palette">${swatchesHtml}</div>

          <label class="color-custom-wrap">
            <span>Otro color personalizado</span>
            <input id="fm-custom-color" class="color-custom-input" type="color" value="${draftColorHex}" />
          </label>

          <div class="field-grid">
            <div class="field">
              <label>Material</label>
              <select id="fm-material" class="input">
                ${['PLA+', 'PLA', 'PLA Silk', 'PETG', 'ABS', 'TPU', 'ASA']
                  .map((m) => `<option value="${m}" ${m === draftMaterial ? 'selected' : ''}>${m}</option>`)
                  .join('')}
              </select>
            </div>
            <div class="field">
              <label>Nombre (opcional)</label>
              <input id="fm-name" class="input" type="text" placeholder="Ej: PLA+ Rojo" value="${draftName.replace(/"/g, '&quot;')}" />
            </div>
          </div>

          <div class="field-grid">
            <div class="field">
              <label>Precio por kg (COP$)</label>
              <input id="fm-price" class="input" type="text" inputmode="numeric" value="${draftPrice > 0 ? formatNumberDots(draftPrice) : ''}" />
            </div>
            <div class="field">
              <label>Gramos aprox. (g)</label>
              <input id="fm-grams" class="input" type="number" inputmode="numeric" min="0" value="${draftGrams}" />
            </div>
          </div>

          <div class="field">
            <label>Marca (opcional)</label>
            <input id="fm-brand" class="input" type="text" placeholder="Ej: eSUN, Creality, Sunlu..." value="${draftBrand.replace(/"/g, '&quot;')}" />
          </div>

          ${
            isEdit
              ? `<button type="button" class="btn btn--soft btn--block" id="fm-use-price" style="margin-bottom:10px;">
                  ${icon('calculator', { size: 16 })} Usar este precio (${formatCOP(draftPrice)}/kg) en la calculadora
                </button>`
              : ''
          }

          <div class="quick-actions" style="margin-bottom:0;margin-top:8px;">
            ${
              isEdit
                ? `<button type="button" class="btn btn--danger-outline" id="fm-del">${icon('trash', { size: 16 })} Borrar</button>`
                : `<button type="button" class="btn btn--soft" data-fm-close>Cancelar</button>`
            }
            <button type="button" class="btn btn--primary" id="fm-save">${icon('check', { size: 17 })} Guardar rollo</button>
          </div>
        </div>
      </div>
    `;

    overlayRoot.querySelectorAll('[data-fm-close]').forEach((el) => el.addEventListener('click', close));
    overlayRoot.querySelector('[data-fm-stop]')?.addEventListener('click', (e) => e.stopPropagation());

    const syncDraftFromInputs = () => {
      draftName = overlayRoot.querySelector('#fm-name')?.value || '';
      draftMaterial = overlayRoot.querySelector('#fm-material')?.value || draftMaterial;
      draftBrand = overlayRoot.querySelector('#fm-brand')?.value || '';
      draftPrice = parseMoneyInput(overlayRoot.querySelector('#fm-price')?.value) || 80000;
      draftGrams = Number(overlayRoot.querySelector('#fm-grams')?.value) || 0;
    };

    overlayRoot.querySelectorAll('[data-fil-swatch]').forEach((btn) => {
      btn.addEventListener('click', () => {
        syncDraftFromInputs();
        draftColorHex = btn.dataset.filSwatch;
        draftColorName = btn.dataset.filCname;
        renderModal();
      });
    });

    overlayRoot.querySelector('#fm-custom-color')?.addEventListener('input', (e) => {
      draftColorHex = e.target.value;
      draftColorName = 'Personalizado';
      const prev = overlayRoot.querySelector('#fm-spool-preview');
      const sub = overlayRoot.querySelector('#fm-preview-sub');
      if (prev) prev.innerHTML = renderSpoolSvg(draftColorHex, 68);
      if (sub) sub.textContent = `Color: ${draftColorName} (${draftColorHex}) · ${formatCOP(draftPrice)}/kg`;
    });

    const priceInp = overlayRoot.querySelector('#fm-price');
    priceInp?.addEventListener('input', () => {
      const v = parseMoneyInput(priceInp.value);
      draftPrice = v;
      priceInp.value = v > 0 ? formatNumberDots(v) : '';
    });

    overlayRoot.querySelector('#fm-use-price')?.addEventListener('click', () => {
      syncDraftFromInputs();
      close();
      onUsePrice?.(draftPrice);
    });

    overlayRoot.querySelector('#fm-del')?.addEventListener('click', async () => {
      if (!filament?.id) return;
      await deleteFilament(filament.id);
      close();
      showToast('Filamento eliminado');
      await onSaved?.();
    });

    overlayRoot.querySelector('#fm-save')?.addEventListener('click', async () => {
      syncDraftFromInputs();
      const finalName = draftName.trim() || `${draftMaterial} ${draftColorName}`;
      await saveFilament({
        id: filament?.id,
        name: finalName,
        material: draftMaterial,
        color_hex: draftColorHex,
        color_name: draftColorName,
        brand: draftBrand.trim(),
        price_per_kg: draftPrice > 0 ? draftPrice : 80000,
        remaining_grams: draftGrams,
      });
      close();
      showToast(`Rollo "${finalName}" guardado`);
      await onSaved?.();
    });
  };

  renderModal();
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

export async function renderCalculadoraView(container, { openSettings, overlayRoot, setCloseOverlay }) {
  if (!localStorage.getItem(STORAGE_CALC_KEY)) {
    Object.assign(calcState, DEFAULT_CALC_STATE);
    customSalePrice = null;
  }

  const filaments = await getFilaments();
  const reload = () => renderCalculadoraView(container, { openSettings, overlayRoot, setCloseOverlay });

  const totals = compute3DPrintCost(calcState);
  const salePrice = customSalePrice !== null ? customSalePrice : totals.defaultSalePrice;
  const realProfit = salePrice - totals.cost;
  const isMulti = calcState.mode === 'multi';
  const activeFailureField = isMulti ? 'failurePctMulti' : 'failurePctSingle';
  const activeFailureValue = isMulti ? calcState.failurePctMulti : calcState.failurePctSingle;

  const spoolsHtml =
    filaments.length > 0
      ? `
      <div class="spool-grid">
        ${filaments
          .map(
            (f) => `
          <button type="button" class="spool-card" data-fil-edit="${f.id}">
            ${renderSpoolSvg(f.color_hex, 72)}
            <div class="spool-card__name">${f.name}</div>
            <div class="spool-card__meta">${f.material}${f.brand ? ` · ${f.brand}` : ''} · ${f.remaining_grams}g</div>
            <div class="spool-card__meta" style="color:var(--accent-text);">${formatCOP(f.price_per_kg)}/kg</div>
          </button>
        `
          )
          .join('')}
      </div>
    `
      : `<div style="font-size:0.82rem;color:var(--text-secondary);text-align:center;padding:10px 0;">Aún no tienes rollos registrados. Pulsa <strong>+ Agregar</strong> para elegir un color.</div>`;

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

      <!-- Sección inferior: Mis filamentos (rollos visuales por color) -->
      <div class="card">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <button type="button" data-toggle-filaments style="display:flex;align-items:center;gap:8px;text-align:left;flex:1;">
            <span class="cat-chip" style="background:var(--accent);">${icon('layers', { size: 15 })}</span>
            <span>
              <div style="font-size:0.94rem;font-weight:800;color:var(--text-primary);">Mis filamentos (${filaments.length})</div>
              <div style="font-size:0.74rem;color:var(--text-muted);">${filamentsExpanded ? 'Toca un rollo para editarlo o usar su precio' : 'Toca para ver tus rollos disponibles'}</div>
            </span>
          </button>
          <button type="button" class="btn btn--primary btn--sm" data-fil-add>+ Agregar</button>
        </div>

        ${filamentsExpanded ? spoolsHtml : ''}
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
      reload();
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

  container.querySelector('[data-toggle-filaments]')?.addEventListener('click', () => {
    filamentsExpanded = !filamentsExpanded;
    reload();
  });

  container.querySelector('[data-fil-add]')?.addEventListener('click', () => {
    openFilamentModal(overlayRoot, {
      filament: null,
      onSaved: reload,
      setCloseOverlay,
    });
  });

  container.querySelectorAll('[data-fil-edit]').forEach((card) => {
    card.addEventListener('click', () => {
      const found = filaments.find((f) => f.id === card.dataset.filEdit);
      if (!found) return;
      openFilamentModal(overlayRoot, {
        filament: found,
        onSaved: reload,
        onUsePrice: (price) => {
          calcState.pricePerKg = price;
          customSalePrice = null;
          persistCalcState();
          showToast(`Precio del kilo actualizado a ${formatCOP(price)}`);
          reload();
        },
        setCloseOverlay,
      });
    });
  });
}
