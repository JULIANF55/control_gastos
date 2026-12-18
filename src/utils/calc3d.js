/**
 * Motor y preferencias persistentes de la Calculadora de impresión 3D (JuliFor3D).
 * Los parámetros editables se administran desde Ajustes -> Gestión y herramientas
 * y se comparten en tiempo real con la vista JuliFor3D.
 */

export const STORAGE_CALC_KEY = 'jfinanzas_calc3d_prefs';
const STORAGE_V4_MIGRATED_KEY = 'jfinanzas_calc3d_v4_defaults';

export const DEFAULT_CALC_STATE = {
  totalGrams: 30,
  hours: 3,
  minutes: 0,
  multiplier: 'x3', // 'x2' | 'x3' | 'x4' | 'x5'
  // Parámetros editables (en Ajustes -> Gestión y herramientas)
  pricePerKg: 80000,
  watts: 150,
  kwhPrice: 1000,
  wearPerHour: 500,
  packaging: 0,
  failurePct: 20,
  profitPct: 150,
};

/**
 * Factores calibrados de margen de ganancia (escalan proporcionalmente con profitPct, base 150%).
 * Con 3 h, 30 g, $80.000/kg, 150 W, $1.000/kWh, $500/h, $0 empaque, 20% fallos y 150% ganancia:
 * Costo = $5.220 -> x2 = $10.000 | x3 = $12.500 | x4 = $15.000 | x5 = $20.000.
 */
export const MARGIN_MULTIPLIERS = [
  { id: 'x2', label: 'x2', factor: 1.92 },
  { id: 'x3', label: 'x3', factor: 2.4 },
  { id: 'x4', label: 'x4', factor: 2.88 },
  { id: 'x5', label: 'x5', factor: 3.84 },
];

export const FILAMENT_COLOR_PALETTE = [
  { name: 'Blanco', hex: '#F8FAFC' },
  { name: 'Negro', hex: '#1E242B' },
  { name: 'Gris', hex: '#6B7280' },
  { name: 'Plata', hex: '#CBD5E1' },
  { name: 'Rojo', hex: '#DC2626' },
  { name: 'Naranja', hex: '#F97316' },
  { name: 'Amarillo', hex: '#FACC15' },
  { name: 'Dorado', hex: '#CA8A04' },
  { name: 'Verde lima', hex: '#84CC16' },
  { name: 'Verde', hex: '#16A34A' },
  { name: 'Turquesa', hex: '#06B6D4' },
  { name: 'Azul', hex: '#2563EB' },
  { name: 'Azul marino', hex: '#1E3A8A' },
  { name: 'Morado', hex: '#7C3AED' },
  { name: 'Rosa', hex: '#EC4899' },
  { name: 'Café madera', hex: '#92400E' },
  { name: 'Beige piel', hex: '#E6C29F' },
  { name: 'Natural', hex: '#E2E8F0' },
];

export function renderSpoolSvg(colorHex = '#F8FAFC', size = 74) {
  const safeHex = /^#[0-9a-fA-F]{6}$/.test(colorHex) ? colorHex : '#F8FAFC';
  return `
    <svg class="spool-svg" width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="46" fill="#232B38" stroke="#0F172A" stroke-width="2" />
      <circle cx="50" cy="50" r="39" fill="${safeHex}" stroke="rgba(15,23,42,0.38)" stroke-width="1.5" />
      <circle cx="50" cy="50" r="34" fill="none" stroke="rgba(15,23,42,0.16)" stroke-width="1.2" />
      <circle cx="50" cy="50" r="29" fill="none" stroke="rgba(15,23,42,0.16)" stroke-width="1.2" />
      <circle cx="50" cy="50" r="24" fill="none" stroke="rgba(15,23,42,0.16)" stroke-width="1.2" />
      <path d="M 22 36 A 32 32 0 0 1 78 36" fill="none" stroke="rgba(255,255,255,0.35)" stroke-width="3" stroke-linecap="round" />
      <circle cx="50" cy="50" r="43" fill="none" stroke="#334155" stroke-width="4" stroke-dasharray="18 12" />
      <circle cx="50" cy="50" r="18" fill="#1E293B" stroke="#0F172A" stroke-width="2" />
      <circle cx="50" cy="50" r="10" fill="#0B111C" stroke="#475569" stroke-width="1.5" />
      <path d="M 85 62 Q 94 70 92 84" fill="none" stroke="${safeHex}" stroke-width="4.5" stroke-linecap="round" />
      <path d="M 85 62 Q 94 70 92 84" fill="none" stroke="rgba(15,23,42,0.35)" stroke-width="1" stroke-linecap="round" />
    </svg>
  `;
}

export function loadCalcState() {
  try {
    const raw = localStorage.getItem(STORAGE_CALC_KEY);
    const v4Migrated = localStorage.getItem(STORAGE_V4_MIGRATED_KEY) === '1';
    if (!raw) {
      localStorage.setItem(STORAGE_V4_MIGRATED_KEY, '1');
      localStorage.setItem(STORAGE_CALC_KEY, JSON.stringify(DEFAULT_CALC_STATE));
      return { ...DEFAULT_CALC_STATE };
    }
    const parsed = JSON.parse(raw);
    const state = {
      ...DEFAULT_CALC_STATE,
      ...parsed,
    };
    if (!MARGIN_MULTIPLIERS.some((m) => m.id === state.multiplier)) {
      state.multiplier = 'x3';
    }
    if (!v4Migrated) {
      state.pricePerKg = 80000;
      state.watts = 150;
      state.kwhPrice = 1000;
      state.wearPerHour = 500;
      state.packaging = 0;
      state.failurePct = 20;
      state.profitPct = 150;
      state.multiplier = 'x3';
      localStorage.setItem(STORAGE_V4_MIGRATED_KEY, '1');
      localStorage.setItem(STORAGE_CALC_KEY, JSON.stringify(state));
    }
    return state;
  } catch {
    return { ...DEFAULT_CALC_STATE };
  }
}

export function saveCalcState(nextState) {
  try {
    localStorage.setItem(STORAGE_CALC_KEY, JSON.stringify(nextState));
    localStorage.setItem(STORAGE_V4_MIGRATED_KEY, '1');
  } catch {
    // Ignorar errores de cuota
  }
}

export function roundToNearest500(val) {
  if (!val || val <= 0) return 0;
  return Math.round(val / 500) * 500;
}

/**
 * Fórmula pura y verificable de la Calculadora 3D (una sola opción + multiplicadores x2, x3, x4, x5).
 */
export function compute3DPrintCost({
  totalGrams = 0,
  hours = 0,
  minutes = 0,
  multiplier = 'x3',
  pricePerKg = 80000,
  watts = 150,
  kwhPrice = 1000,
  wearPerHour = 500,
  packaging = 0,
  failurePct = 20,
  profitPct = 150,
}) {
  const grams = Math.max(0, Number(totalGrams) || 0);
  const kgPrice = Math.max(0, Number(pricePerKg) || 0);
  const material = (grams * kgPrice) / 1000;

  const totalHours = Math.max(0, Number(hours) || 0) + Math.max(0, Number(minutes) || 0) / 60;
  const energy = (Math.max(0, Number(watts) || 0) / 1000) * totalHours * Math.max(0, Number(kwhPrice) || 0);
  const wear = totalHours * Math.max(0, Number(wearPerHour) || 0);
  const pack = Math.max(0, Number(packaging) || 0);

  const subtotal = material + energy + wear + pack;
  const failPct = Math.max(0, Number(failurePct) || 0);
  const failureCost = subtotal * (failPct / 100);
  const cost = subtotal + failureCost;

  const gainPct = Math.max(0, Number(profitPct) || 0);
  const gainScale = (1 + gainPct / 100) / 2.5; // 1.0 cuando profitPct = 150%

  const pricesByMultiplier = {};
  for (const m of MARGIN_MULTIPLIERS) {
    pricesByMultiplier[m.id] = roundToNearest500(cost * m.factor * gainScale);
  }

  const activeKey = pricesByMultiplier[multiplier] !== undefined ? multiplier : 'x3';
  const suggestedSalePrice = pricesByMultiplier[activeKey] || 0;
  const realProfit = suggestedSalePrice - cost;

  return {
    material,
    energy,
    wear,
    packaging: pack,
    subtotal,
    failurePct: failPct,
    failureCost,
    cost,
    profitPct: gainPct,
    multiplier: activeKey,
    pricesByMultiplier,
    suggestedSalePrice,
    realProfit,
  };
}
