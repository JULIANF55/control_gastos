import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import { getSetting, setSetting } from '../db/database.js';

const STORAGE_THEME_KEY = 'jfinanzas_theme';
const STORAGE_ACCENT_KEY = 'jfinanzas_accent';

export const ACCENT_OPTIONS = [
  { id: 'blue', label: 'Azul Lobo', swatch: '#1864EB' },
  { id: 'sage', label: 'Verde Salvia', swatch: '#2A7B56' },
  { id: 'amber', label: 'Dorado', swatch: '#A86B00' },
  { id: 'purple', label: 'Morado', swatch: '#6842D6' },
  { id: 'teal', label: 'Turquesa', swatch: '#0D8088' },
];

export function getSavedTheme() {
  const saved = localStorage.getItem(STORAGE_THEME_KEY);
  return saved === 'dark' ? 'dark' : 'light';
}

export function getSavedAccent() {
  const saved = localStorage.getItem(STORAGE_ACCENT_KEY);
  return ACCENT_OPTIONS.some((a) => a.id === saved) ? saved : 'blue';
}

export async function applyTheme(theme, accent, { persistDb = true } = {}) {
  const safeTheme = theme === 'dark' ? 'dark' : 'light';
  const safeAccent = ACCENT_OPTIONS.some((a) => a.id === accent) ? accent : 'blue';

  document.documentElement.setAttribute('data-theme', safeTheme);
  document.documentElement.setAttribute('data-accent', safeAccent);

  localStorage.setItem(STORAGE_THEME_KEY, safeTheme);
  localStorage.setItem(STORAGE_ACCENT_KEY, safeAccent);

  if (persistDb) {
    try {
      await setSetting('theme', safeTheme);
      await setSetting('accent', safeAccent);
    } catch {
      // Si la DB aún no se abre, localStorage conserva la preferencia
    }
  }

  const bgHex = safeTheme === 'dark' ? '#0B111C' : '#FAF3E8';
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute('content', bgHex);

  if (Capacitor.isNativePlatform()) {
    try {
      await StatusBar.setOverlaysWebView({ overlay: false });
      await StatusBar.setBackgroundColor({ color: bgHex });
      await StatusBar.setStyle({
        style: safeTheme === 'dark' ? Style.Dark : Style.Light,
      });
    } catch {
      // Ignorar si StatusBar no está disponible
    }
  }
}

export async function initTheme() {
  let theme = getSavedTheme();
  let accent = getSavedAccent();
  try {
    const dbTheme = await getSetting('theme', null);
    const dbAccent = await getSetting('accent', null);
    if (dbTheme === 'light' || dbTheme === 'dark') theme = dbTheme;
    if (ACCENT_OPTIONS.some((a) => a.id === dbAccent)) accent = dbAccent;
  } catch {
    // Usar fallback de localStorage
  }
  return applyTheme(theme, accent, { persistDb: false });
}
