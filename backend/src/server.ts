import { buildApp } from "./app.js";
import { connectDb } from "./db.js";

const requireEnv = (name: string): string => {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable: ${name}`);
  return value;
};

const port = Number(process.env.PORT ?? 3000);

await connectDb(requireEnv("MONGODB_URI"));
const app = buildApp();
await app.listen({ port, host: "0.0.0.0" });
console.log(`API listening on http://localhost:${port}`);
