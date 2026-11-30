import "dotenv/config";
import { app } from "./app.js";
import { db } from "./lib/db.js";

const port = Number(process.env.PORT ?? 3333);

const start = async () => {
  await db.query("SELECT 1");
  app.listen(port, () => {
    console.log(`Servidor rodando em http://localhost:${port}/api`);
  });
};

start().catch((error) => {
  console.error("Falha ao iniciar servidor:", error);
  process.exit(1);
});
