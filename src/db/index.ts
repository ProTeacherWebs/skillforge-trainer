import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

function getDbInstance() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "Переменная окружения DATABASE_URL не задана. Добавьте её в .env.local или настройки Vercel."
    );
  }
  const sql = neon(url);
  return drizzle(sql, { schema });
}

let cachedDb: ReturnType<typeof getDbInstance> | null = null;

export function getDb() {
  if (!cachedDb) {
    cachedDb = getDbInstance();
  }
  return cachedDb;
}
