import jwt, { type SignOptions } from 'jsonwebtoken'
import type { AuthPayload } from '../middleware/auth.js'

const ACCESS_EXPIRES_IN: SignOptions['expiresIn'] = '15m'
const REFRESH_EXPIRES_IN: SignOptions['expiresIn'] = '7d'
export const REFRESH_EXPIRES_MS = 7 * 24 * 60 * 60 * 1000

function getSecret(): string {
  const secret = process.env.JWT_SECRET
  if (!secret) throw new Error('JWT_SECRET not set')
  return secret
}

export function signAccessToken(payload: AuthPayload): string {
  return jwt.sign(payload, getSecret(), { expiresIn: ACCESS_EXPIRES_IN })
}

export function signRefreshToken(payload: AuthPayload): string {
  return jwt.sign(payload, getSecret(), { expiresIn: REFRESH_EXPIRES_IN })
}

export function verifyToken(token: string): AuthPayload {
  return jwt.verify(token, getSecret()) as AuthPayload
}
