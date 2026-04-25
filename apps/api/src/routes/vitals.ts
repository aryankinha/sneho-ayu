import { Router, type Request, type Response, type NextFunction } from 'express'
import { prisma } from '../lib/prisma.js'
import { authMiddleware } from '../middleware/auth.js'
import { HttpError } from '../middleware/errorHandler.js'
import { endOfToday, startOfToday } from '../lib/checklist.js'

const router: Router = Router()

router.use(authMiddleware)

interface VitalBody {
  temperature?: number
  wetDiapers?: number
  sleepHours?: number
  kmcMinutes?: number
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

    const body = req.body as VitalBody
    const log = await prisma.vitalLog.create({
      data: {
        babyId: babyId!,
        temperature: body.temperature ?? null,
        wetDiapers: body.wetDiapers ?? null,
        sleepHours: body.sleepHours ?? null,
        kmcMinutes: body.kmcMinutes ?? null,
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

    const log = await prisma.vitalLog.findFirst({
      where: {
        babyId: babyId!,
        loggedAt: { gte: startOfToday(), lte: endOfToday() },
      },
      orderBy: { loggedAt: 'desc' },
    })

    res.json({ success: true, data: log })
  } catch (err) {
    next(err)
  }
})

export default router
