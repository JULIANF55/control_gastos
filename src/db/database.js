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
