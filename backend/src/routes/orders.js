import { Router } from 'express'
import { query, withTransaction } from '../db.js'
import { optionalAuth, requireAuth } from '../middleware/auth.js'

const router = Router()

function makeOrderId() {
  const n = Math.floor(10000 + Math.random() * 90000)
  return `JF-${n}`
}

function mapOrder(row, items) {
  return {
    id: row.id,
    userId: row.user_id,
    createdAt: row.created_at,
    status: row.status,
    subtotal: row.subtotal,
    delivery: row.delivery_fee,
    total: row.total,
    checkout: row.checkout,
    timeline: row.timeline,
    items,
  }
}

router.get('/', requireAuth, async (req, res) => {
  const { rows } = await query(
    `SELECT id, user_id, status, subtotal, delivery_fee, total, checkout, timeline, created_at
     FROM orders WHERE user_id = $1 ORDER BY created_at DESC`,
    [req.userId],
  )
  const orders = []
  for (const row of rows) {
    const { rows: items } = await query(
      `SELECT name, quantity, spice, extras, line_total FROM order_items WHERE order_id = $1`,
      [row.id],
    )
    orders.push(
      mapOrder(
        row,
        items.map((i) => ({
          name: i.name,
          quantity: i.quantity,
          spice: i.spice,
          extras: i.extras,
          lineTotal: i.line_total,
        })),
      ),
    )
  }
  res.json(orders)
})

router.get('/:id', async (req, res) => {
  const { rows } = await query(
    `SELECT id, user_id, status, subtotal, delivery_fee, total, checkout, timeline, created_at
     FROM orders WHERE id = $1`,
    [req.params.id],
  )
  if (!rows[0]) {
    return res.status(404).json({ error: 'Order not found' })
  }
  const { rows: items } = await query(
    `SELECT name, quantity, spice, extras, line_total FROM order_items WHERE order_id = $1`,
    [req.params.id],
  )
  res.json(
    mapOrder(
      rows[0],
      items.map((i) => ({
        name: i.name,
        quantity: i.quantity,
        spice: i.spice,
        extras: i.extras,
        lineTotal: i.line_total,
      })),
    ),
  )
})

router.post('/', optionalAuth, async (req, res) => {
  const {
    items,
    subtotal,
    deliveryFee,
    total,
    checkout,
    clearCart,
  } = req.body || {}

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'items are required' })
  }
  if (
    typeof subtotal !== 'number' ||
    typeof deliveryFee !== 'number' ||
    typeof total !== 'number' ||
    !checkout
  ) {
    return res.status(400).json({ error: 'Invalid order totals or checkout payload' })
  }

  const orderId = makeOrderId()
  const now = new Date().toISOString()
  const timeline = [{ step: 'confirmed', at: now }]

  try {
    await withTransaction(async (db) => {
      for (const line of items) {
        const productId = line.productId
        const qty = Number(line.quantity) || 0
        if (productId && qty > 0) {
          const { rows: stockRows } = await db.query(
            `SELECT stock FROM products WHERE id = $1 FOR UPDATE`,
            [productId],
          )
          if (!stockRows[0]) {
            throw Object.assign(new Error(`Unknown product: ${productId}`), { status: 400 })
          }
          if (stockRows[0].stock < qty) {
            throw Object.assign(new Error(`Insufficient stock for ${line.name}`), {
              status: 409,
            })
          }
          await db.query(`UPDATE products SET stock = stock - $2 WHERE id = $1`, [
            productId,
            qty,
          ])
        }
      }

      await db.query(
        `INSERT INTO orders (id, user_id, status, subtotal, delivery_fee, total, checkout, timeline)
         VALUES ($1, $2, 'confirmed', $3, $4, $5, $6, $7)`,
        [
          orderId,
          req.userId ?? null,
          subtotal,
          deliveryFee,
          total,
          JSON.stringify(checkout),
          JSON.stringify(timeline),
        ],
      )

      for (const line of items) {
        await db.query(
          `INSERT INTO order_items (order_id, product_id, name, quantity, spice, extras, line_total)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [
            orderId,
            line.productId || null,
            line.name,
            line.quantity,
            line.spice || '',
            JSON.stringify(line.extras || []),
            line.lineTotal,
          ],
        )
      }

      if (req.userId && clearCart !== false) {
        await db.query('DELETE FROM cart_items WHERE user_id = $1', [req.userId])
      }
    })

    const order = {
      id: orderId,
      createdAt: now,
      status: 'confirmed',
      subtotal,
      delivery: deliveryFee,
      total,
      checkout,
      timeline,
      items: items.map((l) => ({
        name: l.name,
        quantity: l.quantity,
        spice: l.spice,
        extras: l.extras,
        lineTotal: l.lineTotal,
      })),
    }
    res.status(201).json(order)
  } catch (err) {
    if (err.status) {
      return res.status(err.status).json({ error: err.message })
    }
    throw err
  }
})

const STATUS_FLOW = ['confirmed', 'preparing', 'out_for_delivery', 'delivered']

router.patch('/:id/status', async (req, res) => {
  const { rows } = await query(
    `SELECT id, status, timeline FROM orders WHERE id = $1`,
    [req.params.id],
  )
  if (!rows[0]) {
    return res.status(404).json({ error: 'Order not found' })
  }
  const current = rows[0].status
  const idx = STATUS_FLOW.indexOf(current)
  if (idx < 0 || idx >= STATUS_FLOW.length - 1) {
    return res.json({ id: rows[0].id, status: current, timeline: rows[0].timeline })
  }
  const status = STATUS_FLOW[idx + 1]
  const timeline = [
    ...rows[0].timeline,
    { step: status, at: new Date().toISOString() },
  ]
  await query(`UPDATE orders SET status = $2, timeline = $3 WHERE id = $1`, [
    req.params.id,
    status,
    JSON.stringify(timeline),
  ])
  res.json({ id: req.params.id, status, timeline })
})

export default router