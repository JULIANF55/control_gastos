import { icon } from '../utils/icons.js';
import { formatCOP, formatNumberDots, parseMoneyInput, getWeekdayLabel } from '../utils/format.js';
import { ACCENT_OPTIONS, applyTheme, getSavedAccent, getSavedTheme } from '../state/theme.js';
import {
  isUsingNativeSQLite,
  wipeAllData,
  getPlannedItems,
  getCategories,
  upsertPlannedItem,
  deletePlannedItem,
} from '../db/database.js';
import { showToast } from '../components/toast.js';

export function openSettingsOverlay(overlayRoot, { onClose, onDataWiped, onChanged }) {
  let currentTheme = getSavedTheme();
  let currentAccent = getSavedAccent();
  let wipeStep = 0; // 0 = cerrado, 1 = primera confirmación, 2 = segunda confirmación
  let subScreen = 'main'; // 'main' | 'planned'
  let editingPlan = null; // null | object

  const renderMain = () => {
    const swatchesHtml = ACCENT_OPTIONS.map(
      (opt) => `
      <button class="swatch-btn ${currentAccent === opt.id ? 'is-active' : ''}" data-accent-pick="${opt.id}">
        <span class="swatch-dot" style="background:${opt.swatch};">
          ${currentAccent === opt.id ? icon('check', { size: 15, strokeWidth: 3 }) : ''}
        </span>
        <span>${opt.label}</span>
      </button>
    `
    ).join('');

    const wipeModalHtml =
      wipeStep === 1
        ? `
      <div class="sheet-backdrop" data-modal-backdrop>
        <div class="modal-center">
          <div style="display:flex;align-items:center;gap:10px;color:var(--danger);margin-bottom:8px;">
            ${icon('shield-alert', { size: 24 })}
            <h3 style="margin:0;font-size:1.05rem;">¿Borrar todos los datos?</h3>
          </div>
          <p style="font-size:0.86rem;color:var(--text-secondary);margin:0 0 16px;">
            Esto eliminará salario, gastos planeados, cuentas, metas, movimientos de Julifor3D, recordatorios y volverá a la configuración inicial de 11 pasos.
          </p>
          <div class="quick-actions" style="margin-bottom:0;">
            <button class="btn btn--soft" data-wipe-cancel>Cancelar</button>
            <button class="btn btn--danger" data-wipe-next>Sí, continuar</button>
          </div>
        </div>
      </div>
    `
        : wipeStep === 2
          ? `
      <div class="sheet-backdrop" data-modal-backdrop>
        <div class="modal-center">
          <div style="display:flex;align-items:center;gap:10px;color:var(--danger);margin-bottom:8px;">
            ${icon('trash', { size: 22 })}
            <h3 style="margin:0;font-size:1.05rem;">Segunda confirmación</h3>
          </div>
          <p style="font-size:0.86rem;color:var(--text-secondary);margin:0 0 12px;">
            Esta acción <strong>no se puede deshacer</strong>. Escribe <strong>BORRAR</strong> para confirmar el borrado total de la base de datos SQLite.
          </p>
          <input id="wipe-confirm-input" class="input" type="text" placeholder="Escribe BORRAR" autocomplete="off" style="margin-bottom:14px;" />
          <div class="quick-actions" style="margin-bottom:0;">
            <button class="btn btn--soft" data-wipe-cancel>Cancelar</button>
            <button class="btn btn--danger" id="wipe-final-btn" disabled style="opacity:0.45;">Borrar todo</button>
          </div>
        </div>
      </div>
    `
          : '';

    overlayRoot.innerHTML = `
      <div class="sheet-backdrop sheet-backdrop--full">
        <div class="sheet sheet--full">
          <div class="sheet-header">
            <div style="display:flex;align-items:center;gap:10px;">
              <img src="./assets/wolf-avatar.png" alt="JFinanzas" style="width:36px;height:36px;border-radius:50%;object-fit:cover;" />
              <div>
                <h2 class="sheet-title">Ajustes</h2>
                <div style="font-size:0.74rem;color:var(--text-muted);">JFinanzas · Sin PIN ni huella</div>
              </div>
            </div>
            <button class="icon-btn" data-action="close-settings" aria-label="Cerrar Ajustes">
              ${icon('x', { size: 20 })}
            </button>
          </div>

          <div class="card">
            <div class="section-header" style="margin-top:0;">
              <h3 class="section-title">Apariencia</h3>
              <span class="section-meta">${currentTheme === 'light' ? 'Claro crema' : 'Modo oscuro'}</span>
            </div>

            <div class="segmented segmented--two" style="margin-bottom:12px;">
              <button class="segmented__btn ${currentTheme === 'light' ? 'is-active' : ''}" data-theme-pick="light">
                ${icon('sun', { size: 16 })} Claro (crema)
              </button>
              <button class="segmented__btn ${currentTheme === 'dark' ? 'is-active' : ''}" data-theme-pick="dark">
                ${icon('moon', { size: 16 })} Oscuro
              </button>
            </div>

            <div style="font-size:0.8rem;font-weight:700;color:var(--text-secondary);">Color principal</div>
            <div class="swatch-grid">${swatchesHtml}</div>
          </div>

          <div class="card">
            <div class="section-header" style="margin-top:0;">
              <h3 class="section-title">Finanzas y moto</h3>
              <span class="section-meta">Gestión local</span>
            </div>

            <button class="settings-row" data-open-planned>
              <span class="settings-row__left">
                <span class="settings-row__icon">${icon('wallet', { size: 18 })}</span>
                <span>
                  <div class="settings-row__title">Editar salario y gastos planeados</div>
                  <div class="settings-row__desc">Agrega, edita o borra pagos mensuales y semanales</div>
                </span>
              </span>
              ${icon('chevron-right', { size: 18 })}
            </button>

            <button class="settings-row" data-soon="Edición de cuentas y metas disponible en la Etapa 4">
              <span class="settings-row__left">
                <span class="settings-row__icon">${icon('credit-card', { size: 18 })}</span>
                <span>
                  <div class="settings-row__title">Editar cuentas y metas</div>
                  <div class="settings-row__desc">Saldos, cupo tarjeta, CDT y metas (Etapa 4)</div>
                </span>
              </span>
              ${icon('chevron-right', { size: 18 })}
            </button>

            <button class="settings-row" data-soon="Módulo Mi moto (kilometraje, bitácora, SOAT y tecnomecánica) planeado para la Etapa 7">
              <span class="settings-row__left">
                <span class="settings-row__icon">${icon('wrench', { size: 18 })}</span>
                <span>
                  <div class="settings-row__title">Mi moto (bitácora, SOAT y tecnomecánica)</div>
                  <div class="settings-row__desc">Planeado en Etapa 7 · Sin pestaña extra</div>
                </span>
              </span>
              ${icon('chevron-right', { size: 18 })}
            </button>

            <button class="settings-row" data-soon="Notificaciones y guía batería Xiaomi HyperOS (Etapa 6)">
              <span class="settings-row__left">
                <span class="settings-row__icon">${icon('bell', { size: 18 })}</span>
                <span>
                  <div class="settings-row__title">Notificaciones y batería Xiaomi</div>
                  <div class="settings-row__desc">Día antes y mismo día · Evitar bloqueo en segundo plano</div>
                </span>
              </span>
              ${icon('chevron-right', { size: 18 })}
            </button>

            <button class="settings-row" data-soon="Exportar e importar copia de seguridad (Etapa 6)">
              <span class="settings-row__left">
                <span class="settings-row__icon">${icon('download', { size: 18 })}</span>
                <span>
                  <div class="settings-row__title">Copia de seguridad (Exportar / Importar)</div>
                  <div class="settings-row__desc">Respaldo local completo en archivo</div>
                </span>
              </span>
              ${icon('chevron-right', { size: 18 })}
            </button>
          </div>

          <div class="card" style="border-color:var(--danger-border);">
            <div class="section-header" style="margin-top:0;">
              <h3 class="section-title" style="color:var(--danger);">Zona de peligro</h3>
              <span class="section-meta">Doble confirmación</span>
            </div>
            <button class="btn btn--danger-outline btn--block" data-action="start-wipe">
              ${icon('trash', { size: 18 })} Borrar todos los datos
            </button>
          </div>

          <div style="text-align:center;font-size:0.76rem;color:var(--text-muted);padding:8px 0 12px;">
            JFinanzas v0.4.0 · CDT, Metas y Calculadora 3D<br />
            Base de datos: ${isUsingNativeSQLite() ? 'SQLite nativo activo' : 'Modo web local'} · Capacitor 8 · API 36
          </div>
        </div>
      </div>
      ${wipeModalHtml}
    `;

    overlayRoot.querySelector('[data-action="close-settings"]')?.addEventListener('click', close);
    overlayRoot.querySelector('[data-open-planned]')?.addEventListener('click', () => {
      subScreen = 'planned';
      render();
    });

    overlayRoot.querySelectorAll('[data-theme-pick]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        currentTheme = btn.dataset.themePick;
        await applyTheme(currentTheme, currentAccent);
        render();
      });
    });

    overlayRoot.querySelectorAll('[data-accent-pick]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        currentAccent = btn.dataset.accentPick;
        await applyTheme(currentTheme, currentAccent);
        render();
      });
    });

    overlayRoot.querySelectorAll('[data-soon]').forEach((btn) => {
      btn.addEventListener('click', () => showToast(btn.dataset.soon));
    });

    overlayRoot.querySelector('[data-action="start-wipe"]')?.addEventListener('click', () => {
      wipeStep = 1;
      render();
    });

    overlayRoot.querySelector('[data-wipe-cancel]')?.addEventListener('click', () => {
      wipeStep = 0;
      render();
    });

    overlayRoot.querySelector('[data-wipe-next]')?.addEventListener('click', () => {
      wipeStep = 2;
      render();
      setTimeout(() => overlayRoot.querySelector('#wipe-confirm-input')?.focus(), 80);
    });

    const confirmInput = overlayRoot.querySelector('#wipe-confirm-input');
    const finalBtn = overlayRoot.querySelector('#wipe-final-btn');
    if (confirmInput && finalBtn) {
      confirmInput.addEventListener('input', () => {
        const valid = confirmInput.value.trim().toUpperCase() === 'BORRAR';
        finalBtn.disabled = !valid;
        finalBtn.style.opacity = valid ? '1' : '0.45';
      });
      finalBtn.addEventListener('click', async () => {
        await wipeAllData();
        await applyTheme('light', 'blue', { persistDb: true });
        close();
        showToast('Todos los datos fueron borrados');
        onDataWiped?.();
      });
    }
  };

  const renderPlannedScreen = async () => {
    const [items, categories] = await Promise.all([getPlannedItems(), getCategories()]);
    const catMap = new Map(categories.map((c) => [c.id, c]));

    const listHtml =
      items.length > 0
        ? items
            .map((p) => {
              const cat = catMap.get(p.category_id) || { color: '#64748B', icon: 'wallet', name: p.name };
              const freqDesc =
                p.frequency === 'weekly'
                  ? `Semanal (${getWeekdayLabel(p.weekday)}) · ${formatCOP(p.weekly_base || Math.round(p.amount / 4.33))}/sem`
                  : p.pay_day
                    ? `Mensual · Día ${p.pay_day}`
                    : 'Mensual · Sin fecha fija';
              return `
                <button class="tx-item" style="width:100%;text-align:left;" data-plan-edit="${p.id}">
                  <div class="tx-icon" style="background:${cat.color};">${icon(cat.icon, { size: 18 })}</div>
                  <div class="tx-body">
                    <div class="tx-title">${p.name}</div>
                    <div class="tx-sub">${freqDesc}</div>
                  </div>
                  <div class="tx-right">
                    <span class="tx-amount ${p.type === 'income' ? 'tx-amount--income' : 'tx-amount--expense'}">${formatCOP(p.amount)}</span>
                  </div>
                </button>
              `;
            })
            .join('')
        : `<div class="card card--subtle" style="text-align:center;color:var(--text-secondary);">No hay salario ni gastos planeados.</div>`;

    let editorModalHtml = '';
    if (editingPlan) {
      const p = editingPlan;
      const isWeekly = p.frequency === 'weekly';
      const displayVal = isWeekly ? p.weekly_base || Math.round((p.amount || 0) / 4.33) : p.amount || 0;
      const personalCats = categories.filter((c) => !c.id.startsWith('j3d_') && c.type === p.type);
      const catOpts = personalCats
        .map((c) => `<option value="${c.id}" ${c.id === p.category_id ? 'selected' : ''}>${c.name}</option>`)
        .join('');

      editorModalHtml = `
        <div class="sheet-backdrop" data-plan-modal-close>
          <div class="sheet" data-plan-modal-stop>
            <div class="sheet-header">
              <h3 class="sheet-title">${p.id ? 'Editar planeado' : 'Nuevo gasto planeado'}</h3>
              <button class="icon-btn" data-plan-modal-close>${icon('x', { size: 18 })}</button>
            </div>

            <div class="field">
              <label>Nombre</label>
              <input id="pl-name" class="input" type="text" value="${(p.name || '').replace(/"/g, '&quot;')}" />
            </div>

            <div class="field">
              <label>Categoría</label>
              <select id="pl-cat" class="input">${catOpts}</select>
            </div>

            <div class="field">
              <label>Frecuencia</label>
              <select id="pl-freq" class="input">
                <option value="monthly" ${!isWeekly ? 'selected' : ''}>Mensual</option>
                <option value="weekly" ${isWeekly ? 'selected' : ''}>Semanal (aparece cada semana · × 4,33 en presupuesto)</option>
              </select>
            </div>

            <div class="field">
              <label id="pl-amt-label">${isWeekly ? 'Valor semanal (COP$)' : 'Valor mensual (COP$)'}</label>
              <input id="pl-amt" class="input" type="text" inputmode="numeric" value="${displayVal > 0 ? formatNumberDots(displayVal) : ''}" />
            </div>

            ${
              isWeekly
                ? `
              <div class="field">
                <label>Día de la semana</label>
                <select id="pl-weekday" class="input">
                  ${[1, 2, 3, 4, 5, 6, 7]
                    .map((d) => `<option value="${d}" ${Number(p.weekday || 1) === d ? 'selected' : ''}>${getWeekdayLabel(d)}</option>`)
                    .join('')}
                </select>
              </div>
            `
                : `
              <div class="field">
                <label>Día del mes (1–31, déjalo vacío si no tiene fecha fija)</label>
                <input id="pl-day" class="input" type="number" inputmode="numeric" min="1" max="31" value="${p.pay_day || ''}" />
              </div>
            `
            }

            <div class="quick-actions" style="margin-bottom:0;margin-top:12px;">
              ${
                p.id
                  ? `<button class="btn btn--danger-outline" id="pl-delete">${icon('trash', { size: 16 })} Borrar</button>`
                  : `<button class="btn btn--soft" data-plan-modal-close>Cancelar</button>`
              }
              <button class="btn btn--primary" id="pl-save">${icon('check', { size: 17 })} Guardar</button>
            </div>
          </div>
        </div>
      `;
    }

    overlayRoot.innerHTML = `
      <div class="sheet-backdrop sheet-backdrop--full">
        <div class="sheet sheet--full">
          <div class="sheet-header">
            <div style="display:flex;align-items:center;gap:10px;">
              <button class="icon-btn" data-back-main aria-label="Volver">${icon('chevron-left', { size: 20 })}</button>
              <h2 class="sheet-title">Salario y gastos planeados</h2>
            </div>
            <button class="btn btn--primary btn--sm" data-plan-add>+ Nuevo</button>
          </div>

          <p style="font-size:0.8rem;color:var(--text-secondary);margin:0 0 12px;">
            Toca cualquier elemento para modificar su valor, frecuencia o día de pago. Los cambios solo afectan lo planeado y no borran movimientos ya registrados.
          </p>

          <div class="tx-list">${listHtml}</div>
        </div>
      </div>
      ${editorModalHtml}
    `;

    overlayRoot.querySelector('[data-back-main]')?.addEventListener('click', () => {
      subScreen = 'main';
      editingPlan = null;
      render();
    });

    overlayRoot.querySelector('[data-plan-add]')?.addEventListener('click', () => {
      editingPlan = { id: null, name: '', type: 'expense', category_id: 'other_expense', amount: 0, frequency: 'monthly', pay_day: 15, weekday: 1 };
      render();
    });

    overlayRoot.querySelectorAll('[data-plan-edit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const found = items.find((x) => x.id === btn.dataset.planEdit);
        if (found) {
          editingPlan = { ...found };
          render();
        }
      });
    });

    if (editingPlan) {
      overlayRoot.querySelectorAll('[data-plan-modal-close]').forEach((el) => {
        el.addEventListener('click', () => {
          editingPlan = null;
          render();
        });
      });
      overlayRoot.querySelector('[data-plan-modal-stop]')?.addEventListener('click', (e) => e.stopPropagation());

      const amtInp = overlayRoot.querySelector('#pl-amt');
      amtInp?.addEventListener('input', () => {
        const v = parseMoneyInput(amtInp.value);
        amtInp.value = v > 0 ? formatNumberDots(v) : '';
      });

      overlayRoot.querySelector('#pl-freq')?.addEventListener('change', (e) => {
        editingPlan.name = overlayRoot.querySelector('#pl-name')?.value || editingPlan.name;
        editingPlan.category_id = overlayRoot.querySelector('#pl-cat')?.value || editingPlan.category_id;
        editingPlan.frequency = e.target.value;
        const v = parseMoneyInput(amtInp?.value);
        if (editingPlan.frequency === 'weekly') editingPlan.weekly_base = v;
        else editingPlan.amount = v;
        render();
      });

      overlayRoot.querySelector('#pl-delete')?.addEventListener('click', async () => {
        if (!editingPlan.id) return;
        await deletePlannedItem(editingPlan.id);
        editingPlan = null;
        showToast('Elemento planeado eliminado');
        onChanged?.();
        render();
      });

      overlayRoot.querySelector('#pl-save')?.addEventListener('click', async () => {
        const name = (overlayRoot.querySelector('#pl-name')?.value || '').trim();
        const catId = overlayRoot.querySelector('#pl-cat')?.value || editingPlan.category_id;
        const freq = overlayRoot.querySelector('#pl-freq')?.value || 'monthly';
        const val = parseMoneyInput(overlayRoot.querySelector('#pl-amt')?.value);
        if (!name || val <= 0) {
          showToast('Ingresa un nombre y un valor mayor a COP$0');
          return;
        }
        const payload = {
          ...editingPlan,
          name,
          category_id: catId,
          frequency: freq,
          amount: val,
          weekly_base: freq === 'weekly' ? val : null,
          weekday: freq === 'weekly' ? Number(overlayRoot.querySelector('#pl-weekday')?.value || 1) : null,
          pay_day:
            freq === 'monthly'
              ? overlayRoot.querySelector('#pl-day')?.value
                ? Math.min(31, Math.max(1, Number(overlayRoot.querySelector('#pl-day').value)))
                : null
              : null,
        };
        await upsertPlannedItem(payload);
        editingPlan = null;
        showToast('Planeado guardado');
        onChanged?.();
        render();
      });
    }
  };

  const render = () => {
    overlayRoot.classList.add('is-open');
    overlayRoot.setAttribute('aria-hidden', 'false');
    if (subScreen === 'planned') {
      renderPlannedScreen();
    } else {
      renderMain();
    }
  };

  const close = () => {
    overlayRoot.classList.remove('is-open');
    overlayRoot.setAttribute('aria-hidden', 'true');
    overlayRoot.innerHTML = '';
    onClose?.();
  };

  render();
  return close;
}
