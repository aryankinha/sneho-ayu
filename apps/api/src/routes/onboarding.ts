import { Router, type Request, type Response, type NextFunction } from 'express'
import { prisma } from '../lib/prisma.js'
import { authMiddleware } from '../middleware/auth.js'
import { HttpError } from '../middleware/errorHandler.js'

const router: Router = Router()

// ─── Helpers ────────────────────────────────────────────────

function requireFields(body: Record<string, unknown>, fields: string[]): void {
  for (const field of fields) {
    if (body[field] === undefined || body[field] === null || body[field] === '') {
      throw new HttpError(400, `Missing required field: ${field}`)
    }
  }
}

function requireRole(req: Request, role: string): void {
  if (!req.user) throw new HttpError(401, 'Authentication required')
  if (req.user.role !== role) throw new HttpError(403, `Role '${role}' required`)
}

// ─── POST /onboarding/hospital-code ─────────────────────────

router.post('/hospital-code', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { code } = req.body as { code?: string }
    if (!code) throw new HttpError(400, 'Missing required field: code')

    const hospital = await prisma.hospital.findFirst({
      where: { code: { equals: code, mode: 'insensitive' } },
    })

    if (!hospital) throw new HttpError(404, 'Invalid hospital code')
    if (!hospital.isActive) throw new HttpError(403, 'Enrolment closed for this site')

    res.json({
      success: true,
      data: { hospitalId: hospital.id, hospitalName: hospital.name },
    })
  } catch (err) {
    next(err)
  }
})

// ─── GET /onboarding/next-participant-code ──────────────────

router.get('/next-participant-code', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { hospitalCode, studyGroup } = req.query as {
      hospitalCode?: string
      studyGroup?: string
    }

    if (!hospitalCode) throw new HttpError(400, 'Missing required field: hospitalCode')
    if (!studyGroup || !['study', 'control'].includes(studyGroup)) {
      throw new HttpError(400, 'Missing required field: studyGroup (must be "study" or "control")')
    }

    const hospital = await prisma.hospital.findFirst({
      where: { code: { equals: hospitalCode, mode: 'insensitive' } },
    })
    if (!hospital) throw new HttpError(404, 'Invalid hospital code')

    const count = await prisma.motherProfile.count({
      where: { hospitalId: hospital.id, studyGroup },
    })

    const nextNumber = (count + 1).toString().padStart(3, '0')
    const prefix = studyGroup === 'study' ? 'S' : 'C'
    const participantCode = `${hospital.code}-${prefix}-${nextNumber}`

    res.json({ success: true, data: { participantCode } })
  } catch (err) {
    next(err)
  }
})

// ─── POST /onboarding/mother-profile ────────────────────────

router.post('/mother-profile', authMiddleware, async (req: Request, res: Response, next: NextFunction) => {
  try {
    requireRole(req, 'mother')

    const body = req.body as Record<string, unknown>
    requireFields(body, [
      'participantCode',
      'studyGroup',
      'hospitalId',
      'ageRange',
      'educationMother',
      'educationFather',
      'occupationMother',
      'occupationFather',
      'incomeClass',
      'familyType',
      'familyMembersCount',
      'religion',
      'residenceType',
      'prevPretermEducation',
    ])

    const {
      participantCode,
      studyGroup,
      hospitalId,
      fullName,
      ageRange,
      educationMother,
      educationFather,
      occupationMother,
      occupationFather,
      incomeClass,
      familyType,
      familyMembersCount,
      religion,
      residenceType,
      contactNumber,
      prevPretermEducation,
      educationSource,
    } = body as {
      participantCode: string
      studyGroup: string
      hospitalId: string
      fullName?: string
      ageRange: string
      educationMother: string
      educationFather: string
      occupationMother: string
      occupationFather: string
      incomeClass: string
      familyType: string
      familyMembersCount: string
      religion: string
      residenceType: string
      contactNumber?: string
      prevPretermEducation: boolean
      educationSource?: string[]
    }

    const profile = await prisma.motherProfile.create({
      data: {
        userId: req.user!.userId,
        participantCode,
        studyGroup,
        hospitalId,
        fullName: fullName ?? null,
        ageRange,
        educationMother,
        educationFather,
        occupationMother,
        occupationFather,
        incomeClass,
        familyType,
        familyMembersCount,
        religion,
        residenceType,
        contactNumber: contactNumber ?? null,
        prevPretermEducation: Boolean(prevPretermEducation),
        educationSource: Array.isArray(educationSource) ? educationSource : [],
      },
    })

    res.status(201).json({ success: true, data: { profileId: profile.id } })
  } catch (err) {
    next(err)
  }
})

// ─── POST /onboarding/baby-profile ──────────────────────────

router.post('/baby-profile', authMiddleware, async (req: Request, res: Response, next: NextFunction) => {
  try {
    requireRole(req, 'mother')

    const body = req.body as Record<string, unknown>
    requireFields(body, [
      'sex',
      'dateOfBirth',
      'gestationalAgeWeeks',
      'birthWeightGrams',
      'weightAtDischargeGrams',
      'placeOfDelivery',
      'nicuStayDays',
      'skinToSkinAtBirth',
      'kmcInNicu',
      'feedingAtDischarge',
      'criedAtBirth',
      'neededResuscitation',
      'dischargeDate',
    ])

    const {
      babyName,
      sex,
      dateOfBirth,
      gestationalAgeWeeks,
      birthWeightGrams,
      weightAtDischargeGrams,
      placeOfDelivery,
      nicuStayDays,
      skinToSkinAtBirth,
      kmcInNicu,
      feedingAtDischarge,
      criedAtBirth,
      neededResuscitation,
      dischargeDate,
    } = body as {
      babyName?: string
      sex: string
      dateOfBirth: string
      gestationalAgeWeeks: number
      birthWeightGrams: number
      weightAtDischargeGrams: number
      placeOfDelivery: string
      nicuStayDays: number
      skinToSkinAtBirth: boolean
      kmcInNicu: boolean
      feedingAtDischarge: string
      criedAtBirth: boolean
      neededResuscitation: boolean
      dischargeDate: string
    }

    const motherProfile = await prisma.motherProfile.findUnique({
      where: { userId: req.user!.userId },
    })
    if (!motherProfile) throw new HttpError(404, 'Mother profile not found. Complete mother profile first.')

    // Auto-calculate birthWeightStratum
    const weight = Number(birthWeightGrams)
    let birthWeightStratum: string
    if (weight < 1500) {
      birthWeightStratum = 'under_1500'
    } else if (weight < 2500) {
      birthWeightStratum = '1500_to_2500'
    } else {
      birthWeightStratum = 'over_2500'
    }

    const babyProfile = await prisma.babyProfile.create({
      data: {
        motherProfileId: motherProfile.id,
        babyName: babyName ?? null,
        sex,
        dateOfBirth: new Date(dateOfBirth),
        gestationalAgeWeeks: Number(gestationalAgeWeeks),
        birthWeightGrams: Number(birthWeightGrams),
        weightAtDischargeGrams: Number(weightAtDischargeGrams),
        placeOfDelivery,
        nicuStayDays: Number(nicuStayDays),
        skinToSkinAtBirth: Boolean(skinToSkinAtBirth),
        kmcInNicu: Boolean(kmcInNicu),
        feedingAtDischarge,
        criedAtBirth: Boolean(criedAtBirth),
        neededResuscitation: Boolean(neededResuscitation),
        birthWeightStratum,
        dischargeDate: new Date(dischargeDate),
      },
    })

    res.status(201).json({ success: true, data: { profileId: babyProfile.id } })
  } catch (err) {
    next(err)
  }
})

// ─── POST /onboarding/complete ──────────────────────────────

router.post('/complete', authMiddleware, async (req: Request, res: Response, next: NextFunction) => {
  try {
    requireRole(req, 'mother')

    const motherProfile = await prisma.motherProfile.findUnique({
      where: { userId: req.user!.userId },
      include: { babyProfile: true },
    })
    if (!motherProfile) throw new HttpError(404, 'Mother profile not found')
    if (!motherProfile.babyProfile) throw new HttpError(404, 'Baby profile not found. Complete baby profile first.')

    const discharge = motherProfile.babyProfile.dischargeDate

    const timePoints = [
      { timePoint: 'baseline', offsetDays: 0 },
      { timePoint: '1_month', offsetDays: 30 },
      { timePoint: '3_months', offsetDays: 90 },
      { timePoint: '6_months', offsetDays: 180 },
    ] as const

    const schedules = await Promise.all(
      timePoints.map((tp) => {
        const scheduledDate = new Date(discharge)
        scheduledDate.setDate(scheduledDate.getDate() + tp.offsetDays)

        return prisma.followUpSchedule.create({
          data: {
            motherProfileId: motherProfile.id,
            timePoint: tp.timePoint,
            scheduledDate,
            status: 'pending',
            dataComplete: false,
          },
        })
      }),
    )

    res.status(201).json({ success: true, data: { schedules } })
  } catch (err) {
    next(err)
  }
})

export default router
