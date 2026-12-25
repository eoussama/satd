import { describe, expect, it } from "vitest";

import { EAtomicPipeline } from "../../src/enums/atomic-pipeline.enum.ts";



describe("the ways of drawing an atomic", () => {
  it("should number each way as the game does", () => {
    expect(EAtomicPipeline).toEqual({
      BUILDING_DAY_NIGHT: 0x53F20098,
      VEHICLE: 0x53F2009A,
      BUILDING: 0x53F2009C,
    });
  });

  it("should give no two ways the same number", () => {
    const pipelines = Object.values(EAtomicPipeline);

    expect(new Set(pipelines).size).toBe(pipelines.length);
  });
});
