/**
 * Esquema SQLite versionado de JFinanzas.
 * Las migraciones corren de forma incremental para que ninguna actualización
 * de APK borre los datos del usuario.
 */

export const DEFAULT_CATEGORIES = [
  { id: 'salary', name: 'Salario', type: 'income', color: '#2E8B57', icon: 'banknote', is_default: 1, sort_order: 1 },
  { id: 'cdt_yield', name: 'Rendimientos CDT', type: 'income', color: '#0D8088', icon: 'trending', is_default: 1, sort_order: 2 },
  { id: 'other_income', name: 'Otros ingresos', type: 'income', color: '#24824E', icon: 'trending', is_default: 1, sort_order: 3 },
  { id: 'rent', name: 'Alquiler', type: 'expense', color: '#9B6B1E', icon: 'home', is_default: 1, sort_order: 4 },
  { id: 'subs', name: 'Suscripciones', type: 'expense', color: '#7B4FD4', icon: 'tv', is_default: 1, sort_order: 5 },
  { id: 'transport', name: 'Transporte (moto)', type: 'expense', color: '#2B60C9', icon: 'bike', is_default: 1, sort_order: 6 },
  { id: 'food', name: 'Alimentación', type: 'expense', color: '#DC6A26', icon: 'utensils', is_default: 1, sort_order: 7 },
  { id: 'services', name: 'Servicios', type: 'expense', color: '#12919B', icon: 'zap', is_default: 1, sort_order: 8 },
  { id: 'other_expense', name: 'Otros gastos', type: 'expense', color: '#64748B', icon: 'wallet', is_default: 1, sort_order: 9 },
  { id: 'j3d_sale', name: 'Venta 3D', type: 'income', color: '#1864EB', icon: 'box', is_default: 1, sort_order: 10 },
  { id: 'j3d_filament', name: 'Filamento', type: 'expense', color: '#7B4FD4', icon: 'layers', is_default: 1, sort_order: 11 },
  { id: 'j3d_supplies', name: 'Insumos 3D', type: 'expense', color: '#0D8088', icon: 'wrench', is_default: 1, sort_order: 12 },
];

export const MIGRATIONS = [
  {
    version: 1,
    statements: [
      `CREATE TABLE IF NOT EXISTS schema_migrations (
        version INTEGER PRIMARY KEY,
        applied_at TEXT NOT NULL
      );`,
      `CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT
      );`,
      `CREATE TABLE IF NOT EXISTS accounts (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        type TEXT NOT NULL,
        balance INTEGER NOT NULL DEFAULT 0,
        color TEXT,
        gradient TEXT,
        tag TEXT,
        credit_limit INTEGER DEFAULT 0,
        cut_day INTEGER,
        pay_day INTEGER,
        cdt_opened INTEGER DEFAULT 0,
        cdt_term_months INTEGER,
        cdt_rate REAL,
        cdt_maturity_date TEXT,
        active INTEGER NOT NULL DEFAULT 1,
        sort_order INTEGER NOT NULL DEFAULT 0
      );`,
      `CREATE TABLE IF NOT EXISTS categories (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        type TEXT NOT NULL,
        color TEXT NOT NULL,
        icon TEXT NOT NULL,
        is_default INTEGER NOT NULL DEFAULT 1,
        sort_order INTEGER NOT NULL DEFAULT 0
      );`,
      `CREATE TABLE IF NOT EXISTS planned_items (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        category_id TEXT NOT NULL,
        type TEXT NOT NULL,
        amount INTEGER NOT NULL DEFAULT 0,
        frequency TEXT NOT NULL DEFAULT 'monthly',
        weekly_base INTEGER,
        pay_day INTEGER,
        account_id TEXT,
        subscription_brand TEXT,
        active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL
      );`,
      `CREATE TABLE IF NOT EXISTS transactions (
        id TEXT PRIMARY KEY,
        type TEXT NOT NULL,
        amount INTEGER NOT NULL,
        category_id TEXT,
        account_id TEXT NOT NULL,
        to_account_id TEXT,
        planned_item_id TEXT,
        planned_period TEXT,
        date TEXT NOT NULL,
        note TEXT,
        is_business INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );`,
      `CREATE UNIQUE INDEX IF NOT EXISTS idx_tx_planned_unique
        ON transactions(planned_item_id, planned_period)
        WHERE planned_item_id IS NOT NULL AND planned_period IS NOT NULL;`,
      `CREATE TABLE IF NOT EXISTS goals (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        target_amount INTEGER NOT NULL,
        saved_amount INTEGER NOT NULL DEFAULT 0,
        target_date TEXT,
        image_key TEXT NOT NULL DEFAULT 'ahorro',
        plan_type TEXT,
        monthly_contribution INTEGER DEFAULT 0,
        created_at TEXT NOT NULL
      );`,
      `CREATE TABLE IF NOT EXISTS print_quotes (
        id TEXT PRIMARY KEY,
        mode TEXT NOT NULL,
        total_grams REAL NOT NULL,
        price_per_kg INTEGER NOT NULL,
        hours INTEGER NOT NULL DEFAULT 0,
        minutes INTEGER NOT NULL DEFAULT 0,
        watts INTEGER NOT NULL DEFAULT 150,
        kwh_price INTEGER NOT NULL DEFAULT 920,
        wear_per_hour INTEGER NOT NULL DEFAULT 1200,
        packaging INTEGER NOT NULL DEFAULT 0,
        failure_pct REAL NOT NULL DEFAULT 5,
        profit_pct REAL NOT NULL DEFAULT 45,
        material_cost INTEGER NOT NULL DEFAULT 0,
        total_cost INTEGER NOT NULL DEFAULT 0,
        suggested_price INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );`,
      `CREATE TABLE IF NOT EXISTS reminders (
        id TEXT PRIMARY KEY,
        type TEXT NOT NULL,
        title TEXT NOT NULL,
        due_date TEXT,
        km_target INTEGER,
        note TEXT,
        completed INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );`,
    ],
  },
  {
    version: 2,
    statements: [
      `ALTER TABLE planned_items ADD COLUMN weekday INTEGER;`,
    ],
  },
  {
    version: 3,
    statements: [
      `ALTER TABLE goals ADD COLUMN account_id TEXT;`,
      `ALTER TABLE goals ADD COLUMN goal_type TEXT DEFAULT 'general';`,
      `ALTER TABLE goals ADD COLUMN recurring_months INTEGER DEFAULT 0;`,
      `ALTER TABLE goals ADD COLUMN cycle_number INTEGER DEFAULT 1;`,
      `CREATE TABLE IF NOT EXISTS products_3d (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        mode TEXT NOT NULL,
        total_grams REAL NOT NULL,
        price_per_kg INTEGER NOT NULL,
        hours INTEGER NOT NULL DEFAULT 0,
        minutes INTEGER NOT NULL DEFAULT 0,
        cost INTEGER NOT NULL DEFAULT 0,
        min_price INTEGER NOT NULL DEFAULT 0,
        sale_price INTEGER NOT NULL DEFAULT 0,
        profit INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );`,
    ],
  },
  {
    version: 4,
    statements: [
      `CREATE TABLE IF NOT EXISTS moto_odometer (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        km INTEGER NOT NULL DEFAULT 0,
        updated_date TEXT,
        weekly_reminder INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL
      );`,
      `CREATE TABLE IF NOT EXISTS moto_logs (
        id TEXT PRIMARY KEY,
        type TEXT NOT NULL,
        date TEXT,
        date_unknown INTEGER NOT NULL DEFAULT 0,
        km INTEGER,
        km_unknown INTEGER NOT NULL DEFAULT 0,
        notes TEXT,
        workshop TEXT,
        cost INTEGER,
        register_expense INTEGER NOT NULL DEFAULT 0,
        account_id TEXT,
        expense_date TEXT,
        transaction_id TEXT,
        created_at TEXT NOT NULL
      );`,
      `CREATE TABLE IF NOT EXISTS moto_reminders (
        id TEXT PRIMARY KEY,
        type TEXT NOT NULL UNIQUE,
        mode TEXT NOT NULL,
        interval_km INTEGER,
        interval_days INTEGER,
        due_date TEXT,
        last_notified_key TEXT,
        active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL
      );`,
      `CREATE TABLE IF NOT EXISTS moto_docs (
        doc_type TEXT PRIMARY KEY,
        due_date TEXT,
        notes TEXT,
        updated_at TEXT NOT NULL
      );`,
    ],
  },
  {
    version: 5,
    statements: [
      `ALTER TABLE transactions ADD COLUMN scheduled_date TEXT;`,
      `CREATE TABLE IF NOT EXISTS filaments (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        material TEXT NOT NULL DEFAULT 'PLA+',
        color_hex TEXT NOT NULL,
        color_name TEXT,
        brand TEXT,
        price_per_kg INTEGER NOT NULL DEFAULT 80000,
        remaining_grams INTEGER NOT NULL DEFAULT 1000,
        created_at TEXT NOT NULL
      );`,
    ],
  },
  {
    version: 6,
    statements: [
      `CREATE TABLE IF NOT EXISTS note_groups (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        color TEXT NOT NULL DEFAULT '#1864EB',
        created_at TEXT NOT NULL
      );`,
      `CREATE TABLE IF NOT EXISTS notes (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        content TEXT,
        group_id TEXT,
        reminder_at TEXT,
        reminder_enabled INTEGER NOT NULL DEFAULT 0,
        pinned INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );`,
      `UPDATE accounts SET active = 0
       WHERE type = 'cdt'
         AND id IN ('acc_cdt_negocio', 'acc_cdt_estudio', 'acc_cdt_bancolombia')
         AND balance = 0
         AND id NOT IN (SELECT account_id FROM transactions WHERE account_id IS NOT NULL)
         AND id NOT IN (SELECT to_account_id FROM transactions WHERE to_account_id IS NOT NULL);`,
      `UPDATE goals SET account_id = NULL
       WHERE account_id IN (SELECT id FROM accounts WHERE active = 0);`,
    ],
  },
];
