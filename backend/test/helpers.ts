import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { afterAll, afterEach, beforeAll } from "vitest";
import { buildApp, type AppOptions } from "../src/app.js";

export const MONGO_VERSION = "7.0.14";

export const useMemoryMongo = () => {
  let server: MongoMemoryServer;

  beforeAll(async () => {
    server = await MongoMemoryServer.create({ binary: { version: MONGO_VERSION } });
    await mongoose.connect(server.getUri());
  }, 300_000);

  afterEach(async () => {
    await mongoose.connection.dropDatabase();
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await server.stop();
  });
};

export const request = async (
  options: AppOptions,
  req: { method: "GET" | "POST" | "DELETE"; url: string; payload?: unknown },
) => {
  const app = buildApp(options);
  try {
    return await app.inject(req);
  } finally {
    await app.close();
  }
};
