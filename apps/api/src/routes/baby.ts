import { Router, type Request, type Response, type NextFunction } from 'express'
import { prisma } from '../lib/prisma.js'
import { authMiddleware } from '../middleware/auth.js'
import { HttpError } from '../middleware/errorHandler.js'
import { BirthCondition, Gender } from '../generated/prisma/enums.js'

const router: Router = Router()

router.use(authMiddleware)

interface BabyBody {
  name?: string
  gender?: string
  dateOfBirth?: string
  motherHealthId?: string
  timeOfBirth?: string
  birthWeight?: number
  birthLength?: number
  headCircumference?: number
  gestationalAge?: number
  birthCondition?: string
  hospital?: string
}

function isGender(v: unknown): v is Gender {
  return typeof v === 'string' && (Object.values(Gender) as string[]).includes(v)
}
function isBirthCondition(v: unknown): v is BirthCondition {
  return typeof v === 'string' && (Object.values(BirthCondition) as string[]).includes(v)
}

router.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parentId = req.user!.parentId
    const body = req.body as BabyBody

    if (!body.name || !body.gender || !body.dateOfBirth) {
      throw new HttpError(400, 'name, gender, and dateOfBirth are required')
    }
    if (!isGender(body.gender)) throw new HttpError(400, 'Invalid gender')
    if (body.birthCondition && !isBirthCondition(body.birthCondition)) {
      throw new HttpError(400, 'Invalid birthCondition')
    }

    const dob = new Date(body.dateOfBirth)
    if (Number.isNaN(dob.getTime())) throw new HttpError(400, 'Invalid dateOfBirth')

    const baby = await prisma.baby.create({
      data: {
        parentId,
        name: body.name,
        gender: body.gender,
        dateOfBirth: dob,
        motherHealthId: body.motherHealthId ?? null,
        timeOfBirth: body.timeOfBirth ?? null,
        birthWeight: body.birthWeight ?? null,
        birthLength: body.birthLength ?? null,
        headCircumference: body.headCircumference ?? null,
        gestationalAge: body.gestationalAge ?? null,
        birthCondition: (body.birthCondition ?? BirthCondition.NORMAL) as BirthCondition,
        hospital: body.hospital ?? null,
      },
    })

    res.status(201).json({ success: true, data: baby })
  } catch (err) {
    next(err)
  }
})

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parentId = req.user!.parentId
    const babies = await prisma.baby.findMany({
      where: { parentId },
      orderBy: { createdAt: 'desc' },
    })
    res.json({ success: true, data: babies })
  } catch (err) {
    next(err)
  }
})

router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parentId = req.user!.parentId
    const { id } = req.params
    const baby = await prisma.baby.findFirst({ where: { id, parentId } })
    if (!baby) throw new HttpError(404, 'Baby not found')
    res.json({ success: true, data: baby })
  } catch (err) {
    next(err)
  }
})

export default router
