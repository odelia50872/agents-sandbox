const API_BASE_PATH = "/api/v1";

export type HealthStatus = "ok" | "error";

export const getHealth = async (): Promise<HealthStatus> => {
  try {
    const response = await fetch(`${API_BASE_PATH}/health`);
    if (response.status !== 200) return "error";
    const body: unknown = await response.json();
    const status = (body as { status?: unknown } | null)?.status;
    return status === "ok" ? "ok" : "error";
  } catch {
    return "error";
  }
};
