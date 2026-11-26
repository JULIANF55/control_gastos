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
