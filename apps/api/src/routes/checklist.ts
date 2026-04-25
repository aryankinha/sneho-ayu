import { Router, type Request, type Response, type NextFunction } from 'express'
import { prisma } from '../lib/prisma.js'
import { authMiddleware } from '../middleware/auth.js'
import { HttpError } from '../middleware/errorHandler.js'
import { getOrCreateTodayChecklist, startOfToday } from '../lib/checklist.js'
import { ChecklistCategory } from '../generated/prisma/enums.js'

const router: Router = Router()

router.use(authMiddleware)

interface CreateItemBody {
  label?: string
  category?: string
}

interface UpdateItemBody {
  completed?: boolean
}

function isCategory(v: unknown): v is ChecklistCategory {
  return (
    typeof v === 'string' &&
    (Object.values(ChecklistCategory) as string[]).includes(v)
  )
}

async function assertBabyOwned(babyId: string, parentId: string): Promise<void> {
  const baby = await prisma.baby.findUnique({ where: { id: babyId } })
  if (!baby) throw new HttpError(404, 'Baby not found')
  if (baby.parentId !== parentId) {
    throw new HttpError(403, 'You do not have access to this baby')
  }
}

router.get('/:babyId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parentId = req.user!.parentId
    const { babyId } = req.params
    await assertBabyOwned(babyId!, parentId)

    const items = await getOrCreateTodayChecklist(babyId!)
    const completed = items.filter((i) => i.completed).length

    res.json({
      success: true,
      data: { total: items.length, completed, items },
    })
  } catch (err) {
    next(err)
  }
})

router.post('/:babyId/items', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parentId = req.user!.parentId
    const { babyId } = req.params
    await assertBabyOwned(babyId!, parentId)

    const body = req.body as CreateItemBody
    if (!body.label) throw new HttpError(400, 'label is required')
    if (!body.category) throw new HttpError(400, 'category is required')
    if (!isCategory(body.category)) throw new HttpError(400, 'Invalid category')

    const item = await prisma.checklistItem.create({
      data: {
        babyId: babyId!,
        label: body.label,
        category: body.category,
      },
    })

    await prisma.checklistLog.create({
      data: {
        checklistItemId: item.id,
        babyId: babyId!,
        date: startOfToday(),
        completed: false,
      },
    })

    res.status(201).json({ success: true, data: item })
  } catch (err) {
    next(err)
  }
})

router.patch(
  '/:babyId/items/:itemId',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parentId = req.user!.parentId
      const { babyId, itemId } = req.params
      await assertBabyOwned(babyId!, parentId)

      const item = await prisma.checklistItem.findUnique({ where: { id: itemId } })
      if (!item || item.babyId !== babyId) {
        throw new HttpError(404, 'Checklist item not found')
      }

      const body = req.body as UpdateItemBody
      if (typeof body.completed !== 'boolean') {
        throw new HttpError(400, 'completed (boolean) is required')
      }

      const today = startOfToday()
      const log = await prisma.checklistLog.upsert({
        where: {
          checklistItemId_date: { checklistItemId: itemId!, date: today },
        },
        update: { completed: body.completed },
        create: {
          checklistItemId: itemId!,
          babyId: babyId!,
          date: today,
          completed: body.completed,
        },
      })

      res.json({ success: true, data: log })
    } catch (err) {
      next(err)
    }
  },
)

export default router
