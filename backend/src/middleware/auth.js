import jwt from 'jsonwebtoken'
import { config } from '../config.js'

export function signToken(user) {
  return jwt.sign(
    { sub: user.id, email: user.email },
    config.jwtSecret,
    { expiresIn: '7d' },
  )
}

export function requireAuth(req, res, next) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : null
  if (!token) {
    return res.status(401).json({ error: 'Authentication required' })
  }
  try {
    const payload = jwt.verify(token, config.jwtSecret)
    req.userId = Number(payload.sub)
    next()
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' })
  }
}

/** Attaches userId when a valid token is present; continues either way. */
export function optionalAuth(req, _res, next) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : null
  if (!token) {
    req.userId = null
    return next()
  }
  try {
    const payload = jwt.verify(token, config.jwtSecret)
    req.userId = Number(payload.sub)
  } catch {
    req.userId = null
  }
  next()
}