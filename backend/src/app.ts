import Fastify, { type FastifyInstance } from "fastify";
import { isDbReady } from "./db.js";
import { notesRoutes } from "./notes-routes.js";

export const API_PREFIX = "/api/v1";

export type ReadinessFn = () => boolean;
export type Clock = () => Date;

export interface AppOptions {
  isReady?: ReadinessFn;
  clock?: Clock;
}

const systemClock: Clock = () => new Date();

export const buildApp = ({
  isReady = isDbReady,
  clock = systemClock,
}: AppOptions = {}): FastifyInstance => {
  const app = Fastify({ logger: false });

  app.register(
    async (api) => {
      api.get("/health", async (_request, reply) =>
        isReady()
          ? { status: "ok" as const }
          : reply.code(503).send({ status: "error" as const }),
      );

      await api.register(notesRoutes, { clock });
    },
    { prefix: API_PREFIX },
  );

  return app;
};
