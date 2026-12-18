import { icon } from '../utils/icons.js';
import {
  formatCOP,
  formatNumberDots,
  parseMoneyInput,
  formatFullDateISO,
  getTodayISO,
} from '../utils/format.js';
import {
  MOTO_MAINTENANCE_TYPES,
  getMotoTypeMeta,
  sortMotoLogsDesc,
} from '../utils/moto.js';
import {
  getAccounts,
  getMotoLogs,
  saveMotoLog,
  deleteMotoLog,
} from '../db/database.js';
import { showToast } from '../components/toast.js';

export function openMotoOverlay(overlayRoot, { onClose, onChanged }) {
  let activeSub = 'bitacora'; // 'bitacora' | 'historial'
  let activeModal = null; // null | { type: 'log', draft }

  const close = () => {
    overlayRoot.classList.remove('is-open');
    overlayRoot.setAttribute('aria-hidden', 'true');
    overlayRoot.innerHTML = '';
    onClose?.();
  };

  const render = async () => {
    overlayRoot.classList.add('is-open');
    overlayRoot.setAttribute('aria-hidden', 'false');

    const [logs, accounts] = await Promise.all([getMotoLogs(), getAccounts()]);
    const sortedLogs = sortMotoLogsDesc(logs);
    const expenseAccounts = accounts.filter((a) => a.type !== 'cdt');

    const renderBitacoraTab = () => {
      const notesHtml =
        sortedLogs.length > 0
          ? sortedLogs
              .map((log) => {
                const meta = getMotoTypeMeta(log.type);
                const dateLabel = log.date_unknown || !log.date ? 'Fecha por confirmar' : formatFullDateISO(log.date);
                const hasUnconfirmed = log.date_unknown || !log.date;

                return `
                  <article class="card" style="cursor:pointer;margin-bottom:10px;" data-moto-edit-log="${log.id}">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">
                      <span style="display:inline-flex;align-items:center;gap:8px;font-weight:800;font-size:0.95rem;">
                        <span class="cat-chip" style="background:${meta.color};">${icon(meta.icon, { size: 14 })}</span>
                        ${meta.label}
                      </span>
                      ${log.cost > 0 ? `<strong style="font-variant-numeric:tabular-nums;">${formatCOP(log.cost)}</strong>` : ''}
                    </div>
                    <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:6px;">
                      <span class="day-group__badge ${hasUnconfirmed ? 'day-group__badge--danger' : ''}">${dateLabel}</span>
                      ${log.register_expense ? `<span class="day-group__badge day-group__badge--accent">En Transporte</span>` : ''}
                    </div>
                    ${log.notes ? `<div style="font-size:0.84rem;color:var(--text-primary);white-space:pre-line;margin-bottom:4px;">${log.notes}</div>` : ''}
                    ${log.workshop ? `<div style="font-size:0.76rem;color:var(--text-muted);">Taller: ${log.workshop}</div>` : ''}
                  </article>
                `;
              })
              .join('')
          : `<div class="card card--subtle" style="text-align:center;font-size:0.84rem;color:var(--text-secondary);">Tu bitácora está vacía. Registra los cambios que le haces a cada pieza y cuándo.</div>`;

      return `
        <button class="btn btn--primary btn--block" style="margin-bottom:14px;" data-moto-add-log>
          ${icon('plus', { size: 18 })} Registrar cambio o mantenimiento
        </button>
        ${notesHtml}
      `;
    };

    const renderHistorialTab = () => {
      const itemsHtml = MOTO_MAINTENANCE_TYPES.map((t) => {
        const typeLogs = sortedLogs.filter((l) => l.type === t.id);
        const lastLog = typeLogs[0] || null;
        const lastDateText = !lastLog
          ? 'Sin registros aún'
          : lastLog.date_unknown || !lastLog.date
            ? 'Fecha por confirmar'
            : formatFullDateISO(lastLog.date);

        return `
          <div class="tx-item" ${lastLog ? `data-moto-edit-log="${lastLog.id}" style="cursor:pointer;"` : ''}>
            <div class="tx-icon" style="background:${t.color};">${icon(t.icon, { size: 18 })}</div>
            <div class="tx-body">
              <div class="tx-title">${t.label}</div>
              <div class="tx-sub">Último cambio: ${lastDateText}</div>
              ${lastLog?.notes ? `<div class="tx-sub" style="color:var(--text-primary);margin-top:2px;">${lastLog.notes}</div>` : ''}
            </div>
            <div class="tx-right">
              <span class="day-group__badge">${typeLogs.length} ${typeLogs.length === 1 ? 'vez' : 'veces'}</span>
            </div>
          </div>
        `;
      }).join('');

      return `<div class="tx-list">${itemsHtml}</div>`;
    };

    const renderSubModal = () => {
      if (!activeModal || activeModal.type !== 'log') return '';
      const d = activeModal.draft;
      const showExpenseBlock = Number(d.cost || 0) > 0;

      return `
        <div class="sheet-backdrop" data-mm-close>
          <div class="sheet" data-mm-stop>
            <div class="sheet-header">
              <h3 class="sheet-title">${d.id ? 'Editar cambio' : 'Registrar cambio'}</h3>
              <button class="icon-btn" data-mm-close>${icon('x', { size: 18 })}</button>
            </div>

            <div class="field">
              <label>Pieza / tipo de cambio</label>
              <select id="ml-type" class="input">
                ${MOTO_MAINTENANCE_TYPES.map((t) => `<option value="${t.id}" ${t.id === d.type ? 'selected' : ''}>${t.label}</option>`).join('')}
              </select>
            </div>

            <div class="field">
              <label>Fecha del cambio</label>
              <input id="ml-date" class="input" type="date" value="${d.date || ''}" ${d.date_unknown ? 'disabled style="opacity:0.45;"' : ''} />
              <label style="display:flex;align-items:center;gap:8px;margin-top:6px;font-size:0.78rem;">
                <input id="ml-date-unk" type="checkbox" ${d.date_unknown ? 'checked' : ''} />
                Fecha desconocida (marcar "por confirmar")
              </label>
            </div>

            <div class="field">
              <label>Repuestos / notas (marca, referencia, detalles)</label>
              <textarea id="ml-notes" class="input" rows="3" placeholder="Ej: Aceite Motul 5100 10W-40 + filtro original..." style="min-height:76px;resize:vertical;">${d.notes || ''}</textarea>
            </div>

            <div class="field-grid">
              <div class="field">
                <label>Taller (opcional)</label>
                <input id="ml-workshop" class="input" type="text" placeholder="Nombre del taller" value="${(d.workshop || '').replace(/"/g, '&quot;')}" />
              </div>
              <div class="field">
                <label>Costo (opcional, COP$)</label>
                <input id="ml-cost" class="input" type="text" inputmode="numeric" placeholder="0" value="${d.cost ? formatNumberDots(d.cost) : ''}" />
              </div>
            </div>

            <div id="ml-exp-wrap" class="card card--subtle" style="display:${showExpenseBlock ? 'block' : 'none'};margin-top:6px;">
              <label style="display:flex;align-items:center;gap:10px;font-size:0.84rem;font-weight:800;margin-bottom:${d.register_expense ? '10px' : '0'};">
                <input id="ml-reg-exp" type="checkbox" ${d.register_expense ? 'checked' : ''} style="width:20px;height:20px;" />
                Registrar como gasto de Transporte (sin duplicar)
              </label>
              <div id="ml-exp-fields" style="display:${d.register_expense ? 'block' : 'none'};">
                <div class="field">
                  <label>Cuenta</label>
                  <select id="ml-exp-acc" class="input">
                    ${expenseAccounts.map((a) => `<option value="${a.id}" ${a.id === d.account_id ? 'selected' : ''}>${a.name} (${formatCOP(a.balance)})</option>`).join('')}
                  </select>
                </div>
                <div class="field" style="margin-bottom:0;">
                  <label>Fecha del gasto</label>
                  <input id="ml-exp-date" class="input" type="date" value="${d.expense_date || (!d.date_unknown && d.date ? d.date : getTodayISO())}" />
                </div>
              </div>
            </div>

            <div class="quick-actions" style="margin-bottom:0;margin-top:12px;">
              ${
                d.id
                  ? `<button class="btn btn--danger-outline" id="ml-del">${icon('trash', { size: 16 })} Borrar</button>`
                  : `<button class="btn btn--soft" data-mm-close>Cancelar</button>`
              }
              <button class="btn btn--primary" id="ml-save">${icon('check', { size: 17 })} Guardar</button>
            </div>
          </div>
        </div>
      `;
    };

    const bodyHtml = activeSub === 'historial' ? renderHistorialTab() : renderBitacoraTab();

    overlayRoot.innerHTML = `
      <div class="sheet-backdrop sheet-backdrop--full">
        <div class="sheet sheet--full">
          <div class="sheet-header">
            <div style="display:flex;align-items:center;gap:10px;">
              <span class="cat-chip" style="width:38px;height:38px;border-radius:12px;background:#2B60C9;">${icon('bike', { size: 21 })}</span>
              <div>
                <h2 class="sheet-title">Mi moto</h2>
                <div style="font-size:0.74rem;color:var(--text-muted);">Registro de cambios por pieza y fecha</div>
              </div>
            </div>
            <button class="icon-btn" data-moto-close aria-label="Cerrar Mi moto">${icon('x', { size: 20 })}</button>
          </div>

          <div class="segmented segmented--two" role="tablist">
            <button class="segmented__btn ${activeSub === 'bitacora' ? 'is-active' : ''}" data-moto-tab="bitacora">Bitácora (${logs.length})</button>
            <button class="segmented__btn ${activeSub === 'historial' ? 'is-active' : ''}" data-moto-tab="historial">Por pieza</button>
          </div>

          ${bodyHtml}
        </div>
      </div>
      ${renderSubModal()}
    `;

    overlayRoot.querySelector('[data-moto-close]')?.addEventListener('click', close);
    overlayRoot.querySelectorAll('[data-moto-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeSub = btn.dataset.motoTab;
        render();
      });
    });

    overlayRoot.querySelector('[data-moto-add-log]')?.addEventListener('click', () => {
      activeModal = {
        type: 'log',
        draft: {
          id: null,
          type: 'aceite',
          date: getTodayISO(),
          date_unknown: false,
          notes: '',
          workshop: '',
          cost: 0,
          register_expense: false,
          account_id: expenseAccounts[0]?.id || '',
          expense_date: getTodayISO(),
        },
      };
      render();
    });

    overlayRoot.querySelectorAll('[data-moto-edit-log]').forEach((card) => {
      card.addEventListener('click', () => {
        const found = logs.find((l) => l.id === card.dataset.motoEditLog);
        if (!found) return;
        activeModal = {
          type: 'log',
          draft: {
            ...found,
            date_unknown: Boolean(found.date_unknown),
            register_expense: Boolean(found.register_expense),
            account_id: found.account_id || expenseAccounts[0]?.id || '',
          },
        };
        render();
      });
    });

    if (activeModal?.type === 'log') {
      overlayRoot.querySelectorAll('[data-mm-close]').forEach((el) => {
        el.addEventListener('click', () => {
          activeModal = null;
          render();
        });
      });
      overlayRoot.querySelector('[data-mm-stop]')?.addEventListener('click', (e) => e.stopPropagation());

      const d = activeModal.draft;
      const dateInp = overlayRoot.querySelector('#ml-date');
      const dateUnk = overlayRoot.querySelector('#ml-date-unk');
      const costInp = overlayRoot.querySelector('#ml-cost');
      const expWrap = overlayRoot.querySelector('#ml-exp-wrap');
      const regExpChk = overlayRoot.querySelector('#ml-reg-exp');
      const expFields = overlayRoot.querySelector('#ml-exp-fields');

      dateUnk?.addEventListener('change', () => {
        d.date_unknown = dateUnk.checked;
        if (dateInp) {
          dateInp.disabled = d.date_unknown;
          dateInp.style.opacity = d.date_unknown ? '0.45' : '1';
        }
      });

      costInp?.addEventListener('input', () => {
        const v = parseMoneyInput(costInp.value);
        d.cost = v;
        costInp.value = v > 0 ? formatNumberDots(v) : '';
        if (expWrap) expWrap.style.display = v > 0 ? 'block' : 'none';
      });

      regExpChk?.addEventListener('change', () => {
        d.register_expense = regExpChk.checked;
        if (expFields) expFields.style.display = d.register_expense ? 'block' : 'none';
      });

      overlayRoot.querySelector('#ml-del')?.addEventListener('click', async () => {
        if (!d.id) return;
        await deleteMotoLog(d.id);
        activeModal = null;
        onChanged?.();
        showToast('Registro eliminado');
        render();
      });

      overlayRoot.querySelector('#ml-save')?.addEventListener('click', async () => {
        const typeVal = overlayRoot.querySelector('#ml-type')?.value || 'otro';
        const dateUnknown = Boolean(dateUnk?.checked);
        const dateVal = dateUnknown ? null : dateInp?.value || null;
        const notesVal = overlayRoot.querySelector('#ml-notes')?.value || '';
        const workshopVal = overlayRoot.querySelector('#ml-workshop')?.value || '';
        const costVal = parseMoneyInput(costInp?.value) || null;
        const regExp = Boolean(costVal && costVal > 0 && regExpChk?.checked);
        const accId = overlayRoot.querySelector('#ml-exp-acc')?.value || null;
        const expDate = overlayRoot.querySelector('#ml-exp-date')?.value || dateVal || getTodayISO();

        const meta = getMotoTypeMeta(typeVal);
        await saveMotoLog(
          {
            id: d.id,
            type: typeVal,
            date: dateVal,
            date_unknown: dateUnknown || !dateVal,
            km: null,
            km_unknown: true,
            notes: notesVal,
            workshop: workshopVal,
            cost: costVal,
            register_expense: regExp,
            account_id: regExp ? accId : null,
            expense_date: regExp ? expDate : null,
          },
          { typeLabel: meta.label }
        );

        activeModal = null;
        onChanged?.();
        showToast(regExp ? 'Cambio y gasto de Transporte guardados' : 'Cambio guardado');
        render();
      });
    }
  };

  render();
  return close;
}
