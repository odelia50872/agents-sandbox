import Fastify, { type FastifyInstance } from "fastify";

export const API_PREFIX = "/api/v1";

export const buildApp = (): FastifyInstance => {
  const app = Fastify({ logger: false });

  app.register(
    async (api) => {
      api.get("/health", async () => ({ status: "ok" as const }));
    },
    { prefix: API_PREFIX },
  );

  return app;
};
