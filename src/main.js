import './styles/tokens.css';
import './styles/main.css';
import './styles/onboarding.css';

import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import {
  initDatabase,
  isOnboardingCompleted,
  getPlannedItems,
  getAccounts,
  getMotoOdometer,
  getMotoLogs,
  getMotoReminders,
  getMotoDocs,
} from './db/database.js';
import { initTheme } from './state/theme.js';
import { loadCustomLogosManifest } from './utils/logos.js';
import { computeMotoStatus } from './utils/moto.js';
import { syncAllAppNotifications } from './utils/notifications.js';
import { icon } from './utils/icons.js';
import { mountOnboarding } from './views/onboarding.js';
import { renderMovimientosView } from './views/movimientos.js';
import { renderPatrimonioView } from './views/patrimonio.js';
import { renderMetasView } from './views/metas.js';
import { renderJulifor3DView } from './views/julifor3d.js';
import { renderCalculadoraView } from './views/calculadora.js';
import { openSettingsOverlay } from './views/ajustes.js';
import { openMotoOverlay } from './views/moto.js';

// Menú inferior exacto de 5 pestañas (Mi moto accede desde Ajustes y Transporte)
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

function setCloseOverlay(fn) {
  closeCurrentOverlay = fn;
}

async function resyncNotifications() {
  try {
    const [plannedItems, accounts, odometer, motoLogs, motoReminders, motoDocs] = await Promise.all([
      getPlannedItems(),
      getAccounts(),
      getMotoOdometer(),
      getMotoLogs(),
      getMotoReminders(),
      getMotoDocs(),
    ]);
    const motoStatus = computeMotoStatus({ odometer, logs: motoLogs, reminders: motoReminders });
    return await syncAllAppNotifications({
      plannedItems,
      accounts,
      odometer,
      motoDocs,
      computedMotoReminders: motoStatus.activeReminders,
    });
  } catch {
    return { scheduled: 0, granted: false };
  }
}

function openMoto() {
  closeCurrentOverlay = openMotoOverlay(overlayRoot, {
    onClose: () => {
      closeCurrentOverlay = null;
    },
    onChanged: () => {
      renderActiveView();
    },
    resyncNotifications,
  });
}

function openSettings() {
  closeCurrentOverlay = openSettingsOverlay(overlayRoot, {
    onClose: () => {
      closeCurrentOverlay = null;
    },
    onDataWiped: () => {
      startOnboardingFlow();
    },
    onChanged: () => {
      renderActiveView();
    },
    onOpenMoto: () => {
      openMoto();
    },
    resyncNotifications,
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
  const ctx = { openSettings, openMoto, overlayRoot, setCloseOverlay, resyncNotifications };
  switch (activeTab) {
    case 'patrimonio':
      await renderPatrimonioView(viewContainer, ctx);
      break;
    case 'metas':
      await renderMetasView(viewContainer, ctx);
      break;
    case 'julifor3d':
      await renderJulifor3DView(viewContainer, ctx);
      break;
    case 'calculadora':
      await renderCalculadoraView(viewContainer, ctx);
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
      await resyncNotifications();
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
    resyncNotifications();
  }

  // Botón atrás físico / gesto en Android (Xiaomi)
  if (Capacitor.isNativePlatform()) {
    App.addListener('backButton', ({ canGoBack }) => {
      if (closeCurrentOverlay) {
        closeCurrentOverlay();
        return;
      }
      if (inOnboarding) {
        const modalClose = viewContainer.querySelector('[data-modal-close]');
        if (modalClose) {
          modalClose.click();
          return;
        }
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
