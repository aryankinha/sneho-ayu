import { Router, type Request, type Response, type NextFunction } from 'express'
import { prisma } from '../lib/prisma.js'
import { authMiddleware } from '../middleware/auth.js'
import { HttpError } from '../middleware/errorHandler.js'

const router: Router = Router()

router.use(authMiddleware)

interface GrowthBody {
  weight?: number
  length?: number
  headCircumference?: number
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

    const body = req.body as GrowthBody
    if (body.weight === undefined || body.weight === null) {
      throw new HttpError(400, 'weight is required')
    }

    const record = await prisma.growthRecord.create({
      data: {
        babyId: babyId!,
        weight: body.weight,
        length: body.length ?? null,
        headCircumference: body.headCircumference ?? null,
      },
    })

    res.status(201).json({ success: true, data: record })
  } catch (err) {
    next(err)
  }
})

router.get('/:babyId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parentId = req.user!.parentId
    const { babyId } = req.params
    await assertBabyOwned(babyId!, parentId)

    const records = await prisma.growthRecord.findMany({
      where: { babyId: babyId! },
      orderBy: { recordedAt: 'desc' },
    })

    res.json({ success: true, data: records })
  } catch (err) {
    next(err)
  }
})

export default router
