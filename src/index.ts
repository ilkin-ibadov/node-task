import "dotenv/config";
import { createApp } from "./infrastructure/http/app.js";
import { logger } from "./infrastructure/logger.js";

const port = Number(process.env.PORT ?? 3000);
const app = createApp();

app.listen(port, () => {
  logger.info({ event: "server.started", port });
});
