import { addDaysISO, diffDaysISO, getTodayISO } from './format.js';

export const MOTO_MAINTENANCE_TYPES = [
  { id: 'aceite', label: 'Aceite', icon: 'wrench', color: '#D97706' },
  { id: 'kit_arrastre', label: 'Kit de arrastre', icon: 'wrench', color: '#2563EB' },
  { id: 'llantas', label: 'Llantas', icon: 'bike', color: '#0F766E' },
  { id: 'frenos', label: 'Frenos', icon: 'shield-alert', color: '#DC2626' },
  { id: 'filtro_aire', label: 'Filtro de aire', icon: 'sparkles', color: '#0284C7' },
  { id: 'bujia', label: 'Bujía', icon: 'zap', color: '#7C3AED' },
  { id: 'bateria', label: 'Batería', icon: 'zap', color: '#059669' },
  { id: 'otro', label: 'Otro', icon: 'wrench', color: '#475569' },
];

export function getMotoTypeMeta(typeId) {
  return MOTO_MAINTENANCE_TYPES.find((t) => t.id === typeId) || MOTO_MAINTENANCE_TYPES[MOTO_MAINTENANCE_TYPES.length - 1];
}

/**
 * Ordena registros de bitácora por más reciente (fecha conocida primero, luego km, luego created_at).
 */
export function sortMotoLogsDesc(logs = []) {
  return [...logs].sort((a, b) => {
    const da = !a.date_unknown && a.date ? a.date : '';
    const db = !b.date_unknown && b.date ? b.date : '';
    if (da && db && da !== db) return db.localeCompare(da);
    if (da && !db) return -1;
    if (!da && db) return 1;
    const ka = !a.km_unknown && a.km !== null && a.km !== undefined ? Number(a.km) : -1;
    const kb = !b.km_unknown && b.km !== null && b.km !== undefined ? Number(b.km) : -1;
    if (ka !== kb) return kb - ka;
    return String(b.created_at || '').localeCompare(String(a.created_at || ''));
  });
}

/**
 * Calcula historial y estado de recordatorios por cada tipo de mantenimiento.
 * - Sin valores por defecto de intervalos: solo evalúa los definidos por el usuario.
 * - Avisa cuando falte menos del 10% del intervalo de kilometraje (o vencido).
 */
export function computeMotoStatus({ odometer, logs = [], reminders = [], todayIso = getTodayISO() }) {
  const currentKm = Number(odometer?.km) || 0;
  const sortedLogs = sortMotoLogsDesc(logs);
  const remMap = new Map(reminders.filter((r) => r.active !== 0).map((r) => [r.type, r]));

  const byType = MOTO_MAINTENANCE_TYPES.map((typeMeta) => {
    const typeLogs = sortedLogs.filter((l) => l.type === typeMeta.id);
    const lastLog = typeLogs[0] || null;
    const lastKnownKmLog = typeLogs.find((l) => !l.km_unknown && l.km !== null && l.km !== undefined) || null;
    const lastKnownDateLog = typeLogs.find((l) => !l.date_unknown && l.date) || null;

    const kmSinceLast =
      lastKnownKmLog && currentKm > 0
        ? Math.max(0, currentKm - Number(lastKnownKmLog.km))
        : null;

    const rem = remMap.get(typeMeta.id) || null;
    let computed = null;

    if (rem) {
      const mode = rem.mode || 'km';
      let kmRemaining = null;
      let targetKm = null;
      let kmLowWarning = false;
      let kmOverdue = false;

      if ((mode === 'km' || mode === 'both') && Number(rem.interval_km) > 0) {
        const intervalKm = Number(rem.interval_km);
        const baseKm = lastKnownKmLog ? Number(lastKnownKmLog.km) : currentKm;
        targetKm = baseKm + intervalKm;
        kmRemaining = targetKm - currentKm;
        kmOverdue = kmRemaining <= 0;
        // Menos del 10% restante del intervalo definido por el usuario
        kmLowWarning = kmRemaining > 0 && kmRemaining < intervalKm * 0.1;
      }

      let daysRemaining = null;
      let nextDueDate = null;
      let dateOverdue = false;

      if (mode === 'date' || mode === 'both') {
        if (rem.due_date) {
          nextDueDate = rem.due_date;
        } else if (Number(rem.interval_days) > 0 && lastKnownDateLog?.date) {
          nextDueDate = addDaysISO(lastKnownDateLog.date, Number(rem.interval_days));
        }
        if (nextDueDate) {
          daysRemaining = diffDaysISO(nextDueDate, todayIso);
          dateOverdue = daysRemaining <= 0;
        }
      }

      const overdue = kmOverdue || dateOverdue;
      const parts = [];
      if (kmRemaining !== null) {
        parts.push(
          kmRemaining <= 0
            ? `Vencido hace ${Math.abs(kmRemaining).toLocaleString('es-CO')} km`
            : `Faltan ${kmRemaining.toLocaleString('es-CO')} km`
        );
      }
      if (daysRemaining !== null) {
        parts.push(
          daysRemaining < 0
            ? `Vencido hace ${Math.abs(daysRemaining)} días`
            : daysRemaining === 0
              ? 'Vence hoy'
              : `Faltan ${daysRemaining} días`
        );
      }

      computed = {
        reminder: rem,
        type: typeMeta.id,
        typeLabel: typeMeta.label,
        mode,
        intervalKm: Number(rem.interval_km) || null,
        intervalDays: Number(rem.interval_days) || null,
        targetKm,
        kmRemaining,
        nextDueDate,
        daysRemaining,
        overdue,
        kmLowWarning,
        statusText: parts.length > 0 ? parts.join(' · ') : 'Esperando registro base (fecha o km)',
        cycleKey: `${targetKm ?? 'no-km'}_${nextDueDate ?? 'no-date'}`,
      };
    }

    return {
      ...typeMeta,
      logsCount: typeLogs.length,
      lastLog,
      lastKnownKmLog,
      lastKnownDateLog,
      kmSinceLast,
      computed,
    };
  });

  const activeReminders = byType.filter((t) => t.computed).map((t) => t.computed);
  const lowKmAlerts = activeReminders.filter((r) => r.overdue || r.kmLowWarning);

  return {
    currentKm,
    byType,
    activeReminders,
    lowKmAlerts,
  };
}
