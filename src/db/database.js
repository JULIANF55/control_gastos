import { Capacitor } from '@capacitor/core';
import { CapacitorSQLite, SQLiteConnection } from '@capacitor-community/sqlite';
import { DEFAULT_CATEGORIES, MIGRATIONS } from './schema.js';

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
    print_quotes: [],
    reminders: [],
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
    if (!webStore.categories || webStore.categories.length === 0) {
      webStore.categories = DEFAULT_CATEGORIES.map((c) => ({ ...c }));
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
}

export async function initDatabase() {
  if (initialized) return;

  isNative = Capacitor.isNativePlatform();

  if (!isNative) {
    loadWebStore();
    initialized = true;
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
  if (!isNative) {
    return Object.prototype.hasOwnProperty.call(webStore.settings, key)
      ? webStore.settings[key]
      : fallback;
  }
  const res = await db.query(`SELECT value FROM settings WHERE key = ?`, [key]);
  if (res.values && res.values.length > 0) return res.values[0].value;
  return fallback;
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

export async function getGoals() {
  await initDatabase();
  if (!isNative) {
    return [...webStore.goals];
  }
  const res = await db.query(`SELECT * FROM goals ORDER BY created_at ASC`);
  return res.values || [];
}

/**
 * Guarda de manera limpia toda la configuración inicial de los 11 pasos.
 * Regla clave: lo guardado en planned_items es PLANEADO y no crea movimientos ni altera saldos iniciales.
 */
export async function saveOnboardingData({
  accounts = [],
  plannedItems = [],
  goal = null,
  julifor3dEstimate = null,
  selectedPlan = null,
}) {
  await initDatabase();
  const nowIso = new Date().toISOString();

  if (!isNative) {
    webStore.accounts = accounts.map((a, idx) => ({ ...a, active: 1, sort_order: idx + 1 }));
    webStore.planned_items = plannedItems.map((p) => ({ ...p, active: 1, created_at: nowIso }));
    webStore.goals = goal ? [{ ...goal, created_at: nowIso }] : [];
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

  // Reemplazo limpio de configuración inicial (en primera ejecución están vacías)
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

  if (goal && Number(goal.target_amount) > 0) {
    await db.run(
      `INSERT INTO goals (
        id, name, target_amount, saved_amount, target_date,
        image_key, plan_type, monthly_contribution, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        goal.id,
        goal.name,
        Math.round(Number(goal.target_amount) || 0),
        Math.round(Number(goal.saved_amount) || 0),
        goal.target_date || null,
        goal.image_key || 'ahorro',
        goal.plan_type || null,
        Math.round(Number(goal.monthly_contribution) || 0),
        nowIso,
      ]
    );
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
  date,
  note = '',
  is_business = 0,
}) {
  await initDatabase();
  const cleanAmount = Math.abs(Math.round(Number(amount) || 0));
  if (cleanAmount <= 0) throw new Error('El valor debe ser mayor a COP$0');
  if (!account_id) throw new Error('Selecciona una cuenta');

  // Evitar duplicados al marcar un pago planeado o salario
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
    date,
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
      planned_item_id, planned_period, date, note, is_business, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      tx.id,
      tx.type,
      tx.amount,
      tx.category_id,
      tx.account_id,
      tx.to_account_id,
      tx.planned_item_id,
      tx.planned_period,
      tx.date,
      tx.note,
      tx.is_business,
      tx.created_at,
    ]
  );
  await applyBalanceDelta(tx, 1);
  return { duplicate: false, transaction: tx };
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
  };
  if (nextTx.amount <= 0) throw new Error('El valor debe ser mayor a COP$0');

  // Revertir saldo anterior y aplicar saldo nuevo
  await applyBalanceDelta(oldTx, -1);

  if (!isNative) {
    Object.assign(oldTx, nextTx);
    await applyBalanceDelta(nextTx, 1);
    saveWebStore();
    return nextTx;
  }

  await db.run(
    `UPDATE transactions
     SET type = ?, amount = ?, category_id = ?, account_id = ?, to_account_id = ?, date = ?, note = ?
     WHERE id = ?`,
    [
      nextTx.type,
      nextTx.amount,
      nextTx.category_id,
      nextTx.account_id,
      nextTx.to_account_id,
      nextTx.date,
      nextTx.note,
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
  await db.run(`DELETE FROM print_quotes`);
  await db.run(`DELETE FROM reminders`);
  await db.run(`DELETE FROM accounts`);
  await db.run(`DELETE FROM settings`);
  await seedDefaultCategoriesNative();
  localStorage.clear();
}
