import './styles/tokens.css';
import './styles/main.css';
import './styles/onboarding.css';

import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { initDatabase, isOnboardingCompleted } from './db/database.js';
import { initTheme } from './state/theme.js';
import { loadCustomLogosManifest } from './utils/logos.js';
import { icon } from './utils/icons.js';
import { formatCOP, getMonthLongLabel } from './utils/format.js';
import { mountOnboarding } from './views/onboarding.js';
import { renderMovimientosView } from './views/movimientos.js';
import { renderPatrimonioView } from './views/patrimonio.js';
import { renderMetasView } from './views/metas.js';
import { renderJulifor3DView } from './views/julifor3d.js';
import { renderCalculadoraView } from './views/calculadora.js';
import { openSettingsOverlay } from './views/ajustes.js';
import { showToast } from './components/toast.js';

const TABS = [
  { id: 'patrimonio', label: 'Patrimonio', icon: 'wallet' },
  { id: 'metas', label: 'Metas', icon: 'target' },
  { id: 'movimientos', label: 'Movimientos', icon: 'movements', center: true },
  { id: 'julifor3d', label: 'Julifor3D', icon: 'box' },
  { id: 'calculadora', label: 'Calculadora', icon: 'calculator' },
];

// Pantalla de inicio por defecto: Movimientos (centro)
let activeTab = 'movimientos';
let closeCurrentOverlay = null;
let inOnboarding = false;

const viewContainer = document.getElementById('view-container');
const bottomNav = document.getElementById('bottom-nav');
const overlayRoot = document.getElementById('overlay-root');

function openSettings() {
  closeCurrentOverlay = openSettingsOverlay(overlayRoot, {
    onClose: () => {
      closeCurrentOverlay = null;
    },
    onDataWiped: () => {
      startOnboardingFlow();
    },
  });
}

function openDayPreview({ year, month, day, items = [] }) {
  overlayRoot.classList.add('is-open');
  overlayRoot.setAttribute('aria-hidden', 'false');

  const close = () => {
    overlayRoot.classList.remove('is-open');
    overlayRoot.setAttribute('aria-hidden', 'true');
    overlayRoot.innerHTML = '';
    closeCurrentOverlay = null;
  };
  closeCurrentOverlay = close;

  const listHtml =
    items.length > 0
      ? `<div class="tx-list" style="margin-bottom:14px;">${items
          .map(
            (it) => `
          <div class="tx-item ${it.overdue ? 'tx-item--alert' : ''}">
            <div class="tx-icon" style="background:${it.color};">${icon(it.icon, { size: 18 })}</div>
            <div class="tx-body">
              <div class="tx-title">${it.title}</div>
              <div class="tx-sub">${it.detail}</div>
            </div>
            <div class="tx-right">
              <span class="tx-amount">${formatCOP(it.amount, { signed: it.type === 'income' })}</span>
            </div>
          </div>
        `
          )
          .join('')}</div>`
      : `<p style="font-size:0.86rem;color:var(--text-secondary);margin:0 0 14px;">No hay ítems programados para este día todavía.</p>`;

  overlayRoot.innerHTML = `
    <div class="sheet-backdrop" data-close-backdrop>
      <div class="sheet">
        <div class="sheet-header">
          <h2 class="sheet-title">${day} de ${getMonthLongLabel(year, month).toLowerCase()}</h2>
          <button class="icon-btn" data-close-sheet aria-label="Cerrar">${icon('x', { size: 18 })}</button>
        </div>
        ${listHtml}
        <div class="quick-actions" style="margin-bottom:0;">
          <button class="btn btn--expense" data-day-add="gasto">${icon('minus', { size: 16 })} + Gasto</button>
          <button class="btn btn--income" data-day-add="ingreso">${icon('plus', { size: 16 })} + Ingreso</button>
        </div>
      </div>
    </div>
  `;

  overlayRoot.querySelector('[data-close-sheet]')?.addEventListener('click', close);
  overlayRoot.querySelector('[data-close-backdrop]')?.addEventListener('click', (e) => {
    if (e.target === e.currentTarget) close();
  });
  overlayRoot.querySelectorAll('[data-day-add]').forEach((btn) => {
    btn.addEventListener('click', () => {
      close();
      showToast(`Agregar ${btn.dataset.dayAdd} el día ${day} se activa en la Etapa 3`);
    });
  });
}

function renderBottomNav() {
  bottomNav.style.display = 'grid';
  bottomNav.innerHTML = TABS.map(
    (tab) => `
    <button
      class="nav-item ${tab.center ? 'nav-item--center' : ''} ${activeTab === tab.id ? 'is-active' : ''}"
      data-tab="${tab.id}"
      aria-label="${tab.label}"
      aria-current="${activeTab === tab.id ? 'page' : 'false'}"
    >
      <span class="nav-item__icon">${icon(tab.icon, { size: tab.center ? 21 : 19, strokeWidth: 2.1 })}</span>
      <span>${tab.label}</span>
    </button>
  `
  ).join('');

  bottomNav.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (activeTab === btn.dataset.tab) return;
      activeTab = btn.dataset.tab;
      renderBottomNav();
      renderActiveView();
      viewContainer.scrollTop = 0;
    });
  });
}

async function renderActiveView() {
  const ctx = { openSettings, openDayPreview };
  switch (activeTab) {
    case 'patrimonio':
      await renderPatrimonioView(viewContainer, ctx);
      break;
    case 'metas':
      await renderMetasView(viewContainer, ctx);
      break;
    case 'julifor3d':
      renderJulifor3DView(viewContainer, ctx);
      break;
    case 'calculadora':
      renderCalculadoraView(viewContainer, ctx);
      break;
    case 'movimientos':
    default:
      await renderMovimientosView(viewContainer, ctx);
      break;
  }
}

function startOnboardingFlow() {
  inOnboarding = true;
  bottomNav.style.display = 'none';
  mountOnboarding(viewContainer, {
    onCompleted: async () => {
      inOnboarding = false;
      activeTab = 'movimientos';
      renderBottomNav();
      await renderActiveView();
      viewContainer.scrollTop = 0;
    },
  });
}

async function bootstrap() {
  await initDatabase();
  await Promise.all([initTheme(), loadCustomLogosManifest()]);

  const completed = await isOnboardingCompleted();
  if (!completed) {
    startOnboardingFlow();
  } else {
    inOnboarding = false;
    renderBottomNav();
    await renderActiveView();
  }

  // Botón atrás físico / gesto en Android (Xiaomi)
  if (Capacitor.isNativePlatform()) {
    App.addListener('backButton', ({ canGoBack }) => {
      if (closeCurrentOverlay) {
        closeCurrentOverlay();
        return;
      }
      if (inOnboarding) {
        const backBtn = viewContainer.querySelector('[data-ob-back]');
        if (backBtn && !backBtn.classList.contains('ob-back-btn--hidden')) {
          backBtn.click();
          return;
        }
      }
      if (!inOnboarding && activeTab !== 'movimientos') {
        activeTab = 'movimientos';
        renderBottomNav();
        renderActiveView();
        return;
      }
      if (!canGoBack) {
        App.exitApp();
      }
    });
  }
}

bootstrap();
