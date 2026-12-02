import { Router } from 'express'
import { query, withTransaction } from '../db.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()

router.use(requireAuth)

function mapLine(row) {
  return {
    key: row.line_key,
    itemId: row.product_id,
    spice: row.spice,
    extras: row.extras,
    quantity: row.quantity,
  }
}

router.get('/', async (req, res) => {
  const { rows } = await query(
    `SELECT line_key, product_id, spice, extras, quantity
     FROM cart_items WHERE user_id = $1 ORDER BY id`,
    [req.userId],
  )
  res.json(rows.map(mapLine))
})

router.put('/', async (req, res) => {
  const lines = Array.isArray(req.body?.lines) ? req.body.lines : null
  if (!lines) {
    return res.status(400).json({ error: 'lines array is required' })
  }
  const rows = await withTransaction(async (db) => {
    await db.query('DELETE FROM cart_items WHERE user_id = $1', [req.userId])
    for (const line of lines) {
      if (!line.itemId || !line.key) continue
      const qty = Number(line.quantity) || 1
      if (qty < 1) continue
      await db.query(
        `INSERT INTO cart_items (user_id, line_key, product_id, spice, extras, quantity)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (user_id, line_key) DO UPDATE SET quantity = EXCLUDED.quantity`,
        [
          req.userId,
          line.key,
          line.itemId,
          line.spice || '',
          JSON.stringify(line.extras || []),
          qty,
        ],
      )
    }
    const { rows: cartRows } = await db.query(
      `SELECT line_key, product_id, spice, extras, quantity
       FROM cart_items WHERE user_id = $1 ORDER BY id`,
      [req.userId],
    )
    return cartRows
  })
  res.json(rows.map(mapLine))
})

router.delete('/', async (req, res) => {
  await query('DELETE FROM cart_items WHERE user_id = $1', [req.userId])
  res.status(204).send()
})

router.delete('/lines/:lineKey', async (req, res) => {
  await query('DELETE FROM cart_items WHERE user_id = $1 AND line_key = $2', [
    req.userId,
    req.params.lineKey,
  ])
  res.status(204).send()
})

export default router