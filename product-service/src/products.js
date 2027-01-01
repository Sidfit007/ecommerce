import { Router } from 'express';
import { z } from 'zod';
import { pool } from './db.js';

// FluentValidation equivalent
const schema = z.object({
  name: z.string().trim().min(1).max(150),
  description: z.string().max(500).default(''),
  category: z.string().trim().min(1).max(50),
  price: z.number().positive().max(99999999),
  stock: z.number().int().min(0).max(1000000)
});

// AutoMapper equivalent: database row -> response DTO
const toDto = r => ({
  id: r.id, name: r.name, description: r.description, category: r.category,
  price: Number(r.price), stock: r.stock, createdAt: r.created_at
});

// Service-to-service call: the User Service checks the token and that the user still exists
const USER_URL = process.env.USER_SERVICE_URL || 'http://localhost:5001';

async function loggedIn(req, res, next) {
  const authorization = req.headers.authorization;
  if (!authorization) return res.status(401).json({ message: 'Please log in.' });
  let reply;
  try {
    reply = await fetch(`${USER_URL}/api/users/me`, {
      headers: { authorization }, signal: AbortSignal.timeout(5000)
    });
  } catch {
    return res.status(503).json({ message: 'User Service is not reachable.' });
  }
  if (!reply.ok) return res.status(401).json({ message: 'Please log in again.' });
  req.user = await reply.json();
  next();
}

const adminOnly = [loggedIn, (req, res, next) =>
  req.user.role === 'Admin' ? next() : res.status(403).json({ message: 'Admin only.' })];

function validate(req, res, next) {
  const result = schema.safeParse(req.body);
  if (!result.success)
    return res.status(400).json(result.error.issues.map(i => ({ field: i.path.join('.'), message: i.message })));
  req.body = result.data;
  next();
}

const notFound = res => res.status(404).json({ message: 'Product not found.' });
const values = b => [b.name, b.description, b.category, b.price, b.stock];

export const router = Router();

router.param('id', (req, res, next, id) => /^\d{1,9}$/.test(id) ? next() : notFound(res));

router.get('/', loggedIn, async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM products ORDER BY id');
  res.json(rows.map(toDto));
});

router.get('/:id', loggedIn, async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM products WHERE id = $1', [req.params.id]);
  rows.length ? res.json(toDto(rows[0])) : notFound(res);
});

router.post('/', adminOnly, validate, async (req, res) => {
  const { rows } = await pool.query(
    `INSERT INTO products (name, description, category, price, stock)
     VALUES ($1,$2,$3,$4,$5) RETURNING *`, values(req.body));
  res.status(201).json(toDto(rows[0]));
});

router.put('/:id', adminOnly, validate, async (req, res) => {
  const { rows } = await pool.query(
    `UPDATE products SET name=$1, description=$2, category=$3, price=$4, stock=$5
     WHERE id=$6 RETURNING *`, [...values(req.body), req.params.id]);
  rows.length ? res.json(toDto(rows[0])) : notFound(res);
});

router.delete('/:id', adminOnly, async (req, res) => {
  const { rowCount } = await pool.query('DELETE FROM products WHERE id = $1', [req.params.id]);
  rowCount ? res.status(204).end() : notFound(res);
});
