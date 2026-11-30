import { describe, expect, it } from "vitest";
import { startTelemetry, stopTelemetry } from "../src/telemetry.js";

describe("Telemetría OpenTelemetry (MEJ-021)", () => {
  it("es un no-op cuando OTEL_ENABLED=0 y el apagado es seguro", async () => {
    await expect(startTelemetry()).resolves.toBeUndefined();
    await expect(stopTelemetry()).resolves.toBeUndefined();
  });
});
