import { beforeEach, describe, expect, it } from "vitest";

import { useViewStore } from "../../state/view.state.ts";
import { ECommand } from "../enums/command.enum.ts";
import { runCommand } from "./command.helper.ts";



describe("the commands that pan", () => {
  beforeEach(() => {
    useViewStore.setState({ stage: { x: 0, y: 0, width: 800, height: 400 }, camera: { x: 0, y: 0, zoom: 1 } });
  });

  it.each([
    [ECommand.PAN_UP, { x: 0, y: -100 }],
    [ECommand.PAN_DOWN, { x: 0, y: 100 }],
    [ECommand.PAN_LEFT, { x: -200, y: 0 }],
    [ECommand.PAN_RIGHT, { x: 200, y: 0 }],
  ])("should move the view a quarter of the stage with %s", (id, camera) => {
    runCommand(id);

    expect(useViewStore.getState().camera.x).toBeCloseTo(camera.x);
    expect(useViewStore.getState().camera.y).toBeCloseTo(camera.y);
  });
});
