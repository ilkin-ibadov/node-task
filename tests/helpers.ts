import { PrismaClient } from "@prisma/client";
import request from "supertest";
import { createApp } from "../src/infrastructure/http/app.js";

export const prisma = new PrismaClient();
export const app = createApp();

export function api() {
  return request(app);
}

export async function cleanupUser(userId: string) {
  await prisma.preferenceChange.deleteMany({ where: { userId } });
  await prisma.userPreference.deleteMany({ where: { userId } });
  await prisma.user.deleteMany({ where: { id: userId } });
}

export function findPreference(
  prefs: Array<{ notificationType: string; channel: string; enabled: boolean }>,
  notificationType: string,
  channel: string,
) {
  return prefs.find((p) => p.notificationType === notificationType && p.channel === channel);
}
