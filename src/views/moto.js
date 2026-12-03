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
  computeMotoStatus,
} from '../utils/moto.js';
import {
  getAccounts,
  getMotoOdometer,
  saveMotoOdometer,
  getMotoLogs,
  saveMotoLog,
  deleteMotoLog,
  getMotoReminders,
  upsertMotoReminder,
  deleteMotoReminder,
  updateMotoReminderNotifiedKey,
  getMotoDocs,
  saveMotoDoc,
} from '../db/database.js';
import { notifyMotoLowKmAlerts } from '../utils/notifications.js';
import { showToast } from '../components/toast.js';

export function openMotoOverlay(overlayRoot, { onClose, onChanged, resyncNotifications }) {
  let activeSub = 'resumen'; // 'resumen' | 'bitacora' | 'historial'
  let activeModal = null; // null | { type: 'odo' | 'log' | 'reminder' | 'doc', data?: ... }

  const close = () => {
    overlayRoot.classList.remove('is-open');
    overlayRoot.setAttribute('aria-hidden', 'true');
    overlayRoot.innerHTML = '';
    onClose?.();
  };

  const render = async () => {
    overlayRoot.classList.add('is-open');
    overlayRoot.setAttribute('aria-hidden', 'false');

    const [odometer, logs, reminders, docs, accounts] = await Promise.all([
      getMotoOdometer(),
      getMotoLogs(),
      getMotoReminders(),
      getMotoDocs(),
      getAccounts(),
    ]);

    const status = computeMotoStatus({ odometer, logs, reminders });
    const sortedLogs = sortMotoLogsDesc(logs);
    const docMap = new Map(docs.map((d) => [d.doc_type, d]));
    const expenseAccounts = accounts.filter((a) => a.type !== 'cdt');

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

    const renderResumenTab = () => {
      const activeAlertsHtml =
        status.activeReminders.length > 0
          ? status.activeReminders
              .map(
                (r) => `
              <div class="tx-item ${r.overdue ? 'tx-item--alert' : ''}" style="${r.kmLowWarning && !r.overdue ? 'border-color:var(--warning);background:var(--warning-bg);' : ''}">
                <div class="tx-icon" style="background:${r.overdue ? 'var(--danger)' : getMotoTypeMeta(r.type).color};">
                  ${icon(getMotoTypeMeta(r.type).icon, { size: 18 })}
                </div>
                <div class="tx-body">
                  <div class="tx-title">${r.typeLabel}</div>
                  <div class="tx-sub ${r.overdue ? 'tx-sub--danger' : ''}">${r.statusText}</div>
                </div>
                <div class="tx-right">
                  <button class="btn btn--soft btn--sm" data-moto-edit-rem="${r.type}">Ajustar</button>
                </div>
              </div>
            `
              )
              .join('')
          : `<div class="card card--subtle" style="font-size:0.82rem;color:var(--text-secondary);text-align:center;">Aún no has configurado recordatorios de mantenimiento. Créalos en <strong>Historial & Avisos</strong> con tus propios intervalos (sin valores por defecto).</div>`;

      return `
        <div class="section-header">
          <h3 class="section-title">SOAT y Tecnomecánica</h3>
          <span class="section-meta">Avisos 30d y 7d antes</span>
        </div>
        <div class="tx-list" style="margin-bottom:14px;">
          ${renderDocCard('soat', 'SOAT')}
          ${renderDocCard('tecnomecanica', 'Tecnomecánica')}
        </div>

        <div class="section-header">
          <h3 class="section-title">Recordatorios activos</h3>
          <span class="section-meta">${status.activeReminders.length}</span>
        </div>
        <div class="tx-list">${activeAlertsHtml}</div>
      `;
    };

    const renderBitacoraTab = () => {
      const notesHtml =
        sortedLogs.length > 0
          ? sortedLogs
              .map((log) => {
                const meta = getMotoTypeMeta(log.type);
                const dateLabel = log.date_unknown || !log.date ? 'Fecha por confirmar' : formatFullDateISO(log.date);
                const kmLabel =
                  log.km_unknown || log.km === null || log.km === undefined
                    ? 'Km por confirmar'
                    : `${Number(log.km).toLocaleString('es-CO')} km`;
                const hasUnconfirmed = log.date_unknown || log.km_unknown || !log.date || log.km === null;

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
                      <span class="day-group__badge ${log.date_unknown || !log.date ? 'day-group__badge--danger' : ''}">${dateLabel}</span>
                      <span class="day-group__badge ${log.km_unknown || log.km === null ? 'day-group__badge--danger' : ''}">${kmLabel}</span>
                      ${log.register_expense ? `<span class="day-group__badge day-group__badge--accent">En Transporte</span>` : ''}
                      ${hasUnconfirmed ? `<span class="day-group__badge day-group__badge--danger">Por confirmar</span>` : ''}
                    </div>
                    ${log.notes ? `<div style="font-size:0.84rem;color:var(--text-primary);white-space:pre-line;margin-bottom:4px;">${log.notes}</div>` : ''}
                    ${log.workshop ? `<div style="font-size:0.76rem;color:var(--text-muted);">Taller: ${log.workshop}</div>` : ''}
                  </article>
                `;
              })
              .join('')
          : `<div class="card card--subtle" style="text-align:center;font-size:0.84rem;color:var(--text-secondary);">Tu bitácora está vacía. Registra el último cambio de aceite, kit de arrastre, llantas o cualquier mantenimiento (incluso si la fecha o el km están "por confirmar").</div>`;

      return `
        <button class="btn btn--primary btn--block" style="margin-bottom:14px;" data-moto-add-log>
          ${icon('plus', { size: 18 })} Registrar mantenimiento
        </button>
        ${notesHtml}
      `;
    };

    const renderHistorialTab = () => {
      const itemsHtml = status.byType
        .map((t) => {
          const lastText = !t.lastLog
            ? 'Sin registros aún'
            : `${t.lastLog.date_unknown || !t.lastLog.date ? 'Fecha por confirmar' : formatFullDateISO(t.lastLog.date)} · ${
                t.lastLog.km_unknown || t.lastLog.km === null
                  ? 'Km por confirmar'
                  : `${Number(t.lastLog.km).toLocaleString('es-CO')} km`
              }`;
          const elapsedText =
            t.kmSinceLast !== null
              ? `Han pasado ${t.kmSinceLast.toLocaleString('es-CO')} km desde entonces`
              : t.lastLog
                ? 'Km transcurridos: por confirmar'
                : '';

          const remBadge = t.computed
            ? `<div class="tx-sub ${t.computed.overdue ? 'tx-sub--danger' : ''}" style="margin-top:4px;font-weight:700;">${t.computed.statusText}</div>`
            : `<div class="tx-sub" style="margin-top:4px;">Sin recordatorio configurado</div>`;

          return `
            <div class="tx-item ${t.computed?.overdue ? 'tx-item--alert' : ''}">
              <div class="tx-icon" style="background:${t.color};">${icon(t.icon, { size: 18 })}</div>
              <div class="tx-body">
                <div class="tx-title">${t.label}</div>
                <div class="tx-sub">Última vez: ${lastText}</div>
                ${elapsedText ? `<div class="tx-sub" style="color:var(--accent-text);font-weight:700;">${elapsedText}</div>` : ''}
                ${remBadge}
              </div>
              <div class="tx-right">
                <button class="btn btn--soft btn--sm" data-moto-edit-rem="${t.id}">${t.computed ? 'Aviso' : '+ Aviso'}</button>
              </div>
            </div>
          `;
        })
        .join('');

      return `
        <p style="font-size:0.79rem;color:var(--text-secondary);margin:0 0 12px;">
          Consulta la última vez de cada mantenimiento, cuántos km han pasado y define tus propios recordatorios por km, por fecha o por ambos (sin valores por defecto).
        </p>
        <div class="tx-list">${itemsHtml}</div>
      `;
    };

    const renderSubModal = () => {
      if (!activeModal) return '';

      if (activeModal.type === 'odo') {
        return `
          <div class="sheet-backdrop" data-mm-close>
            <div class="sheet" data-mm-stop>
              <div class="sheet-header">
                <h3 class="sheet-title">Actualizar kilometraje</h3>
                <button class="icon-btn" data-mm-close>${icon('x', { size: 18 })}</button>
              </div>
              <div class="field">
                <label>Kilometraje actual (km)</label>
                <input id="mm-odo-km" class="input" type="text" inputmode="numeric" value="${odometer.km ? formatNumberDots(odometer.km) : ''}" placeholder="Ej: 24.500" />
              </div>
              <div class="field">
                <label>Fecha de lectura</label>
                <input id="mm-odo-date" class="input" type="date" value="${getTodayISO()}" />
              </div>
              <label style="display:flex;align-items:center;gap:10px;font-size:0.84rem;font-weight:700;padding:8px 2px 14px;">
                <input id="mm-odo-weekly" type="checkbox" ${odometer.weekly_reminder ? 'checked' : ''} style="width:20px;height:20px;" />
                Aviso semanal para recordar actualizar el kilometraje
              </label>
              <div class="quick-actions" style="margin-bottom:0;">
                <button class="btn btn--soft" data-mm-close>Cancelar</button>
                <button class="btn btn--primary" id="mm-odo-save">${icon('check', { size: 17 })} Guardar km</button>
              </div>
            </div>
          </div>
        `;
      }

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
                Recibirás aviso local automático <strong>30 días antes</strong>, <strong>7 días antes</strong> y el día del vencimiento.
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

      if (activeModal.type === 'reminder') {
        const typeMeta = getMotoTypeMeta(activeModal.maintType);
        const existing = reminders.find((r) => r.type === activeModal.maintType) || null;
        const mode = activeModal.draftMode || existing?.mode || 'km';
        const intKm = activeModal.draftKm !== undefined ? activeModal.draftKm : existing?.interval_km || '';
        const intDays = activeModal.draftDays !== undefined ? activeModal.draftDays : existing?.interval_days || '';
        const dueDate = activeModal.draftDueDate !== undefined ? activeModal.draftDueDate : existing?.due_date || '';

        return `
          <div class="sheet-backdrop" data-mm-close>
            <div class="sheet" data-mm-stop>
              <div class="sheet-header">
                <h3 class="sheet-title">Recordatorio · ${typeMeta.label}</h3>
                <button class="icon-btn" data-mm-close>${icon('x', { size: 18 })}</button>
              </div>
              <p style="font-size:0.79rem;color:var(--text-secondary);margin:0 0 10px;">
                Define tú mismo el intervalo (sin valores por defecto). Te avisaremos al llegar la fecha o cuando falte menos del 10 % de km.
              </p>

              <div class="field">
                <label>Tipo de recordatorio</label>
                <select id="mm-rem-mode" class="input">
                  <option value="km" ${mode === 'km' ? 'selected' : ''}>Por kilometraje</option>
                  <option value="date" ${mode === 'date' ? 'selected' : ''}>Por fecha</option>
                  <option value="both" ${mode === 'both' ? 'selected' : ''}>Por kilometraje y fecha</option>
                </select>
              </div>

              ${
                mode === 'km' || mode === 'both'
                  ? `
                <div class="field">
                  <label>Cada cuántos km</label>
                  <input id="mm-rem-km" class="input" type="number" inputmode="numeric" min="1" placeholder="Escribe tu intervalo en km" value="${intKm}" />
                </div>
              `
                  : ''
              }

              ${
                mode === 'date' || mode === 'both'
                  ? `
                <div class="field">
                  <label>Cada cuántos días (opcional si eliges fecha exacta)</label>
                  <input id="mm-rem-days" class="input" type="number" inputmode="numeric" min="1" placeholder="Ej: 180 días" value="${intDays}" />
                </div>
                <div class="field">
                  <label>O fecha próxima exacta (opcional)</label>
                  <input id="mm-rem-due" class="input" type="date" value="${dueDate}" />
                </div>
              `
                  : ''
              }

              <div class="quick-actions" style="margin-bottom:0;margin-top:12px;">
                ${
                  existing
                    ? `<button class="btn btn--danger-outline" id="mm-rem-del">${icon('trash', { size: 16 })} Quitar</button>`
                    : `<button class="btn btn--soft" data-mm-close>Cancelar</button>`
                }
                <button class="btn btn--primary" id="mm-rem-save">${icon('check', { size: 17 })} Guardar aviso</button>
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
                <h3 class="sheet-title">${d.id ? 'Editar mantenimiento' : 'Registrar mantenimiento'}</h3>
                <button class="icon-btn" data-mm-close>${icon('x', { size: 18 })}</button>
              </div>

              <div class="field">
                <label>Tipo de mantenimiento</label>
                <select id="ml-type" class="input">
                  ${MOTO_MAINTENANCE_TYPES.map((t) => `<option value="${t.id}" ${t.id === d.type ? 'selected' : ''}>${t.label}</option>`).join('')}
                </select>
              </div>

              <div class="field">
                <label>Fecha</label>
                <input id="ml-date" class="input" type="date" value="${d.date || ''}" ${d.date_unknown ? 'disabled style="opacity:0.45;"' : ''} />
                <label style="display:flex;align-items:center;gap:8px;margin-top:6px;font-size:0.78rem;">
                  <input id="ml-date-unk" type="checkbox" ${d.date_unknown ? 'checked' : ''} />
                  Fecha desconocida (marcar "por confirmar")
                </label>
              </div>

              <div class="field">
                <label>Kilometraje</label>
                <input id="ml-km" class="input" type="text" inputmode="numeric" placeholder="Ej: 24.000" value="${d.km ? formatNumberDots(d.km) : ''}" ${d.km_unknown ? 'disabled style="opacity:0.45;"' : ''} />
                <label style="display:flex;align-items:center;gap:8px;margin-top:6px;font-size:0.78rem;">
                  <input id="ml-km-unk" type="checkbox" ${d.km_unknown ? 'checked' : ''} />
                  Kilometraje desconocido (marcar "por confirmar")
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
                      ${expenseAccounts.map((a) => `<option value="${a.id}" ${a.id === d.account_id ? 'selected' : ''}>${a.name}${a.type === 'credit_card' ? ' (Tarjeta · aumenta deuda)' : ` (${formatCOP(a.balance)})`}</option>`).join('')}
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
      activeSub === 'bitacora'
        ? renderBitacoraTab()
        : activeSub === 'historial'
          ? renderHistorialTab()
          : renderResumenTab();

    overlayRoot.innerHTML = `
      <div class="sheet-backdrop sheet-backdrop--full">
        <div class="sheet sheet--full">
          <div class="sheet-header">
            <div style="display:flex;align-items:center;gap:10px;">
              <span class="cat-chip" style="width:38px;height:38px;border-radius:12px;background:#2B60C9;">${icon('bike', { size: 21 })}</span>
              <div>
                <h2 class="sheet-title">Mi moto</h2>
                <div style="font-size:0.74rem;color:var(--text-muted);">Bitácora, kilometraje, SOAT y tecnomecánica</div>
              </div>
            </div>
            <button class="icon-btn" data-moto-close aria-label="Cerrar Mi moto">${icon('x', { size: 20 })}</button>
          </div>

          <div class="card" style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
            <div>
              <div style="font-size:0.74rem;font-weight:800;color:var(--text-muted);text-transform:uppercase;">Kilometraje actual</div>
              <div style="font-size:1.55rem;font-weight:900;font-variant-numeric:tabular-nums;color:var(--accent-text);">
                ${Number(odometer.km || 0).toLocaleString('es-CO')} km
              </div>
              <div style="font-size:0.75rem;color:var(--text-secondary);">
                ${odometer.updated_date ? `Actualizado: ${formatFullDateISO(odometer.updated_date)}` : 'Sin actualizar todavía'}
                ${odometer.weekly_reminder ? ' · Aviso semanal activo' : ''}
              </div>
            </div>
            <button class="btn btn--primary btn--sm" data-moto-open-odo>Actualizar km</button>
          </div>

          <div class="segmented" role="tablist">
            <button class="segmented__btn ${activeSub === 'resumen' ? 'is-active' : ''}" data-moto-tab="resumen">SOAT & Avisos</button>
            <button class="segmented__btn ${activeSub === 'bitacora' ? 'is-active' : ''}" data-moto-tab="bitacora">Bitácora</button>
            <button class="segmented__btn ${activeSub === 'historial' ? 'is-active' : ''}" data-moto-tab="historial">Historial</button>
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

    overlayRoot.querySelector('[data-moto-open-odo]')?.addEventListener('click', () => {
      activeModal = { type: 'odo' };
      render();
    });

    overlayRoot.querySelectorAll('[data-moto-edit-doc]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeModal = { type: 'doc', docType: btn.dataset.motoEditDoc };
        render();
      });
    });

    overlayRoot.querySelectorAll('[data-moto-edit-rem]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeModal = { type: 'reminder', maintType: btn.dataset.motoEditRem };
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
          km: odometer.km || '',
          km_unknown: false,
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
            km_unknown: Boolean(found.km_unknown),
            register_expense: Boolean(found.register_expense),
            account_id: found.account_id || expenseAccounts[0]?.id || '',
          },
        };
        render();
      });
    });

    // Eventos de submodales
    if (activeModal) {
      overlayRoot.querySelectorAll('[data-mm-close]').forEach((el) => {
        el.addEventListener('click', () => {
          activeModal = null;
          render();
        });
      });
      overlayRoot.querySelector('[data-mm-stop]')?.addEventListener('click', (e) => e.stopPropagation());

      if (activeModal.type === 'odo') {
        const kmInp = overlayRoot.querySelector('#mm-odo-km');
        kmInp?.addEventListener('input', () => {
          const v = parseMoneyInput(kmInp.value);
          kmInp.value = v > 0 ? formatNumberDots(v) : '';
        });

        overlayRoot.querySelector('#mm-odo-save')?.addEventListener('click', async () => {
          const newKm = parseMoneyInput(kmInp?.value);
          const dateVal = overlayRoot.querySelector('#mm-odo-date')?.value || getTodayISO();
          const weekly = Boolean(overlayRoot.querySelector('#mm-odo-weekly')?.checked);

          const savedOdo = await saveMotoOdometer({ km: newKm, updated_date: dateVal, weekly_reminder: weekly });
          const freshStatus = computeMotoStatus({ odometer: savedOdo, logs, reminders });

          // Evaluar alertas < 10% o vencidas sin spamear el mismo ciclo
          const toNotify = [];
          for (const alert of freshStatus.lowKmAlerts) {
            if (alert.reminder.last_notified_key !== alert.cycleKey) {
              toNotify.push(alert);
              await updateMotoReminderNotifiedKey(alert.type, alert.cycleKey);
            }
          }
          if (toNotify.length > 0) {
            await notifyMotoLowKmAlerts(toNotify);
          }

          activeModal = null;
          await resyncNotifications?.();
          showToast(
            toNotify.length > 0
              ? `Kilometraje guardado · ${toNotify.length} aviso(s) próximo(s) o vencido(s)`
              : 'Kilometraje actualizado'
          );
          render();
        });
      }

      if (activeModal.type === 'doc') {
        overlayRoot.querySelector('#mm-doc-save')?.addEventListener('click', async () => {
          const due = overlayRoot.querySelector('#mm-doc-date')?.value || null;
          const notes = overlayRoot.querySelector('#mm-doc-notes')?.value || '';
          await saveMotoDoc({ doc_type: activeModal.docType, due_date: due, notes });
          activeModal = null;
          await resyncNotifications?.();
          showToast('Documento guardado y avisos 30d/7d programados');
          render();
        });
      }

      if (activeModal.type === 'reminder') {
        overlayRoot.querySelector('#mm-rem-mode')?.addEventListener('change', (e) => {
          activeModal.draftMode = e.target.value;
          activeModal.draftKm = overlayRoot.querySelector('#mm-rem-km')?.value ?? activeModal.draftKm;
          activeModal.draftDays = overlayRoot.querySelector('#mm-rem-days')?.value ?? activeModal.draftDays;
          activeModal.draftDueDate = overlayRoot.querySelector('#mm-rem-due')?.value ?? activeModal.draftDueDate;
          render();
        });

        overlayRoot.querySelector('#mm-rem-del')?.addEventListener('click', async () => {
          await deleteMotoReminder(activeModal.maintType);
          activeModal = null;
          await resyncNotifications?.();
          showToast('Recordatorio eliminado');
          render();
        });

        overlayRoot.querySelector('#mm-rem-save')?.addEventListener('click', async () => {
          const mode = overlayRoot.querySelector('#mm-rem-mode')?.value || 'km';
          const kmVal = Number(overlayRoot.querySelector('#mm-rem-km')?.value) || null;
          const daysVal = Number(overlayRoot.querySelector('#mm-rem-days')?.value) || null;
          const dueVal = overlayRoot.querySelector('#mm-rem-due')?.value || null;

          if ((mode === 'km' || mode === 'both') && !kmVal) {
            showToast('Ingresa el intervalo en kilómetros');
            return;
          }
          if ((mode === 'date' || mode === 'both') && !daysVal && !dueVal) {
            showToast('Ingresa el intervalo en días o una fecha exacta');
            return;
          }

          await upsertMotoReminder({
            type: activeModal.maintType,
            mode,
            interval_km: mode === 'km' || mode === 'both' ? kmVal : null,
            interval_days: mode === 'date' || mode === 'both' ? daysVal : null,
            due_date: mode === 'date' || mode === 'both' ? dueVal : null,
            last_notified_key: null,
          });
          activeModal = null;
          await resyncNotifications?.();
          showToast('Recordatorio guardado');
          render();
        });
      }

      if (activeModal.type === 'log') {
        const d = activeModal.draft;
        const dateInp = overlayRoot.querySelector('#ml-date');
        const dateUnk = overlayRoot.querySelector('#ml-date-unk');
        const kmInp = overlayRoot.querySelector('#ml-km');
        const kmUnk = overlayRoot.querySelector('#ml-km-unk');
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

        kmUnk?.addEventListener('change', () => {
          d.km_unknown = kmUnk.checked;
          if (kmInp) {
            kmInp.disabled = d.km_unknown;
            kmInp.style.opacity = d.km_unknown ? '0.45' : '1';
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
          await resyncNotifications?.();
          onChanged?.();
          showToast('Registro de mantenimiento eliminado');
          render();
        });

        overlayRoot.querySelector('#ml-save')?.addEventListener('click', async () => {
          const typeVal = overlayRoot.querySelector('#ml-type')?.value || 'otro';
          const dateUnknown = Boolean(dateUnk?.checked);
          const kmUnknown = Boolean(kmUnk?.checked);
          const dateVal = dateUnknown ? null : dateInp?.value || null;
          const kmVal = kmUnknown ? null : parseMoneyInput(kmInp?.value) || null;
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
              km: kmVal,
              km_unknown: kmUnknown || kmVal === null,
              notes: notesVal,
              workshop: workshopVal,
              cost: costVal,
              register_expense: regExp,
              account_id: regExp ? accId : null,
              expense_date: regExp ? expDate : null,
            },
            { typeLabel: meta.label }
          );

          // Si el km ingresado es mayor que el odómetro actual, actualizar odómetro automáticamente
          if (!kmUnknown && kmVal && kmVal > Number(odometer.km || 0)) {
            await saveMotoOdometer({
              km: kmVal,
              updated_date: dateVal || getTodayISO(),
              weekly_reminder: Boolean(odometer.weekly_reminder),
            });
          }

          activeModal = null;
          await resyncNotifications?.();
          onChanged?.();
          showToast(regExp ? 'Mantenimiento y gasto de Transporte guardados' : 'Mantenimiento guardado');
          render();
        });
      }
    }
  };

  render();
  return close;
}
