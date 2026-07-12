import Database from 'better-sqlite3';
import path from 'path';

const db = new Database(path.join(__dirname, '../../shop.db'));

// Enable foreign key enforcement
db.pragma('foreign_keys = ON');

export const USERS_TABLE = `
  CREATE TABLE IF NOT EXISTS users (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    name       TEXT NOT NULL,
    email      TEXT NOT NULL,
    phone      TEXT,
    address    TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );
`;

export const ITEMS_TABLE = `
  CREATE TABLE IF NOT EXISTS items (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT NOT NULL,
    description TEXT,
    price       REAL NOT NULL,
    category    TEXT,
    stock       INTEGER DEFAULT 0,
    created_at  TEXT DEFAULT (datetime('now'))
  );
`;

export const ORDERS_TABLE = `
  CREATE TABLE IF NOT EXISTS orders (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id      INTEGER NOT NULL REFERENCES users(id),
    status       TEXT NOT NULL DEFAULT 'pending',
    total_amount REAL DEFAULT 0,
    created_at   TEXT DEFAULT (datetime('now'))
  );
`;

export const ORDER_ITEMS_TABLE = `
  CREATE TABLE IF NOT EXISTS order_items (
    id       INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL REFERENCES orders(id),
    item_id  INTEGER NOT NULL REFERENCES items(id),
    quantity INTEGER NOT NULL DEFAULT 1,
    price    REAL NOT NULL
  );
`;

export const PAYMENTS_TABLE = `
  CREATE TABLE IF NOT EXISTS payments (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id    INTEGER NOT NULL REFERENCES orders(id),
    amount      REAL NOT NULL,
    method      TEXT NOT NULL DEFAULT 'card',
    card_number TEXT,
    status      TEXT NOT NULL DEFAULT 'pending',
    created_at  TEXT DEFAULT (datetime('now'))
  );
`;

export const SUPPORT_TICKETS_TABLE = `
  CREATE TABLE IF NOT EXISTS support_tickets (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id     INTEGER NOT NULL REFERENCES users(id),
    order_id    INTEGER REFERENCES orders(id),
    subject     TEXT NOT NULL,
    description TEXT,
    status      TEXT NOT NULL DEFAULT 'open',
    created_at  TEXT DEFAULT (datetime('now'))
  );
`;


db.exec(`
  ${USERS_TABLE}

  ${ITEMS_TABLE}

  ${ORDERS_TABLE}

  ${ORDER_ITEMS_TABLE}

  ${PAYMENTS_TABLE}

  ${SUPPORT_TICKETS_TABLE}
`);

export default db;
