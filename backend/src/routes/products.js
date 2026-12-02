import { Router } from 'express'
import { query } from '../db.js'

const router = Router()

function mapProduct(row) {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    price: row.price,
    image: row.image,
    blurb: row.blurb,
    spiceLevels: row.spice_levels,
    extras: row.extras,
    popular: row.popular,
    stock: row.stock,
  }
}

router.get('/', async (_req, res) => {
  const { rows } = await query(
    `SELECT id, name, category, price, image, blurb, spice_levels, extras, popular, stock
     FROM products ORDER BY category, name`,
  )
  res.json(rows.map(mapProduct))
})

router.get('/:id', async (req, res) => {
  const { rows } = await query(
    `SELECT id, name, category, price, image, blurb, spice_levels, extras, popular, stock
     FROM products WHERE id = $1`,
    [req.params.id],
  )
  if (!rows[0]) {
    return res.status(404).json({ error: 'Product not found' })
  }
  res.json(mapProduct(rows[0]))
})

/** Update inventory count (admin-style endpoint for demos). */
router.patch('/:id/inventory', async (req, res) => {
  const stock = Number(req.body?.stock)
  if (!Number.isInteger(stock) || stock < 0) {
    return res.status(400).json({ error: 'stock must be a non-negative integer' })
  }
  const { rows } = await query(
    `UPDATE products SET stock = $2 WHERE id = $1
     RETURNING id, name, category, price, image, blurb, spice_levels, extras, popular, stock`,
    [req.params.id, stock],
  )
  if (!rows[0]) {
    return res.status(404).json({ error: 'Product not found' })
  }
  res.json(mapProduct(rows[0]))
})

export default router