import { EAxis } from "@satd/snap";
import { describe, expect, it } from "vitest";

import { layGuides, readPlaces } from "../../test/guides.ts";
import { countSteps } from "../../test/menu.ts";
import { removeGuidesCommand } from "./remove-guides.command.ts";



describe("the command that removes all guides", () => {
  it("should be available while there is one, and remove them in one step", () => {
    expect(removeGuidesCommand.isAvailable()).toBe(false);

    layGuides([EAxis.X, 320], [EAxis.Y, 100]);

    expect(removeGuidesCommand.isAvailable()).toBe(true);

    removeGuidesCommand.run();

    expect(readPlaces()).toEqual([]);
    expect(countSteps()).toBe(2);
    expect(removeGuidesCommand.isAvailable()).toBe(false);
  });
});
