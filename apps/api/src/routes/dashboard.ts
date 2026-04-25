import { Router, type Request, type Response, type NextFunction } from 'express'
import { prisma } from '../lib/prisma.js'
import { authMiddleware } from '../middleware/auth.js'
import { HttpError } from '../middleware/errorHandler.js'
import {
  endOfToday,
  getOrCreateTodayChecklist,
  startOfToday,
} from '../lib/checklist.js'
import { computeBabyStatus } from '../lib/babyStatus.js'
import { VaccinationStatus } from '../generated/prisma/enums.js'

const router: Router = Router()

router.use(authMiddleware)

router.get('/:babyId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parentId = req.user!.parentId
    const babyId = req.params.babyId!

    const baby = await prisma.baby.findUnique({ where: { id: babyId } })
    if (!baby) throw new HttpError(404, 'Baby not found')
    if (baby.parentId !== parentId) {
      throw new HttpError(403, 'You do not have access to this baby')
    }

    const startToday = startOfToday()
    const endToday = endOfToday()

    const [feedingLogs, latestVitalToday, growthRecords, nextVaccination, checklist] =
      await Promise.all([
        prisma.feedingLog.findMany({
          where: { babyId, loggedAt: { gte: startToday, lte: endToday } },
          orderBy: { loggedAt: 'desc' },
        }),
        prisma.vitalLog.findFirst({
          where: { babyId, loggedAt: { gte: startToday, lte: endToday } },
          orderBy: { loggedAt: 'desc' },
        }),
        prisma.growthRecord.findMany({
          where: { babyId },
          orderBy: { recordedAt: 'desc' },
          take: 2,
        }),
        prisma.vaccination.findFirst({
          where: {
            babyId,
            status: VaccinationStatus.PENDING,
            scheduledDate: { gte: startToday },
          },
          orderBy: { scheduledDate: 'asc' },
        }),
        getOrCreateTodayChecklist(babyId),
      ])

    const feedCount = feedingLogs.length
    const lastFeedTime =
      feedingLogs.length > 0 ? feedingLogs[0]!.loggedAt.toISOString() : null

    const babyStatus = computeBabyStatus({
      temperature: latestVitalToday?.temperature ?? undefined,
      feedCount,
      wetDiapers: latestVitalToday?.wetDiapers ?? undefined,
    })

    const completedCount = checklist.filter((c) => c.completed).length

    res.json({
      success: true,
      data: {
        babyStatus,
        feeding: {
          count: feedCount,
          lastFeedTime,
          logs: feedingLogs,
        },
        vitals: latestVitalToday,
        growth: {
          latest: growthRecords[0] ?? null,
          previous: growthRecords[1] ?? null,
        },
        nextVaccination,
        checklist: {
          total: checklist.length,
          completed: completedCount,
          items: checklist,
        },
      },
    })
  } catch (err) {
    next(err)
  }
})

export default router
