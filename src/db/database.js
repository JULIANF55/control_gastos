import { Capacitor } from '@capacitor/core';
import { CapacitorSQLite, SQLiteConnection } from '@capacitor-community/sqlite';
import { DEFAULT_CATEGORIES, MIGRATIONS } from './schema.js';
import { IS_PUBLIC_WEB } from '../config/edition.js';
import { addDaysISO, addMonthsToISO, getTodayISO } from '../utils/format.js';

const DB_NAME = 'jfinanzas_db';
const WEB_STORE_KEY = 'jfinanzas_web_db_v1';

let sqliteConn = null;
let db = null;
let isNative = false;
let initialized = false;

// Almacén en localStorage SOLO para pruebas en navegador web de escritorio;
// en Android se usa 100% SQLite nativo vía @capacitor-community/sqlite.
let webStore = null;

function createEmptyWebStore() {
  return {
    settings: {},
    accounts: [],
    categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
    planned_items: [],
    transactions: [],
    goals: [],
    products_3d: [],
    print_quotes: [],
    reminders: [],
    moto_odometer: { id: 1, km: 0, updated_date: null, weekly_reminder: 0, updated_at: new Date().toISOString() },
    moto_logs: [],
    moto_reminders: [],
    moto_docs: [],
    filaments: [],
    note_groups: [],
    notes: [],
  };
}

function loadWebStore() {
  try {
    const raw = localStorage.getItem(WEB_STORE_KEY);
    if (!raw) {
      webStore = createEmptyWebStore();
      saveWebStore();
      return;
    }
    const parsed = JSON.parse(raw);
    webStore = {
      ...createEmptyWebStore(),
      ...parsed,
    };
    // Asegurar categorías por defecto nuevas (ej: cdt_yield)
    const existingCatIds = new Set((webStore.categories || []).map((c) => c.id));
    for (const cat of DEFAULT_CATEGORIES) {
      if (!existingCatIds.has(cat.id)) {
        webStore.categories.push({ ...cat });
      }
    }
  } catch {
    webStore = createEmptyWebStore();
  }
}

function saveWebStore() {
  try {
    localStorage.setItem(WEB_STORE_KEY, JSON.stringify(webStore));
  } catch {
    // Ignorar errores de cuota
  }
}

async function seedDefaultCategoriesNative() {
  for (const cat of DEFAULT_CATEGORIES) {
    await db.run(
      `INSERT OR IGNORE INTO categories (id, name, type, color, icon, is_default, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [cat.id, cat.name, cat.type, cat.color, cat.icon, cat.is_default, cat.sort_order]
    );
  }
}

async function cleanupDefaultEmptyCdtsWebOnce() {
  if (webStore.settings.cdt_cleanup_v6 === '1') return;
  const legacyIds = new Set(['acc_cdt_negocio', 'acc_cdt_estudio', 'acc_cdt_bancolombia']);
  const usedIds = new Set();
  for (const tx of webStore.transactions || []) {
    if (tx.account_id) usedIds.add(tx.account_id);
    if (tx.to_account_id) usedIds.add(tx.to_account_id);
  }
  const deactivated = new Set();
  for (const acc of webStore.accounts || []) {
    if (acc.type === 'cdt' && legacyIds.has(acc.id) && Number(acc.balance || 0) === 0 && !usedIds.has(acc.id)) {
      acc.active = 0;
      deactivated.add(acc.id);
    }
  }
  if (deactivated.size > 0) {
    for (const g of webStore.goals || []) {
      if (g.account_id && deactivated.has(g.account_id)) g.account_id = null;
    }
  }
  webStore.settings.cdt_cleanup_v6 = '1';
  saveWebStore();
}

async function getSettingRaw(key, fallback = null) {
  if (!isNative) {
    return Object.prototype.hasOwnProperty.call(webStore.settings, key)
      ? webStore.settings[key]
      : fallback;
  }
  const res = await db.query(`SELECT value FROM settings WHERE key = ?`, [key]);
  if (res.values && res.values.length > 0) return res.values[0].value;
  return fallback;
}

async function runNativeMigrations() {
  await db.execute(
    `CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL);`
  );
  const res = await db.query(`SELECT version FROM schema_migrations;`);
  const applied = new Set((res.values || []).map((r) => Number(r.version)));

  for (const migration of MIGRATIONS) {
    if (applied.has(migration.version)) continue;
    for (const sql of migration.statements) {
      await db.execute(sql);
    }
    await db.run(`INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?)`, [
      migration.version,
      new Date().toISOString(),
    ]);
  }

  await seedDefaultCategoriesNative();
  if (!IS_PUBLIC_WEB) await ensureDefaultWhiteFilament();
}

export async function initDatabase() {
  if (initialized) return;

  isNative = Capacitor.isNativePlatform();

  if (!isNative) {
    loadWebStore();
    initialized = true;
    await cleanupDefaultEmptyCdtsWebOnce();
    if (!IS_PUBLIC_WEB) await ensureDefaultWhiteFilament();
    return;
  }

  sqliteConn = new SQLiteConnection(CapacitorSQLite);
  const consistency = await sqliteConn.checkConnectionsConsistency();
  const isConn = (await sqliteConn.isConnection(DB_NAME, false)).result;

  if (consistency.result && isConn) {
    db = await sqliteConn.retrieveConnection(DB_NAME, false);
  } else {
    db = await sqliteConn.createConnection(DB_NAME, false, 'no-encryption', 1, false);
  }

  await db.open();
  await runNativeMigrations();
  initialized = true;
}

export function isUsingNativeSQLite() {
  return isNative;
}

export async function getSetting(key, fallback = null) {
  await initDatabase();
  return getSettingRaw(key, fallback);
}

export async function setSetting(key, value) {
  await initDatabase();
  const strVal = value === null || value === undefined ? '' : String(value);
  if (!isNative) {
    webStore.settings[key] = strVal;
    saveWebStore();
    return;
  }
  await db.run(
    `INSERT INTO settings (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    [key, strVal]
  );
}

export async function isOnboardingCompleted() {
  const val = await getSetting('onboarding_completed', '0');
  return val === '1';
}

export async function getCategories() {
  await initDatabase();
  if (!isNative) {
    return [...webStore.categories].sort((a, b) => a.sort_order - b.sort_order);
  }
  const res = await db.query(`SELECT * FROM categories ORDER BY sort_order ASC`);
  return res.values || [];
}

export async function getAccounts() {
  await initDatabase();
  if (!isNative) {
    return webStore.accounts.filter((a) => a.active !== 0).sort((a, b) => a.sort_order - b.sort_order);
  }
  const res = await db.query(`SELECT * FROM accounts WHERE active = 1 ORDER BY sort_order ASC`);
  return res.values || [];
}

export async function createAccount(acc) {
  await initDatabase();
  const id = acc.id || `acc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const record = {
    id,
    name: String(acc.name || '').trim(),
    type: acc.type || 'bank',
    balance: Math.round(Number(acc.balance) || 0),
    color: acc.color || '#1864EB',
    gradient: acc.gradient || 'linear-gradient(135deg, #1E293B 0%, #334155 100%)',
    tag: acc.tag || 'Cuenta',
    credit_limit: Math.round(Number(acc.credit_limit) || 0),
    cut_day: acc.cut_day ?? null,
    pay_day: acc.pay_day ?? null,
    cdt_opened: acc.cdt_opened ? 1 : 0,
    cdt_term_months: acc.cdt_term_months ?? null,
    cdt_rate: acc.cdt_rate ?? null,
    cdt_maturity_date: acc.cdt_maturity_date || null,
    active: 1,
    sort_order: acc.sort_order || 20,
  };

  if (!isNative) {
    webStore.accounts.push(record);
    saveWebStore();
    return record;
  }

  await db.run(
    `INSERT INTO accounts (
      id, name, type, balance, color, gradient, tag,
      credit_limit, cut_day, pay_day,
      cdt_opened, cdt_term_months, cdt_rate, cdt_maturity_date,
      active, sort_order
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
    [
      record.id,
      record.name,
      record.type,
      record.balance,
      record.color,
      record.gradient,
      record.tag,
      record.credit_limit,
      record.cut_day,
      record.pay_day,
      record.cdt_opened,
      record.cdt_term_months,
      record.cdt_rate,
      record.cdt_maturity_date,
      record.sort_order,
    ]
  );
  return record;
}

export async function updateAccount(id, updates) {
  await initDatabase();
  if (!isNative) {
    const acc = webStore.accounts.find((a) => a.id === id);
    if (!acc) return null;
    Object.assign(acc, updates);
    if (acc.balance !== undefined) acc.balance = Math.round(Number(acc.balance) || 0);
    if (acc.credit_limit !== undefined) acc.credit_limit = Math.round(Number(acc.credit_limit) || 0);
    saveWebStore();
    return acc;
  }

  const res = await db.query(`SELECT * FROM accounts WHERE id = ? LIMIT 1`, [id]);
  const current = res.values?.[0];
  if (!current) return null;
  const next = { ...current, ...updates };
  await db.run(
    `UPDATE accounts SET
      name = ?, balance = ?, credit_limit = ?, cut_day = ?, pay_day = ?,
      cdt_opened = ?, cdt_term_months = ?, cdt_rate = ?, cdt_maturity_date = ?, active = ?
     WHERE id = ?`,
    [
      String(next.name || '').trim(),
      Math.round(Number(next.balance) || 0),
      Math.round(Number(next.credit_limit) || 0),
      next.cut_day ?? null,
      next.pay_day ?? null,
      next.cdt_opened ? 1 : 0,
      next.cdt_term_months ?? null,
      next.cdt_rate !== '' && next.cdt_rate !== null && next.cdt_rate !== undefined ? Number(next.cdt_rate) : null,
      next.cdt_maturity_date || null,
      next.active === 0 ? 0 : 1,
      id,
    ]
  );
  return next;
}

export async function deleteAccount(id) {
  await initDatabase();
  if (!isNative) {
    const acc = webStore.accounts.find((a) => a.id === id);
    if (acc) acc.active = 0;
    for (const g of webStore.goals || []) {
      if (g.account_id === id) g.account_id = null;
    }
    saveWebStore();
    return;
  }
  await db.run(`UPDATE accounts SET active = 0 WHERE id = ?`, [id]);
  await db.run(`UPDATE goals SET account_id = NULL WHERE account_id = ?`, [id]);
}

export async function getPlannedItems() {
  await initDatabase();
  if (!isNative) {
    return webStore.planned_items.filter((p) => p.active !== 0);
  }
  const res = await db.query(`SELECT * FROM planned_items WHERE active = 1 ORDER BY created_at ASC`);
  return res.values || [];
}

export async function getTransactionsByMonth(year, monthIndex) {
  await initDatabase();
  const prefix = `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
  if (!isNative) {
    return webStore.transactions
      .filter((t) => String(t.date || '').startsWith(prefix))
      .sort((a, b) => String(a.date).localeCompare(String(b.date)));
  }
  const res = await db.query(
    `SELECT * FROM transactions WHERE date LIKE ? ORDER BY date ASC, created_at ASC`,
    [`${prefix}%`]
  );
  return res.values || [];
}

/**
 * Devuelve las claves (planned_item_id::planned_period) ya liquidadas para un mes,
 * SIN importar en qué fecha o mes real se haya pagado/recibido (evita duplicados al pagar antes).
 */
export async function getSettledPlannedKeysForMonth(year, monthIndex) {
  await initDatabase();
  const monthKey = `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
  if (!isNative) {
    const rows = webStore.transactions.filter(
      (t) =>
        t.planned_item_id &&
        t.planned_period &&
        (t.planned_period === monthKey || String(t.planned_period).startsWith(`${monthKey}-`))
    );
    return new Set(rows.map((r) => `${r.planned_item_id}::${r.planned_period}`));
  }
  const res = await db.query(
    `SELECT planned_item_id, planned_period FROM transactions
     WHERE planned_item_id IS NOT NULL
       AND (planned_period = ? OR planned_period LIKE ?)`,
    [monthKey, `${monthKey}-%`]
  );
  return new Set((res.values || []).map((r) => `${r.planned_item_id}::${r.planned_period}`));
}

export async function getBusinessTransactionsByMonth(year, monthIndex) {
  const txs = await getTransactionsByMonth(year, monthIndex);
  return txs.filter((t) => Number(t.is_business) === 1);
}

export async function getGoals() {
  await initDatabase();
  if (!isNative) {
    return [...webStore.goals];
  }
  const res = await db.query(`SELECT * FROM goals ORDER BY created_at ASC`);
  return res.values || [];
}

export async function upsertGoal(goal) {
  await initDatabase();
  const id = goal.id || `goal_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const record = {
    id,
    name: String(goal.name || 'Meta de ahorro').trim(),
    target_amount: Math.max(0, Math.round(Number(goal.target_amount) || 0)),
    saved_amount: Math.max(0, Math.round(Number(goal.saved_amount) || 0)),
    target_date: goal.target_date || null,
    image_key: goal.image_key || 'ahorro',
    plan_type: goal.plan_type || null,
    monthly_contribution: Math.max(0, Math.round(Number(goal.monthly_contribution) || 0)),
    account_id: goal.account_id || null,
    goal_type: goal.goal_type || 'general',
    recurring_months: Math.max(0, Number(goal.recurring_months) || 0),
    cycle_number: Math.max(1, Number(goal.cycle_number) || 1),
    created_at: goal.created_at || new Date().toISOString(),
  };

  if (!isNative) {
    const idx = webStore.goals.findIndex((g) => g.id === id);
    if (idx >= 0) webStore.goals[idx] = record;
    else webStore.goals.push(record);
    saveWebStore();
    return record;
  }

  await db.run(
    `INSERT INTO goals (
      id, name, target_amount, saved_amount, target_date,
      image_key, plan_type, monthly_contribution,
      account_id, goal_type, recurring_months, cycle_number, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      target_amount = excluded.target_amount,
      saved_amount = excluded.saved_amount,
      target_date = excluded.target_date,
      image_key = excluded.image_key,
      plan_type = excluded.plan_type,
      monthly_contribution = excluded.monthly_contribution,
      account_id = excluded.account_id,
      goal_type = excluded.goal_type,
      recurring_months = excluded.recurring_months,
      cycle_number = excluded.cycle_number`,
    [
      record.id,
      record.name,
      record.target_amount,
      record.saved_amount,
      record.target_date,
      record.image_key,
      record.plan_type,
      record.monthly_contribution,
      record.account_id,
      record.goal_type,
      record.recurring_months,
      record.cycle_number,
      record.created_at,
    ]
  );
  return record;
}

export async function deleteGoal(id) {
  await initDatabase();
  if (!isNative) {
    webStore.goals = webStore.goals.filter((g) => g.id !== id);
    saveWebStore();
    return;
  }
  await db.run(`DELETE FROM goals WHERE id = ?`, [id]);
}

/**
 * Guarda de manera limpia toda la configuración inicial de los 11 pasos.
 * Regla clave: lo guardado en planned_items es PLANEADO y no crea movimientos ni altera saldos iniciales.
 */
export async function saveOnboardingData({
  accounts = [],
  plannedItems = [],
  goals = [],
  goal = null,
  julifor3dEstimate = null,
  selectedPlan = null,
}) {
  await initDatabase();
  const nowIso = new Date().toISOString();
  const goalList = goals.length > 0 ? goals : goal ? [goal] : [];

  if (!isNative) {
    webStore.accounts = accounts.map((a, idx) => ({ ...a, active: 1, sort_order: idx + 1 }));
    webStore.planned_items = plannedItems.map((p) => ({ ...p, active: 1, created_at: nowIso }));
    webStore.goals = goalList
      .filter((g) => Number(g.target_amount) > 0)
      .map((g) => ({
        ...g,
        account_id: g.account_id || null,
        goal_type: g.goal_type || 'general',
        recurring_months: Number(g.recurring_months) || 0,
        cycle_number: Number(g.cycle_number) || 1,
        created_at: nowIso,
      }));
    webStore.settings.onboarding_completed = '1';
    if (julifor3dEstimate !== null && julifor3dEstimate !== '' && Number(julifor3dEstimate) > 0) {
      webStore.settings.julifor3d_estimated_monthly = String(Math.round(Number(julifor3dEstimate)));
    } else {
      delete webStore.settings.julifor3d_estimated_monthly;
    }
    if (selectedPlan) webStore.settings.selected_plan = selectedPlan;
    saveWebStore();
    return;
  }

  await db.run(`DELETE FROM accounts`);
  await db.run(`DELETE FROM planned_items`);
  await db.run(`DELETE FROM goals`);

  for (let i = 0; i < accounts.length; i++) {
    const a = accounts[i];
    await db.run(
      `INSERT INTO accounts (
        id, name, type, balance, color, gradient, tag,
        credit_limit, cut_day, pay_day,
        cdt_opened, cdt_term_months, cdt_rate, cdt_maturity_date,
        active, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
      [
        a.id,
        a.name,
        a.type,
        Math.round(Number(a.balance) || 0),
        a.color || null,
        a.gradient || null,
        a.tag || null,
        Math.round(Number(a.credit_limit) || 0),
        a.cut_day ?? null,
        a.pay_day ?? null,
        a.cdt_opened ? 1 : 0,
        a.cdt_term_months ?? null,
        a.cdt_rate ?? null,
        a.cdt_maturity_date || null,
        i + 1,
      ]
    );
  }

  for (const p of plannedItems) {
    await db.run(
      `INSERT INTO planned_items (
        id, name, category_id, type, amount, frequency,
        weekly_base, pay_day, weekday, account_id, subscription_brand, active, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
      [
        p.id,
        p.name,
        p.category_id,
        p.type,
        Math.round(Number(p.amount) || 0),
        p.frequency || 'monthly',
        p.weekly_base !== undefined && p.weekly_base !== null ? Math.round(Number(p.weekly_base)) : null,
        p.pay_day ?? null,
        p.weekday ?? null,
        p.account_id || null,
        p.subscription_brand || null,
        nowIso,
      ]
    );
  }

  for (const g of goalList) {
    if (!g || Number(g.target_amount) <= 0) continue;
    await upsertGoal({ ...g, created_at: nowIso });
  }

  await setSetting('onboarding_completed', '1');
  if (julifor3dEstimate !== null && julifor3dEstimate !== '' && Number(julifor3dEstimate) > 0) {
    await setSetting('julifor3d_estimated_monthly', Math.round(Number(julifor3dEstimate)));
  } else {
    await db.run(`DELETE FROM settings WHERE key = 'julifor3d_estimated_monthly'`);
  }
  if (selectedPlan) {
    await setSetting('selected_plan', selectedPlan);
  }
}

/**
 * Aplica o revierte el efecto contable de una transacción sobre los saldos reales:
 * - income: suma al saldo de account_id
 * - expense: resta del saldo de account_id (en tarjeta de crédito, donde balance = -deuda, restar AUMENTA la deuda)
 * - transfer: resta de account_id y suma a to_account_id (pagar tarjeta reduce deuda; aportar a CDT aumenta CDT)
 */
async function applyBalanceDelta(tx, sign = 1) {
  const amt = Math.abs(Math.round(Number(tx.amount) || 0)) * sign;
  if (amt === 0) return;

  const adjustAccount = async (accountId, delta) => {
    if (!accountId || delta === 0) return;
    if (!isNative) {
      const acc = webStore.accounts.find((a) => a.id === accountId);
      if (acc) {
        acc.balance = Math.round((Number(acc.balance) || 0) + delta);
        if (acc.type === 'cdt' && acc.balance > 0) acc.cdt_opened = 1;
      }
      return;
    }
    await db.run(`UPDATE accounts SET balance = balance + ? WHERE id = ?`, [delta, accountId]);
    if (delta > 0) {
      await db.run(`UPDATE accounts SET cdt_opened = 1 WHERE id = ? AND type = 'cdt'`, [accountId]);
    }
  };

  if (tx.type === 'income') {
    await adjustAccount(tx.account_id, amt);
  } else if (tx.type === 'expense') {
    await adjustAccount(tx.account_id, -amt);
  } else if (tx.type === 'transfer') {
    await adjustAccount(tx.account_id, -amt);
    await adjustAccount(tx.to_account_id, amt);
  }
}

export async function addTransaction({
  type,
  amount,
  category_id = null,
  account_id,
  to_account_id = null,
  planned_item_id = null,
  planned_period = null,
  scheduled_date = null,
  date,
  note = '',
  is_business = 0,
}) {
  await initDatabase();
  const cleanAmount = Math.abs(Math.round(Number(amount) || 0));
  if (cleanAmount <= 0) throw new Error('El valor debe ser mayor a COP$0');
  if (!account_id) throw new Error('Selecciona una cuenta');

  if (planned_item_id && planned_period) {
    if (!isNative) {
      const dup = webStore.transactions.find(
        (t) => t.planned_item_id === planned_item_id && t.planned_period === planned_period
      );
      if (dup) return { duplicate: true, transaction: dup };
    } else {
      const existing = await db.query(
        `SELECT id FROM transactions WHERE planned_item_id = ? AND planned_period = ? LIMIT 1`,
        [planned_item_id, planned_period]
      );
      if (existing.values && existing.values.length > 0) {
        return { duplicate: true, transaction: existing.values[0] };
      }
    }
  }

  const tx = {
    id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    type,
    amount: cleanAmount,
    category_id,
    account_id,
    to_account_id,
    planned_item_id,
    planned_period,
    scheduled_date: scheduled_date || null,
    date: date || getTodayISO(),
    note: String(note || '').trim(),
    is_business: is_business ? 1 : 0,
    created_at: new Date().toISOString(),
  };

  if (!isNative) {
    webStore.transactions.push(tx);
    await applyBalanceDelta(tx, 1);
    saveWebStore();
    return { duplicate: false, transaction: tx };
  }

  await db.run(
    `INSERT INTO transactions (
      id, type, amount, category_id, account_id, to_account_id,
      planned_item_id, planned_period, scheduled_date, date, note, is_business, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      tx.id,
      tx.type,
      tx.amount,
      tx.category_id,
      tx.account_id,
      tx.to_account_id,
      tx.planned_item_id,
      tx.planned_period,
      tx.scheduled_date,
      tx.date,
      tx.note,
      tx.is_business,
      tx.created_at,
    ]
  );
  await applyBalanceDelta(tx, 1);
  return { duplicate: false, transaction: tx };
}

/**
 * Aporte mensual al CDT: se registra como TRANSFERENCIA (no gasto)
 * y actualiza la fecha real de vencimiento (por defecto +30 días exactos).
 */
export async function recordCdtContribution({
  fromAccountId,
  cdtAccountId,
  amount,
  date = getTodayISO(),
  newRate = null,
  newMaturityDate = null,
  note = 'Aporte al CDT',
}) {
  const res = await addTransaction({
    type: 'transfer',
    amount,
    account_id: fromAccountId,
    to_account_id: cdtAccountId,
    date,
    note,
    is_business: 0,
  });

  const nextMaturity = newMaturityDate || addDaysISO(date, 30);
  const updates = {
    cdt_opened: 1,
    cdt_term_months: 1,
    cdt_maturity_date: nextMaturity,
  };
  if (newRate !== null && newRate !== '' && !Number.isNaN(Number(newRate))) {
    updates.cdt_rate = Number(newRate);
  }
  await updateAccount(cdtAccountId, updates);
  return { ...res, nextMaturity };
}

/**
 * Rendimientos del CDT: se registran como INGRESO al CDT aparte del salario.
 */
export async function recordCdtYield({
  cdtAccountId,
  amount,
  date = getTodayISO(),
  note = 'Rendimientos CDT',
}) {
  return addTransaction({
    type: 'income',
    amount,
    category_id: 'cdt_yield',
    account_id: cdtAccountId,
    date,
    note,
    is_business: 0,
  });
}

/**
 * Cierra un ciclo semestral de la Meta Estudio:
 * registra el pago del semestre desde el CDT Estudio, incrementa el ciclo
 * y programa el siguiente semestre (+6 meses) con el valor editable.
 */
export async function completeStudySemesterCycle({
  goal,
  paidAmount,
  nextTargetAmount,
  date = getTodayISO(),
  note = 'Pago de semestre',
}) {
  const cdtId = goal.account_id || 'acc_cdt_estudio';
  const cleanPaid = Math.abs(Math.round(Number(paidAmount) || 0));
  if (cleanPaid > 0) {
    await addTransaction({
      type: 'expense',
      amount: cleanPaid,
      category_id: 'other_expense',
      account_id: cdtId,
      date,
      note: `${note} (Ciclo ${goal.cycle_number || 1})`,
      is_business: 0,
    });
  }

  const nextDate = addMonthsToISO(goal.target_date || date, Number(goal.recurring_months) || 6);
  return upsertGoal({
    ...goal,
    target_amount: Math.max(0, Math.round(Number(nextTargetAmount) || Number(goal.target_amount) || 0)),
    target_date: nextDate,
    cycle_number: (Number(goal.cycle_number) || 1) + 1,
  });
}

export async function updateTransaction(id, updates) {
  await initDatabase();
  let oldTx = null;
  if (!isNative) {
    oldTx = webStore.transactions.find((t) => t.id === id);
  } else {
    const res = await db.query(`SELECT * FROM transactions WHERE id = ? LIMIT 1`, [id]);
    oldTx = res.values?.[0] || null;
  }
  if (!oldTx) throw new Error('Movimiento no encontrado');

  const nextTx = {
    ...oldTx,
    type: updates.type ?? oldTx.type,
    amount: Math.abs(Math.round(Number(updates.amount ?? oldTx.amount) || 0)),
    category_id: updates.category_id !== undefined ? updates.category_id : oldTx.category_id,
    account_id: updates.account_id ?? oldTx.account_id,
    to_account_id: updates.to_account_id !== undefined ? updates.to_account_id : oldTx.to_account_id,
    date: updates.date ?? oldTx.date,
    note: updates.note !== undefined ? String(updates.note || '').trim() : oldTx.note,
    is_business: updates.is_business !== undefined ? (updates.is_business ? 1 : 0) : oldTx.is_business ? 1 : 0,
  };
  if (nextTx.amount <= 0) throw new Error('El valor debe ser mayor a COP$0');

  await applyBalanceDelta(oldTx, -1);

  if (!isNative) {
    Object.assign(oldTx, nextTx);
    await applyBalanceDelta(nextTx, 1);
    saveWebStore();
    return nextTx;
  }

  await db.run(
    `UPDATE transactions
     SET type = ?, amount = ?, category_id = ?, account_id = ?, to_account_id = ?, date = ?, note = ?, is_business = ?
     WHERE id = ?`,
    [
      nextTx.type,
      nextTx.amount,
      nextTx.category_id,
      nextTx.account_id,
      nextTx.to_account_id,
      nextTx.date,
      nextTx.note,
      nextTx.is_business,
      id,
    ]
  );
  await applyBalanceDelta(nextTx, 1);
  return nextTx;
}

export async function deleteTransaction(id) {
  await initDatabase();
  let oldTx = null;
  if (!isNative) {
    const idx = webStore.transactions.findIndex((t) => t.id === id);
    if (idx < 0) return;
    oldTx = webStore.transactions[idx];
    await applyBalanceDelta(oldTx, -1);
    webStore.transactions.splice(idx, 1);
    saveWebStore();
    return;
  }

  const res = await db.query(`SELECT * FROM transactions WHERE id = ? LIMIT 1`, [id]);
  oldTx = res.values?.[0] || null;
  if (!oldTx) return;
  await applyBalanceDelta(oldTx, -1);
  await db.run(`DELETE FROM transactions WHERE id = ?`, [id]);
}

export async function upsertPlannedItem(item) {
  await initDatabase();
  const id = item.id || `plan_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const isWeekly = item.frequency === 'weekly';
  const weeklyBase = isWeekly ? Math.abs(Math.round(Number(item.weekly_base ?? item.amount) || 0)) : null;
  const monthlyAmount = isWeekly ? Math.round(weeklyBase * 4.33) : Math.abs(Math.round(Number(item.amount) || 0));

  const record = {
    id,
    name: String(item.name || '').trim(),
    category_id: item.category_id,
    type: item.type || 'expense',
    amount: monthlyAmount,
    frequency: isWeekly ? 'weekly' : 'monthly',
    weekly_base: weeklyBase,
    pay_day: isWeekly ? null : item.pay_day ? Number(item.pay_day) : null,
    weekday: isWeekly ? Number(item.weekday) || 1 : null,
    account_id: item.account_id || null,
    subscription_brand: item.subscription_brand || null,
    active: 1,
    created_at: item.created_at || new Date().toISOString(),
  };

  if (!isNative) {
    const idx = webStore.planned_items.findIndex((p) => p.id === id);
    if (idx >= 0) webStore.planned_items[idx] = record;
    else webStore.planned_items.push(record);
    saveWebStore();
    return record;
  }

  await db.run(
    `INSERT INTO planned_items (
      id, name, category_id, type, amount, frequency,
      weekly_base, pay_day, weekday, account_id, subscription_brand, active, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      category_id = excluded.category_id,
      type = excluded.type,
      amount = excluded.amount,
      frequency = excluded.frequency,
      weekly_base = excluded.weekly_base,
      pay_day = excluded.pay_day,
      weekday = excluded.weekday,
      account_id = excluded.account_id`,
    [
      record.id,
      record.name,
      record.category_id,
      record.type,
      record.amount,
      record.frequency,
      record.weekly_base,
      record.pay_day,
      record.weekday,
      record.account_id,
      record.subscription_brand,
      record.created_at,
    ]
  );
  return record;
}

export async function deletePlannedItem(id) {
  await initDatabase();
  if (!isNative) {
    webStore.planned_items = webStore.planned_items.filter((p) => p.id !== id);
    saveWebStore();
    return;
  }
  await db.run(`DELETE FROM planned_items WHERE id = ?`, [id]);
}

/* ==========================================================================
   Productos 3D guardados desde la Calculadora para Julifor3D
   ========================================================================== */
export async function getProducts3D() {
  await initDatabase();
  if (!isNative) {
    return [...(webStore.products_3d || [])].sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
  }
  const res = await db.query(`SELECT * FROM products_3d ORDER BY created_at DESC`);
  return res.values || [];
}

export async function saveProduct3D(prod) {
  await initDatabase();
  const record = {
    id: prod.id || `prod3d_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: String(prod.name || 'Producto 3D').trim(),
    mode: prod.mode === 'multi' ? 'multi' : 'single',
    total_grams: Number(prod.total_grams) || 0,
    price_per_kg: Math.round(Number(prod.price_per_kg) || 0),
    hours: Math.max(0, Math.round(Number(prod.hours) || 0)),
    minutes: Math.max(0, Math.round(Number(prod.minutes) || 0)),
    cost: Math.round(Number(prod.cost) || 0),
    min_price: Math.round(Number(prod.min_price) || 0),
    sale_price: Math.round(Number(prod.sale_price) || 0),
    profit: Math.round(Number(prod.profit) || 0),
    created_at: new Date().toISOString(),
  };

  if (!isNative) {
    if (!webStore.products_3d) webStore.products_3d = [];
    webStore.products_3d.unshift(record);
    saveWebStore();
    return record;
  }

  await db.run(
    `INSERT INTO products_3d (
      id, name, mode, total_grams, price_per_kg, hours, minutes,
      cost, min_price, sale_price, profit, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      record.id,
      record.name,
      record.mode,
      record.total_grams,
      record.price_per_kg,
      record.hours,
      record.minutes,
      record.cost,
      record.min_price,
      record.sale_price,
      record.profit,
      record.created_at,
    ]
  );
  return record;
}

export async function deleteProduct3D(id) {
  await initDatabase();
  if (!isNative) {
    webStore.products_3d = (webStore.products_3d || []).filter((p) => p.id !== id);
    saveWebStore();
    return;
  }
  await db.run(`DELETE FROM products_3d WHERE id = ?`, [id]);
}

/* ==========================================================================
   Filamentos de impresión 3D (con rollo blanco de ejemplo inicial)
   ========================================================================== */
async function ensureDefaultWhiteFilament() {
  const alreadySeeded = await getSettingRaw('filaments_seeded_v1', '0');
  if (alreadySeeded === '1') return;

  const sample = {
    id: 'fil_blanco_ejemplo',
    name: 'PLA+ Blanco',
    material: 'PLA+',
    color_hex: '#F8FAFC',
    color_name: 'Blanco',
    brand: 'Ejemplo',
    price_per_kg: 80000,
    remaining_grams: 1000,
    created_at: new Date().toISOString(),
  };

  if (!isNative) {
    if (!webStore.filaments || webStore.filaments.length === 0) {
      webStore.filaments = [sample];
    }
    webStore.settings.filaments_seeded_v1 = '1';
    saveWebStore();
    return;
  }

  const res = await db.query(`SELECT COUNT(*) AS cnt FROM filaments`);
  const cnt = Number(res.values?.[0]?.cnt || 0);
  if (cnt === 0) {
    await db.run(
      `INSERT OR IGNORE INTO filaments (
        id, name, material, color_hex, color_name, brand, price_per_kg, remaining_grams, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        sample.id,
        sample.name,
        sample.material,
        sample.color_hex,
        sample.color_name,
        sample.brand,
        sample.price_per_kg,
        sample.remaining_grams,
        sample.created_at,
      ]
    );
  }
  await db.run(
    `INSERT INTO settings (key, value) VALUES ('filaments_seeded_v1', '1')
     ON CONFLICT(key) DO UPDATE SET value = '1'`
  );
}

export async function getFilaments() {
  await initDatabase();
  if (!isNative) {
    return [...(webStore.filaments || [])].sort((a, b) => String(a.created_at || '').localeCompare(String(b.created_at || '')));
  }
  const res = await db.query(`SELECT * FROM filaments ORDER BY created_at ASC`);
  return res.values || [];
}

export async function saveFilament(fil) {
  await initDatabase();
  const record = {
    id: fil.id || `fil_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: String(fil.name || fil.color_name || 'Filamento').trim(),
    material: String(fil.material || 'PLA+').trim(),
    color_hex: String(fil.color_hex || '#F8FAFC').trim(),
    color_name: String(fil.color_name || '').trim(),
    brand: String(fil.brand || '').trim(),
    price_per_kg: Math.max(0, Math.round(Number(fil.price_per_kg) || 80000)),
    remaining_grams: Math.max(0, Math.round(Number(fil.remaining_grams) || 1000)),
    created_at: fil.created_at || new Date().toISOString(),
  };

  if (!isNative) {
    if (!webStore.filaments) webStore.filaments = [];
    const idx = webStore.filaments.findIndex((f) => f.id === record.id);
    if (idx >= 0) webStore.filaments[idx] = record;
    else webStore.filaments.push(record);
    saveWebStore();
    return record;
  }

  await db.run(
    `INSERT INTO filaments (
      id, name, material, color_hex, color_name, brand, price_per_kg, remaining_grams, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      material = excluded.material,
      color_hex = excluded.color_hex,
      color_name = excluded.color_name,
      brand = excluded.brand,
      price_per_kg = excluded.price_per_kg,
      remaining_grams = excluded.remaining_grams`,
    [
      record.id,
      record.name,
      record.material,
      record.color_hex,
      record.color_name,
      record.brand,
      record.price_per_kg,
      record.remaining_grams,
      record.created_at,
    ]
  );
  return record;
}

export async function deleteFilament(id) {
  await initDatabase();
  if (!isNative) {
    webStore.filaments = (webStore.filaments || []).filter((f) => f.id !== id);
    saveWebStore();
    return;
  }
  await db.run(`DELETE FROM filaments WHERE id = ?`, [id]);
}

/* ==========================================================================
   Notas agrupadas con recordatorios (SQLite v6)
   ========================================================================== */
export async function getNoteGroups() {
  await initDatabase();
  if (!isNative) {
    return [...(webStore.note_groups || [])].sort((a, b) => String(a.created_at || '').localeCompare(String(b.created_at || '')));
  }
  const res = await db.query(`SELECT * FROM note_groups ORDER BY created_at ASC`);
  return res.values || [];
}

export async function saveNoteGroup(group) {
  await initDatabase();
  const record = {
    id: group.id || `ngrp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: String(group.name || '').trim(),
    color: String(group.color || '#1864EB').trim(),
    created_at: group.created_at || new Date().toISOString(),
  };
  if (!record.name) throw new Error('Ingresa un nombre para el grupo');

  if (!isNative) {
    if (!webStore.note_groups) webStore.note_groups = [];
    const idx = webStore.note_groups.findIndex((g) => g.id === record.id);
    if (idx >= 0) webStore.note_groups[idx] = record;
    else webStore.note_groups.push(record);
    saveWebStore();
    return record;
  }

  await db.run(
    `INSERT INTO note_groups (id, name, color, created_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET name = excluded.name, color = excluded.color`,
    [record.id, record.name, record.color, record.created_at]
  );
  return record;
}

export async function deleteNoteGroup(id) {
  await initDatabase();
  if (!isNative) {
    webStore.note_groups = (webStore.note_groups || []).filter((g) => g.id !== id);
    for (const n of webStore.notes || []) {
      if (n.group_id === id) n.group_id = null;
    }
    saveWebStore();
    return;
  }
  await db.run(`UPDATE notes SET group_id = NULL WHERE group_id = ?`, [id]);
  await db.run(`DELETE FROM note_groups WHERE id = ?`, [id]);
}

export async function getNotes() {
  await initDatabase();
  if (!isNative) {
    return [...(webStore.notes || [])].sort((a, b) => {
      if ((b.pinned ? 1 : 0) !== (a.pinned ? 1 : 0)) return (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0);
      return String(b.updated_at || b.created_at || '').localeCompare(String(a.updated_at || a.created_at || ''));
    });
  }
  const res = await db.query(`SELECT * FROM notes ORDER BY pinned DESC, updated_at DESC`);
  return res.values || [];
}

export async function saveNote(note) {
  await initDatabase();
  const nowIso = new Date().toISOString();
  const record = {
    id: note.id || `note_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    title: String(note.title || '').trim() || 'Nota sin título',
    content: String(note.content || '').trim(),
    group_id: note.group_id || null,
    reminder_at: note.reminder_enabled && note.reminder_at ? String(note.reminder_at) : null,
    reminder_enabled: note.reminder_enabled && note.reminder_at ? 1 : 0,
    pinned: note.pinned ? 1 : 0,
    created_at: note.created_at || nowIso,
    updated_at: nowIso,
  };

  if (!isNative) {
    if (!webStore.notes) webStore.notes = [];
    const idx = webStore.notes.findIndex((n) => n.id === record.id);
    if (idx >= 0) webStore.notes[idx] = record;
    else webStore.notes.unshift(record);
    saveWebStore();
    return record;
  }

  await db.run(
    `INSERT INTO notes (
      id, title, content, group_id, reminder_at, reminder_enabled, pinned, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      title = excluded.title,
      content = excluded.content,
      group_id = excluded.group_id,
      reminder_at = excluded.reminder_at,
      reminder_enabled = excluded.reminder_enabled,
      pinned = excluded.pinned,
      updated_at = excluded.updated_at`,
    [
      record.id,
      record.title,
      record.content,
      record.group_id,
      record.reminder_at,
      record.reminder_enabled,
      record.pinned,
      record.created_at,
      record.updated_at,
    ]
  );
  return record;
}

export async function deleteNote(id) {
  await initDatabase();
  if (!isNative) {
    webStore.notes = (webStore.notes || []).filter((n) => n.id !== id);
    saveWebStore();
    return;
  }
  await db.run(`DELETE FROM notes WHERE id = ?`, [id]);
}

/* ==========================================================================
   Etapa 7: Módulo "Mi moto" (kilometraje, bitácora, recordatorios, SOAT/tecno)
   ========================================================================== */
export async function getMotoOdometer() {
  await initDatabase();
  if (!isNative) {
    return webStore.moto_odometer || { id: 1, km: 0, updated_date: null, weekly_reminder: 0 };
  }
  const res = await db.query(`SELECT * FROM moto_odometer WHERE id = 1 LIMIT 1`);
  return res.values?.[0] || { id: 1, km: 0, updated_date: null, weekly_reminder: 0 };
}

export async function saveMotoOdometer({ km, updated_date, weekly_reminder }) {
  await initDatabase();
  const cleanKm = Math.max(0, Math.round(Number(km) || 0));
  const record = {
    id: 1,
    km: cleanKm,
    updated_date: updated_date || getTodayISO(),
    weekly_reminder: weekly_reminder ? 1 : 0,
    updated_at: new Date().toISOString(),
  };

  if (!isNative) {
    webStore.moto_odometer = record;
    saveWebStore();
    return record;
  }

  await db.run(
    `INSERT INTO moto_odometer (id, km, updated_date, weekly_reminder, updated_at)
     VALUES (1, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       km = excluded.km,
       updated_date = excluded.updated_date,
       weekly_reminder = excluded.weekly_reminder,
       updated_at = excluded.updated_at`,
    [record.km, record.updated_date, record.weekly_reminder, record.updated_at]
  );
  return record;
}

export async function getMotoLogs() {
  await initDatabase();
  if (!isNative) {
    return [...(webStore.moto_logs || [])];
  }
  const res = await db.query(`SELECT * FROM moto_logs ORDER BY created_at DESC`);
  return res.values || [];
}

/**
 * Guarda o edita un registro de bitácora de Mi moto.
 * Si tiene costo y register_expense = true, crea o actualiza un único gasto en
 * categoría 'transport' vinculado por transaction_id (sin duplicar jamás).
 */
export async function saveMotoLog(log, { typeLabel = 'Mantenimiento' } = {}) {
  await initDatabase();
  const id = log.id || `mlog_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  let existing = null;

  if (log.id) {
    if (!isNative) {
      existing = (webStore.moto_logs || []).find((l) => l.id === log.id) || null;
    } else {
      const res = await db.query(`SELECT * FROM moto_logs WHERE id = ? LIMIT 1`, [log.id]);
      existing = res.values?.[0] || null;
    }
  }

  const costVal = log.cost !== null && log.cost !== undefined && log.cost !== '' ? Math.max(0, Math.round(Number(log.cost) || 0)) : null;
  const shouldRegisterExpense = Boolean(log.register_expense) && Number(costVal) > 0 && Boolean(log.account_id);
  const expDate = log.expense_date || (!log.date_unknown && log.date ? log.date : getTodayISO());
  const txNote = `Mi moto · ${typeLabel}${log.notes ? ` — ${String(log.notes).trim().slice(0, 60)}` : ''}`;

  let txId = existing?.transaction_id || null;

  if (shouldRegisterExpense) {
    if (txId) {
      await updateTransaction(txId, {
        type: 'expense',
        amount: costVal,
        category_id: 'transport',
        account_id: log.account_id,
        date: expDate,
        note: txNote,
      });
    } else {
      const res = await addTransaction({
        type: 'expense',
        amount: costVal,
        category_id: 'transport',
        account_id: log.account_id,
        date: expDate,
        note: txNote,
        is_business: 0,
      });
      txId = res.transaction.id;
    }
  } else if (txId) {
    await deleteTransaction(txId);
    txId = null;
  }

  const record = {
    id,
    type: log.type || 'otro',
    date: log.date_unknown ? null : log.date || null,
    date_unknown: log.date_unknown ? 1 : 0,
    km: log.km_unknown || log.km === null || log.km === undefined || log.km === '' ? null : Math.max(0, Math.round(Number(log.km) || 0)),
    km_unknown: log.km_unknown ? 1 : 0,
    notes: String(log.notes || '').trim(),
    workshop: String(log.workshop || '').trim(),
    cost: costVal,
    register_expense: shouldRegisterExpense ? 1 : 0,
    account_id: shouldRegisterExpense ? log.account_id : null,
    expense_date: shouldRegisterExpense ? expDate : null,
    transaction_id: txId,
    created_at: existing?.created_at || new Date().toISOString(),
  };

  if (!isNative) {
    if (!webStore.moto_logs) webStore.moto_logs = [];
    const idx = webStore.moto_logs.findIndex((l) => l.id === id);
    if (idx >= 0) webStore.moto_logs[idx] = record;
    else webStore.moto_logs.unshift(record);
    saveWebStore();
    return record;
  }

  await db.run(
    `INSERT INTO moto_logs (
      id, type, date, date_unknown, km, km_unknown, notes, workshop, cost,
      register_expense, account_id, expense_date, transaction_id, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      type = excluded.type,
      date = excluded.date,
      date_unknown = excluded.date_unknown,
      km = excluded.km,
      km_unknown = excluded.km_unknown,
      notes = excluded.notes,
      workshop = excluded.workshop,
      cost = excluded.cost,
      register_expense = excluded.register_expense,
      account_id = excluded.account_id,
      expense_date = excluded.expense_date,
      transaction_id = excluded.transaction_id`,
    [
      record.id,
      record.type,
      record.date,
      record.date_unknown,
      record.km,
      record.km_unknown,
      record.notes,
      record.workshop,
      record.cost,
      record.register_expense,
      record.account_id,
      record.expense_date,
      record.transaction_id,
      record.created_at,
    ]
  );
  return record;
}

export async function deleteMotoLog(id) {
  await initDatabase();
  let existing = null;
  if (!isNative) {
    existing = (webStore.moto_logs || []).find((l) => l.id === id) || null;
  } else {
    const res = await db.query(`SELECT * FROM moto_logs WHERE id = ? LIMIT 1`, [id]);
    existing = res.values?.[0] || null;
  }
  if (existing?.transaction_id) {
    await deleteTransaction(existing.transaction_id);
  }
  if (!isNative) {
    webStore.moto_logs = (webStore.moto_logs || []).filter((l) => l.id !== id);
    saveWebStore();
    return;
  }
  await db.run(`DELETE FROM moto_logs WHERE id = ?`, [id]);
}

export async function getMotoReminders() {
  await initDatabase();
  if (!isNative) {
    return [...(webStore.moto_reminders || [])];
  }
  const res = await db.query(`SELECT * FROM moto_reminders ORDER BY created_at ASC`);
  return res.values || [];
}

export async function upsertMotoReminder(rem) {
  await initDatabase();
  const id = rem.id || `mrem_${rem.type}`;
  const record = {
    id,
    type: rem.type,
    mode: rem.mode || 'km',
    interval_km: rem.interval_km ? Math.max(1, Math.round(Number(rem.interval_km))) : null,
    interval_days: rem.interval_days ? Math.max(1, Math.round(Number(rem.interval_days))) : null,
    due_date: rem.due_date || null,
    last_notified_key: rem.last_notified_key || null,
    active: 1,
    created_at: rem.created_at || new Date().toISOString(),
  };

  if (!isNative) {
    if (!webStore.moto_reminders) webStore.moto_reminders = [];
    const idx = webStore.moto_reminders.findIndex((r) => r.type === record.type);
    if (idx >= 0) webStore.moto_reminders[idx] = record;
    else webStore.moto_reminders.push(record);
    saveWebStore();
    return record;
  }

  await db.run(
    `INSERT INTO moto_reminders (
      id, type, mode, interval_km, interval_days, due_date, last_notified_key, active, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)
    ON CONFLICT(type) DO UPDATE SET
      mode = excluded.mode,
      interval_km = excluded.interval_km,
      interval_days = excluded.interval_days,
      due_date = excluded.due_date,
      last_notified_key = excluded.last_notified_key,
      active = 1`,
    [
      record.id,
      record.type,
      record.mode,
      record.interval_km,
      record.interval_days,
      record.due_date,
      record.last_notified_key,
      record.created_at,
    ]
  );
  return record;
}

export async function updateMotoReminderNotifiedKey(type, key) {
  await initDatabase();
  if (!isNative) {
    const r = (webStore.moto_reminders || []).find((x) => x.type === type);
    if (r) {
      r.last_notified_key = key;
      saveWebStore();
    }
    return;
  }
  await db.run(`UPDATE moto_reminders SET last_notified_key = ? WHERE type = ?`, [key, type]);
}

export async function deleteMotoReminder(type) {
  await initDatabase();
  if (!isNative) {
    webStore.moto_reminders = (webStore.moto_reminders || []).filter((r) => r.type !== type);
    saveWebStore();
    return;
  }
  await db.run(`DELETE FROM moto_reminders WHERE type = ?`, [type]);
}

export async function getMotoDocs() {
  await initDatabase();
  if (!isNative) {
    return [...(webStore.moto_docs || [])];
  }
  const res = await db.query(`SELECT * FROM moto_docs ORDER BY doc_type ASC`);
  return res.values || [];
}

export async function saveMotoDoc({ doc_type, due_date, notes = '' }) {
  await initDatabase();
  const record = {
    doc_type,
    due_date: due_date || null,
    notes: String(notes || '').trim(),
    updated_at: new Date().toISOString(),
  };

  if (!isNative) {
    if (!webStore.moto_docs) webStore.moto_docs = [];
    const idx = webStore.moto_docs.findIndex((d) => d.doc_type === doc_type);
    if (idx >= 0) webStore.moto_docs[idx] = record;
    else webStore.moto_docs.push(record);
    saveWebStore();
    return record;
  }

  await db.run(
    `INSERT INTO moto_docs (doc_type, due_date, notes, updated_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(doc_type) DO UPDATE SET
       due_date = excluded.due_date,
       notes = excluded.notes,
       updated_at = excluded.updated_at`,
    [record.doc_type, record.due_date, record.notes, record.updated_at]
  );
  return record;
}

/* ==========================================================================
   Etapa 6: Copia de seguridad completa (incluye todas las tablas + Mi moto)
   ========================================================================== */
export async function exportFullBackup() {
  await initDatabase();
  let calc3dPrefs = null;
  try {
    const rawCalc = localStorage.getItem('jfinanzas_calc3d_prefs');
    if (rawCalc) calc3dPrefs = JSON.parse(rawCalc);
  } catch {
    calc3dPrefs = null;
  }

  if (!isNative) {
    return {
      app: 'JFinanzas',
      schemaVersion: 6,
      exportedAt: new Date().toISOString(),
      calc3dPrefs,
      tables: {
        settings: Object.entries(webStore.settings || {}).map(([key, value]) => ({ key, value })),
        accounts: webStore.accounts || [],
        categories: webStore.categories || [],
        planned_items: webStore.planned_items || [],
        transactions: webStore.transactions || [],
        goals: webStore.goals || [],
        products_3d: webStore.products_3d || [],
        filaments: webStore.filaments || [],
        note_groups: webStore.note_groups || [],
        notes: webStore.notes || [],
        print_quotes: webStore.print_quotes || [],
        reminders: webStore.reminders || [],
        moto_odometer: webStore.moto_odometer ? [webStore.moto_odometer] : [],
        moto_logs: webStore.moto_logs || [],
        moto_reminders: webStore.moto_reminders || [],
        moto_docs: webStore.moto_docs || [],
      },
    };
  }

  const queryAll = async (table) => {
    const r = await db.query(`SELECT * FROM ${table}`);
    return r.values || [];
  };

  return {
    app: 'JFinanzas',
    schemaVersion: 6,
    exportedAt: new Date().toISOString(),
    calc3dPrefs,
    tables: {
      settings: await queryAll('settings'),
      accounts: await queryAll('accounts'),
      categories: await queryAll('categories'),
      planned_items: await queryAll('planned_items'),
      transactions: await queryAll('transactions'),
      goals: await queryAll('goals'),
      products_3d: await queryAll('products_3d'),
      filaments: await queryAll('filaments'),
      note_groups: await queryAll('note_groups'),
      notes: await queryAll('notes'),
      print_quotes: await queryAll('print_quotes'),
      reminders: await queryAll('reminders'),
      moto_odometer: await queryAll('moto_odometer'),
      moto_logs: await queryAll('moto_logs'),
      moto_reminders: await queryAll('moto_reminders'),
      moto_docs: await queryAll('moto_docs'),
    },
  };
}

export async function importFullBackup(payload) {
  if (!payload || payload.app !== 'JFinanzas' || !payload.tables || typeof payload.tables !== 'object') {
    throw new Error('El archivo no es una copia de seguridad válida de JFinanzas');
  }

  await initDatabase();
  const t = payload.tables;

  if (!isNative) {
    const fresh = createEmptyWebStore();
    for (const row of t.settings || []) {
      fresh.settings[row.key] = row.value;
    }
    fresh.accounts = Array.isArray(t.accounts) ? t.accounts : [];
    fresh.categories = Array.isArray(t.categories) && t.categories.length > 0 ? t.categories : DEFAULT_CATEGORIES.map((c) => ({ ...c }));
    fresh.planned_items = Array.isArray(t.planned_items) ? t.planned_items : [];
    fresh.transactions = Array.isArray(t.transactions) ? t.transactions : [];
    fresh.goals = Array.isArray(t.goals) ? t.goals : [];
    fresh.products_3d = Array.isArray(t.products_3d) ? t.products_3d : [];
    fresh.filaments = Array.isArray(t.filaments) ? t.filaments : [];
    fresh.note_groups = Array.isArray(t.note_groups) ? t.note_groups : [];
    fresh.notes = Array.isArray(t.notes) ? t.notes : [];
    fresh.print_quotes = Array.isArray(t.print_quotes) ? t.print_quotes : [];
    fresh.reminders = Array.isArray(t.reminders) ? t.reminders : [];
    fresh.moto_odometer = Array.isArray(t.moto_odometer) && t.moto_odometer[0] ? t.moto_odometer[0] : fresh.moto_odometer;
    fresh.moto_logs = Array.isArray(t.moto_logs) ? t.moto_logs : [];
    fresh.moto_reminders = Array.isArray(t.moto_reminders) ? t.moto_reminders : [];
    fresh.moto_docs = Array.isArray(t.moto_docs) ? t.moto_docs : [];
    webStore = fresh;
    saveWebStore();
  } else {
    const clearOrder = [
      'transactions', 'planned_items', 'goals', 'products_3d', 'filaments', 'notes', 'note_groups', 'print_quotes',
      'reminders', 'moto_logs', 'moto_reminders', 'moto_docs', 'moto_odometer',
      'accounts', 'categories', 'settings',
    ];
    for (const tbl of clearOrder) {
      await db.run(`DELETE FROM ${tbl}`);
    }

    const insertRows = async (table, cols, rows) => {
      if (!Array.isArray(rows) || rows.length === 0) return;
      const placeholders = cols.map(() => '?').join(', ');
      const sql = `INSERT OR REPLACE INTO ${table} (${cols.join(', ')}) VALUES (${placeholders})`;
      for (const row of rows) {
        const vals = cols.map((c) => (row[c] === undefined ? null : row[c]));
        await db.run(sql, vals);
      }
    };

    await insertRows('settings', ['key', 'value'], t.settings);
    await insertRows('categories', ['id', 'name', 'type', 'color', 'icon', 'is_default', 'sort_order'], t.categories);
    await seedDefaultCategoriesNative();
    await insertRows(
      'accounts',
      ['id', 'name', 'type', 'balance', 'color', 'gradient', 'tag', 'credit_limit', 'cut_day', 'pay_day', 'cdt_opened', 'cdt_term_months', 'cdt_rate', 'cdt_maturity_date', 'active', 'sort_order'],
      t.accounts
    );
    await insertRows(
      'planned_items',
      ['id', 'name', 'category_id', 'type', 'amount', 'frequency', 'weekly_base', 'pay_day', 'weekday', 'account_id', 'subscription_brand', 'active', 'created_at'],
      t.planned_items
    );
    await insertRows(
      'transactions',
      ['id', 'type', 'amount', 'category_id', 'account_id', 'to_account_id', 'planned_item_id', 'planned_period', 'scheduled_date', 'date', 'note', 'is_business', 'created_at'],
      t.transactions
    );
    await insertRows(
      'goals',
      ['id', 'name', 'target_amount', 'saved_amount', 'target_date', 'image_key', 'plan_type', 'monthly_contribution', 'account_id', 'goal_type', 'recurring_months', 'cycle_number', 'created_at'],
      t.goals
    );
    await insertRows(
      'products_3d',
      ['id', 'name', 'mode', 'total_grams', 'price_per_kg', 'hours', 'minutes', 'cost', 'min_price', 'sale_price', 'profit', 'created_at'],
      t.products_3d
    );
    await insertRows(
      'filaments',
      ['id', 'name', 'material', 'color_hex', 'color_name', 'brand', 'price_per_kg', 'remaining_grams', 'created_at'],
      t.filaments
    );
    await insertRows('note_groups', ['id', 'name', 'color', 'created_at'], t.note_groups);
    await insertRows(
      'notes',
      ['id', 'title', 'content', 'group_id', 'reminder_at', 'reminder_enabled', 'pinned', 'created_at', 'updated_at'],
      t.notes
    );
    await insertRows(
      'print_quotes',
      ['id', 'mode', 'total_grams', 'price_per_kg', 'hours', 'minutes', 'watts', 'kwh_price', 'wear_per_hour', 'packaging', 'failure_pct', 'profit_pct', 'material_cost', 'total_cost', 'suggested_price', 'created_at'],
      t.print_quotes
    );
    await insertRows('reminders', ['id', 'type', 'title', 'due_date', 'km_target', 'note', 'completed', 'created_at'], t.reminders);
    await insertRows('moto_odometer', ['id', 'km', 'updated_date', 'weekly_reminder', 'updated_at'], t.moto_odometer);
    await insertRows(
      'moto_logs',
      ['id', 'type', 'date', 'date_unknown', 'km', 'km_unknown', 'notes', 'workshop', 'cost', 'register_expense', 'account_id', 'expense_date', 'transaction_id', 'created_at'],
      t.moto_logs
    );
    await insertRows(
      'moto_reminders',
      ['id', 'type', 'mode', 'interval_km', 'interval_days', 'due_date', 'last_notified_key', 'active', 'created_at'],
      t.moto_reminders
    );
    await insertRows('moto_docs', ['doc_type', 'due_date', 'notes', 'updated_at'], t.moto_docs);
    await ensureDefaultWhiteFilament();
  }

  if (payload.calc3dPrefs) {
    try {
      localStorage.setItem('jfinanzas_calc3d_prefs', JSON.stringify(payload.calc3dPrefs));
      localStorage.setItem('jfinanzas_calc3d_v3_defaults', '1');
    } catch {
      // Ignorar error de localStorage
    }
  }
}

/**
 * Borra absolutamente todos los datos del usuario en SQLite y localStorage.
 * Llamado únicamente tras doble confirmación explícita en Ajustes.
 */
export async function wipeAllData() {
  await initDatabase();
  if (!isNative) {
    webStore = createEmptyWebStore();
    localStorage.clear();
    saveWebStore();
    return;
  }

  await db.run(`DELETE FROM transactions`);
  await db.run(`DELETE FROM planned_items`);
  await db.run(`DELETE FROM goals`);
  await db.run(`DELETE FROM products_3d`);
  await db.run(`DELETE FROM filaments`);
  await db.run(`DELETE FROM notes`);
  await db.run(`DELETE FROM note_groups`);
  await db.run(`DELETE FROM print_quotes`);
  await db.run(`DELETE FROM reminders`);
  await db.run(`DELETE FROM moto_logs`);
  await db.run(`DELETE FROM moto_reminders`);
  await db.run(`DELETE FROM moto_docs`);
  await db.run(`DELETE FROM moto_odometer`);
  await db.run(`DELETE FROM accounts`);
  await db.run(`DELETE FROM settings`);
  await seedDefaultCategoriesNative();
  localStorage.clear();
}
