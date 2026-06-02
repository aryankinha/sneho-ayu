import { Router, type Request, type Response, type NextFunction } from 'express'
import bcrypt from 'bcryptjs'
import { prisma } from '../lib/prisma.js'
import { encryptAadhaar } from '../lib/crypto.js'
import {
  REFRESH_EXPIRES_MS,
  signAccessToken,
  signRefreshToken,
  signSignupToken,
  verifyToken,
  verifySignupToken,
} from '../lib/tokens.js'
import { generateOtp, hashOtp, sendOtp } from '../lib/msg91.js'
import { HttpError } from '../middleware/errorHandler.js'

const router: Router = Router()

const REFRESH_COOKIE = 'refreshToken'
const isProd = process.env.NODE_ENV === 'production'
const AUTH_MODE = process.env.AUTH_MODE || 'password'

const OTP_EXPIRY_MS = 10 * 60 * 1000   // 10 minutes
const OTP_MAX_ATTEMPTS = 3
const PIN_MAX_ATTEMPTS = 5
const PIN_LOCK_MS = 30 * 60 * 1000     // 30 minutes

const cookieOptions = {
  httpOnly: true,
  secure: isProd,
  sameSite: 'lax' as const,
  path: '/',
  maxAge: REFRESH_EXPIRES_MS,
}

// ─── Utility ────────────────────────────────────────────────

function isValidRelation(value: unknown): boolean {
  return typeof value === 'string'
}

/**
 * Middleware: gates a route so it only works when AUTH_MODE matches.
 */
function requireAuthMode(mode: 'password' | 'otp') {
  return (_req: Request, _res: Response, next: NextFunction) => {
    if (AUTH_MODE !== mode) {
      next(new HttpError(404, 'Not found'))
      return
    }
    next()
  }
}

// Helper to issue access + refresh tokens and set cookie
async function issueTokens(
  res: Response,
  parent: { id: string; email: string | null },
) {
  const payload = { userId: parent.id, email: parent.email ?? '', role: 'parent' as const }
  const accessToken = signAccessToken(payload)
  const refreshToken = signRefreshToken(payload)

  await prisma.refreshToken.create({
    data: {
      tokenHash: refreshToken,
      userId: parent.id,
      expiresAt: new Date(Date.now() + REFRESH_EXPIRES_MS),
    },
  })

  res.cookie(REFRESH_COOKIE, refreshToken, cookieOptions)
  return { accessToken }
}

// ─── PASSWORD-MODE ROUTES ───────────────────────────────────

interface RegisterBody {
  name?: string
  surname?: string
  email?: string
  password?: string
  phone?: string
  relation?: string
  aadhaar?: string
  age?: number
  gender?: string
  homeAddress?: string
  city?: string
  district?: string
  state?: string
}

router.post('/register', requireAuthMode('password'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = req.body as RegisterBody
    const { name, surname, email, password, phone, relation } = body

    if (!name || !surname || !email || !password || !phone || !relation) {
      throw new HttpError(400, 'Missing required fields')
    }
    if (!isValidRelation(relation)) {
      throw new HttpError(400, 'Invalid relation value')
    }

    const existing = await prisma.user.findFirst({
      where: { OR: [{ email }, { phone }] },
    })
    if (existing) {
      throw new HttpError(409, 'A parent with this email or phone already exists')
    }

    const passwordHash = await bcrypt.hash(password, 10)
    const aadhaarEncrypted = body.aadhaar ? encryptAadhaar(body.aadhaar) : null

    const parent = await prisma.user.create({
      data: {
                email,
        passwordHash,
        phone,
        role: 'parent',
      },
    })

    const { accessToken } = await issueTokens(res, parent)

    res.status(201).json({
      success: true,
      data: {
        accessToken,
        parent: {
          id: parent.id,
          email: parent.email,
        },
      },
    })
  } catch (err) {
    next(err)
  }
})

interface LoginEmailBody {
  email?: string
  password?: string
}

router.post('/login-password', requireAuthMode('password'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password } = req.body as LoginEmailBody
    if (!email || !password) {
      throw new HttpError(400, 'Email and password are required')
    }

    const parent = await prisma.user.findUnique({ where: { email } })
    if (!parent || !parent.passwordHash) throw new HttpError(401, 'Invalid credentials')

    const ok = await bcrypt.compare(password, parent.passwordHash)
    if (!ok) throw new HttpError(401, 'Invalid credentials')

    const { accessToken } = await issueTokens(res, parent)

    res.json({
      success: true,
      data: {
        accessToken,
        parent: {
          id: parent.id,
          email: parent.email,
        },
      },
    })
  } catch (err) {
    next(err)
  }
})

// ─── OTP / PIN ROUTES (work in both modes) ──────────────────

// POST /auth/send-otp  { phone }
router.post('/send-otp', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { phone, purpose } = req.body as { phone?: string; purpose?: string }
    if (!phone) throw new HttpError(400, 'Phone is required')

    const otpPurpose = purpose === 'pin_reset' ? 'pin_reset' : 'signup'

    // If purpose is signup, check phone is not already registered
    if (otpPurpose === 'signup') {
      const existing = await prisma.user.findUnique({ where: { phone } })
      if (existing) throw new HttpError(409, 'Phone already registered')
    }

    // If purpose is pin_reset, check phone IS registered
    if (otpPurpose === 'pin_reset') {
      const existing = await prisma.user.findUnique({ where: { phone } })
      if (!existing) throw new HttpError(404, 'No account found with this phone')
    }

    // Invalidate any active OTPs for this phone+purpose
    await prisma.otpVerification.updateMany({
      where: { phone, purpose: otpPurpose, isUsed: false, expiresAt: { gt: new Date() } },
      data: { isUsed: true },
    })

    const otp = generateOtp()
    const otpHashed = hashOtp(otp)

    await prisma.otpVerification.create({
      data: {
        phone,
        otpHash: otpHashed,
        purpose: otpPurpose,
        expiresAt: new Date(Date.now() + OTP_EXPIRY_MS),
      },
    })

    // Send via MSG91 in prod; noop in dev
    await sendOtp(phone, otp)

    const response: Record<string, unknown> = {
      success: true,
      message: 'OTP sent',
    }

    // In dev mode, include OTP in response for testing
    if (AUTH_MODE === 'password') {
      response.devOtp = otp
    }

    res.json(response)
  } catch (err) {
    next(err)
  }
})

// POST /auth/verify-otp  { phone, otp }
router.post('/verify-otp', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { phone, otp } = req.body as { phone?: string; otp?: string }
    if (!phone || !otp) throw new HttpError(400, 'Phone and OTP are required')

    const record = await prisma.otpVerification.findFirst({
      where: {
        phone,
        isUsed: false,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    })

    if (!record) throw new HttpError(400, 'No active OTP found. Request a new one.')

    if (record.attempts >= OTP_MAX_ATTEMPTS) {
      await prisma.otpVerification.update({
        where: { id: record.id },
        data: { isUsed: true },
      })
      throw new HttpError(429, 'Too many attempts. Request a new OTP.')
    }

    const otpHashed = hashOtp(otp)

    if (otpHashed !== record.otpHash) {
      await prisma.otpVerification.update({
        where: { id: record.id },
        data: { attempts: record.attempts + 1 },
      })
      throw new HttpError(401, 'Invalid OTP')
    }

    // Mark used
    await prisma.otpVerification.update({
      where: { id: record.id },
      data: { isUsed: true, usedAt: new Date() },
    })

    // Issue a short-lived signup token
    const signupToken = signSignupToken({
      phone,
      purpose: record.purpose as 'signup' | 'pin_reset',
    })

    res.json({
      success: true,
      data: { signupToken, purpose: record.purpose },
    })
  } catch (err) {
    next(err)
  }
})

// POST /auth/create-pin  { signupToken, pin, name, surname, relation }
router.post('/create-pin', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { signupToken, pin, name, surname, relation } = req.body as {
      signupToken?: string
      pin?: string
      name?: string
      surname?: string
      relation?: string
    }

    if (!signupToken || !pin) throw new HttpError(400, 'signupToken and pin are required')
    if (!name) throw new HttpError(400, 'Name is required')
    if (!/^\d{4}$/.test(pin)) throw new HttpError(400, 'PIN must be exactly 4 digits')

    let decoded
    try {
      decoded = verifySignupToken(signupToken)
    } catch {
      throw new HttpError(401, 'Invalid or expired signup token')
    }

    if (decoded.purpose !== 'signup') {
      throw new HttpError(400, 'Invalid token purpose')
    }

    // Check phone not already taken
    const existing = await prisma.user.findUnique({ where: { phone: decoded.phone } })
    if (existing) throw new HttpError(409, 'Phone already registered')

    const pinHashed = await bcrypt.hash(pin, 10)

    const validRelation = isValidRelation(relation) ? relation : 'MOTHER'

    const parent = await prisma.user.create({
      data: {
        phone: decoded.phone,
        pinHash: pinHashed,
        role: 'parent',
      },
    })

    const { accessToken } = await issueTokens(res, parent)

    res.status(201).json({
      success: true,
      data: {
        accessToken,
        parent: {
          id: parent.id,
          phone: parent.phone,
        },
      },
    })
  } catch (err) {
    next(err)
  }
})

// POST /auth/login  { phone, pin }
router.post('/login', async (req: Request, res: Response, next: NextFunction) => {
  try {
    // OTP mode: phone + pin login
    if (AUTH_MODE === 'otp') {
      const { phone, pin } = req.body as { phone?: string; pin?: string }
      if (!phone || !pin) throw new HttpError(400, 'Phone and PIN are required')

      const parent = await prisma.user.findUnique({ where: { phone } })
      if (!parent || !parent.pinHash) throw new HttpError(401, 'Invalid credentials')

      // Check lock
      if (parent.lockedUntil && parent.lockedUntil.getTime() > Date.now()) {
        const remainMin = Math.ceil((parent.lockedUntil.getTime() - Date.now()) / 60000)
        throw new HttpError(423, `Account locked. Try again in ${remainMin} minute(s).`)
      }

      const ok = await bcrypt.compare(pin, parent.pinHash)
      if (!ok) {
        const newAttempts = parent.failedPinAttempts + 1
        const updateData: Record<string, unknown> = { failedPinAttempts: newAttempts }
        if (newAttempts >= PIN_MAX_ATTEMPTS) {
          updateData.lockedUntil = new Date(Date.now() + PIN_LOCK_MS)
        }
        await prisma.user.update({ where: { id: parent.id }, data: updateData })
        throw new HttpError(401, 'Invalid credentials')
      }

      // Reset on success
      await prisma.user.update({
        where: { id: parent.id },
        data: { failedPinAttempts: 0, lockedUntil: null },
      })

      const { accessToken } = await issueTokens(res, parent)

      res.json({
        success: true,
        data: {
          accessToken,
          parent: {
            id: parent.id,
            phone: parent.phone,
          },
        },
      })
      return
    }

    // Password mode: email + password login (backwards compatible)
    const { email, password, phone, pin } = req.body as {
      email?: string
      password?: string
      phone?: string
      pin?: string
    }

    // Support phone+pin login in dev mode too
    if (phone && pin) {
      const parent = await prisma.user.findUnique({ where: { phone } })
      if (!parent || !parent.pinHash) throw new HttpError(401, 'Invalid credentials')

      if (parent.lockedUntil && parent.lockedUntil.getTime() > Date.now()) {
        const remainMin = Math.ceil((parent.lockedUntil.getTime() - Date.now()) / 60000)
        throw new HttpError(423, `Account locked. Try again in ${remainMin} minute(s).`)
      }

      const ok = await bcrypt.compare(pin, parent.pinHash)
      if (!ok) {
        const newAttempts = parent.failedPinAttempts + 1
        const updateData: Record<string, unknown> = { failedPinAttempts: newAttempts }
        if (newAttempts >= PIN_MAX_ATTEMPTS) {
          updateData.lockedUntil = new Date(Date.now() + PIN_LOCK_MS)
        }
        await prisma.user.update({ where: { id: parent.id }, data: updateData })
        throw new HttpError(401, 'Invalid credentials')
      }

      await prisma.user.update({
        where: { id: parent.id },
        data: { failedPinAttempts: 0, lockedUntil: null },
      })

      const { accessToken } = await issueTokens(res, parent)

      res.json({
        success: true,
        data: {
          accessToken,
          parent: {
            id: parent.id,
            phone: parent.phone,
          },
        },
      })
      return
    }

    // Fallback: email + password
    if (!email || !password) {
      throw new HttpError(400, 'Email and password are required')
    }

    const parent = await prisma.user.findUnique({ where: { email } })
    if (!parent || !parent.passwordHash) throw new HttpError(401, 'Invalid credentials')

    const ok = await bcrypt.compare(password, parent.passwordHash)
    if (!ok) throw new HttpError(401, 'Invalid credentials')

    const { accessToken } = await issueTokens(res, parent)

    res.json({
      success: true,
      data: {
        accessToken,
        parent: {
          id: parent.id,
          email: parent.email,
        },
      },
    })
  } catch (err) {
    next(err)
  }
})

// POST /auth/forgot-pin  { phone }
router.post('/forgot-pin', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { phone } = req.body as { phone?: string }
    if (!phone) throw new HttpError(400, 'Phone is required')

    const parent = await prisma.user.findUnique({ where: { phone } })
    if (!parent) throw new HttpError(404, 'No account found with this phone')

    // Invalidate existing OTPs
    await prisma.otpVerification.updateMany({
      where: { phone, purpose: 'pin_reset', isUsed: false, expiresAt: { gt: new Date() } },
      data: { isUsed: true },
    })

    const otp = generateOtp()
    const otpHashed = hashOtp(otp)

    await prisma.otpVerification.create({
      data: {
        phone,
        otpHash: otpHashed,
        purpose: 'pin_reset',
        expiresAt: new Date(Date.now() + OTP_EXPIRY_MS),
      },
    })

    await sendOtp(phone, otp)

    const response: Record<string, unknown> = {
      success: true,
      message: 'OTP sent for PIN reset',
    }

    if (AUTH_MODE === 'password') {
      response.devOtp = otp
    }

    res.json(response)
  } catch (err) {
    next(err)
  }
})

// POST /auth/reset-pin  { signupToken, newPin }
router.post('/reset-pin', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { signupToken, newPin } = req.body as { signupToken?: string; newPin?: string }
    if (!signupToken || !newPin) throw new HttpError(400, 'signupToken and newPin are required')
    if (!/^\d{4}$/.test(newPin)) throw new HttpError(400, 'PIN must be exactly 4 digits')

    let decoded
    try {
      decoded = verifySignupToken(signupToken)
    } catch {
      throw new HttpError(401, 'Invalid or expired token')
    }

    if (decoded.purpose !== 'pin_reset') {
      throw new HttpError(400, 'Invalid token purpose')
    }

    const parent = await prisma.user.findUnique({ where: { phone: decoded.phone } })
    if (!parent) throw new HttpError(404, 'User not found')

    const pinHashed = await bcrypt.hash(newPin, 10)

    await prisma.user.update({
      where: { id: parent.id },
      data: {
        pinHash: pinHashed,
        failedPinAttempts: 0,
        lockedUntil: null,
      },
    })

    const { accessToken } = await issueTokens(res, parent)

    res.json({
      success: true,
      data: {
        accessToken,
        parent: {
          id: parent.id,
          phone: parent.phone,
        },
      },
    })
  } catch (err) {
    next(err)
  }
})

// ─── SHARED ROUTES (refresh & logout) ───────────────────────

router.post('/refresh', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const cookies = (req as Request & { cookies?: Record<string, string> }).cookies
    const oldToken = cookies?.[REFRESH_COOKIE]
    if (!oldToken) throw new HttpError(401, 'Missing refresh token')

    const stored = await prisma.refreshToken.findFirst({ where: { tokenHash: oldToken } })
    if (!stored) throw new HttpError(401, 'Invalid refresh token')
    if (stored.expiresAt.getTime() < Date.now()) {
      await prisma.refreshToken.deleteMany({ where: { tokenHash: oldToken } }).catch(() => undefined)
      throw new HttpError(401, 'Refresh token expired')
    }

    let decoded
    try {
      decoded = verifyToken(oldToken)
    } catch {
      await prisma.refreshToken.deleteMany({ where: { tokenHash: oldToken } }).catch(() => undefined)
      throw new HttpError(401, 'Invalid refresh token')
    }

    await prisma.refreshToken.deleteMany({ where: { tokenHash: oldToken } })

    const payload = {
      userId: decoded.userId,
      email: decoded.email,
      role: 'parent' as const,
    }
    const accessToken = signAccessToken(payload)
    const newRefreshToken = signRefreshToken(payload)

    await prisma.refreshToken.create({
      data: {
        tokenHash: newRefreshToken,
        userId: decoded.userId,
        expiresAt: new Date(Date.now() + REFRESH_EXPIRES_MS),
      },
    })

    res.cookie(REFRESH_COOKIE, newRefreshToken, cookieOptions)
    res.json({ success: true, data: { accessToken } })
  } catch (err) {
    next(err)
  }
})

router.post('/logout', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const cookies = (req as Request & { cookies?: Record<string, string> }).cookies
    const token = cookies?.[REFRESH_COOKIE]
    if (token) {
      await prisma.refreshToken.deleteMany({ where: { tokenHash: token } }).catch(() => undefined)
    }
    res.clearCookie(REFRESH_COOKIE, { path: '/' })
    res.json({ success: true, message: 'Logged out' })
  } catch (err) {
    next(err)
  }
})

export default router
