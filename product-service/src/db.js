import pg from 'pg';

export let pool;

// Creates the database, table and dummy products on first run.
export async function initDb() {
  const database = process.env.PGDATABASE;
  const admin = new pg.Client({ database: 'postgres' });
  await admin.connect();
  const found = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [database]);
  if (!found.rowCount) await admin.query(`CREATE DATABASE "${database}"`);
  await admin.end();

  pool = new pg.Pool({ database });
  await pool.query(`CREATE TABLE IF NOT EXISTS products (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(150) NOT NULL UNIQUE,
    description VARCHAR(500) NOT NULL DEFAULT '',
    category VARCHAR(50) NOT NULL,
    price NUMERIC(10,2) NOT NULL CHECK (price > 0),
    stock INT NOT NULL DEFAULT 0 CHECK (stock >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now())`);

  await pool.query(`INSERT INTO products (name, description, category, price, stock) VALUES
    ('Wireless Mouse', '2.4 GHz optical mouse', 'Electronics', 599, 50),
    ('Mechanical Keyboard', 'Blue switches', 'Electronics', 2499, 30),
    ('USB-C Charger', '65 W fast charger', 'Electronics', 1299, 40),
    ('Cotton T-Shirt', 'Round neck', 'Clothing', 399, 100),
    ('Running Shoes', 'Lightweight', 'Footwear', 2999, 25),
    ('Backpack', '30 L laptop bag', 'Accessories', 1499, 35),
    ('Steel Bottle', '1 litre', 'Home', 449, 80),
    ('Desk Lamp', 'LED, adjustable', 'Home', 899, 20)
    ON CONFLICT (name) DO NOTHING`);
}
