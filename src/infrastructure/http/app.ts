import express, { type Express, type NextFunction, type Request, type Response } from "express";
import cors from "cors";
import { ZodError } from "zod";
import { evaluateSendNotification } from "../../application/evaluate.service.js";
import {
  getUserPreferences,
  updateUserPreferences,
} from "../../application/preferences.service.js";
import { evaluateSchema, updatePreferencesSchema } from "../validation.js";
import { setupSwagger } from "./swagger.js";

export function createApp(): Express {
  const app = express();

  app.use(cors());
  app.use(express.json());

  setupSwagger(app);

  app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.get("/users/:id/preferences", async (req, res, next) => {
    try {
      const result = await getUserPreferences(req.params.id);
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  app.post("/users/:id/preferences", async (req, res, next) => {
    try {
      const body = updatePreferencesSchema.parse(req.body);
      const idempotencyKey =
        (req.header("Idempotency-Key") as string | undefined) ?? body.idempotencyKey;

      const result = await updateUserPreferences(
        req.params.id,
        {
          changes: body.changes,
          quietHours: body.quietHours,
        },
        idempotencyKey,
      );
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  app.post("/evaluate", async (req, res, next) => {
    try {
      const body = evaluateSchema.parse(req.body);
      const result = await evaluateSendNotification(body);
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof ZodError) {
      res.status(400).json({
        error: "validation_error",
        details: err.flatten(),
      });
      return;
    }

    if (err instanceof Error && "statusCode" in err && err.statusCode === 409) {
      res.status(409).json({ error: "idempotency_conflict", message: err.message });
      return;
    }

    console.error(err);
    res.status(500).json({ error: "internal_error" });
  });

  return app;
}
