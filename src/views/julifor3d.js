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
  getProducts3D,
  deleteProduct3D,
  addTransaction,
  updateTransaction,
  deleteTransaction,
} from '../db/database.js';
import { showToast } from '../components/toast.js';

const nowInit = new Date();
const j3dState = {
  year: nowInit.getFullYear(),
  month: nowInit.getMonth(),
};

function openBusinessTxModal(overlayRoot, {
  type,
  existingTx = null,
  accounts,
  defaultNote = '',
  defaultAmount = 0,
  onSaved,
  setCloseOverlay,
}) {
  const txType = existingTx ? existingTx.type : type;
  const isSale = txType === 'income';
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

  const today = getTodayISO();
  const initAmt = existingTx ? Math.abs(existingTx.amount) : defaultAmount;
  const initAcc = existingTx?.account_id || validAccounts[0].id;
  const initDate = existingTx?.date || today;
  const initNote = existingTx?.note || defaultNote;
  const initCat = existingTx?.category_id || (isSale ? 'j3d_sale' : 'j3d_filament');

  overlayRoot.innerHTML = `
    <div class="sheet-backdrop" data-j3d-close>
      <div class="sheet" data-j3d-stop>
        <div class="sheet-header">
          <h2 class="sheet-title">${existingTx ? 'Editar movimiento · Julifor3D' : isSale ? 'Nueva venta · Julifor3D' : 'Nuevo gasto · Julifor3D'}</h2>
          <button class="icon-btn" data-j3d-close aria-label="Cerrar">${icon('x', { size: 18 })}</button>
        </div>

        <div class="field">
          <label>Valor (COP$)</label>
          <input id="j3d-amt" class="input" type="text" inputmode="numeric" placeholder="0" value="${initAmt > 0 ? formatNumberDots(initAmt) : ''}" />
        </div>

        ${
          !isSale
            ? `
          <div class="field">
            <label>Categoría</label>
            <select id="j3d-cat" class="input">
              <option value="j3d_filament" ${initCat === 'j3d_filament' ? 'selected' : ''}>Filamento</option>
              <option value="j3d_supplies" ${initCat === 'j3d_supplies' ? 'selected' : ''}>Insumos 3D</option>
            </select>
          </div>
        `
            : ''
        }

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
          <input id="j3d-note" class="input" type="text" placeholder="${isSale ? 'Ej: Figura articulada...' : 'Ej: PLA+ 1kg negro...'}" value="${initNote.replace(/"/g, '&quot;')}" />
        </div>

        <div class="quick-actions" style="margin-bottom:0;margin-top:12px;">
          ${
            existingTx
              ? `<button class="btn btn--danger-outline" id="j3d-del">${icon('trash', { size: 16 })} Borrar</button>`
              : `<button class="btn btn--soft" data-j3d-close>Cancelar</button>`
          }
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
    if (!existingTx) return;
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
    const catId = isSale ? 'j3d_sale' : overlayRoot.querySelector('#j3d-cat')?.value || 'j3d_filament';
    const accId = overlayRoot.querySelector('#j3d-acc')?.value;
    const dateVal = overlayRoot.querySelector('#j3d-date')?.value || today;
    const noteVal = (overlayRoot.querySelector('#j3d-note')?.value || '').trim() || (isSale ? 'Venta 3D' : 'Insumo 3D');

    if (existingTx) {
      await updateTransaction(existingTx.id, {
        type: txType,
        amount: amt,
        category_id: catId,
        account_id: accId,
        date: dateVal,
        note: noteVal,
      });
      close();
      showToast('Movimiento actualizado');
      await onSaved?.();
      return;
    }

    await addTransaction({
      type: txType,
      amount: amt,
      category_id: catId,
      account_id: accId,
      date: dateVal,
      note: noteVal,
      is_business: 1,
    });
    close();
    showToast(isSale ? 'Venta registrada en cuenta real' : 'Gasto de Julifor3D registrado');
    await onSaved?.();
  });
}

export async function renderJulifor3DView(container, { openSettings, overlayRoot, setCloseOverlay }) {
  const [txs, products, accounts] = await Promise.all([
    getBusinessTransactionsByMonth(j3dState.year, j3dState.month),
    getProducts3D(),
    getAccounts(),
  ]);
  const accMap = new Map(accounts.map((a) => [a.id, a]));
  const reload = () => renderJulifor3DView(container, { openSettings, overlayRoot, setCloseOverlay });

  const prev = shiftMonth(j3dState.year, j3dState.month, -1);
  const next = shiftMonth(j3dState.year, j3dState.month, 1);

  const sales = txs.filter((t) => t.type === 'income').reduce((s, t) => s + Math.abs(Number(t.amount) || 0), 0);
  const expenses = txs.filter((t) => t.type === 'expense').reduce((s, t) => s + Math.abs(Number(t.amount) || 0), 0);
  const profit = sales - expenses;

  const productsHtml =
    products.length > 0
      ? products
          .map(
            (p) => `
          <div class="tx-item">
            <div class="tx-icon" style="background:var(--accent);">${icon('layers', { size: 18 })}</div>
            <div class="tx-body">
              <div class="tx-title">${p.name}</div>
              <div class="tx-sub">${p.total_grams}g · ${p.hours}h ${p.minutes}m · ${p.mode === 'multi' ? 'Multicolor' : 'Un color'} · Ganancia ${formatCOP(p.profit)}</div>
            </div>
            <div class="tx-right">
              <span class="tx-amount">${formatCOP(p.sale_price)}</span>
              <div style="display:flex;gap:4px;">
                <button class="btn btn--income btn--sm" data-sell-prod="${p.id}">Vender</button>
                <button class="btn btn--soft btn--sm" data-del-prod="${p.id}" aria-label="Borrar">${icon('trash', { size: 13 })}</button>
              </div>
            </div>
          </div>
        `
          )
          .join('')
      : `<div class="card card--subtle" style="font-size:0.82rem;color:var(--text-secondary);text-align:center;">Aún no tienes productos guardados. Usa <strong>Guardar como producto</strong> en la Calculadora 3D.</div>`;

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
                  <div class="tx-title">${t.note || (isIncome ? 'Venta 3D' : 'Insumo 3D')}</div>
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
      : `<div class="card card--subtle" style="font-size:0.82rem;color:var(--text-secondary);text-align:center;">Sin movimientos de Julifor3D en ${getMonthShortLabel(j3dState.year, j3dState.month)}.</div>`;

  container.innerHTML = `
    <section class="screen">
      <div class="top-bar">
        <div class="top-bar__brand">
          <h1 class="top-bar__title">Julifor3D</h1>
          <span class="top-bar__subtitle">Negocio separado del presupuesto personal</span>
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
          <div class="j3d-banner__sub">Ideas · Diseño · Impresión 3D<br />Usa tus cuentas reales (Nequi, Bancolombia o Efectivo)</div>
        </div>
      </div>

      <div class="month-switcher" role="group" aria-label="Mes de Julifor3D">
        <button class="month-btn month-btn--prev" data-j3d-prev>${getMonthShortLabel(prev.year, prev.month)}</button>
        <div class="month-btn month-btn--current">${getMonthShortLabel(j3dState.year, j3dState.month)}</div>
        <button class="month-btn month-btn--next" data-j3d-next>${getMonthShortLabel(next.year, next.month)}</button>
      </div>

      <div class="kpi-triple">
        <div class="kpi-box">
          <div class="kpi-box__label">Ventas</div>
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

      <div class="quick-actions">
        <button class="btn btn--income" data-action="j3d-sale">${icon('plus', { size: 18 })} Venta 3D</button>
        <button class="btn btn--expense" data-action="j3d-expense">${icon('minus', { size: 18 })} Filamento / Insumo</button>
      </div>

      <div class="section-header">
        <h2 class="section-title">Productos guardados</h2>
        <span class="section-meta">${products.length}</span>
      </div>
      <div class="tx-list" style="margin-bottom:14px;">${productsHtml}</div>

      <div class="section-header">
        <h2 class="section-title">Movimientos · ${getMonthShortLabel(j3dState.year, j3dState.month)}</h2>
        <span class="section-meta">${txs.length} (toca para editar)</span>
      </div>
      <div class="tx-list">${txsHtml}</div>
    </section>
  `;

  container.querySelector('[data-action="open-settings"]')?.addEventListener('click', openSettings);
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

  container.querySelector('[data-action="j3d-sale"]')?.addEventListener('click', () => {
    openBusinessTxModal(overlayRoot, { type: 'income', accounts, onSaved: reload, setCloseOverlay });
  });
  container.querySelector('[data-action="j3d-expense"]')?.addEventListener('click', () => {
    openBusinessTxModal(overlayRoot, { type: 'expense', accounts, onSaved: reload, setCloseOverlay });
  });

  container.querySelectorAll('[data-sell-prod]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const prod = products.find((p) => p.id === btn.dataset.sellProd);
      if (!prod) return;
      openBusinessTxModal(overlayRoot, {
        type: 'income',
        accounts,
        defaultNote: prod.name,
        defaultAmount: prod.sale_price,
        onSaved: reload,
        setCloseOverlay,
      });
    });
  });

  container.querySelectorAll('[data-del-prod]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await deleteProduct3D(btn.dataset.delProd);
      showToast('Producto eliminado');
      reload();
    });
  });

  container.querySelectorAll('[data-edit-j3d-tx]').forEach((row) => {
    row.addEventListener('click', () => {
      const tx = txs.find((t) => t.id === row.dataset.editJ3dTx);
      if (!tx) return;
      openBusinessTxModal(overlayRoot, {
        type: tx.type,
        existingTx: tx,
        accounts,
        onSaved: reload,
        setCloseOverlay,
      });
    });
  });
}
