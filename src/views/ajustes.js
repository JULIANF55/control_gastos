import { icon } from '../utils/icons.js';
import { ACCENT_OPTIONS, applyTheme, getSavedAccent, getSavedTheme } from '../state/theme.js';
import { isUsingNativeSQLite, wipeAllData } from '../db/database.js';
import { showToast } from '../components/toast.js';

export function openSettingsOverlay(overlayRoot, { onClose, onDataWiped }) {
  let currentTheme = getSavedTheme();
  let currentAccent = getSavedAccent();
  let wipeStep = 0; // 0 = cerrado, 1 = primera confirmación, 2 = segunda confirmación

  const render = () => {
    overlayRoot.classList.add('is-open');
    overlayRoot.setAttribute('aria-hidden', 'false');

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
              <span class="section-meta">Etapas 3–6</span>
            </div>

            <button class="settings-row" data-soon="Edición de salario, gastos, cuentas y metas (Etapas 3–4)">
              <span class="settings-row__left">
                <span class="settings-row__icon">${icon('wallet', { size: 18 })}</span>
                <span>
                  <div class="settings-row__title">Editar salario, gastos, cuentas y metas</div>
                  <div class="settings-row__desc">Ajusta lo planeado y tus cuentas reales</div>
                </span>
              </span>
              ${icon('chevron-right', { size: 18 })}
            </button>

            <button class="settings-row" data-soon="Recordatorios de SOAT, tecnomecánica y mantenimiento (Etapa 6)">
              <span class="settings-row__left">
                <span class="settings-row__icon">${icon('wrench', { size: 18 })}</span>
                <span>
                  <div class="settings-row__title">Moto: SOAT, tecnomecánica y mantenimiento</div>
                  <div class="settings-row__desc">Alertas locales sin internet</div>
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
            JFinanzas v0.2.1 · Etapa 2 (Ajustes de configuración inicial y SQLite)<br />
            Base de datos: ${isUsingNativeSQLite() ? 'SQLite nativo activo' : 'Modo web local'} · Capacitor 8 · API 36
          </div>
        </div>
      </div>
      ${wipeModalHtml}
    `;

    overlayRoot.querySelector('[data-action="close-settings"]')?.addEventListener('click', close);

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

  const close = () => {
    overlayRoot.classList.remove('is-open');
    overlayRoot.setAttribute('aria-hidden', 'true');
    overlayRoot.innerHTML = '';
    onClose?.();
  };

  render();
  return close;
}
