/**
 * Soporte 100% offline para logos personalizados que el usuario coloque en Referencias/logos/.
 * Durante el build, Vite copia esos archivos a ./logos/ y genera ./logos/manifest.json.
 * Si no hay logo para una marca o banco, la app usa tarjetas con color y nombre.
 */

let manifestCache = null;

export async function loadCustomLogosManifest() {
  if (manifestCache !== null) return manifestCache;
  try {
    const res = await fetch('./logos/manifest.json');
    if (res.ok) {
      manifestCache = await res.json();
      return manifestCache;
    }
  } catch {
    // Offline fallback sin logos personalizados
  }
  manifestCache = {};
  return manifestCache;
}

export function getCustomLogoUrl(nameOrKey) {
  if (!manifestCache || !nameOrKey) return null;
  const normalized = String(nameOrKey)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return manifestCache[normalized] || null;
}

/**
 * Devuelve un badge HTML con logo personalizado si existe en Referencias/logos,
 * o una insignia limpia con iniciales y color de marca.
 */
export function renderBrandBadge(name, { bg = '#1864EB', fg = '#FFFFFF', shortLabel = '', size = 36 } = {}) {
  const customUrl = getCustomLogoUrl(name);
  if (customUrl) {
    return `<span class="brand-badge brand-badge--img" style="width:${size}px;height:${size}px;"><img src="${customUrl}" alt="${name}" /></span>`;
  }
  const letters = shortLabel || name.trim().slice(0, 2).toUpperCase();
  return `<span class="brand-badge" style="width:${size}px;height:${size}px;background:${bg};color:${fg};">${letters}</span>`;
}
