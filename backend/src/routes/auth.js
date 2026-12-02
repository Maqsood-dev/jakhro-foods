import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { query } from '../db.js'
import { requireAuth, signToken } from '../middleware/auth.js'

const router = Router()

function normalizeEmail(email) {
  return String(email).trim().toLowerCase()
}

router.post('/register', async (req, res) => {
  const { email, password, displayName } = req.body || {}
  if (!email || !password || !displayName) {
    return res
      .status(400)
      .json({ error: 'email, password, and displayName are required' })
  }
  if (String(password).length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters' })
  }
  const normalized = normalizeEmail(email)
  const hash = await bcrypt.hash(password, 10)
  try {
    const { rows } = await query(
      `INSERT INTO users (email, password_hash, display_name)
       VALUES ($1, $2, $3)
       RETURNING id, email, display_name, created_at`,
      [normalized, hash, String(displayName).trim()],
    )
    const user = rows[0]
    const token = signToken(user)
    res.status(201).json({
      token,
      user: {
        id: user.id,
        email: user.email,
        displayName: user.display_name,
      },
    })
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'An account with this email already exists' })
    }
    throw err
  }
})

router.post('/login', async (req, res) => {
  const { email, password } = req.body || {}
  if (!email || !password) {
    return res.status(400).json({ error: 'email and password are required' })
  }
  const normalized = normalizeEmail(email)
  const { rows } = await query(
    `SELECT id, email, display_name, password_hash FROM users WHERE email = $1`,
    [normalized],
  )
  const row = rows[0]
  if (!row) {
    return res.status(401).json({ error: 'Invalid email or password' })
  }
  const ok = await bcrypt.compare(password, row.password_hash)
  if (!ok) {
    return res.status(401).json({ error: 'Invalid email or password' })
  }
  const token = signToken(row)
  res.json({
    token,
    user: {
      id: row.id,
      email: row.email,
      displayName: row.display_name,
    },
  })
})

router.get('/me', requireAuth, async (req, res) => {
  const { rows } = await query(
    `SELECT id, email, display_name, created_at FROM users WHERE id = $1`,
    [req.userId],
  )
  const user = rows[0]
  if (!user) {
    return res.status(404).json({ error: 'User not found' })
  }
  res.json({
    id: user.id,
    email: user.email,
    displayName: user.display_name,
    createdAt: user.created_at,
  })
})

export default router