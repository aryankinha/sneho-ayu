import { Router, type Request, type Response, type NextFunction } from 'express'
import bcrypt from 'bcryptjs'
import { prisma } from '../lib/prisma.js'
import { encryptAadhaar } from '../lib/crypto.js'
import {
  REFRESH_EXPIRES_MS,
  signAccessToken,
  signRefreshToken,
  verifyToken,
} from '../lib/tokens.js'
import { HttpError } from '../middleware/errorHandler.js'
import { Relation } from '../generated/prisma/enums.js'

const router: Router = Router()

const REFRESH_COOKIE = 'refreshToken'
const isProd = process.env.NODE_ENV === 'production'

const cookieOptions = {
  httpOnly: true,
  secure: isProd,
  sameSite: 'lax' as const,
  path: '/',
  maxAge: REFRESH_EXPIRES_MS,
}

function isValidRelation(value: unknown): value is Relation {
  return (
    typeof value === 'string' &&
    (Object.values(Relation) as string[]).includes(value)
  )
}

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

router.post('/register', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = req.body as RegisterBody
    const { name, surname, email, password, phone, relation } = body

    if (!name || !surname || !email || !password || !phone || !relation) {
      throw new HttpError(400, 'Missing required fields')
    }
    if (!isValidRelation(relation)) {
      throw new HttpError(400, 'Invalid relation value')
    }

    const existing = await prisma.parent.findFirst({
      where: { OR: [{ email }, { phone }] },
    })
    if (existing) {
      throw new HttpError(409, 'A parent with this email or phone already exists')
    }

    const passwordHash = await bcrypt.hash(password, 10)
    const aadhaarEncrypted = body.aadhaar ? encryptAadhaar(body.aadhaar) : null

    const parent = await prisma.parent.create({
      data: {
        name,
        surname,
        email,
        password: passwordHash,
        phone,
        relation,
        aadhaar: aadhaarEncrypted,
        age: body.age ?? null,
        gender: body.gender ?? null,
        homeAddress: body.homeAddress ?? null,
        city: body.city ?? null,
        district: body.district ?? null,
        state: body.state ?? null,
      },
    })

    const payload = { parentId: parent.id, email: parent.email, role: 'parent' as const }
    const accessToken = signAccessToken(payload)
    const refreshToken = signRefreshToken(payload)

    await prisma.refreshToken.create({
      data: {
        token: refreshToken,
        parentId: parent.id,
        expiresAt: new Date(Date.now() + REFRESH_EXPIRES_MS),
      },
    })

    res.cookie(REFRESH_COOKIE, refreshToken, cookieOptions)
    res.status(201).json({
      success: true,
      data: {
        accessToken,
        parent: {
          id: parent.id,
          name: parent.name,
          email: parent.email,
          relation: parent.relation,
        },
      },
    })
  } catch (err) {
    next(err)
  }
})

interface LoginBody {
  email?: string
  password?: string
}

router.post('/login', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password } = req.body as LoginBody
    if (!email || !password) {
      throw new HttpError(400, 'Email and password are required')
    }

    const parent = await prisma.parent.findUnique({ where: { email } })
    if (!parent) throw new HttpError(401, 'Invalid credentials')

    const ok = await bcrypt.compare(password, parent.password)
    if (!ok) throw new HttpError(401, 'Invalid credentials')

    const payload = { parentId: parent.id, email: parent.email, role: 'parent' as const }
    const accessToken = signAccessToken(payload)
    const refreshToken = signRefreshToken(payload)

    await prisma.refreshToken.create({
      data: {
        token: refreshToken,
        parentId: parent.id,
        expiresAt: new Date(Date.now() + REFRESH_EXPIRES_MS),
      },
    })

    res.cookie(REFRESH_COOKIE, refreshToken, cookieOptions)
    res.json({
      success: true,
      data: {
        accessToken,
        parent: {
          id: parent.id,
          name: parent.name,
          email: parent.email,
          relation: parent.relation,
        },
      },
    })
  } catch (err) {
    next(err)
  }
})

router.post('/refresh', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const cookies = (req as Request & { cookies?: Record<string, string> }).cookies
    const oldToken = cookies?.[REFRESH_COOKIE]
    if (!oldToken) throw new HttpError(401, 'Missing refresh token')

    const stored = await prisma.refreshToken.findUnique({ where: { token: oldToken } })
    if (!stored) throw new HttpError(401, 'Invalid refresh token')
    if (stored.expiresAt.getTime() < Date.now()) {
      await prisma.refreshToken.delete({ where: { token: oldToken } }).catch(() => undefined)
      throw new HttpError(401, 'Refresh token expired')
    }

    let decoded
    try {
      decoded = verifyToken(oldToken)
    } catch {
      await prisma.refreshToken.delete({ where: { token: oldToken } }).catch(() => undefined)
      throw new HttpError(401, 'Invalid refresh token')
    }

    await prisma.refreshToken.delete({ where: { token: oldToken } })

    const payload = {
      parentId: decoded.parentId,
      email: decoded.email,
      role: 'parent' as const,
    }
    const accessToken = signAccessToken(payload)
    const newRefreshToken = signRefreshToken(payload)

    await prisma.refreshToken.create({
      data: {
        token: newRefreshToken,
        parentId: decoded.parentId,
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
      await prisma.refreshToken.delete({ where: { token } }).catch(() => undefined)
    }
    res.clearCookie(REFRESH_COOKIE, { path: '/' })
    res.json({ success: true, message: 'Logged out' })
  } catch (err) {
    next(err)
  }
})

export default router
