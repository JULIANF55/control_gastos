import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import {
  addDaysISO,
  clampDayToMonth,
  formatCOP,
  formatFullDateISO,
  formatISODate,
  getWeekdayDatesInMonth,
  shiftMonth,
} from './format.js';

// Rangos determinísticos de IDs (evita colisiones y duplicados):
// 10000-49999: Pagos planeados, salario y vencimientos de CDT
// 70100-70399: Mi moto — SOAT y Tecnomecánica (30d, 7d y mismo día)
// 80000-89999: Recordatorios de Notas
const DOC_BASE_ID = {
  soat: 70100,
  tecnomecanica: 70200,
};
function hashKey(str, base, mod = 19000) {
  let h = 0;
  const s = String(str || '');
  for (let i = 0; i < s.length; i++) {
    h = (h * 31 + s.charCodeAt(i)) % mod;
  }
  return base + h;
}

function makeLocalDateTime(isoDateTime) {
  if (!isoDateTime) return null;
  const s = String(isoDateTime).trim();
  const [datePart, timePart = '09:00'] = s.split('T');
  const [y, m, d] = String(datePart).split('-').map(Number);
  const [hh, mm] = String(timePart).split(':').map(Number);
  if (!y || !m || !d) return null;
  const dt = new Date(y, m - 1, d, Number.isFinite(hh) ? hh : 9, Number.isFinite(mm) ? mm : 0, 0, 0);
  if (dt.getTime() <= Date.now()) return null;
  return dt;
}

function makeLocalDateAt9AM(isoDate) {
  if (!isoDate) return null;
  const [y, m, d] = String(isoDate).split('-').map(Number);
  if (!y || !m || !d) return null;
  const dt = new Date(y, m - 1, d, 9, 0, 0, 0);
  if (dt.getTime() <= Date.now()) return null;
  return dt;
}

export async function getNotificationPermissionStatus() {
  if (!Capacitor.isNativePlatform()) return 'granted';
  try {
    const perm = await LocalNotifications.checkPermissions();
    return perm.display || 'prompt';
  } catch {
    return 'denied';
  }
}

export async function ensureNotificationPermission() {
  if (!Capacitor.isNativePlatform()) return true;
  try {
    const perm = await LocalNotifications.checkPermissions();
    if (perm.display === 'granted') return true;
    const req = await LocalNotifications.requestPermissions();
    return req.display === 'granted';
  } catch {
    return false;
  }
}

export async function sendTestNotification() {
  if (!Capacitor.isNativePlatform()) return true;
  const granted = await ensureNotificationPermission();
  if (!granted) return false;
  await LocalNotifications.schedule({
    notifications: [
      {
        id: 99001,
        title: 'JFinanzas · Notificaciones activas',
        body: 'Si ves este aviso, tu Xiaomi ya permite recordatorios locales de pagos, CDT y Notas.',
        schedule: { at: new Date(Date.now() + 2500) },
      },
    ],
  });
  return true;
}

/**
 * Reprograma TODAS las notificaciones locales de JFinanzas:
 * - Día antes y mismo día para pagos planeados (regla 29-31 al último día del mes corto) y salario
 * - Día antes y mismo día para vencimiento real de CDTs creados
 * - Recordatorios exactos de Notas (fecha y hora elegidas por el usuario)
 */
export async function syncAllAppNotifications({
  plannedItems = [],
  accounts = [],
  notes = [],
  motoDocs = [],
}) {
  if (!Capacitor.isNativePlatform()) return { scheduled: 0, granted: true };
  const granted = await ensureNotificationPermission();
  if (!granted) return { scheduled: 0, granted: false };

  try {
    const pending = await LocalNotifications.getPending();
    const toCancel = (pending.notifications || [])
      .filter((n) => Number(n.id) >= 10000 && Number(n.id) < 90000)
      .map((n) => ({ id: n.id }));
    if (toCancel.length > 0) {
      await LocalNotifications.cancel({ notifications: toCancel });
    }

    const notifications = [];
    const seenIds = new Set();
    const pushUnique = (notif) => {
      if (seenIds.has(notif.id)) return;
      seenIds.add(notif.id);
      notifications.push(notif);
    };

    const now = new Date();
    const monthsToSchedule = [
      { year: now.getFullYear(), month: now.getMonth() },
      shiftMonth(now.getFullYear(), now.getMonth(), 1),
    ];

    // 1. Pagos planeados y salario (día antes y mismo día; días 29-31 ajustados al último día del mes)
    for (const item of plannedItems) {
      if (item.active === 0) continue;

      if (item.frequency === 'weekly') {
        const weeklyAmt = Math.round(Number(item.weekly_base) || Number(item.amount) / 4.33);
        const weekday = Number(item.weekday) || 1;
        for (const ym of monthsToSchedule) {
          const days = getWeekdayDatesInMonth(ym.year, ym.month, weekday);
          for (const d of days) {
            const iso = formatISODate(ym.year, ym.month, d);
            const dayBefore = addDaysISO(iso, -1);

            const atBefore = makeLocalDateAt9AM(dayBefore);
            if (atBefore) {
              pushUnique({
                id: hashKey(`w_pre_${item.id}_${iso}`, 10000),
                title: `Mañana: ${item.name}`,
                body: `Pago semanal planeado de ${formatCOP(weeklyAmt)} (${formatFullDateISO(iso)}).`,
                schedule: { at: atBefore },
              });
            }
            const atSame = makeLocalDateAt9AM(iso);
            if (atSame) {
              pushUnique({
                id: hashKey(`w_day_${item.id}_${iso}`, 20000),
                title: `Hoy: ${item.name}`,
                body: `Recuerda marcar tu pago semanal de ${formatCOP(weeklyAmt)}.`,
                schedule: { at: atSame },
              });
            }
          }
        }
        continue;
      }

      if (!item.pay_day) continue;
      for (const ym of monthsToSchedule) {
        const realDay = clampDayToMonth(ym.year, ym.month, Number(item.pay_day));
        const iso = formatISODate(ym.year, ym.month, realDay);
        const dayBefore = addDaysISO(iso, -1);
        const isSalary = item.type === 'income';

        const atBefore = makeLocalDateAt9AM(dayBefore);
        if (atBefore) {
          pushUnique({
            id: hashKey(`m_pre_${item.id}_${iso}`, 10000),
            title: isSalary ? `Mañana recibes: ${item.name}` : `Mañana vence: ${item.name}`,
            body: `${formatCOP(item.amount)} programado para el ${formatFullDateISO(iso)}.`,
            schedule: { at: atBefore },
          });
        }

        const atSame = makeLocalDateAt9AM(iso);
        if (atSame) {
          pushUnique({
            id: hashKey(`m_day_${item.id}_${iso}`, 20000),
            title: isSalary ? `Hoy: ${item.name}` : `Hoy vence: ${item.name}`,
            body: isSalary
              ? `Abre JFinanzas y pulsa "Marcar como recibido" (${formatCOP(item.amount)}).`
              : `Recuerda pagar ${item.name} (${formatCOP(item.amount)}) y marcarlo como pagado.`,
            schedule: { at: atSame },
          });
        }
      }
    }

    // 2. Vencimiento real de cada CDT (día antes y el mismo día)
    for (const acc of accounts) {
      if (acc.type !== 'cdt' || !acc.cdt_maturity_date) continue;
      const iso = acc.cdt_maturity_date;
      const dayBefore = addDaysISO(iso, -1);

      const atBefore = makeLocalDateAt9AM(dayBefore);
      if (atBefore) {
        pushUnique({
          id: hashKey(`cdt_pre_${acc.id}_${iso}`, 30000),
          title: `Mañana vence ${acc.name}`,
          body: `Tu ${acc.name} vence el ${formatFullDateISO(iso)}. Prepara el aporte y los rendimientos.`,
          schedule: { at: atBefore },
        });
      }
      const atSame = makeLocalDateAt9AM(iso);
      if (atSame) {
        pushUnique({
          id: hashKey(`cdt_day_${acc.id}_${iso}`, 40000),
          title: `Hoy vence ${acc.name}`,
          body: `Renueva tu ${acc.name}, registra el aporte como transferencia y los rendimientos aparte del salario.`,
          schedule: { at: atSame },
        });
      }
    }

    // 3. Mi moto — SOAT y Tecnomecánica (30 días antes, 7 días antes y el mismo día)
    for (const doc of motoDocs || []) {
      if (!doc.due_date) continue;
      const baseId = DOC_BASE_ID[doc.doc_type] || 70300;
      const label = doc.doc_type === 'soat' ? 'SOAT' : 'Tecnomecánica';
      const dateFormatted = formatFullDateISO(doc.due_date);

      const offsets = [
        { daysBefore: 30, id: baseId + 1, title: `${label} vence en 30 días`, body: `Tu ${label} vence el ${dateFormatted}. Planea la renovación con tiempo.` },
        { daysBefore: 7, id: baseId + 2, title: `${label} vence en 7 días`, body: `Faltan 7 días para el vencimiento de tu ${label} (${dateFormatted}).` },
        { daysBefore: 0, id: baseId + 3, title: `${label} vence HOY`, body: `Hoy (${dateFormatted}) vence tu ${label}.` },
      ];

      for (const item of offsets) {
        const targetIso = addDaysISO(doc.due_date, -item.daysBefore);
        const at = makeLocalDateAt9AM(targetIso);
        if (at) {
          pushUnique({
            id: item.id,
            title: item.title,
            body: item.body,
            schedule: { at },
          });
        }
      }
    }

    // 4. Recordatorios de Notas (fecha y hora exacta)
    for (const note of notes || []) {
      if (!note.reminder_enabled || !note.reminder_at) continue;
      const at = makeLocalDateTime(note.reminder_at);
      if (at) {
        pushUnique({
          id: hashKey(`note_${note.id}_${note.reminder_at}`, 80000, 9000),
          title: `Nota · ${note.title || 'Recordatorio'}`,
          body: (note.content || 'Tienes un recordatorio en JFinanzas.').slice(0, 140),
          schedule: { at },
        });
      }
    }

    // Android admite hasta ~50 alarmas simultáneas con comodidad; ordenamos por fecha más próxima
    const dated = notifications
      .filter((n) => n.schedule?.at)
      .sort((a, b) => a.schedule.at.getTime() - b.schedule.at.getTime())
      .slice(0, 48);
    const repeating = notifications.filter((n) => !n.schedule?.at);
    const finalBatch = [...repeating, ...dated];

    if (finalBatch.length > 0) {
      await LocalNotifications.schedule({ notifications: finalBatch });
    }
    return { scheduled: finalBatch.length, granted: true };
  } catch {
    return { scheduled: 0, granted: false };
  }
}

/**
 * Dispara notificación inmediata cuando al actualizar el kilometraje
 * algún mantenimiento tiene menos del 10% restante (o ya está vencido).
 */
export async function notifyMotoLowKmAlerts(alerts = []) {
  if (!Capacitor.isNativePlatform() || alerts.length === 0) return;
  const granted = await ensureNotificationPermission();
  if (!granted) return;

  try {
    const at = new Date(Date.now() + 1500);
    const notifications = alerts.map((a, idx) => ({
      id: 79000 + idx,
      title: a.overdue
        ? `Mi moto · ${a.typeLabel} VENCIDO`
        : `Mi moto · ${a.typeLabel} próximo (<10%)`,
      body: a.overdue
        ? `Se pasó por ${Math.abs(a.kmRemaining).toLocaleString('es-CO')} km. Revísalo pronto.`
        : `Faltan solo ${a.kmRemaining.toLocaleString('es-CO')} km para ${a.typeLabel.toLowerCase()}.`,
      schedule: { at },
    }));
    await LocalNotifications.schedule({ notifications });
  } catch {
    // Ignorar error de notificación
  }
}
