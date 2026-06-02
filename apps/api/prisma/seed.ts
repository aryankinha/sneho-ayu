import 'dotenv/config'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../src/generated/prisma/client.js'
import bcrypt from 'bcryptjs'

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! })
const prisma = new PrismaClient({ adapter })

async function main() {
  // ─── 1. Hospitals ───────────────────────────────────────

  const hospitals = [
    { name: 'Bankura Medical College and Hospital', code: 'BANK', district: 'Bankura', type: 'primary_site' },
    { name: 'Burdwan Medical College and Hospital', code: 'BURD', district: 'Burdwan', type: 'primary_site' },
    { name: 'Purba Bardhaman District Hospital', code: 'PBAR', district: 'Purba Bardhaman', type: 'primary_site' },
    { name: 'Purulia Government Medical College', code: 'PURU', district: 'Purulia', type: 'pilot_site' },
  ] as const

  for (const h of hospitals) {
    const hospital = await prisma.hospital.upsert({
      where: { code: h.code },
      update: { name: h.name, district: h.district, type: h.type },
      create: { name: h.name, code: h.code, district: h.district, type: h.type },
    })
    console.log(`✓ Hospital: ${hospital.name} [${hospital.code}]`)
  }

  // ─── 2. Researcher user + profile ──────────────────────

  const researcherEmail = 'dr.ponnarasi@snehoayu.in'
  const passwordHash = await bcrypt.hash('changeme123', 10)

  const user = await prisma.user.upsert({
    where: { email: researcherEmail },
    update: { passwordHash, role: 'researcher', preferredLanguage: 'en' },
    create: {
      email: researcherEmail,
      passwordHash,
      role: 'researcher',
      preferredLanguage: 'en',
    },
  })
  console.log(`✓ User: ${user.email} [${user.role}]`)

  const profile = await prisma.researcherProfile.upsert({
    where: { userId: user.id },
    update: {
      fullName: 'Dr. P. Ponnarasi',
      designation: 'Principal Investigator',
      email: researcherEmail,
      accessLevel: 'full',
    },
    create: {
      userId: user.id,
      fullName: 'Dr. P. Ponnarasi',
      designation: 'Principal Investigator',
      email: researcherEmail,
      accessLevel: 'full',
    },
  })
  console.log(`✓ ResearcherProfile: ${profile.fullName} [${profile.accessLevel}]`)

  console.log('\n🌱 Seed complete.')
}

main()
  .catch((e) => {
    console.error('Seed failed:', e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
