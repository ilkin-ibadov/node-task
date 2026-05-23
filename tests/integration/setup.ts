import { execSync } from "node:child_process";
import { beforeAll } from "vitest";

beforeAll(() => {
  process.env.DATABASE_URL ??=
    "postgresql://notifications:notifications@localhost:5432/notification_preferences";
  process.env.LOG_LEVEL = "silent";

  execSync("npx prisma migrate deploy", {
    stdio: "inherit",
    env: process.env,
  });
  execSync("npx prisma db seed", {
    stdio: "inherit",
    env: process.env,
  });
});
