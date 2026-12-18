import { icon } from '../utils/icons.js';
import {
  formatCOP,
  formatNumberDots,
  parseMoneyInput,
  addDaysISO,
  diffDaysISO,
  formatFullDateISO,
  getTodayISO,
} from '../utils/format.js';
import { getCustomLogoUrl } from '../utils/logos.js';
import {
  getAccounts,
  createAccount,
  updateAccount,
  deleteAccount,
  addTransaction,
  recordCdtContribution,
  recordCdtYield,
} from '../db/database.js';
import { showToast } from '../components/toast.js';

function getCdtMaturityStatus(acc) {
  if (!acc.cdt_maturity_date) {
    return { text: 'Sin vencimiento · 30 días', isAlert: false };
  }
  const days = diffDaysISO(acc.cdt_maturity_date);
  const dateStr = formatFullDateISO(acc.cdt_maturity_date);
  if (days < 0) return { text: `Venció el ${dateStr}`, isAlert: true };
  if (days === 0) return { text: `Vence hoy (${dateStr})`, isAlert: true };
  return { text: `Vence ${dateStr} (${days}d)`, isAlert: false };
}

function getAccountMeta(acc) {
  if (acc.type === 'credit_card') {
    const cut = acc.cut_day || 15;
    const pay = acc.pay_day || 30;
    const limit = Number(acc.credit_limit) || 0;
    const debt = Math.max(0, -(Number(acc.balance) || 0));
    const avail = Math.max(0, limit - debt);
    return limit > 0
      ? `Disp: ${formatCOP(avail)} · Corte ${cut} · Pago ${pay}`
      : `Corte ${cut} · Pago ${pay} (resta)`;
  }
  if (acc.type === 'cdt') {
    const mat = getCdtMaturityStatus(acc);
    const ratePart = acc.cdt_rate ? `${acc.cdt_rate}% E.A. · ` : '';
    return `${ratePart}${mat.text}`;
  }
  return 'Cuenta real';
}

export function openCdtContributeModal(overlayRoot, { cdtAccount, accounts, onSaved, setCloseOverlay }) {
  const realSources = accounts.filter((a) => a.type !== 'cdt' && a.type !== 'credit_card');
  if (realSources.length === 0) {
    showToast('No hay cuentas disponibles para transferir al CDT');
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
  const defaultNextMat = addDaysISO(today, 30);
  const defaultFrom = (realSources.find((a) => /bancolombia/i.test(a.name)) || realSources[0]).id;

  overlayRoot.innerHTML = `
    <div class="sheet-backdrop" data-cdt-close>
      <div class="sheet" data-cdt-stop>
        <div class="sheet-header">
          <h2 class="sheet-title">Aporte a ${cdtAccount.name}</h2>
          <button class="icon-btn" data-cdt-close aria-label="Cerrar">${icon('x', { size: 18 })}</button>
        </div>

        <div class="field">
          <label>Cuenta de origen</label>
          <select id="cdt-from" class="input">
            ${realSources.map((a) => `<option value="${a.id}" ${a.id === defaultFrom ? 'selected' : ''}>${a.name} (${formatCOP(a.balance)})</option>`).join('')}
          </select>
        </div>

        <div class="field">
          <label>Valor del aporte (COP$)</label>
          <input id="cdt-amt" class="input" type="text" inputmode="numeric" placeholder="Ej: 500.000" />
        </div>

        <div class="field-grid">
          <div class="field">
            <label>Fecha del aporte</label>
            <input id="cdt-date" class="input" type="date" value="${today}" />
          </div>
          <div class="field">
            <label>Próximo vencimiento</label>
            <input id="cdt-mat" class="input" type="date" value="${defaultNextMat}" />
          </div>
        </div>

        <div class="field">
          <label>Tasa % E.A. actual (opcional)</label>
          <input id="cdt-rate" class="input" type="number" inputmode="decimal" step="0.01" placeholder="Ej: 9.5" value="${cdtAccount.cdt_rate ?? ''}" />
        </div>

        <div class="quick-actions" style="margin-bottom:0;margin-top:12px;">
          <button class="btn btn--soft" data-cdt-close>Cancelar</button>
          <button class="btn btn--primary" id="cdt-save">${icon('check', { size: 17 })} Registrar aporte</button>
        </div>
      </div>
    </div>
  `;

  overlayRoot.querySelectorAll('[data-cdt-close]').forEach((el) => el.addEventListener('click', close));
  overlayRoot.querySelector('[data-cdt-stop]')?.addEventListener('click', (e) => e.stopPropagation());

  const amtInp = overlayRoot.querySelector('#cdt-amt');
  amtInp?.addEventListener('input', () => {
    const v = parseMoneyInput(amtInp.value);
    amtInp.value = v > 0 ? formatNumberDots(v) : '';
  });

  const dateInp = overlayRoot.querySelector('#cdt-date');
  const matInp = overlayRoot.querySelector('#cdt-mat');
  dateInp?.addEventListener('change', () => {
    if (matInp && dateInp.value) matInp.value = addDaysISO(dateInp.value, 30);
  });

  overlayRoot.querySelector('#cdt-save')?.addEventListener('click', async () => {
    const amt = parseMoneyInput(amtInp?.value);
    if (amt <= 0) {
      showToast('Ingresa un valor mayor a COP$0');
      amtInp?.focus();
      return;
    }
    const fromId = overlayRoot.querySelector('#cdt-from')?.value;
    const dateVal = dateInp?.value || today;
    const matVal = matInp?.value || addDaysISO(dateVal, 30);
    const rateVal = overlayRoot.querySelector('#cdt-rate')?.value;

    await recordCdtContribution({
      fromAccountId: fromId,
      cdtAccountId: cdtAccount.id,
      amount: amt,
      date: dateVal,
      newRate: rateVal,
      newMaturityDate: matVal,
      note: `Aporte a ${cdtAccount.name}`,
    });
    close();
    showToast(`Aporte registrado · Vence ${formatFullDateISO(matVal)}`);
    await onSaved?.();
  });
}

export function openCdtYieldModal(overlayRoot, { cdtAccount, onSaved, setCloseOverlay }) {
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
    <div class="sheet-backdrop" data-yld-close>
      <div class="sheet" data-yld-stop>
        <div class="sheet-header">
          <h2 class="sheet-title">Rendimientos · ${cdtAccount.name}</h2>
          <button class="icon-btn" data-yld-close aria-label="Cerrar">${icon('x', { size: 18 })}</button>
        </div>

        <div class="field">
          <label>Rendimientos recibidos (COP$)</label>
          <input id="yld-amt" class="input" type="text" inputmode="numeric" placeholder="Ej: 18.500" />
        </div>

        <div class="field">
          <label>Fecha</label>
          <input id="yld-date" class="input" type="date" value="${today}" />
        </div>

        <div class="quick-actions" style="margin-bottom:0;margin-top:12px;">
          <button class="btn btn--soft" data-yld-close>Cancelar</button>
          <button class="btn btn--income" id="yld-save">${icon('check', { size: 17 })} Guardar rendimientos</button>
        </div>
      </div>
    </div>
  `;

  overlayRoot.querySelectorAll('[data-yld-close]').forEach((el) => el.addEventListener('click', close));
  overlayRoot.querySelector('[data-yld-stop]')?.addEventListener('click', (e) => e.stopPropagation());

  const amtInp = overlayRoot.querySelector('#yld-amt');
  amtInp?.addEventListener('input', () => {
    const v = parseMoneyInput(amtInp.value);
    amtInp.value = v > 0 ? formatNumberDots(v) : '';
  });

  overlayRoot.querySelector('#yld-save')?.addEventListener('click', async () => {
    const amt = parseMoneyInput(amtInp?.value);
    if (amt <= 0) {
      showToast('Ingresa un valor mayor a COP$0');
      amtInp?.focus();
      return;
    }
    const dateVal = overlayRoot.querySelector('#yld-date')?.value || today;
    await recordCdtYield({
      cdtAccountId: cdtAccount.id,
      amount: amt,
      date: dateVal,
      note: `Rendimientos ${cdtAccount.name}`,
    });
    close();
    showToast('Rendimientos sumados al CDT');
    await onSaved?.();
  });
}

function openTransferModal(overlayRoot, { accounts, onSaved, setCloseOverlay }) {
  const fromAccounts = accounts.filter((a) => a.type !== 'credit_card');
  if (fromAccounts.length === 0 || accounts.length < 2) {
    showToast('Necesitas al menos dos cuentas para transferir');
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
  // Por defecto: transferir DESDE Bancolombia
  const bancolombiaAcc = fromAccounts.find((a) => /bancolombia/i.test(a.name));
  const defaultFrom = (bancolombiaAcc || fromAccounts[0]).id;
  const defaultTo = (accounts.find((a) => a.id !== defaultFrom) || accounts[0]).id;

  overlayRoot.innerHTML = `
    <div class="sheet-backdrop" data-tr-close>
      <div class="sheet" data-tr-stop>
        <div class="sheet-header">
          <h2 class="sheet-title">Transferir entre cuentas</h2>
          <button class="icon-btn" data-tr-close aria-label="Cerrar">${icon('x', { size: 18 })}</button>
        </div>

        <div class="field">
          <label>Desde (cuenta origen)</label>
          <select id="tr-from" class="input">
            ${fromAccounts.map((a) => `<option value="${a.id}" ${a.id === defaultFrom ? 'selected' : ''}>${a.name} (${formatCOP(a.balance)})</option>`).join('')}
          </select>
        </div>

        <div class="field">
          <label>Hacia (cuenta destino)</label>
          <select id="tr-to" class="input">
            ${accounts.map((a) => `<option value="${a.id}" ${a.id === defaultTo ? 'selected' : ''}>${a.name} (${formatCOP(a.balance)})</option>`).join('')}
          </select>
        </div>

        <div class="field">
          <label>Valor (COP$)</label>
          <input id="tr-amt" class="input" type="text" inputmode="numeric" placeholder="0" />
        </div>

        <div class="field">
          <label>Fecha</label>
          <input id="tr-date" class="input" type="date" value="${today}" />
        </div>

        <div class="field">
          <label>Nota (opcional)</label>
          <input id="tr-note" class="input" type="text" placeholder="Ej: Pago tarjeta, aporte CDT..." />
        </div>

        <div class="quick-actions" style="margin-bottom:0;margin-top:12px;">
          <button class="btn btn--soft" data-tr-close>Cancelar</button>
          <button class="btn btn--primary" id="tr-save">${icon('check', { size: 17 })} Transferir</button>
        </div>
      </div>
    </div>
  `;

  overlayRoot.querySelectorAll('[data-tr-close]').forEach((el) => el.addEventListener('click', close));
  overlayRoot.querySelector('[data-tr-stop]')?.addEventListener('click', (e) => e.stopPropagation());

  const amtInp = overlayRoot.querySelector('#tr-amt');
  amtInp?.addEventListener('input', () => {
    const v = parseMoneyInput(amtInp.value);
    amtInp.value = v > 0 ? formatNumberDots(v) : '';
  });

  overlayRoot.querySelector('#tr-save')?.addEventListener('click', async () => {
    const fromId = overlayRoot.querySelector('#tr-from')?.value;
    const toId = overlayRoot.querySelector('#tr-to')?.value;
    const amt = parseMoneyInput(amtInp?.value);
    const dateVal = overlayRoot.querySelector('#tr-date')?.value || today;
    const noteVal = (overlayRoot.querySelector('#tr-note')?.value || '').trim();

    if (fromId === toId) {
      showToast('Elige cuentas diferentes para origen y destino');
      return;
    }
    if (amt <= 0) {
      showToast('Ingresa un valor mayor a COP$0');
      return;
    }

    const toAcc = accounts.find((a) => a.id === toId);
    if (toAcc?.type === 'cdt') {
      await recordCdtContribution({
        fromAccountId: fromId,
        cdtAccountId: toId,
        amount: amt,
        date: dateVal,
        note: noteVal || `Aporte a ${toAcc.name}`,
      });
    } else {
      await addTransaction({
        type: 'transfer',
        amount: amt,
        account_id: fromId,
        to_account_id: toId,
        date: dateVal,
        note: noteVal || (toAcc?.type === 'credit_card' ? `Pago ${toAcc.name}` : 'Transferencia'),
        is_business: 0,
      });
    }
    close();
    showToast('Transferencia registrada');
    await onSaved?.();
  });
}

function openAccountDetailModal(overlayRoot, { acc, accounts, onSaved, setCloseOverlay }) {
  overlayRoot.classList.add('is-open');
  overlayRoot.setAttribute('aria-hidden', 'false');
  const close = () => {
    overlayRoot.classList.remove('is-open');
    overlayRoot.setAttribute('aria-hidden', 'true');
    overlayRoot.innerHTML = '';
    setCloseOverlay?.(null);
  };
  setCloseOverlay?.(close);

  if (acc.type === 'cdt') {
    const mat = getCdtMaturityStatus(acc);
    let confirmDelete = false;

    const renderCdtDetail = () => {
      overlayRoot.innerHTML = `
        <div class="sheet-backdrop" data-acc-close>
          <div class="sheet" data-acc-stop>
            <div class="sheet-header">
              <h2 class="sheet-title">${acc.name}</h2>
              <button class="icon-btn" data-acc-close aria-label="Cerrar">${icon('x', { size: 18 })}</button>
            </div>

            <div class="kpi-pair">
              <div class="kpi-box">
                <div class="kpi-box__label">Saldo en CDT</div>
                <div class="kpi-box__value">${formatCOP(acc.balance)}</div>
              </div>
              <div class="kpi-box">
                <div class="kpi-box__label">Plazo / Tasa</div>
                <div class="kpi-box__value" style="font-size:0.9rem;">30 días · ${acc.cdt_rate ? `${acc.cdt_rate}%` : 'Sin tasa'}</div>
              </div>
            </div>

            <div class="card card--subtle" style="font-size:0.82rem;border-color:${mat.isAlert ? 'var(--danger-border)' : 'var(--border)'};color:${mat.isAlert ? 'var(--danger)' : 'var(--text-secondary)'};">
              <strong>Próximo vencimiento:</strong> ${mat.text}
            </div>

            <div class="quick-actions">
              <button class="btn btn--primary" id="acc-cdt-contrib">${icon('plus', { size: 16 })} Aporte al CDT</button>
              <button class="btn btn--income" id="acc-cdt-yield">${icon('trending', { size: 16 })} Rendimientos</button>
            </div>

            <div class="section-header">
              <h3 class="section-title">Editar datos del CDT</h3>
              <span class="section-meta">30 días</span>
            </div>

            <div class="field">
              <label>Nombre del CDT</label>
              <input id="edit-cdt-name" class="input" type="text" value="${acc.name.replace(/"/g, '&quot;')}" />
            </div>

            <div class="field-grid">
              <div class="field">
                <label>Tasa % E.A.</label>
                <input id="edit-cdt-rate" class="input" type="number" inputmode="decimal" step="0.01" value="${acc.cdt_rate ?? ''}" />
              </div>
              <div class="field">
                <label>Fecha vencimiento</label>
                <input id="edit-cdt-mat" class="input" type="date" value="${acc.cdt_maturity_date || ''}" />
              </div>
            </div>

            <div class="field">
              <label>Ajuste manual de saldo (COP$)</label>
              <input id="edit-cdt-bal" class="input" type="text" inputmode="numeric" value="${acc.balance ? formatNumberDots(acc.balance) : ''}" />
            </div>

            <button class="btn btn--primary btn--block" id="acc-cdt-save" style="margin-bottom:10px;">
              ${icon('check', { size: 17 })} Guardar cambios
            </button>

            ${
              !confirmDelete
                ? `<button class="btn btn--danger-outline btn--block" id="acc-cdt-del-ask">
                    ${icon('trash', { size: 16 })} Eliminar CDT
                  </button>`
                : `<div class="card card--subtle" style="border-color:var(--danger-border);margin-bottom:0;">
                    <div style="font-size:0.82rem;color:var(--danger);font-weight:700;margin-bottom:8px;">
                      ¿Seguro que deseas eliminar "${acc.name}"?
                    </div>
                    <div class="quick-actions" style="margin-bottom:0;">
                      <button class="btn btn--soft" id="acc-cdt-del-cancel">Cancelar</button>
                      <button class="btn btn--danger" id="acc-cdt-del-confirm">Sí, eliminar</button>
                    </div>
                  </div>`
            }
          </div>
        </div>
      `;

      overlayRoot.querySelectorAll('[data-acc-close]').forEach((el) => el.addEventListener('click', close));
      overlayRoot.querySelector('[data-acc-stop]')?.addEventListener('click', (e) => e.stopPropagation());

      const balInp = overlayRoot.querySelector('#edit-cdt-bal');
      balInp?.addEventListener('input', () => {
        const v = parseMoneyInput(balInp.value);
        balInp.value = v > 0 ? formatNumberDots(v) : '';
      });

      overlayRoot.querySelector('#acc-cdt-contrib')?.addEventListener('click', () => {
        openCdtContributeModal(overlayRoot, { cdtAccount: acc, accounts, onSaved, setCloseOverlay });
      });

      overlayRoot.querySelector('#acc-cdt-yield')?.addEventListener('click', () => {
        openCdtYieldModal(overlayRoot, { cdtAccount: acc, onSaved, setCloseOverlay });
      });

      overlayRoot.querySelector('#acc-cdt-save')?.addEventListener('click', async () => {
        const nextName = (overlayRoot.querySelector('#edit-cdt-name')?.value || '').trim() || acc.name;
        const nextBal = parseMoneyInput(balInp?.value);
        const nextRate = overlayRoot.querySelector('#edit-cdt-rate')?.value;
        const nextMat = overlayRoot.querySelector('#edit-cdt-mat')?.value || null;
        await updateAccount(acc.id, {
          name: nextName,
          balance: nextBal,
          cdt_opened: nextBal > 0 || Boolean(nextMat) ? 1 : 0,
          cdt_rate: nextRate !== '' ? Number(nextRate) : null,
          cdt_maturity_date: nextMat,
        });
        close();
        showToast('CDT actualizado');
        await onSaved?.();
      });

      overlayRoot.querySelector('#acc-cdt-del-ask')?.addEventListener('click', () => {
        confirmDelete = true;
        renderCdtDetail();
      });

      overlayRoot.querySelector('#acc-cdt-del-cancel')?.addEventListener('click', () => {
        confirmDelete = false;
        renderCdtDetail();
      });

      overlayRoot.querySelector('#acc-cdt-del-confirm')?.addEventListener('click', async () => {
        await deleteAccount(acc.id);
        close();
        showToast('CDT eliminado');
        await onSaved?.();
      });
    };

    renderCdtDetail();
    return;
  }

  const isTc = acc.type === 'credit_card';
  const currentLimit = Number(acc.credit_limit) || 0;
  const currentDebt = Math.max(0, -(Number(acc.balance) || 0));
  const currentAvail = Math.max(0, currentLimit - currentDebt);

  overlayRoot.innerHTML = `
    <div class="sheet-backdrop" data-acc-close>
      <div class="sheet" data-acc-stop>
        <div class="sheet-header">
          <h2 class="sheet-title">Editar ${acc.name}</h2>
          <button class="icon-btn" data-acc-close aria-label="Cerrar">${icon('x', { size: 18 })}</button>
        </div>

        <div class="field">
          <label>Nombre</label>
          <input id="edit-acc-name" class="input" type="text" value="${acc.name.replace(/"/g, '&quot;')}" />
        </div>

        ${
          isTc
            ? `
          <div class="field-grid">
            <div class="field">
              <label>Cupo total (COP$)</label>
              <input id="edit-tc-limit" class="input" type="text" inputmode="numeric" value="${currentLimit ? formatNumberDots(currentLimit) : ''}" />
            </div>
            <div class="field">
              <label>Cupo disponible (COP$)</label>
              <input id="edit-tc-avail" class="input" type="text" inputmode="numeric" value="${currentAvail ? formatNumberDots(currentAvail) : ''}" />
            </div>
          </div>
          <div class="kpi-box" style="margin-bottom:10px;display:flex;justify-content:space-between;">
            <span class="kpi-box__label">Deuda (total − disponible)</span>
            <strong id="edit-tc-debt" style="color:var(--danger);">${formatCOP(currentDebt)}</strong>
          </div>
          <div class="field-grid">
            <div class="field">
              <label>Día de corte</label>
              <input id="edit-tc-cut" class="input" type="number" min="1" max="31" value="${acc.cut_day || 15}" />
            </div>
            <div class="field">
              <label>Día de pago</label>
              <input id="edit-tc-pay" class="input" type="number" min="1" max="31" value="${acc.pay_day || 30}" />
            </div>
          </div>
        `
            : `
          <div class="field">
            <label>Saldo actual (COP$)</label>
            <input id="edit-acc-bal" class="input" type="text" inputmode="numeric" value="${acc.balance ? formatNumberDots(acc.balance) : ''}" />
          </div>
        `
        }

        <div class="quick-actions" style="margin-bottom:0;margin-top:12px;">
          <button class="btn btn--soft" data-acc-close>Cancelar</button>
          <button class="btn btn--primary" id="edit-acc-save">${icon('check', { size: 17 })} Guardar</button>
        </div>
      </div>
    </div>
  `;

  overlayRoot.querySelectorAll('[data-acc-close]').forEach((el) => el.addEventListener('click', close));
  overlayRoot.querySelector('[data-acc-stop]')?.addEventListener('click', (e) => e.stopPropagation());

  if (isTc) {
    const limInp = overlayRoot.querySelector('#edit-tc-limit');
    const avInp = overlayRoot.querySelector('#edit-tc-avail');
    const debtOut = overlayRoot.querySelector('#edit-tc-debt');
    const syncTc = () => {
      const l = parseMoneyInput(limInp?.value);
      const a = parseMoneyInput(avInp?.value);
      if (limInp) limInp.value = l > 0 ? formatNumberDots(l) : '';
      if (avInp) avInp.value = a > 0 ? formatNumberDots(a) : '';
      if (debtOut) debtOut.textContent = formatCOP(Math.max(0, l - a));
    };
    limInp?.addEventListener('input', syncTc);
    avInp?.addEventListener('input', syncTc);
  } else {
    const bInp = overlayRoot.querySelector('#edit-acc-bal');
    bInp?.addEventListener('input', () => {
      const v = parseMoneyInput(bInp.value);
      bInp.value = v > 0 ? formatNumberDots(v) : '';
    });
  }

  overlayRoot.querySelector('#edit-acc-save')?.addEventListener('click', async () => {
    const name = (overlayRoot.querySelector('#edit-acc-name')?.value || '').trim();
    if (!name) {
      showToast('Escribe un nombre de cuenta');
      return;
    }
    if (isTc) {
      const limit = parseMoneyInput(overlayRoot.querySelector('#edit-tc-limit')?.value);
      const avail = parseMoneyInput(overlayRoot.querySelector('#edit-tc-avail')?.value);
      if (avail > limit) {
        showToast('El cupo disponible no puede ser mayor que el cupo total');
        return;
      }
      await updateAccount(acc.id, {
        name,
        credit_limit: limit,
        balance: -Math.max(0, limit - avail),
        cut_day: Math.min(31, Math.max(1, Number(overlayRoot.querySelector('#edit-tc-cut')?.value) || 15)),
        pay_day: Math.min(31, Math.max(1, Number(overlayRoot.querySelector('#edit-tc-pay')?.value) || 30)),
      });
    } else {
      const bal = parseMoneyInput(overlayRoot.querySelector('#edit-acc-bal')?.value);
      await updateAccount(acc.id, { name, balance: bal });
    }
    close();
    showToast('Cuenta actualizada');
    await onSaved?.();
  });
}

function openAddAccountModal(overlayRoot, { onSaved, setCloseOverlay }) {
  overlayRoot.classList.add('is-open');
  overlayRoot.setAttribute('aria-hidden', 'false');
  const close = () => {
    overlayRoot.classList.remove('is-open');
    overlayRoot.setAttribute('aria-hidden', 'true');
    overlayRoot.innerHTML = '';
    setCloseOverlay?.(null);
  };
  setCloseOverlay?.(close);

  let selectedType = 'bank';
  let draftName = '';
  const defaultCdtMat = addDaysISO(getTodayISO(), 30);

  const renderForm = () => {
    const isCard = selectedType === 'credit_card';
    const isCdt = selectedType === 'cdt';

    const namePlaceholder = isCdt
      ? 'Ej: CDT Negocio, CDT Estudio...'
      : isCard
        ? 'Ej: Tarjeta Nu, Bancolombia...'
        : 'Ej: Daviplata, Nu, Lulo...';

    overlayRoot.innerHTML = `
      <div class="sheet-backdrop" data-addacc-close>
        <div class="sheet" data-addacc-stop>
          <div class="sheet-header">
            <h2 class="sheet-title">Nueva cuenta</h2>
            <button class="icon-btn" data-addacc-close aria-label="Cerrar">${icon('x', { size: 18 })}</button>
          </div>

          <div class="field">
            <label>Tipo</label>
            <select id="new-acc-type" class="input">
              <option value="bank" ${selectedType === 'bank' ? 'selected' : ''}>Cuenta bancaria</option>
              <option value="wallet" ${selectedType === 'wallet' ? 'selected' : ''}>Billetera digital</option>
              <option value="credit_card" ${selectedType === 'credit_card' ? 'selected' : ''}>Tarjeta</option>
              <option value="cdt" ${selectedType === 'cdt' ? 'selected' : ''}>CDT</option>
            </select>
          </div>

          <div class="field">
            <label>Nombre</label>
            <input id="new-acc-name" class="input" type="text" placeholder="${namePlaceholder}" value="${draftName.replace(/"/g, '&quot;')}" />
          </div>

          ${
            isCard
              ? `
            <div class="field-grid">
              <div class="field">
                <label>Cupo total (COP$)</label>
                <input id="new-tc-limit" class="input" type="text" inputmode="numeric" placeholder="0" />
              </div>
              <div class="field">
                <label>Cupo disponible (COP$)</label>
                <input id="new-tc-avail" class="input" type="text" inputmode="numeric" placeholder="0" />
              </div>
            </div>
            <div class="kpi-box" style="margin-bottom:10px;display:flex;justify-content:space-between;">
              <span class="kpi-box__label">Deuda (total − disponible)</span>
              <strong id="new-tc-debt" style="color:var(--danger);">COP$0</strong>
            </div>
            <div class="field-grid">
              <div class="field">
                <label>Día de corte</label>
                <input id="new-tc-cut" class="input" type="number" min="1" max="31" value="15" />
              </div>
              <div class="field">
                <label>Día de pago</label>
                <input id="new-tc-pay" class="input" type="number" min="1" max="31" value="30" />
              </div>
            </div>
          `
              : isCdt
                ? `
            <div class="field">
              <label>Monto en el CDT (COP$)</label>
              <input id="new-acc-bal" class="input" type="text" inputmode="numeric" placeholder="Ej: 500.000" />
            </div>
            <div class="field-grid">
              <div class="field">
                <label>Tasa % E.A. (opcional)</label>
                <input id="new-cdt-rate" class="input" type="number" inputmode="decimal" step="0.01" placeholder="Ej: 9.5" />
              </div>
              <div class="field">
                <label>Vencimiento (30 días)</label>
                <input id="new-cdt-mat" class="input" type="date" value="${defaultCdtMat}" />
              </div>
            </div>
          `
                : `
            <div class="field">
              <label>Saldo inicial (COP$)</label>
              <input id="new-acc-bal" class="input" type="text" inputmode="numeric" placeholder="0" />
            </div>
          `
          }

          <div class="quick-actions" style="margin-bottom:0;margin-top:12px;">
            <button class="btn btn--soft" data-addacc-close>Cancelar</button>
            <button class="btn btn--primary" id="new-acc-save">${icon('check', { size: 17 })} Agregar</button>
          </div>
        </div>
      </div>
    `;

    overlayRoot.querySelectorAll('[data-addacc-close]').forEach((el) => el.addEventListener('click', close));
    overlayRoot.querySelector('[data-addacc-stop]')?.addEventListener('click', (e) => e.stopPropagation());

    overlayRoot.querySelector('#new-acc-type')?.addEventListener('change', (e) => {
      draftName = overlayRoot.querySelector('#new-acc-name')?.value || '';
      selectedType = e.target.value;
      renderForm();
    });

    if (isCard) {
      const limInp = overlayRoot.querySelector('#new-tc-limit');
      const avInp = overlayRoot.querySelector('#new-tc-avail');
      const debtOut = overlayRoot.querySelector('#new-tc-debt');
      const syncTc = () => {
        const l = parseMoneyInput(limInp?.value);
        const a = parseMoneyInput(avInp?.value);
        if (limInp) limInp.value = l > 0 ? formatNumberDots(l) : '';
        if (avInp) avInp.value = a > 0 ? formatNumberDots(a) : '';
        if (debtOut) debtOut.textContent = formatCOP(Math.max(0, l - a));
      };
      limInp?.addEventListener('input', syncTc);
      avInp?.addEventListener('input', syncTc);
    } else {
      const balInp = overlayRoot.querySelector('#new-acc-bal');
      balInp?.addEventListener('input', () => {
        const v = parseMoneyInput(balInp.value);
        balInp.value = v > 0 ? formatNumberDots(v) : '';
      });
    }

    overlayRoot.querySelector('#new-acc-save')?.addEventListener('click', async () => {
      const name = (overlayRoot.querySelector('#new-acc-name')?.value || '').trim();
      if (!name) {
        showToast('Escribe un nombre para la cuenta');
        return;
      }

      if (isCard) {
        const limit = parseMoneyInput(overlayRoot.querySelector('#new-tc-limit')?.value);
        const avail = parseMoneyInput(overlayRoot.querySelector('#new-tc-avail')?.value);
        if (avail > limit) {
          showToast('El cupo disponible no puede ser mayor que el cupo total');
          return;
        }
        await createAccount({
          name,
          type: 'credit_card',
          balance: -Math.max(0, limit - avail),
          credit_limit: limit,
          cut_day: Math.min(31, Math.max(1, Number(overlayRoot.querySelector('#new-tc-cut')?.value) || 15)),
          pay_day: Math.min(31, Math.max(1, Number(overlayRoot.querySelector('#new-tc-pay')?.value) || 30)),
          tag: 'Tarjeta',
          color: '#1B4FD8',
          gradient: 'linear-gradient(135deg, #0A2563 0%, #1B4FD8 75%, #E11D48 150%)',
        });
      } else if (isCdt) {
        const balance = parseMoneyInput(overlayRoot.querySelector('#new-acc-bal')?.value);
        const rateVal = overlayRoot.querySelector('#new-cdt-rate')?.value;
        const matVal = overlayRoot.querySelector('#new-cdt-mat')?.value || defaultCdtMat;
        await createAccount({
          name,
          type: 'cdt',
          balance,
          tag: 'CDT 30d',
          color: '#0D8088',
          gradient: 'linear-gradient(135deg, #094D5C 0%, #1496A6 100%)',
          cdt_opened: 1,
          cdt_term_months: 1,
          cdt_rate: rateVal !== '' ? Number(rateVal) : null,
          cdt_maturity_date: matVal,
        });
      } else {
        const balance = parseMoneyInput(overlayRoot.querySelector('#new-acc-bal')?.value);
        const tagMap = { bank: 'Banco', wallet: 'Billetera' };
        await createAccount({
          name,
          type: selectedType,
          balance,
          tag: tagMap[selectedType] || 'Cuenta',
          gradient: 'linear-gradient(135deg, #1E3A8A 0%, #2563EB 100%)',
        });
      }

      close();
      showToast(isCdt ? 'CDT agregado' : isCard ? 'Tarjeta agregada' : 'Cuenta agregada');
      await onSaved?.();
    });
  };

  renderForm();
}

export async function renderPatrimonioView(container, { openSettings, overlayRoot, setCloseOverlay, resyncNotifications }) {
  const accounts = await getAccounts();
  const reload = async () => {
    await resyncNotifications?.();
    await renderPatrimonioView(container, { openSettings, overlayRoot, setCloseOverlay, resyncNotifications });
  };

  const totalNet = accounts.reduce((sum, a) => sum + (Number(a.balance) || 0), 0);
  const cdtTotal = accounts
    .filter((a) => a.type === 'cdt')
    .reduce((sum, a) => sum + Math.max(0, Number(a.balance) || 0), 0);
  const availableWithoutCdt = totalNet - cdtTotal;

  const cardsHtml = accounts
    .map((acc) => {
      const customLogo = getCustomLogoUrl(acc.name);
      const logoBadge = customLogo
        ? `<img src="${customLogo}" alt="${acc.name}" style="width:24px;height:24px;border-radius:6px;object-fit:contain;background:#fff;padding:2px;" />`
        : `<span class="bank-card__tag">${acc.tag || acc.type}</span>`;

      const bg = acc.gradient || 'linear-gradient(135deg, #1E293B 0%, #334155 100%)';
      const cdtAlert = acc.type === 'cdt' && getCdtMaturityStatus(acc).isAlert;

      return `
        <button class="bank-card" style="background:${bg};text-align:left;${cdtAlert ? 'box-shadow:0 0 0 2.5px var(--danger);' : ''}" data-account="${acc.id}">
          <div class="bank-card__top">
            <div class="bank-card__name">${acc.name}</div>
            ${logoBadge}
          </div>
          <div>
            <div class="bank-card__balance">${formatCOP(acc.balance)}</div>
            <div class="bank-card__meta">${getAccountMeta(acc)}</div>
          </div>
        </button>
      `;
    })
    .join('');

  container.innerHTML = `
    <section class="screen">
      <div class="top-bar">
        <div class="top-bar__brand">
          <h1 class="top-bar__title">Cuentas</h1>
          <span class="top-bar__subtitle">Solo cuentas reales · Tarjeta resta</span>
        </div>
        <button class="avatar-btn" data-action="open-settings" aria-label="Abrir Ajustes">
          <img src="./assets/wolf-avatar.png" alt="Logo JFinanzas" />
          <span class="avatar-btn__gear">${icon('settings', { size: 11, strokeWidth: 2.5 })}</span>
        </button>
      </div>

      <div class="hero-total hero-total--with-action">
        <div>
          <div class="hero-total__label">Patrimonio total neto</div>
          <div class="hero-total__amount">${formatCOP(totalNet)}</div>
        </div>
        <button type="button" class="hero-transfer-btn" data-action="open-transfer">
          ${icon('movements', { size: 16 })}
          <span>Transferir</span>
        </button>
      </div>

      <div class="kpi-pair">
        <div class="kpi-box">
          <div class="kpi-box__label">Disponible (sin CDT)</div>
          <div class="kpi-box__value" style="color:var(--cat-income);">${formatCOP(availableWithoutCdt)}</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-box__label">Inmovilizado en CDT</div>
          <div class="kpi-box__value" style="color:var(--accent-text);">${formatCOP(cdtTotal)}</div>
        </div>
      </div>

      <div class="accounts-grid">
        ${cardsHtml}
        <button class="bank-card bank-card--add" data-action="add-account">
          ${icon('plus', { size: 22 })}
          <span style="font-size:0.84rem;font-weight:700;">Agregar cuenta</span>
        </button>
      </div>
    </section>
  `;

  container.querySelector('[data-action="open-settings"]')?.addEventListener('click', openSettings);
  container.querySelector('[data-action="add-account"]')?.addEventListener('click', () => {
    openAddAccountModal(overlayRoot, { onSaved: reload, setCloseOverlay });
  });
  container.querySelector('[data-action="open-transfer"]')?.addEventListener('click', () => {
    openTransferModal(overlayRoot, { accounts, onSaved: reload, setCloseOverlay });
  });
  container.querySelectorAll('[data-account]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const acc = accounts.find((a) => a.id === btn.dataset.account);
      if (acc) openAccountDetailModal(overlayRoot, { acc, accounts, onSaved: reload, setCloseOverlay });
    });
  });
}
