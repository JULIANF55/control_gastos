import { icon } from '../utils/icons.js';
import { IS_PUBLIC_WEB } from '../config/edition.js';
import { formatCOP, formatNumberDots, parseMoneyInput, getWeekdayLabel } from '../utils/format.js';
import { ACCENT_OPTIONS, applyTheme, getSavedAccent, getSavedTheme, initTheme } from '../state/theme.js';
import {
  isUsingNativeSQLite,
  wipeAllData,
  getPlannedItems,
  getCategories,
  upsertPlannedItem,
  deletePlannedItem,
} from '../db/database.js';
import {
  ensureNotificationPermission,
  getNotificationPermissionStatus,
  sendTestNotification,
} from '../utils/notifications.js';
import {
  exportBackupToFile,
  parseBackupFileText,
  restoreBackupPayload,
  summarizeBackup,
} from '../utils/backup.js';
import { DEFAULT_CALC_STATE, loadCalcState, saveCalcState } from '../utils/calc3d.js';
import { showToast } from '../components/toast.js';

export function openSettingsOverlay(overlayRoot, { onClose, onDataWiped, onChanged, onOpenMoto, resyncNotifications, initialSubScreen = 'main' }) {
  let currentTheme = getSavedTheme();
  let currentAccent = getSavedAccent();
  let wipeStep = 0; // 0 = cerrado, 1 = primera confirmación, 2 = segunda confirmación
  let subScreen = initialSubScreen; // 'main' | 'planned' | 'calc3d' | 'notifications' | 'backup'
  let editingPlan = null;
  let pendingImportPayload = null;

  const close = () => {
    overlayRoot.classList.remove('is-open');
    overlayRoot.setAttribute('aria-hidden', 'true');
    overlayRoot.innerHTML = '';
    onClose?.();
  };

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
            ${
              IS_PUBLIC_WEB
                ? 'Esto eliminará salario, gastos planeados, cuentas, CDT, metas, Mi moto y notas, y volverá a la configuración inicial.'
                : 'Esto eliminará salario, gastos planeados, cuentas, CDT, metas, movimientos de JuliFor3D, filamentos y notas, y volverá a la configuración inicial.'
            }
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
              <h3 class="section-title">Gestión y herramientas</h3>
              <span class="section-meta">100% offline</span>
            </div>

            <button class="settings-row" data-open-planned>
              <span class="settings-row__left">
                <span class="settings-row__icon">${icon('wallet', { size: 18 })}</span>
                <span>
                  <div class="settings-row__title">Editar salario y gastos planeados</div>
                  <div class="settings-row__desc">Pagos mensuales, semanales o sin fecha fija (ej: gasolina)</div>
                </span>
              </span>
              ${icon('chevron-right', { size: 18 })}
            </button>

            <button class="settings-row" data-open-moto>
              <span class="settings-row__left">
                <span class="settings-row__icon" style="color:#2B60C9;">${icon('bike', { size: 18 })}</span>
                <span>
                  <div class="settings-row__title">Mi moto</div>
                  <div class="settings-row__desc">Cambios por pieza (con km), SOAT y tecnomecánica</div>
                </span>
              </span>
              ${icon('chevron-right', { size: 18 })}
            </button>

            ${
              !IS_PUBLIC_WEB
                ? `
            <button class="settings-row" data-open-calc3d>
              <span class="settings-row__left">
                <span class="settings-row__icon">${icon('calculator', { size: 18 })}</span>
                <span>
                  <div class="settings-row__title">Parámetros editables · JuliFor3D</div>
                  <div class="settings-row__desc">Precio del kilo, consumo W, kWh, desgaste, empaque, fallos y ganancia</div>
                </span>
              </span>
              ${icon('chevron-right', { size: 18 })}
            </button>
            `
                : ''
            }

            ${
              !IS_PUBLIC_WEB
                ? `
            <button class="settings-row" data-open-notifs>
              <span class="settings-row__left">
                <span class="settings-row__icon">${icon('bell', { size: 18 })}</span>
                <span>
                  <div class="settings-row__title">Notificaciones y batería Xiaomi</div>
                  <div class="settings-row__desc">Permisos, avisos de pagos, CDT, Notas y guía HyperOS</div>
                </span>
              </span>
              ${icon('chevron-right', { size: 18 })}
            </button>
            `
                : ''
            }

            <button class="settings-row" data-open-backup>
              <span class="settings-row__left">
                <span class="settings-row__icon">${icon('download', { size: 18 })}</span>
                <span>
                  <div class="settings-row__title">Copia de seguridad (Exportar / Importar)</div>
                  <div class="settings-row__desc">${
                    IS_PUBLIC_WEB
                      ? 'Respaldo completo local en archivo JSON (cuentas, metas y notas)'
                      : 'Respaldo completo offline (cuentas, metas, filamentos y notas)'
                  }</div>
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
            ${
              IS_PUBLIC_WEB
                ? 'Control de gastos · JFinanzas Web · Finanzas personales<br />100% local en tu navegador (tus datos no salen de tu dispositivo)'
                : `JFinanzas v1.2.2 · Mi moto (SOAT/Tecno y km) y Presupuesto ordenado<br />Base de datos: ${isUsingNativeSQLite() ? 'SQLite nativo activo' : 'Modo web local'} · Capacitor 8 · API 36`
            }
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
    overlayRoot.querySelector('[data-open-moto]')?.addEventListener('click', () => {
      close();
      onOpenMoto?.();
    });
    overlayRoot.querySelector('[data-open-calc3d]')?.addEventListener('click', () => {
      subScreen = 'calc3d';
      render();
    });
    overlayRoot.querySelector('[data-open-notifs]')?.addEventListener('click', () => {
      subScreen = 'notifications';
      render();
    });
    overlayRoot.querySelector('[data-open-backup]')?.addEventListener('click', () => {
      subScreen = 'backup';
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

  const renderCalc3dParamsScreen = () => {
    if (IS_PUBLIC_WEB) {
      subScreen = 'main';
      renderMain();
      return;
    }
    const st = loadCalcState();

    overlayRoot.innerHTML = `
      <div class="sheet-backdrop sheet-backdrop--full">
        <div class="sheet sheet--full">
          <div class="sheet-header">
            <div style="display:flex;align-items:center;gap:10px;">
              <button class="icon-btn" data-back-main aria-label="Volver">${icon('chevron-left', { size: 20 })}</button>
              <h2 class="sheet-title">Parámetros · JuliFor3D</h2>
            </div>
          </div>

          <div class="card">
            <div class="section-header" style="margin-top:0;">
              <h3 class="section-title">Parámetros editables</h3>
              <span class="section-meta">Se aplican al instante</span>
            </div>

            <div class="field">
              <label for="cfg-price-kg">Precio del kilo (COP$)</label>
              <input id="cfg-price-kg" class="input" type="text" inputmode="numeric" value="${st.pricePerKg ? formatNumberDots(st.pricePerKg) : ''}" />
            </div>

            <div class="field-grid">
              <div class="field">
                <label for="cfg-watts">Consumo (W)</label>
                <input id="cfg-watts" class="input" type="number" inputmode="numeric" min="0" value="${st.watts}" />
              </div>
              <div class="field">
                <label for="cfg-kwh">Precio kWh (COP$)</label>
                <input id="cfg-kwh" class="input" type="number" inputmode="numeric" min="0" value="${st.kwhPrice}" />
              </div>
              <div class="field">
                <label for="cfg-wear">Desgaste / hora (COP$)</label>
                <input id="cfg-wear" class="input" type="number" inputmode="numeric" min="0" value="${st.wearPerHour}" />
              </div>
              <div class="field">
                <label for="cfg-pack">Empaque (COP$)</label>
                <input id="cfg-pack" class="input" type="number" inputmode="numeric" min="0" value="${st.packaging}" />
              </div>
              <div class="field" style="margin-bottom:0;">
                <label for="cfg-fail">% de fallos</label>
                <input id="cfg-fail" class="input" type="number" inputmode="decimal" min="0" value="${st.failurePct}" />
              </div>
              <div class="field" style="margin-bottom:0;">
                <label for="cfg-profit">% de ganancia base</label>
                <input id="cfg-profit" class="input" type="number" inputmode="decimal" min="0" value="${st.profitPct}" />
              </div>
            </div>

            <div class="quick-actions" style="margin-bottom:0;margin-top:16px;">
              <button type="button" class="btn btn--soft" id="cfg-calc-reset">Restaurar base</button>
              <button type="button" class="btn btn--primary" id="cfg-calc-save">${icon('check', { size: 17 })} Guardar</button>
            </div>
          </div>
        </div>
      </div>
    `;

    overlayRoot.querySelector('[data-back-main]')?.addEventListener('click', () => {
      subScreen = 'main';
      render();
    });

    const priceInp = overlayRoot.querySelector('#cfg-price-kg');
    priceInp?.addEventListener('input', () => {
      const v = parseMoneyInput(priceInp.value);
      priceInp.value = v > 0 ? formatNumberDots(v) : '';
    });

    overlayRoot.querySelector('#cfg-calc-reset')?.addEventListener('click', () => {
      const cur = loadCalcState();
      const next = {
        ...cur,
        pricePerKg: DEFAULT_CALC_STATE.pricePerKg,
        watts: DEFAULT_CALC_STATE.watts,
        kwhPrice: DEFAULT_CALC_STATE.kwhPrice,
        wearPerHour: DEFAULT_CALC_STATE.wearPerHour,
        packaging: DEFAULT_CALC_STATE.packaging,
        failurePct: DEFAULT_CALC_STATE.failurePct,
        profitPct: DEFAULT_CALC_STATE.profitPct,
      };
      saveCalcState(next);
      showToast('Parámetros restaurados');
      onChanged?.();
      render();
    });

    overlayRoot.querySelector('#cfg-calc-save')?.addEventListener('click', () => {
      const cur = loadCalcState();
      const next = {
        ...cur,
        pricePerKg: Math.max(0, parseMoneyInput(priceInp?.value)),
        watts: Math.max(0, Number(overlayRoot.querySelector('#cfg-watts')?.value) || 0),
        kwhPrice: Math.max(0, Number(overlayRoot.querySelector('#cfg-kwh')?.value) || 0),
        wearPerHour: Math.max(0, Number(overlayRoot.querySelector('#cfg-wear')?.value) || 0),
        packaging: Math.max(0, Number(overlayRoot.querySelector('#cfg-pack')?.value) || 0),
        failurePct: Math.max(0, Number(overlayRoot.querySelector('#cfg-fail')?.value) || 0),
        profitPct: Math.max(0, Number(overlayRoot.querySelector('#cfg-profit')?.value) || 0),
      };
      saveCalcState(next);
      showToast('Parámetros guardados');
      onChanged?.();
      subScreen = 'main';
      render();
    });
  };

  const renderNotificationsScreen = async () => {
    const status = await getNotificationPermissionStatus();
    const isGranted = status === 'granted';

    overlayRoot.innerHTML = `
      <div class="sheet-backdrop sheet-backdrop--full">
        <div class="sheet sheet--full">
          <div class="sheet-header">
            <div style="display:flex;align-items:center;gap:10px;">
              <button class="icon-btn" data-back-main aria-label="Volver">${icon('chevron-left', { size: 20 })}</button>
              <h2 class="sheet-title">Notificaciones y Xiaomi</h2>
            </div>
          </div>

          <div class="card">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">
              <strong>Estado del permiso</strong>
              <span class="day-group__badge ${isGranted ? 'day-group__badge--accent' : 'day-group__badge--danger'}">
                ${isGranted ? 'Permitido' : 'Pendiente / Bloqueado'}
              </span>
            </div>
            <p style="font-size:0.81rem;color:var(--text-secondary);margin:0 0 12px;">
              JFinanzas programa avisos locales 100% sin internet: <strong>día antes y mismo día</strong> para pagos, salario y vencimientos de CDT (ajustando días 29–31 al último día en meses cortos), <strong>SOAT y tecnomecánica</strong> (30 y 7 días antes) y tus <strong>recordatorios de Notas</strong>.
            </p>
            <div class="quick-actions" style="margin-bottom:8px;">
              <button class="btn btn--primary" id="notif-req-btn">${icon('bell', { size: 16 })} Activar / Reprogramar</button>
              <button class="btn btn--soft" id="notif-test-btn">Probar aviso</button>
            </div>
          </div>

          <div class="card">
            <div class="section-header" style="margin-top:0;">
              <h3 class="section-title">Guía para Xiaomi Redmi Note 15 Pro 5G</h3>
              <span class="section-meta">HyperOS / MIUI</span>
            </div>
            <p style="font-size:0.81rem;color:var(--text-secondary);margin:0 0 10px;">
              Xiaomi suele suspender apps en segundo plano para ahorrar batería. Sigue estos 4 pasos una sola vez para que tus avisos lleguen siempre a tiempo:
            </p>
            <ol style="margin:0;padding-left:18px;font-size:0.82rem;color:var(--text-primary);display:flex;flex-direction:column;gap:8px;">
              <li>Abre <strong>Ajustes del celular → Aplicaciones → Administrar aplicaciones → JFinanzas</strong>.</li>
              <li>Entra a <strong>Ahorro de batería</strong> y elige <strong>Sin restricciones</strong>.</li>
              <li>Activa <strong>Inicio automático en segundo plano</strong>.</li>
              <li>Entra a <strong>Notificaciones</strong> y verifica que estén activas <strong>Mostrar notificaciones</strong> y <strong>Notificaciones flotantes</strong>.</li>
            </ol>
          </div>
        </div>
      </div>
    `;

    overlayRoot.querySelector('[data-back-main]')?.addEventListener('click', () => {
      subScreen = 'main';
      render();
    });

    overlayRoot.querySelector('#notif-req-btn')?.addEventListener('click', async () => {
      const ok = await ensureNotificationPermission();
      if (!ok) {
        showToast('Activa el permiso de notificaciones en los Ajustes del celular');
        render();
        return;
      }
      const res = await resyncNotifications?.();
      showToast(`Notificaciones activas (${res?.scheduled ?? 0} avisos programados)`);
      render();
    });

    overlayRoot.querySelector('#notif-test-btn')?.addEventListener('click', async () => {
      const ok = await sendTestNotification();
      showToast(ok ? 'Notificación de prueba enviada (llegará en 2–3 segundos)' : 'Permiso denegado');
    });
  };

  const renderBackupScreen = () => {
    const confirmImportModal = pendingImportPayload
      ? (() => {
          const s = summarizeBackup(pendingImportPayload);
          return `
            <div class="sheet-backdrop" data-imp-cancel>
              <div class="modal-center" data-imp-stop>
                <h3 style="margin:0 0 8px;font-size:1.05rem;">¿Restaurar copia de seguridad?</h3>
                <p style="font-size:0.82rem;color:var(--text-secondary);margin:0 0 10px;">
                  Se reemplazarán los datos actuales por los del respaldo:
                </p>
                <div class="kpi-box" style="font-size:0.79rem;margin-bottom:14px;">
                  Cuentas: <strong>${s.accounts}</strong> · Planeados: <strong>${s.planned}</strong><br />
                  Movimientos: <strong>${s.transactions}</strong> · Metas: <strong>${s.goals}</strong><br />
                  ${IS_PUBLIC_WEB ? `Notas: <strong>${s.notes}</strong>` : `Filamentos: <strong>${s.filaments}</strong> · Notas: <strong>${s.notes}</strong>`}
                </div>
                <div class="quick-actions" style="margin-bottom:0;">
                  <button class="btn btn--soft" data-imp-cancel>Cancelar</button>
                  <button class="btn btn--primary" id="imp-confirm-btn">${icon('check', { size: 16 })} Restaurar</button>
                </div>
              </div>
            </div>
          `;
        })()
      : '';

    overlayRoot.innerHTML = `
      <div class="sheet-backdrop sheet-backdrop--full">
        <div class="sheet sheet--full">
          <div class="sheet-header">
            <div style="display:flex;align-items:center;gap:10px;">
              <button class="icon-btn" data-back-main aria-label="Volver">${icon('chevron-left', { size: 20 })}</button>
              <h2 class="sheet-title">Copia de seguridad</h2>
            </div>
          </div>

          <div class="card">
            <div class="section-header" style="margin-top:0;">
              <h3 class="section-title">Exportar respaldo local</h3>
              <span class="section-meta">JSON offline</span>
            </div>
            <p style="font-size:0.82rem;color:var(--text-secondary);margin:0 0 12px;">
              ${
                IS_PUBLIC_WEB
                  ? 'Guarda una copia completa de tus cuentas, CDT, salario, gastos planeados, movimientos, metas, Mi moto y Notas.'
                  : 'Guarda una copia completa de tus cuentas, CDT, salario, gastos planeados, movimientos, metas, JuliFor3D, filamentos y Notas.'
              }
            </p>
            <button class="btn btn--primary btn--block" id="bk-export-btn">
              ${icon('download', { size: 18 })} Exportar copia de seguridad
            </button>
          </div>

          <div class="card">
            <div class="section-header" style="margin-top:0;">
              <h3 class="section-title">Importar respaldo</h3>
              <span class="section-meta">Restauración completa</span>
            </div>
            <p style="font-size:0.82rem;color:var(--text-secondary);margin:0 0 12px;">
              Selecciona un archivo <code>JFinanzas-backup-....json</code> previamente exportado para restaurar todos tus datos sin internet.
            </p>
            <input id="bk-file-input" type="file" accept=".json,application/json" style="display:none;" />
            <button class="btn btn--soft btn--block" id="bk-import-btn">
              ${icon('upload', { size: 18 })} Seleccionar archivo de respaldo
            </button>
          </div>
        </div>
      </div>
      ${confirmImportModal}
    `;

    overlayRoot.querySelector('[data-back-main]')?.addEventListener('click', () => {
      subScreen = 'main';
      pendingImportPayload = null;
      render();
    });

    overlayRoot.querySelector('#bk-export-btn')?.addEventListener('click', async () => {
      try {
        const res = await exportBackupToFile();
        showToast(`Respaldo creado: ${res.savedLocation}`, 3600);
      } catch (err) {
        showToast(err?.message || 'No se pudo exportar la copia de seguridad');
      }
    });

    const fileInput = overlayRoot.querySelector('#bk-file-input');
    overlayRoot.querySelector('#bk-import-btn')?.addEventListener('click', () => {
      fileInput?.click();
    });

    fileInput?.addEventListener('change', async () => {
      const file = fileInput.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        pendingImportPayload = parseBackupFileText(text);
        render();
      } catch (err) {
        showToast(err?.message || 'Archivo de respaldo inválido');
      }
    });

    if (pendingImportPayload) {
      overlayRoot.querySelectorAll('[data-imp-cancel]').forEach((el) => {
        el.addEventListener('click', () => {
          pendingImportPayload = null;
          render();
        });
      });
      overlayRoot.querySelector('[data-imp-stop]')?.addEventListener('click', (e) => e.stopPropagation());

      overlayRoot.querySelector('#imp-confirm-btn')?.addEventListener('click', async () => {
        try {
          await restoreBackupPayload(pendingImportPayload);
          pendingImportPayload = null;
          await initTheme();
          currentTheme = getSavedTheme();
          currentAccent = getSavedAccent();
          await resyncNotifications?.();
          onChanged?.();
          showToast('Copia de seguridad restaurada correctamente');
          close();
        } catch (err) {
          showToast(err?.message || 'Error al restaurar copia de seguridad');
        }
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
      const modeFreq =
        p._uiFreq ||
        (p.frequency === 'weekly'
          ? 'weekly'
          : p.pay_day
            ? 'monthly_dated'
            : 'monthly_undated');
      const isWeekly = modeFreq === 'weekly';
      const isUndated = modeFreq === 'monthly_undated';
      const displayVal = isWeekly ? p.weekly_base || Math.round((p.amount || 0) / 4.33) : p.amount || 0;
      const personalCats = categories.filter((c) => !c.id.startsWith('j3d_') && c.id !== 'cdt_yield' && c.type === p.type);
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
              <input id="pl-name" class="input" type="text" placeholder="Ej: Gasolina, Alquiler, Netflix..." value="${(p.name || '').replace(/"/g, '&quot;')}" />
            </div>

            <div class="field">
              <label>Categoría</label>
              <select id="pl-cat" class="input">${catOpts}</select>
            </div>

            <div class="field">
              <label>Frecuencia</label>
              <select id="pl-freq" class="input">
                <option value="monthly_dated" ${modeFreq === 'monthly_dated' ? 'selected' : ''}>Mensual con día fijo</option>
                <option value="monthly_undated" ${modeFreq === 'monthly_undated' ? 'selected' : ''}>Sin fecha fija (presupuesto mensual, ej: gasolina)</option>
                <option value="weekly" ${modeFreq === 'weekly' ? 'selected' : ''}>Semanal (aparece cada semana · × 4,33)</option>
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
                : !isUndated
                  ? `
              <div class="field">
                <label>Día del mes (1–31)</label>
                <input id="pl-day" class="input" type="number" inputmode="numeric" min="1" max="31" value="${p.pay_day || ''}" />
              </div>
            `
                  : `
              <div class="card card--subtle" style="font-size:0.79rem;color:var(--text-secondary);margin-bottom:10px;">
                Sin fecha fija: se muestra en <strong>Presupuesto → Planeado vs Gastado</strong> durante todo el mes sin recordatorios de día específico.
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
            Toca cualquier elemento para modificar su valor, frecuencia o dejarlo sin fecha fija (ideal para gasolina del mes).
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
      editingPlan = {
        id: null,
        name: '',
        type: 'expense',
        category_id: 'transport',
        amount: 0,
        frequency: 'monthly',
        _uiFreq: 'monthly_undated',
        pay_day: null,
        weekday: 1,
      };
      render();
    });

    overlayRoot.querySelectorAll('[data-plan-edit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const found = items.find((x) => x.id === btn.dataset.planEdit);
        if (found) {
          editingPlan = {
            ...found,
            _uiFreq: found.frequency === 'weekly' ? 'weekly' : found.pay_day ? 'monthly_dated' : 'monthly_undated',
          };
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
        editingPlan._uiFreq = e.target.value;
        editingPlan.frequency = e.target.value === 'weekly' ? 'weekly' : 'monthly';
        const v = parseMoneyInput(amtInp?.value);
        if (editingPlan.frequency === 'weekly') editingPlan.weekly_base = v;
        else editingPlan.amount = v;
        if (e.target.value === 'monthly_undated') editingPlan.pay_day = null;
        render();
      });

      overlayRoot.querySelector('#pl-delete')?.addEventListener('click', async () => {
        if (!editingPlan.id) return;
        await deletePlannedItem(editingPlan.id);
        editingPlan = null;
        await resyncNotifications?.();
        showToast('Elemento planeado eliminado');
        onChanged?.();
        render();
      });

      overlayRoot.querySelector('#pl-save')?.addEventListener('click', async () => {
        const name = (overlayRoot.querySelector('#pl-name')?.value || '').trim();
        const catId = overlayRoot.querySelector('#pl-cat')?.value || editingPlan.category_id;
        const uiFreq = overlayRoot.querySelector('#pl-freq')?.value || 'monthly_dated';
        const freq = uiFreq === 'weekly' ? 'weekly' : 'monthly';
        const val = parseMoneyInput(overlayRoot.querySelector('#pl-amt')?.value);
        if (!name || val <= 0) {
          showToast('Ingresa un nombre y un valor mayor a COP$0');
          return;
        }
        const dayInputVal = overlayRoot.querySelector('#pl-day')?.value;
        const payload = {
          ...editingPlan,
          name,
          category_id: catId,
          frequency: freq,
          amount: val,
          weekly_base: freq === 'weekly' ? val : null,
          weekday: freq === 'weekly' ? Number(overlayRoot.querySelector('#pl-weekday')?.value || 1) : null,
          pay_day:
            uiFreq === 'monthly_dated' && dayInputVal
              ? Math.min(31, Math.max(1, Number(dayInputVal)))
              : null,
        };
        delete payload._uiFreq;
        await upsertPlannedItem(payload);
        editingPlan = null;
        await resyncNotifications?.();
        showToast('Planeado guardado y avisos actualizados');
        onChanged?.();
        render();
      });
    }
  };

  const render = () => {
    overlayRoot.classList.add('is-open');
    overlayRoot.setAttribute('aria-hidden', 'false');
    if (subScreen === 'planned') renderPlannedScreen();
    else if (subScreen === 'calc3d') renderCalc3dParamsScreen();
    else if (subScreen === 'notifications') renderNotificationsScreen();
    else if (subScreen === 'backup') renderBackupScreen();
    else renderMain();
  };

  render();
  return close;
}
