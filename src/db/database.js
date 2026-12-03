import { Capacitor } from '@capacitor/core';
import { CapacitorSQLite, SQLiteConnection } from '@capacitor-community/sqlite';
import { DEFAULT_CATEGORIES, MIGRATIONS } from './schema.js';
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

/**
 * Si un usuario actualiza desde Etapa 2/3 con el antiguo 'acc_cdt_bancolombia',
 * asegura automáticamente las dos cuentas CDT: "CDT Negocio" y "CDT Estudio"
 * sin perder ningún saldo ni dato previo.
 */
async function ensureTwoCdtAccountsIfOnboarded() {
  const completed = await getSettingRaw('onboarding_completed', '0');
  if (completed !== '1') return;

  const cdtNegocioDefault = {
    id: 'acc_cdt_negocio',
    name: 'CDT Negocio',
    type: 'cdt',
    balance: 0,
    tag: 'CDT 30d',
    color: '#0D8088',
    gradient: 'linear-gradient(135deg, #094D5C 0%, #1496A6 100%)',
    cdt_opened: 0,
    cdt_term_months: 1,
    cdt_rate: null,
    cdt_maturity_date: null,
    active: 1,
    sort_order: 4,
  };

  const cdtEstudioDefault = {
    id: 'acc_cdt_estudio',
    name: 'CDT Estudio',
    type: 'cdt',
    balance: 0,
    tag: 'CDT 30d',
    color: '#1E60A8',
    gradient: 'linear-gradient(135deg, #0D3B66 0%, #2563EB 100%)',
    cdt_opened: 0,
    cdt_term_months: 1,
    cdt_rate: null,
    cdt_maturity_date: null,
    active: 1,
    sort_order: 5,
  };

  if (!isNative) {
    const legacy = webStore.accounts.find((a) => a.id === 'acc_cdt_bancolombia' && a.active !== 0);
    const hasNeg = webStore.accounts.some((a) => a.id === 'acc_cdt_negocio' && a.active !== 0);
    const hasEst = webStore.accounts.some((a) => a.id === 'acc_cdt_estudio' && a.active !== 0);

    if (!hasNeg) {
      const migrated = legacy
        ? {
            ...cdtNegocioDefault,
            balance: Number(legacy.balance) || 0,
            cdt_opened: legacy.cdt_opened || (Number(legacy.balance) > 0 ? 1 : 0),
            cdt_rate: legacy.cdt_rate ?? null,
            cdt_maturity_date: legacy.cdt_maturity_date || null,
          }
        : cdtNegocioDefault;
      webStore.accounts.push(migrated);
    }
    if (!hasEst) {
      webStore.accounts.push(cdtEstudioDefault);
    }
    if (legacy) {
      legacy.active = 0;
      for (const tx of webStore.transactions) {
        if (tx.account_id === 'acc_cdt_bancolombia') tx.account_id = 'acc_cdt_negocio';
        if (tx.to_account_id === 'acc_cdt_bancolombia') tx.to_account_id = 'acc_cdt_negocio';
      }
    }
    saveWebStore();
    return;
  }

  const accRes = await db.query(`SELECT * FROM accounts`);
  const allAccs = accRes.values || [];
  const legacy = allAccs.find((a) => a.id === 'acc_cdt_bancolombia' && Number(a.active) !== 0);
  const hasNeg = allAccs.some((a) => a.id === 'acc_cdt_negocio' && Number(a.active) !== 0);
  const hasEst = allAccs.some((a) => a.id === 'acc_cdt_estudio' && Number(a.active) !== 0);

  if (!hasNeg) {
    const bal = legacy ? Math.round(Number(legacy.balance) || 0) : 0;
    const opened = legacy ? (legacy.cdt_opened || (bal > 0 ? 1 : 0)) : 0;
    await db.run(
      `INSERT OR REPLACE INTO accounts (
        id, name, type, balance, color, gradient, tag,
        credit_limit, cut_day, pay_day,
        cdt_opened, cdt_term_months, cdt_rate, cdt_maturity_date,
        active, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 0, NULL, NULL, ?, 1, ?, ?, 1, 4)`,
      [
        cdtNegocioDefault.id,
        cdtNegocioDefault.name,
        cdtNegocioDefault.type,
        bal,
        cdtNegocioDefault.color,
        cdtNegocioDefault.gradient,
        cdtNegocioDefault.tag,
        opened,
        legacy?.cdt_rate ?? null,
        legacy?.cdt_maturity_date || null,
      ]
    );
  }

  if (!hasEst) {
    await db.run(
      `INSERT OR REPLACE INTO accounts (
        id, name, type, balance, color, gradient, tag,
        credit_limit, cut_day, pay_day,
        cdt_opened, cdt_term_months, cdt_rate, cdt_maturity_date,
        active, sort_order
      ) VALUES (?, ?, ?, 0, ?, ?, ?, 0, NULL, NULL, 0, 1, NULL, NULL, 1, 5)`,
      [
        cdtEstudioDefault.id,
        cdtEstudioDefault.name,
        cdtEstudioDefault.type,
        cdtEstudioDefault.color,
        cdtEstudioDefault.gradient,
        cdtEstudioDefault.tag,
      ]
    );
  }

  if (legacy) {
    await db.run(`UPDATE transactions SET account_id = 'acc_cdt_negocio' WHERE account_id = 'acc_cdt_bancolombia'`);
    await db.run(`UPDATE transactions SET to_account_id = 'acc_cdt_negocio' WHERE to_account_id = 'acc_cdt_bancolombia'`);
    await db.run(`UPDATE accounts SET active = 0 WHERE id = 'acc_cdt_bancolombia'`);
  }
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
  await ensureTwoCdtAccountsIfOnboarded();
}

export async function initDatabase() {
  if (initialized) return;

  isNative = Capacitor.isNativePlatform();

  if (!isNative) {
    loadWebStore();
    initialized = true;
    await ensureTwoCdtAccountsIfOnboarded();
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
  await db.run(`DELETE FROM print_quotes`);
  await db.run(`DELETE FROM reminders`);
  await db.run(`DELETE FROM accounts`);
  await db.run(`DELETE FROM settings`);
  await seedDefaultCategoriesNative();
  localStorage.clear();
}
