import { prisma } from './prisma.js'
import type { ChecklistCategory } from '../generated/prisma/enums.js'

interface ChecklistLogRow {
  checklistItemId: string
  completed: boolean
}

export function startOfToday(): Date {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d
}

export function endOfToday(): Date {
  const d = new Date()
  d.setHours(23, 59, 59, 999)
  return d
}

export interface ChecklistItemWithStatus {
  id: string
  label: string
  category: ChecklistCategory
  completed: boolean
}

export async function getOrCreateTodayChecklist(
  babyId: string,
): Promise<ChecklistItemWithStatus[]> {
  const today = startOfToday()

  const items = await prisma.checklistItem.findMany({
    where: { babyId },
    orderBy: { createdAt: 'asc' },
  })

  if (items.length === 0) return []

  const existingLogs = await prisma.checklistLog.findMany({
    where: { babyId, date: today },
  })

  const existingByItem = new Map<string, ChecklistLogRow>(
    existingLogs.map((l) => [l.checklistItemId, l]),
  )

  const missing = items.filter((i) => !existingByItem.has(i.id))
  if (missing.length > 0) {
    await prisma.checklistLog.createMany({
      data: missing.map((i) => ({
        checklistItemId: i.id,
        babyId,
        date: today,
        completed: false,
      })),
      skipDuplicates: true,
    })

    const refreshed = await prisma.checklistLog.findMany({
      where: { babyId, date: today },
    })
    refreshed.forEach((l) => existingByItem.set(l.checklistItemId, l))
  }

  return items.map((i) => ({
    id: i.id,
    label: i.label,
    category: i.category,
    completed: existingByItem.get(i.id)?.completed ?? false,
  }))
}
