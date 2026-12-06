import { useEffect, useState } from "react";
import { getHealth, type HealthStatus } from "../api/api";

export const HealthScreen = () => {
  const [status, setStatus] = useState<HealthStatus | null>(null);

  useEffect(() => {
    let active = true;
    getHealth().then((result) => {
      if (active) setStatus(result);
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <section>
      <h1>Health</h1>
      {status && <p data-testid="health-status">{status === "ok" ? "OK" : "Not OK"}</p>}
    </section>
  );
};
