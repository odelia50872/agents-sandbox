import Fastify, { type FastifyInstance } from "fastify";
import { isDbReady } from "./db.js";

export const API_PREFIX = "/api/v1";

export type ReadinessFn = () => boolean;

export interface AppOptions {
  isReady?: ReadinessFn;
}

export const buildApp = ({ isReady = isDbReady }: AppOptions = {}): FastifyInstance => {
  const app = Fastify({ logger: false });

  app.register(
    async (api) => {
      api.get("/health", async (_request, reply) =>
        isReady()
          ? { status: "ok" as const }
          : reply.code(503).send({ status: "error" as const }),
      );
    },
    { prefix: API_PREFIX },
  );

  return app;
};
