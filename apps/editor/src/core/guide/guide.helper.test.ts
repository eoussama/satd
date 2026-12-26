import { EAxis } from "@satd/snap";
import { describe, expect, it } from "vitest";

import { GUIDE_LIMIT } from "../consts/guide.const.ts";
import { clampGuide, describeGuide, findGuide, moveGuide, removeGuide } from "./guide.helper.ts";



const MIDDLE = { id: "middle", axis: EAxis.X, position: 320 };
const HUD = { id: "hud", axis: EAxis.Y, position: 100.5 };
const GUIDES = [MIDDLE, HUD];

describe("the guides", () => {
  it("should be kept within how far one can be, with no sign on a zero", () => {
    expect([clampGuide(12.5), clampGuide(1e6), clampGuide(-1e6)]).toEqual([12.5, GUIDE_LIMIT, -GUIDE_LIMIT]);
    expect(Object.is(clampGuide(-0), 0)).toBe(true);
  });

  it("should be found by the id", () => {
    expect(findGuide(GUIDES, "hud")).toBe(HUD);
    expect(findGuide(GUIDES, "gone")).toBeNull();
    expect(findGuide(GUIDES, null)).toBeNull();
  });

  it("should move one at a time, in its place among them", () => {
    expect(moveGuide(GUIDES, "middle", 330)).toEqual([{ ...MIDDLE, position: 330 }, HUD]);
    expect(moveGuide(GUIDES, "middle", 1e6)[0]?.position).toBe(GUIDE_LIMIT);
  });

  it("should be the same guides when one goes where it is, or is not there", () => {
    expect(moveGuide(GUIDES, "middle", 320)).toBe(GUIDES);
    expect(moveGuide(GUIDES, "gone", 1)).toBe(GUIDES);
    expect(removeGuide(GUIDES, "gone")).toBe(GUIDES);
  });

  it("should be taken away one at a time", () => {
    expect(removeGuide(GUIDES, "middle")).toEqual([HUD]);
  });

  it("should be said by which way each runs and where it is", () => {
    expect(describeGuide(MIDDLE)).toBe("Vertical guide at 320");
    expect(describeGuide(HUD)).toBe("Horizontal guide at 100.5");
  });
});
