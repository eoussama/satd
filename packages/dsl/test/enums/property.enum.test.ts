import { DEFAULT_TEXTDRAW } from "@satd/model";
import { describe, expect, it } from "vitest";

import { ESheetProperty } from "../../src/enums/property.enum.ts";



describe("the properties", () => {
  it("should be the fields of a TextDraw in lower case with hyphens, then the origin of a group and what a copy of a prefab and what is ready-made say", () => {
    expect(Object.values(ESheetProperty)).toEqual([
      "id",
      "scope",
      "text",
      "position",
      "letter-size",
      "text-size",
      "alignment",
      "color",
      "use-box",
      "box-color",
      "shadow",
      "outline",
      "background-color",
      "font",
      "proportional",
      "selectable",
      "preview-model",
      "preview-rotation",
      "preview-zoom",
      "preview-vehicle-colors",
      "origin",
      "part",
      "own",
      "prefab",
      "prefab-version",
      "prefab-place",
      "prefab-scale",
      "prefab-without",
      "prefab-arranged",
      "prefab-settings",
      "piece",
      "piece-place",
      "piece-screen",
      "piece-settings",
      "piece-without",
      "piece-arranged",
    ]);
  });

  it("should have a property for every field a TextDraw starts with, under the name of the field", () => {
    const { group, preview, ...fields } = DEFAULT_TEXTDRAW;
    const names = [...Object.keys(fields), ...Object.keys(preview).map(field => `preview-${field}`)];
    const hyphened = names.map(name => name.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`));

    // Which group it is in is said by where its rule stands.
    expect(group).toBeNull();
    expect(Object.values(ESheetProperty).slice(0, hyphened.length + 2)).toEqual(["id", ...hyphened, "origin"]);
  });
});
