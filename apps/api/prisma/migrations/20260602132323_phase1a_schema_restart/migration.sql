/*
  Warnings:

  - You are about to drop the column `parentId` on the `RefreshToken` table. All the data in the column will be lost.
  - You are about to drop the column `token` on the `RefreshToken` table. All the data in the column will be lost.
  - You are about to drop the `Baby` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `ChecklistItem` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `ChecklistLog` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `FeedingLog` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `GrowthRecord` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `MotherHealth` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Parent` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Vaccination` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `VitalLog` table. If the table is not empty, all the data it contains will be lost.
  - Added the required column `tokenHash` to the `RefreshToken` table without a default value. This is not possible if the table is not empty.
  - Added the required column `userId` to the `RefreshToken` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "Baby" DROP CONSTRAINT "Baby_motherHealthId_fkey";

-- DropForeignKey
ALTER TABLE "Baby" DROP CONSTRAINT "Baby_parentId_fkey";

-- DropForeignKey
ALTER TABLE "ChecklistItem" DROP CONSTRAINT "ChecklistItem_babyId_fkey";

-- DropForeignKey
ALTER TABLE "ChecklistLog" DROP CONSTRAINT "ChecklistLog_checklistItemId_fkey";

-- DropForeignKey
ALTER TABLE "FeedingLog" DROP CONSTRAINT "FeedingLog_babyId_fkey";

-- DropForeignKey
ALTER TABLE "GrowthRecord" DROP CONSTRAINT "GrowthRecord_babyId_fkey";

-- DropForeignKey
ALTER TABLE "MotherHealth" DROP CONSTRAINT "MotherHealth_parentId_fkey";

-- DropForeignKey
ALTER TABLE "RefreshToken" DROP CONSTRAINT "RefreshToken_parentId_fkey";

-- DropForeignKey
ALTER TABLE "Vaccination" DROP CONSTRAINT "Vaccination_babyId_fkey";

-- DropForeignKey
ALTER TABLE "VitalLog" DROP CONSTRAINT "VitalLog_babyId_fkey";

-- DropIndex
DROP INDEX "RefreshToken_token_key";

-- AlterTable
ALTER TABLE "RefreshToken" DROP COLUMN "parentId",
DROP COLUMN "token",
ADD COLUMN     "deviceInfo" TEXT,
ADD COLUMN     "revokedAt" TIMESTAMP(3),
ADD COLUMN     "tokenHash" TEXT NOT NULL,
ADD COLUMN     "userId" TEXT NOT NULL;

-- DropTable
DROP TABLE "Baby";

-- DropTable
DROP TABLE "ChecklistItem";

-- DropTable
DROP TABLE "ChecklistLog";

-- DropTable
DROP TABLE "FeedingLog";

-- DropTable
DROP TABLE "GrowthRecord";

-- DropTable
DROP TABLE "MotherHealth";

-- DropTable
DROP TABLE "Parent";

-- DropTable
DROP TABLE "Vaccination";

-- DropTable
DROP TABLE "VitalLog";

-- DropEnum
DROP TYPE "BirthCondition";

-- DropEnum
DROP TYPE "ChecklistCategory";

-- DropEnum
DROP TYPE "DeliveryType";

-- DropEnum
DROP TYPE "FeedingType";

-- DropEnum
DROP TYPE "Gender";

-- DropEnum
DROP TYPE "MotherStatus";

-- DropEnum
DROP TYPE "Relation";

-- DropEnum
DROP TYPE "VaccinationStatus";

-- CreateTable
CREATE TABLE "Hospital" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "district" TEXT NOT NULL,
    "state" TEXT NOT NULL DEFAULT 'West Bengal',
    "type" TEXT NOT NULL,
    "emergencyPhone" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Hospital_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "phone" TEXT,
    "email" TEXT,
    "pinHash" TEXT,
    "passwordHash" TEXT,
    "role" TEXT NOT NULL,
    "preferredLanguage" TEXT NOT NULL DEFAULT 'bn',
    "hospitalId" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "lastLoginAt" TIMESTAMP(3),
    "failedPinAttempts" INTEGER NOT NULL DEFAULT 0,
    "lockedUntil" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OtpVerification" (
    "id" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "otpHash" TEXT NOT NULL,
    "purpose" TEXT NOT NULL,
    "isUsed" BOOLEAN NOT NULL DEFAULT false,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "usedAt" TIMESTAMP(3),

    CONSTRAINT "OtpVerification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MotherProfile" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "participantCode" TEXT NOT NULL,
    "studyGroup" TEXT NOT NULL,
    "hospitalId" TEXT NOT NULL,
    "fullName" TEXT,
    "ageRange" TEXT NOT NULL,
    "educationMother" TEXT NOT NULL,
    "educationFather" TEXT NOT NULL,
    "occupationMother" TEXT NOT NULL,
    "occupationFather" TEXT NOT NULL,
    "incomeClass" TEXT NOT NULL,
    "familyType" TEXT NOT NULL,
    "familyMembersCount" TEXT NOT NULL,
    "religion" TEXT NOT NULL,
    "residenceType" TEXT NOT NULL,
    "contactNumber" TEXT,
    "prevPretermEducation" BOOLEAN NOT NULL DEFAULT false,
    "educationSource" TEXT[],
    "enrolledAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MotherProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BabyProfile" (
    "id" TEXT NOT NULL,
    "motherProfileId" TEXT NOT NULL,
    "babyName" TEXT,
    "sex" TEXT NOT NULL,
    "dateOfBirth" TIMESTAMP(3) NOT NULL,
    "gestationalAgeWeeks" DECIMAL(4,1) NOT NULL,
    "birthWeightGrams" INTEGER NOT NULL,
    "weightAtDischargeGrams" INTEGER NOT NULL,
    "placeOfDelivery" TEXT NOT NULL,
    "nicuStayDays" INTEGER NOT NULL,
    "skinToSkinAtBirth" BOOLEAN NOT NULL,
    "kmcInNicu" BOOLEAN NOT NULL,
    "feedingAtDischarge" TEXT NOT NULL,
    "criedAtBirth" BOOLEAN NOT NULL,
    "neededResuscitation" BOOLEAN NOT NULL,
    "birthWeightStratum" TEXT NOT NULL,
    "dischargeDate" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BabyProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NurseProfile" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "hospitalId" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "employeeId" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "NurseProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResearcherProfile" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "designation" TEXT,
    "email" TEXT NOT NULL,
    "accessLevel" TEXT NOT NULL DEFAULT 'full',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ResearcherProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FollowUpSchedule" (
    "id" TEXT NOT NULL,
    "motherProfileId" TEXT NOT NULL,
    "timePoint" TEXT NOT NULL,
    "scheduledDate" TIMESTAMP(3) NOT NULL,
    "actualDate" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'pending',
    "dataComplete" BOOLEAN NOT NULL DEFAULT false,
    "collectedByUserId" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FollowUpSchedule_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Hospital_code_key" ON "Hospital"("code");

-- CreateIndex
CREATE UNIQUE INDEX "User_phone_key" ON "User"("phone");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "MotherProfile_userId_key" ON "MotherProfile"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "MotherProfile_participantCode_key" ON "MotherProfile"("participantCode");

-- CreateIndex
CREATE UNIQUE INDEX "BabyProfile_motherProfileId_key" ON "BabyProfile"("motherProfileId");

-- CreateIndex
CREATE UNIQUE INDEX "NurseProfile_userId_key" ON "NurseProfile"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "ResearcherProfile_userId_key" ON "ResearcherProfile"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "ResearcherProfile_email_key" ON "ResearcherProfile"("email");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_hospitalId_fkey" FOREIGN KEY ("hospitalId") REFERENCES "Hospital"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RefreshToken" ADD CONSTRAINT "RefreshToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MotherProfile" ADD CONSTRAINT "MotherProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MotherProfile" ADD CONSTRAINT "MotherProfile_hospitalId_fkey" FOREIGN KEY ("hospitalId") REFERENCES "Hospital"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BabyProfile" ADD CONSTRAINT "BabyProfile_motherProfileId_fkey" FOREIGN KEY ("motherProfileId") REFERENCES "MotherProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NurseProfile" ADD CONSTRAINT "NurseProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NurseProfile" ADD CONSTRAINT "NurseProfile_hospitalId_fkey" FOREIGN KEY ("hospitalId") REFERENCES "Hospital"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResearcherProfile" ADD CONSTRAINT "ResearcherProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FollowUpSchedule" ADD CONSTRAINT "FollowUpSchedule_motherProfileId_fkey" FOREIGN KEY ("motherProfileId") REFERENCES "MotherProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
