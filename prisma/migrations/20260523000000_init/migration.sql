-- CreateEnum
CREATE TYPE "Channel" AS ENUM ('email', 'sms', 'push', 'messenger');

-- CreateEnum
CREATE TYPE "Region" AS ENUM ('EU', 'US', 'GLOBAL');

-- CreateEnum
CREATE TYPE "PolicyEffect" AS ENUM ('deny');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "timezone" TEXT NOT NULL DEFAULT 'UTC',
    "quietHoursStart" TEXT,
    "quietHoursEnd" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DefaultPreference" (
    "id" TEXT NOT NULL,
    "notificationType" TEXT NOT NULL,
    "channel" "Channel" NOT NULL,
    "enabled" BOOLEAN NOT NULL,

    CONSTRAINT "DefaultPreference_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserPreference" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "notificationType" TEXT NOT NULL,
    "channel" "Channel" NOT NULL,
    "enabled" BOOLEAN NOT NULL,

    CONSTRAINT "UserPreference_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GlobalPolicy" (
    "id" TEXT NOT NULL,
    "notificationType" TEXT NOT NULL,
    "channel" "Channel" NOT NULL,
    "region" "Region" NOT NULL,
    "effect" "PolicyEffect" NOT NULL DEFAULT 'deny',

    CONSTRAINT "GlobalPolicy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PreferenceChange" (
    "id" TEXT NOT NULL,
    "idempotencyKey" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "payloadHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PreferenceChange_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "DefaultPreference_notificationType_channel_key" ON "DefaultPreference"("notificationType", "channel");

-- CreateIndex
CREATE UNIQUE INDEX "UserPreference_userId_notificationType_channel_key" ON "UserPreference"("userId", "notificationType", "channel");

-- CreateIndex
CREATE UNIQUE INDEX "GlobalPolicy_notificationType_channel_region_key" ON "GlobalPolicy"("notificationType", "channel", "region");

-- CreateIndex
CREATE UNIQUE INDEX "PreferenceChange_idempotencyKey_userId_key" ON "PreferenceChange"("idempotencyKey", "userId");

-- AddForeignKey
ALTER TABLE "UserPreference" ADD CONSTRAINT "UserPreference_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PreferenceChange" ADD CONSTRAINT "PreferenceChange_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
