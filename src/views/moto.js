import { icon } from '../utils/icons.js';
import {
  formatCOP,
  formatNumberDots,
  parseMoneyInput,
  formatFullDateISO,
  diffDaysISO,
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
  getMotoDocs,
  saveMotoDoc,
} from '../db/database.js';
import { showToast } from '../components/toast.js';

export function openMotoOverlay(overlayRoot, { onClose, onChanged, resyncNotifications }) {
  let activeSub = 'bitacora'; // 'bitacora' | 'historial' | 'docs'
  let activeModal = null; // null | { type: 'log', draft } | { type: 'doc', docType }

  const close = () => {
    overlayRoot.classList.remove('is-open');
    overlayRoot.setAttribute('aria-hidden', 'true');
    overlayRoot.innerHTML = '';
    onClose?.();
  };

  const render = async () => {
    overlayRoot.classList.add('is-open');
    overlayRoot.setAttribute('aria-hidden', 'false');

    const [logs, docs, accounts] = await Promise.all([getMotoLogs(), getMotoDocs(), getAccounts()]);
    const sortedLogs = sortMotoLogsDesc(logs);
    const docMap = new Map(docs.map((d) => [d.doc_type, d]));
    const expenseAccounts = accounts.filter((a) => a.type !== 'cdt');

    const docsAlertCount = ['soat', 'tecnomecanica'].filter((dt) => {
      const due = docMap.get(dt)?.due_date;
      if (!due) return false;
      return diffDaysISO(due) <= 30;
    }).length;

    const renderDocCard = (docType, title) => {
      const doc = docMap.get(docType) || { doc_type: docType, due_date: null, notes: '' };
      const days = doc.due_date ? diffDaysISO(doc.due_date) : null;
      const isOverdue = days !== null && days <= 0;
      const isSoon = days !== null && days > 0 && days <= 30;
      const statusText =
        days === null
          ? 'Sin fecha configurada'
          : days < 0
            ? `Vencido hace ${Math.abs(days)} días (${formatFullDateISO(doc.due_date)})`
            : days === 0
              ? `Vence HOY (${formatFullDateISO(doc.due_date)})`
              : `Faltan ${days} días · Vence ${formatFullDateISO(doc.due_date)}`;

      return `
        <div class="tx-item ${isOverdue ? 'tx-item--alert' : ''}" style="${isSoon && !isOverdue ? 'border-color:var(--warning);background:var(--warning-bg);' : ''}">
          <div class="tx-icon" style="background:${isOverdue ? 'var(--danger)' : '#2B60C9'};">
            ${icon(docType === 'soat' ? 'shield-alert' : 'wrench', { size: 19 })}
          </div>
          <div class="tx-body">
            <div class="tx-title">${title}</div>
            <div class="tx-sub ${isOverdue ? 'tx-sub--danger' : ''}">${statusText}</div>
            ${doc.notes ? `<div class="tx-sub">${doc.notes}</div>` : ''}
          </div>
          <div class="tx-right">
            <button class="btn btn--soft btn--sm" data-moto-edit-doc="${docType}">${doc.due_date ? 'Editar' : 'Definir'}</button>
          </div>
        </div>
      `;
    };

    const renderDocsTab = () => `
      <div class="section-header" style="margin-top:0;">
        <h3 class="section-title">SOAT y Tecnomecánica</h3>
        <span class="section-meta">Avisos 30d y 7d antes</span>
      </div>
      <div class="tx-list">
        ${renderDocCard('soat', 'SOAT')}
        ${renderDocCard('tecnomecanica', 'Tecnomecánica')}
      </div>
    `;

    const renderBitacoraTab = () => {
      const notesHtml =
        sortedLogs.length > 0
          ? sortedLogs
              .map((log) => {
                const meta = getMotoTypeMeta(log.type);
                const dateLabel = log.date_unknown || !log.date ? 'Fecha por confirmar' : formatFullDateISO(log.date);
                const hasUnconfirmed = log.date_unknown || !log.date;
                const kmVal = !log.km_unknown && log.km !== null && log.km !== undefined && Number(log.km) > 0
                  ? `${Number(log.km).toLocaleString('es-CO')} km`
                  : null;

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
                      ${kmVal ? `<span class="day-group__badge">${kmVal}</span>` : ''}
                      ${log.register_expense ? `<span class="day-group__badge day-group__badge--accent">En Transporte</span>` : ''}
                    </div>
                    ${log.notes ? `<div style="font-size:0.84rem;color:var(--text-primary);white-space:pre-line;">${log.notes}</div>` : ''}
                  </article>
                `;
              })
              .join('')
          : `<div class="card card--subtle" style="text-align:center;font-size:0.84rem;color:var(--text-secondary);">Tu bitácora está vacía. Registra los cambios que le haces a cada pieza, cuándo y a qué kilometraje.</div>`;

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
        const lastKmText =
          lastLog && !lastLog.km_unknown && lastLog.km !== null && lastLog.km !== undefined && Number(lastLog.km) > 0
            ? ` · ${Number(lastLog.km).toLocaleString('es-CO')} km`
            : '';

        return `
          <div class="tx-item" ${lastLog ? `data-moto-edit-log="${lastLog.id}" style="cursor:pointer;"` : ''}>
            <div class="tx-icon" style="background:${t.color};">${icon(t.icon, { size: 18 })}</div>
            <div class="tx-body">
              <div class="tx-title">${t.label}</div>
              <div class="tx-sub">Último cambio: ${lastDateText}${lastKmText}</div>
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
      if (!activeModal) return '';

      if (activeModal.type === 'doc') {
        const docType = activeModal.docType;
        const doc = docMap.get(docType) || { due_date: '', notes: '' };
        const label = docType === 'soat' ? 'SOAT' : 'Tecnomecánica';
        return `
          <div class="sheet-backdrop" data-mm-close>
            <div class="sheet" data-mm-stop>
              <div class="sheet-header">
                <h3 class="sheet-title">${label}</h3>
                <button class="icon-btn" data-mm-close>${icon('x', { size: 18 })}</button>
              </div>
              <p style="font-size:0.8rem;color:var(--text-secondary);margin:0 0 12px;">
                Recibirás recordatorio local automático <strong>30 días antes</strong>, <strong>7 días antes</strong> y el día del vencimiento.
              </p>
              <div class="field">
                <label>Fecha de vencimiento</label>
                <input id="mm-doc-date" class="input" type="date" value="${doc.due_date || ''}" />
              </div>
              <div class="field">
                <label>Notas / aseguradora o CDA (opcional)</label>
                <input id="mm-doc-notes" class="input" type="text" placeholder="Ej: Sura, póliza #..." value="${(doc.notes || '').replace(/"/g, '&quot;')}" />
              </div>
              <div class="quick-actions" style="margin-bottom:0;margin-top:12px;">
                <button class="btn btn--soft" data-mm-close>Cancelar</button>
                <button class="btn btn--primary" id="mm-doc-save">${icon('check', { size: 17 })} Guardar</button>
              </div>
            </div>
          </div>
        `;
      }

      if (activeModal.type === 'log') {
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
                  <label>Kilometraje del cambio (opcional)</label>
                  <input id="ml-km" class="input" type="text" inputmode="numeric" placeholder="Ej: 24.500" value="${d.km ? formatNumberDots(d.km) : ''}" />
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
      }

      return '';
    };

    const bodyHtml =
      activeSub === 'historial'
        ? renderHistorialTab()
        : activeSub === 'docs'
          ? renderDocsTab()
          : renderBitacoraTab();

    overlayRoot.innerHTML = `
      <div class="sheet-backdrop sheet-backdrop--full">
        <div class="sheet sheet--full">
          <div class="sheet-header">
            <div style="display:flex;align-items:center;gap:10px;">
              <span class="cat-chip" style="width:38px;height:38px;border-radius:12px;background:#2B60C9;">${icon('bike', { size: 21 })}</span>
              <div>
                <h2 class="sheet-title">Mi moto</h2>
                <div style="font-size:0.74rem;color:var(--text-muted);">Cambios por pieza, SOAT y tecnomecánica</div>
              </div>
            </div>
            <button class="icon-btn" data-moto-close aria-label="Cerrar Mi moto">${icon('x', { size: 20 })}</button>
          </div>

          <div class="segmented" role="tablist">
            <button class="segmented__btn ${activeSub === 'bitacora' ? 'is-active' : ''}" data-moto-tab="bitacora">Bitácora (${logs.length})</button>
            <button class="segmented__btn ${activeSub === 'historial' ? 'is-active' : ''}" data-moto-tab="historial">Por pieza</button>
            <button class="segmented__btn ${activeSub === 'docs' ? 'is-active' : ''}" data-moto-tab="docs">
              SOAT y Tecno
              ${docsAlertCount > 0 ? `<span class="seg-count-badge">${docsAlertCount}</span>` : ''}
            </button>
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

    overlayRoot.querySelectorAll('[data-moto-edit-doc]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeModal = { type: 'doc', docType: btn.dataset.motoEditDoc };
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
          km: '',
          notes: '',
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
            km: !found.km_unknown && found.km ? found.km : '',
            date_unknown: Boolean(found.date_unknown),
            register_expense: Boolean(found.register_expense),
            account_id: found.account_id || expenseAccounts[0]?.id || '',
          },
        };
        render();
      });
    });

    if (activeModal) {
      overlayRoot.querySelectorAll('[data-mm-close]').forEach((el) => {
        el.addEventListener('click', () => {
          activeModal = null;
          render();
        });
      });
      overlayRoot.querySelector('[data-mm-stop]')?.addEventListener('click', (e) => e.stopPropagation());

      if (activeModal.type === 'doc') {
        overlayRoot.querySelector('#mm-doc-save')?.addEventListener('click', async () => {
          const due = overlayRoot.querySelector('#mm-doc-date')?.value || null;
          const notes = overlayRoot.querySelector('#mm-doc-notes')?.value || '';
          await saveMotoDoc({ doc_type: activeModal.docType, due_date: due, notes });
          activeModal = null;
          await resyncNotifications?.();
          showToast('Guardado · Recordatorios 30d y 7d antes programados');
          render();
        });
      }

      if (activeModal.type === 'log') {
        const d = activeModal.draft;
        const dateInp = overlayRoot.querySelector('#ml-date');
        const dateUnk = overlayRoot.querySelector('#ml-date-unk');
        const kmInp = overlayRoot.querySelector('#ml-km');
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

        kmInp?.addEventListener('input', () => {
          const v = parseMoneyInput(kmInp.value);
          d.km = v;
          kmInp.value = v > 0 ? formatNumberDots(v) : '';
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
          const kmVal = parseMoneyInput(kmInp?.value) || null;
          const notesVal = overlayRoot.querySelector('#ml-notes')?.value || '';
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
              km: kmVal,
              km_unknown: !kmVal,
              notes: notesVal,
              workshop: '',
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
    }
  };

  render();
  return close;
}
