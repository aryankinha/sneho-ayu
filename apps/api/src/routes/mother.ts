import { Router, type Request, type Response, type NextFunction } from 'express'
import { prisma } from '../lib/prisma.js'
import { authMiddleware } from '../middleware/auth.js'
import { HttpError } from '../middleware/errorHandler.js'
import { DeliveryType, MotherStatus } from '../generated/prisma/enums.js'

const router: Router = Router()

router.use(authMiddleware)

interface MotherBody {
  status?: string
  expectedDueDate?: string
  currentWeek?: number
  complications?: string
  deliveryDate?: string
  deliveryType?: string
  isBreastfeeding?: boolean
  lastCheckupDate?: string
}

function isStatus(v: unknown): v is MotherStatus {
  return typeof v === 'string' && (Object.values(MotherStatus) as string[]).includes(v)
}
function isDeliveryType(v: unknown): v is DeliveryType {
  return typeof v === 'string' && (Object.values(DeliveryType) as string[]).includes(v)
}

function parseDate(v: string | undefined, field: string): Date | null {
  if (v === undefined || v === null || v === '') return null
  const d = new Date(v)
  if (Number.isNaN(d.getTime())) throw new HttpError(400, `Invalid ${field}`)
  return d
}

function buildData(body: MotherBody, requireStatus: boolean) {
  if (body.status !== undefined && !isStatus(body.status)) {
    throw new HttpError(400, 'Invalid status')
  }
  if (requireStatus && !body.status) {
    throw new HttpError(400, 'status is required')
  }
  if (body.deliveryType !== undefined && body.deliveryType !== null && !isDeliveryType(body.deliveryType)) {
    throw new HttpError(400, 'Invalid deliveryType')
  }

  return {
    ...(body.status !== undefined ? { status: body.status as MotherStatus } : {}),
    expectedDueDate: parseDate(body.expectedDueDate, 'expectedDueDate'),
    currentWeek: body.currentWeek ?? null,
    complications: body.complications ?? null,
    deliveryDate: parseDate(body.deliveryDate, 'deliveryDate'),
    deliveryType: (body.deliveryType ?? null) as DeliveryType | null,
    isBreastfeeding: body.isBreastfeeding ?? null,
    lastCheckupDate: parseDate(body.lastCheckupDate, 'lastCheckupDate'),
  }
}

router.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parentId = req.user!.parentId
    const body = req.body as MotherBody
    const data = buildData(body, true)

    const record = await prisma.motherHealth.upsert({
      where: { parentId },
      update: data,
      create: {
        parentId,
        status: data.status as MotherStatus,
        expectedDueDate: data.expectedDueDate,
        currentWeek: data.currentWeek,
        complications: data.complications,
        deliveryDate: data.deliveryDate,
        deliveryType: data.deliveryType,
        isBreastfeeding: data.isBreastfeeding,
        lastCheckupDate: data.lastCheckupDate,
      },
    })

    res.status(201).json({ success: true, data: record })
  } catch (err) {
    next(err)
  }
})

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parentId = req.user!.parentId
    const record = await prisma.motherHealth.findUnique({ where: { parentId } })
    if (!record) throw new HttpError(404, 'Mother health record not found')
    res.json({ success: true, data: record })
  } catch (err) {
    next(err)
  }
})

router.patch('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parentId = req.user!.parentId
    const body = req.body as MotherBody

    const existing = await prisma.motherHealth.findUnique({ where: { parentId } })
    if (!existing) throw new HttpError(404, 'Mother health record not found')

    const data = buildData(body, false)
    const updated = await prisma.motherHealth.update({
      where: { parentId },
      data,
    })

    res.json({ success: true, data: updated })
  } catch (err) {
    next(err)
  }
})

export default router
