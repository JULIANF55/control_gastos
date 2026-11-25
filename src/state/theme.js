import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';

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

export async function applyTheme(theme, accent) {
  const safeTheme = theme === 'dark' ? 'dark' : 'light';
  const safeAccent = ACCENT_OPTIONS.some((a) => a.id === accent) ? accent : 'blue';

  document.documentElement.setAttribute('data-theme', safeTheme);
  document.documentElement.setAttribute('data-accent', safeAccent);

  localStorage.setItem(STORAGE_THEME_KEY, safeTheme);
  localStorage.setItem(STORAGE_ACCENT_KEY, safeAccent);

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
      // Ignorar si StatusBar no está disponible en el entorno actual
    }
  }
}

export function initTheme() {
  return applyTheme(getSavedTheme(), getSavedAccent());
}
