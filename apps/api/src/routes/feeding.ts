import { Router, type Request, type Response, type NextFunction } from 'express'
import { prisma } from '../lib/prisma.js'
import { authMiddleware } from '../middleware/auth.js'
import { HttpError } from '../middleware/errorHandler.js'
import { endOfToday, startOfToday } from '../lib/checklist.js'
import { FeedingType } from '../generated/prisma/enums.js'

const router: Router = Router()

router.use(authMiddleware)

interface FeedingBody {
  type?: string
  durationMinutes?: number
  amountMl?: number
  notes?: string
}

function isFeedingType(v: unknown): v is FeedingType {
  return typeof v === 'string' && (Object.values(FeedingType) as string[]).includes(v)
}

async function assertBabyOwned(babyId: string, parentId: string): Promise<void> {
  const baby = await prisma.baby.findUnique({ where: { id: babyId } })
  if (!baby) throw new HttpError(404, 'Baby not found')
  if (baby.parentId !== parentId) {
    throw new HttpError(403, 'You do not have access to this baby')
  }
}

router.post('/:babyId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parentId = req.user!.parentId
    const { babyId } = req.params
    await assertBabyOwned(babyId!, parentId)

    const body = req.body as FeedingBody
    if (!body.type) throw new HttpError(400, 'type is required')
    if (!isFeedingType(body.type)) throw new HttpError(400, 'Invalid feeding type')

    const log = await prisma.feedingLog.create({
      data: {
        babyId: babyId!,
        type: body.type,
        durationMinutes: body.durationMinutes ?? null,
        amountMl: body.amountMl ?? null,
        notes: body.notes ?? null,
      },
    })

    res.status(201).json({ success: true, data: log })
  } catch (err) {
    next(err)
  }
})

router.get('/:babyId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parentId = req.user!.parentId
    const { babyId } = req.params
    await assertBabyOwned(babyId!, parentId)

    const logs = await prisma.feedingLog.findMany({
      where: {
        babyId: babyId!,
        loggedAt: { gte: startOfToday(), lte: endOfToday() },
      },
      orderBy: { loggedAt: 'desc' },
    })

    res.json({ success: true, data: logs })
  } catch (err) {
    next(err)
  }
})

export default router
