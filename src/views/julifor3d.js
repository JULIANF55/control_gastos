import { icon } from '../utils/icons.js';
import {
  formatCOP,
  formatNumberDots,
  parseMoneyInput,
  getMonthShortLabel,
  shiftMonth,
  formatFullDateISO,
  getTodayISO,
} from '../utils/format.js';
import {
  getAccounts,
  getBusinessTransactionsByMonth,
  updateTransaction,
  deleteTransaction,
  getFilaments,
  saveFilament,
  deleteFilament,
} from '../db/database.js';
import {
  FILAMENT_COLOR_PALETTE,
  MARGIN_MULTIPLIERS,
  compute3DPrintCost,
  loadCalcState,
  renderSpoolSvg,
  saveCalcState,
} from '../utils/calc3d.js';
import { showToast } from '../components/toast.js';

const nowInit = new Date();
const j3dState = {
  year: nowInit.getFullYear(),
  month: nowInit.getMonth(),
  detailsOpen: false,
  filamentsExpanded: true,
  customSalePrice: null,
};

function openFilamentModal(overlayRoot, { filament = null, currentPricePerKg = 80000, onSaved, onUsePrice, setCloseOverlay }) {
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
  let draftPrice = filament?.price_per_kg || currentPricePerKg || 80000;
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

function openEditBusinessTxModal(overlayRoot, { existingTx, accounts, onSaved, setCloseOverlay }) {
  const isSale = existingTx.type === 'income';
  const validAccounts = accounts.filter((a) =>
    isSale ? a.type !== 'credit_card' && a.type !== 'cdt' : a.type !== 'cdt'
  );
  if (validAccounts.length === 0) {
    showToast('No hay cuentas disponibles');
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

  const initAmt = Math.abs(existingTx.amount);
  const initAcc = existingTx.account_id || validAccounts[0].id;
  const initDate = existingTx.date || getTodayISO();
  const initNote = existingTx.note || '';

  overlayRoot.innerHTML = `
    <div class="sheet-backdrop" data-j3d-close>
      <div class="sheet" data-j3d-stop>
        <div class="sheet-header">
          <h2 class="sheet-title">Editar movimiento · JuliFor3D</h2>
          <button class="icon-btn" data-j3d-close aria-label="Cerrar">${icon('x', { size: 18 })}</button>
        </div>

        <div class="field">
          <label>Valor (COP$)</label>
          <input id="j3d-amt" class="input" type="text" inputmode="numeric" value="${initAmt > 0 ? formatNumberDots(initAmt) : ''}" />
        </div>

        <div class="field">
          <label>${isSale ? 'Cuenta real donde entró el dinero' : 'Cuenta con la que pagaste'}</label>
          <select id="j3d-acc" class="input">
            ${validAccounts.map((a) => `<option value="${a.id}" ${a.id === initAcc ? 'selected' : ''}>${a.name}${a.type === 'credit_card' ? ' (Tarjeta · aumenta deuda)' : ` (${formatCOP(a.balance)})`}</option>`).join('')}
          </select>
        </div>

        <div class="field">
          <label>Fecha</label>
          <input id="j3d-date" class="input" type="date" value="${initDate}" />
        </div>

        <div class="field">
          <label>Descripción</label>
          <input id="j3d-note" class="input" type="text" value="${initNote.replace(/"/g, '&quot;')}" />
        </div>

        <div class="quick-actions" style="margin-bottom:0;margin-top:12px;">
          <button class="btn btn--danger-outline" id="j3d-del">${icon('trash', { size: 16 })} Borrar</button>
          <button class="btn ${isSale ? 'btn--income' : 'btn--primary'}" id="j3d-save">${icon('check', { size: 17 })} Guardar</button>
        </div>
      </div>
    </div>
  `;

  overlayRoot.querySelectorAll('[data-j3d-close]').forEach((el) => el.addEventListener('click', close));
  overlayRoot.querySelector('[data-j3d-stop]')?.addEventListener('click', (e) => e.stopPropagation());

  const amtInp = overlayRoot.querySelector('#j3d-amt');
  amtInp?.addEventListener('input', () => {
    const v = parseMoneyInput(amtInp.value);
    amtInp.value = v > 0 ? formatNumberDots(v) : '';
  });

  overlayRoot.querySelector('#j3d-del')?.addEventListener('click', async () => {
    await deleteTransaction(existingTx.id);
    close();
    showToast('Movimiento borrado y saldo actualizado');
    await onSaved?.();
  });

  overlayRoot.querySelector('#j3d-save')?.addEventListener('click', async () => {
    const amt = parseMoneyInput(amtInp?.value);
    if (amt <= 0) {
      showToast('Ingresa un valor mayor a COP$0');
      return;
    }
    await updateTransaction(existingTx.id, {
      type: existingTx.type,
      amount: amt,
      category_id: existingTx.category_id,
      account_id: overlayRoot.querySelector('#j3d-acc')?.value || initAcc,
      date: overlayRoot.querySelector('#j3d-date')?.value || initDate,
      note: (overlayRoot.querySelector('#j3d-note')?.value || '').trim() || (isSale ? 'Ingreso JuliFor3D' : 'Gasto JuliFor3D'),
      is_business: 1,
    });
    close();
    showToast('Movimiento actualizado');
    await onSaved?.();
  });
}

export async function renderJulifor3DView(container, { openSettings, overlayRoot, setCloseOverlay }) {
  const calcState = loadCalcState();
  const [txs, accounts, filaments] = await Promise.all([
    getBusinessTransactionsByMonth(j3dState.year, j3dState.month),
    getAccounts(),
    getFilaments(),
  ]);
  const accMap = new Map(accounts.map((a) => [a.id, a]));
  const reload = () => renderJulifor3DView(container, { openSettings, overlayRoot, setCloseOverlay });

  const totals = compute3DPrintCost(calcState);
  const activeSalePrice = j3dState.customSalePrice !== null ? j3dState.customSalePrice : totals.suggestedSalePrice;
  const activeRealProfit = activeSalePrice - totals.cost;

  const prev = shiftMonth(j3dState.year, j3dState.month, -1);
  const next = shiftMonth(j3dState.year, j3dState.month, 1);

  const sales = txs.filter((t) => t.type === 'income').reduce((s, t) => s + Math.abs(Number(t.amount) || 0), 0);
  const expenses = txs.filter((t) => t.type === 'expense').reduce((s, t) => s + Math.abs(Number(t.amount) || 0), 0);
  const profit = sales - expenses;

  const multipliersHtml = MARGIN_MULTIPLIERS.map((m) => {
    const isActive = calcState.multiplier === m.id && j3dState.customSalePrice === null;
    const val = totals.pricesByMultiplier[m.id] || 0;
    return `
      <button type="button" class="mult-btn ${isActive ? 'is-active' : ''}" data-mult="${m.id}">
        <span class="mult-btn__label">${m.label}</span>
        <span class="mult-btn__price" data-mult-price="${m.id}">${formatCOP(val)}</span>
      </button>
    `;
  }).join('');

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

  const txsHtml =
    txs.length > 0
      ? txs
          .map((t) => {
            const acc = accMap.get(t.account_id);
            const isIncome = t.type === 'income';
            return `
              <div class="tx-item" data-edit-j3d-tx="${t.id}" style="cursor:pointer;">
                <div class="tx-icon" style="background:${isIncome ? 'var(--accent)' : 'var(--cat-subs)'};">
                  ${icon(isIncome ? 'box' : 'layers', { size: 19 })}
                </div>
                <div class="tx-body">
                  <div class="tx-title">${t.note || (isIncome ? 'Ingreso JuliFor3D' : 'Gasto JuliFor3D')}</div>
                  <div class="tx-sub">${formatFullDateISO(t.date)} · ${acc?.name || 'Cuenta real'}</div>
                </div>
                <div class="tx-right">
                  <span class="tx-amount ${isIncome ? 'tx-amount--income' : 'tx-amount--expense'}">
                    ${formatCOP(isIncome ? t.amount : -t.amount, { signed: isIncome })}
                  </span>
                </div>
              </div>
            `;
          })
          .join('')
      : `<div class="card card--subtle" style="font-size:0.82rem;color:var(--text-secondary);text-align:center;">Sin movimientos de JuliFor3D en ${getMonthShortLabel(j3dState.year, j3dState.month)}. Regístralos desde <strong>Movimientos (+ Ingreso / + Gasto)</strong> eligiendo <strong>JuliFor3D</strong>.</div>`;

  container.innerHTML = `
    <section class="screen">
      <div class="top-bar">
        <div class="top-bar__brand">
          <h1 class="top-bar__title">JuliFor3D</h1>
          <span class="top-bar__subtitle">Calculadora de costos, filamentos y movimientos</span>
        </div>
        <button class="avatar-btn" data-action="open-settings" aria-label="Abrir Ajustes">
          <img src="./assets/wolf-avatar.png" alt="Logo JFinanzas" />
          <span class="avatar-btn__gear">${icon('settings', { size: 11, strokeWidth: 2.5 })}</span>
        </button>
      </div>

      <div class="j3d-banner">
        <img class="j3d-banner__logo" src="./assets/julifor3d-logo.jpg" alt="Logo completo JuliFor3D" />
        <div>
          <h2 class="j3d-banner__title">JuliFor3D</h2>
          <div class="j3d-banner__sub">Ideas · Diseño · Impresión 3D</div>
        </div>
      </div>

      <!-- 1. ARRIBA: Precio de venta + desplegable con ganancia real y costo de cada cosa -->
      <div class="calc-result">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
          <label for="calc-sale-price" style="font-size:0.78rem;font-weight:800;letter-spacing:0.04em;text-transform:uppercase;opacity:0.92;">
            Precio de venta (${calcState.multiplier})
          </label>
          <button type="button" id="calc-reset-sale" style="font-size:0.72rem;font-weight:800;color:#fff;text-decoration:underline;display:${j3dState.customSalePrice !== null ? 'inline' : 'none'};">
            Usar calculado
          </button>
        </div>

        <input
          id="calc-sale-price"
          class="input"
          type="text"
          inputmode="numeric"
          style="background:rgba(255,255,255,0.96);color:#111827;border-color:transparent;font-size:1.55rem;text-align:center;font-weight:900;"
          value="${activeSalePrice > 0 ? formatNumberDots(activeSalePrice) : ''}"
        />

        <button type="button" class="calc-details-toggle" id="calc-toggle-details" aria-expanded="${j3dState.detailsOpen ? 'true' : 'false'}">
          <span>${j3dState.detailsOpen ? 'Ocultar detalles de costos y ganancia' : 'Ver detalles (ganancia real y costos)'}</span>
          ${icon(j3dState.detailsOpen ? 'chevron-up' : 'chevron-down', { size: 16 })}
        </button>

        <div class="calc-details-box" id="calc-details-box" style="display:${j3dState.detailsOpen ? 'block' : 'none'};">
          <div class="calc-result__row" style="font-size:0.96rem;padding-bottom:6px;border-bottom:1px solid rgba(255,255,255,0.2);margin-bottom:6px;">
            <span><strong>Ganancia real</strong></span>
            <strong id="calc-out-profit" style="font-size:1.05rem;">${formatCOP(activeRealProfit)}</strong>
          </div>
          <div class="calc-result__row">
            <span>Filamento (${calcState.totalGrams}g × ${formatCOP(calcState.pricePerKg)}/kg)</span>
            <strong id="calc-out-material">${formatCOP(totals.material)}</strong>
          </div>
          <div class="calc-result__row">
            <span>Energía (${calcState.watts}W · ${formatCOP(calcState.kwhPrice)}/kWh)</span>
            <strong id="calc-out-energy">${formatCOP(totals.energy)}</strong>
          </div>
          <div class="calc-result__row">
            <span>Desgaste (${formatCOP(calcState.wearPerHour)}/h)</span>
            <strong id="calc-out-wear">${formatCOP(totals.wear)}</strong>
          </div>
          <div class="calc-result__row">
            <span>Empaque</span>
            <strong id="calc-out-pack">${formatCOP(totals.packaging)}</strong>
          </div>
          <div class="calc-result__row">
            <span>Margen de fallos (${totals.failurePct}%)</span>
            <strong id="calc-out-fail">${formatCOP(totals.failureCost)}</strong>
          </div>
          <div class="calc-result__row" style="border-top:1px solid rgba(255,255,255,0.2);padding-top:6px;margin-top:6px;">
            <span><strong>Costo total</strong></span>
            <strong id="calc-out-cost">${formatCOP(totals.cost)}</strong>
          </div>
        </div>
      </div>

      <!-- 2. CALCULADORA: Filamento y tiempo + Margen de ganancia (x2, x3, x4, x5) -->
      <div class="card">
        <div class="section-header" style="margin-top:0;">
          <h2 class="section-title">Filamento y tiempo</h2>
          <span class="section-meta">${formatCOP(calcState.pricePerKg)}/kg</span>
        </div>

        <div class="field">
          <label for="calc-total-grams">Gramos totales (según la impresora, purga incluida)</label>
          <input id="calc-total-grams" class="input" type="number" inputmode="decimal" min="0" data-field="totalGrams" value="${calcState.totalGrams}" />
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

        <div style="margin-top:14px;">
          <div style="font-size:0.78rem;font-weight:800;color:var(--text-secondary);margin-bottom:8px;">Margen de ganancia</div>
          <div class="mult-grid">${multipliersHtml}</div>
        </div>
      </div>

      <!-- 3. MIS FILAMENTOS (abajo de Filamento y tiempo) -->
      <div class="card">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <button type="button" data-toggle-filaments style="display:flex;align-items:center;gap:8px;text-align:left;flex:1;">
            <span class="cat-chip" style="background:var(--accent);">${icon('layers', { size: 15 })}</span>
            <span>
              <div style="font-size:0.94rem;font-weight:800;color:var(--text-primary);">Mis filamentos (${filaments.length})</div>
              <div style="font-size:0.74rem;color:var(--text-muted);">${j3dState.filamentsExpanded ? 'Toca un rollo para editarlo o usar su precio' : 'Toca para ver tus rollos disponibles'}</div>
            </span>
          </button>
          <button type="button" class="btn btn--primary btn--sm" data-fil-add>+ Agregar</button>
        </div>

        ${j3dState.filamentsExpanded ? spoolsHtml : ''}
      </div>

      <!-- 4. AL FINAL: Selector de mes + Movimientos de JuliFor3D -->
      <div class="section-header" style="margin-top:18px;">
        <h2 class="section-title">Movimientos · JuliFor3D</h2>
        <span class="section-meta">${txs.length} registros</span>
      </div>

      <div class="month-switcher" role="group" aria-label="Mes de JuliFor3D">
        <button class="month-btn month-btn--prev" data-j3d-prev>${getMonthShortLabel(prev.year, prev.month)}</button>
        <div class="month-btn month-btn--current">${getMonthShortLabel(j3dState.year, j3dState.month)}</div>
        <button class="month-btn month-btn--next" data-j3d-next>${getMonthShortLabel(next.year, next.month)}</button>
      </div>

      <div class="kpi-triple">
        <div class="kpi-box">
          <div class="kpi-box__label">Ingresos</div>
          <div class="kpi-box__value" style="color:var(--cat-income);font-size:0.9rem;">${formatCOP(sales)}</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-box__label">Gastos</div>
          <div class="kpi-box__value" style="color:var(--danger);font-size:0.9rem;">${formatCOP(expenses)}</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-box__label">Ganancia</div>
          <div class="kpi-box__value" style="color:var(--accent-text);font-size:0.9rem;">${formatCOP(profit)}</div>
        </div>
      </div>

      <div class="tx-list">${txsHtml}</div>
    </section>
  `;

  const saleInput = container.querySelector('#calc-sale-price');
  const resetSaleBtn = container.querySelector('#calc-reset-sale');

  const updateLiveOutputs = ({ syncSaleFromCalc = false } = {}) => {
    const t = compute3DPrintCost(calcState);
    if (syncSaleFromCalc) {
      j3dState.customSalePrice = null;
      if (saleInput) saleInput.value = t.suggestedSalePrice > 0 ? formatNumberDots(t.suggestedSalePrice) : '';
      if (resetSaleBtn) resetSaleBtn.style.display = 'none';
    }
    const sale = j3dState.customSalePrice !== null ? j3dState.customSalePrice : t.suggestedSalePrice;
    const realProfit = sale - t.cost;

    const setTxt = (sel, txt) => {
      const el = container.querySelector(sel);
      if (el) el.textContent = txt;
    };

    setTxt('#calc-out-profit', formatCOP(realProfit));
    setTxt('#calc-out-material', formatCOP(t.material));
    setTxt('#calc-out-energy', formatCOP(t.energy));
    setTxt('#calc-out-wear', formatCOP(t.wear));
    setTxt('#calc-out-pack', formatCOP(t.packaging));
    setTxt('#calc-out-fail', formatCOP(t.failureCost));
    setTxt('#calc-out-cost', formatCOP(t.cost));

    for (const m of MARGIN_MULTIPLIERS) {
      const priceEl = container.querySelector(`[data-mult-price="${m.id}"]`);
      if (priceEl) priceEl.textContent = formatCOP(t.pricesByMultiplier[m.id] || 0);
      const btnEl = container.querySelector(`[data-mult="${m.id}"]`);
      if (btnEl) btnEl.classList.toggle('is-active', calcState.multiplier === m.id && j3dState.customSalePrice === null);
    }

    const labelEl = container.querySelector('label[for="calc-sale-price"]');
    if (labelEl) {
      labelEl.textContent = j3dState.customSalePrice !== null ? 'Precio de venta (manual)' : `Precio de venta (${calcState.multiplier})`;
    }
  };

  container.querySelector('[data-action="open-settings"]')?.addEventListener('click', openSettings);

  container.querySelector('#calc-toggle-details')?.addEventListener('click', () => {
    j3dState.detailsOpen = !j3dState.detailsOpen;
    const box = container.querySelector('#calc-details-box');
    const btn = container.querySelector('#calc-toggle-details');
    if (box) box.style.display = j3dState.detailsOpen ? 'block' : 'none';
    if (btn) {
      btn.setAttribute('aria-expanded', j3dState.detailsOpen ? 'true' : 'false');
      btn.innerHTML = `
        <span>${j3dState.detailsOpen ? 'Ocultar detalles de costos y ganancia' : 'Ver detalles (ganancia real y costos)'}</span>
        ${icon(j3dState.detailsOpen ? 'chevron-up' : 'chevron-down', { size: 16 })}
      `;
    }
  });

  container.querySelectorAll('[data-field]').forEach((inp) => {
    inp.addEventListener('input', () => {
      calcState[inp.dataset.field] = Number(inp.value) || 0;
      saveCalcState(calcState);
      updateLiveOutputs({ syncSaleFromCalc: true });
    });
  });

  container.querySelectorAll('[data-mult]').forEach((btn) => {
    btn.addEventListener('click', () => {
      calcState.multiplier = btn.dataset.mult;
      saveCalcState(calcState);
      updateLiveOutputs({ syncSaleFromCalc: true });
    });
  });

  saleInput?.addEventListener('input', () => {
    const val = parseMoneyInput(saleInput.value);
    j3dState.customSalePrice = val;
    saleInput.value = val > 0 ? formatNumberDots(val) : '';
    if (resetSaleBtn) resetSaleBtn.style.display = 'inline';
    updateLiveOutputs({ syncSaleFromCalc: false });
  });

  resetSaleBtn?.addEventListener('click', () => {
    updateLiveOutputs({ syncSaleFromCalc: true });
  });

  container.querySelector('[data-toggle-filaments]')?.addEventListener('click', () => {
    j3dState.filamentsExpanded = !j3dState.filamentsExpanded;
    reload();
  });

  container.querySelector('[data-fil-add]')?.addEventListener('click', () => {
    openFilamentModal(overlayRoot, {
      filament: null,
      currentPricePerKg: calcState.pricePerKg,
      onSaved: reload,
      setCloseOverlay,
    });
  });

  container.querySelectorAll('[data-fil-edit]').forEach((card) => {
    card.addEventListener('click', () => {
      const fil = filaments.find((f) => f.id === card.dataset.filEdit);
      if (!fil) return;
      openFilamentModal(overlayRoot, {
        filament: fil,
        currentPricePerKg: calcState.pricePerKg,
        onSaved: reload,
        onUsePrice: (priceKg) => {
          calcState.pricePerKg = priceKg;
          j3dState.customSalePrice = null;
          saveCalcState(calcState);
          showToast(`Precio del kilo actualizado a ${formatCOP(priceKg)}`);
          reload();
        },
        setCloseOverlay,
      });
    });
  });

  container.querySelector('[data-j3d-prev]')?.addEventListener('click', () => {
    j3dState.year = prev.year;
    j3dState.month = prev.month;
    reload();
  });
  container.querySelector('[data-j3d-next]')?.addEventListener('click', () => {
    j3dState.year = next.year;
    j3dState.month = next.month;
    reload();
  });

  container.querySelectorAll('[data-edit-j3d-tx]').forEach((row) => {
    row.addEventListener('click', () => {
      const tx = txs.find((t) => t.id === row.dataset.editJ3dTx);
      if (!tx) return;
      openEditBusinessTxModal(overlayRoot, {
        existingTx: tx,
        accounts,
        onSaved: reload,
        setCloseOverlay,
      });
    });
  });
}
