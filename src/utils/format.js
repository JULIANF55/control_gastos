/**
 * Utilidades de formato para Colombia (COP$ sin decimales) y fechas en español.
 */

const MONTHS_SHORT = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
const MONTHS_LONG = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];

/**
 * Formatea un entero en pesos colombianos sin decimales: COP$1.250.000
 */
export function formatCOP(value, { signed = false } = {}) {
  const num = Math.round(Number(value) || 0);
  const absFormatted = Math.abs(num)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  if (num < 0) return `-COP$${absFormatted}`;
  if (signed && num > 0) return `+COP$${absFormatted}`;
  return `COP$${absFormatted}`;
}

export function getMonthShortLabel(year, monthIndex) {
  return `${MONTHS_SHORT[monthIndex]} ${year}`;
}

export function getMonthLongLabel(year, monthIndex) {
  const name = MONTHS_LONG[monthIndex];
  return `${name.charAt(0).toUpperCase() + name.slice(1)} de ${year}`;
}

export function formatDayMonth(monthIndex, day) {
  return `${Number(day)} de ${MONTHS_LONG[monthIndex]}`;
}

export function formatNumberDots(value) {
  const num = Math.max(0, Math.round(Number(value) || 0));
  return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function parseMoneyInput(raw) {
  const digits = String(raw || '').replace(/\D+/g, '');
  if (!digits) return 0;
  return Math.min(999999999999, parseInt(digits, 10) || 0);
}

export function formatCompactCOP(value) {
  const num = Math.round(Number(value) || 0);
  if (num >= 1000000) {
    const m = (num / 1000000).toFixed(num % 1000000 === 0 ? 0 : 1).replace('.', ',');
    return `$${m}M`;
  }
  if (num >= 1000) {
    return `$${Math.round(num / 1000)}k`;
  }
  return `$${num}`;
}

export function addMonthsToDate(months) {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() + Math.max(1, Math.ceil(months)));
  return {
    year: d.getFullYear(),
    month: d.getMonth(),
    iso: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`,
    label: `${MONTHS_LONG[d.getMonth()]} de ${d.getFullYear()}`,
  };
}

export function formatISODate(year, monthIndex, day) {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function getTodayISO() {
  const d = new Date();
  return formatISODate(d.getFullYear(), d.getMonth(), d.getDate());
}

const WEEKDAY_NAMES = ['', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

export function getWeekdayLabel(weekdayMon1to7) {
  return WEEKDAY_NAMES[Number(weekdayMon1to7)] || 'Lunes';
}

/**
 * Devuelve todos los días del mes que caen en el día de la semana indicado
 * (1 = Lunes ... 7 = Domingo). Usado para pagos semanales cada semana.
 */
export function getWeekdayDatesInMonth(year, monthIndex, weekdayMon1to7) {
  const target = Math.min(7, Math.max(1, Number(weekdayMon1to7) || 1));
  const totalDays = getDaysInMonth(year, monthIndex);
  const result = [];
  for (let d = 1; d <= totalDays; d++) {
    const jsDay = new Date(year, monthIndex, d).getDay();
    const mon1to7 = jsDay === 0 ? 7 : jsDay;
    if (mon1to7 === target) result.push(d);
  }
  return result;
}

/**
 * Suma días exactos de calendario a una fecha ISO YYYY-MM-DD (útil para CDT 30 días).
 */
export function addDaysISO(isoDate, days = 30) {
  const [y, m, d] = String(isoDate || getTodayISO()).split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + Number(days || 0));
  return formatISODate(dt.getFullYear(), dt.getMonth(), dt.getDate());
}

/**
 * Suma meses a una fecha ISO YYYY-MM-DD (útil para ciclos semestrales de 6 meses).
 */
export function addMonthsToISO(isoDate, months = 6) {
  const [y, m, d] = String(isoDate || getTodayISO()).split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1 + Number(months || 0), d || 1);
  return formatISODate(dt.getFullYear(), dt.getMonth(), dt.getDate());
}

/**
 * Diferencia en días enteros (targetIso - baseIso). Negativo si ya venció.
 */
export function diffDaysISO(targetIso, baseIso = getTodayISO()) {
  if (!targetIso) return null;
  const [ty, tm, td] = String(targetIso).split('-').map(Number);
  const [by, bm, bd] = String(baseIso).split('-').map(Number);
  const t = new Date(ty, (tm || 1) - 1, td || 1);
  const b = new Date(by, (bm || 1) - 1, bd || 1);
  return Math.round((t.getTime() - b.getTime()) / 86400000);
}

/**
 * Meses restantes (mínimo 1) desde hoy hasta una fecha ISO YYYY-MM-DD.
 */
export function monthsRemainingUntilISO(targetIso) {
  if (!targetIso) return 1;
  const [ty, tm, td] = String(targetIso).split('-').map(Number);
  const nowD = new Date();
  const diffMonths = (ty - nowD.getFullYear()) * 12 + ((tm - 1) - nowD.getMonth()) + (td >= nowD.getDate() ? 0 : -1);
  return Math.max(1, diffMonths);
}

/**
 * Formatea YYYY-MM-DD como "25 de diciembre de 2026".
 */
export function formatFullDateISO(isoDate) {
  if (!isoDate) return 'Sin fecha';
  const [y, m, d] = String(isoDate).split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  return `${d} de ${MONTHS_LONG[m - 1]} de ${y}`;
}

export function shiftMonth(year, monthIndex, delta) {
  const d = new Date(year, monthIndex + delta, 1);
  return { year: d.getFullYear(), month: d.getMonth() };
}

/**
 * Ajusta días 29-31 al último día real del mes (ej: 31 -> 28/29 en febrero, 30 en abril).
 */
export function clampDayToMonth(year, monthIndex, day) {
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  return Math.min(Math.max(1, Number(day) || 1), daysInMonth);
}

export function getDaysInMonth(year, monthIndex) {
  return new Date(year, monthIndex + 1, 0).getDate();
}

/**
 * Devuelve el día de la semana empezando en Lunes = 0 ... Domingo = 6.
 */
export function getFirstWeekdayMonday(year, monthIndex) {
  const jsDay = new Date(year, monthIndex, 1).getDay();
  return (jsDay + 6) % 7;
}
