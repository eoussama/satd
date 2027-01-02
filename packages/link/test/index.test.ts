import { describe, expect, it } from "vitest";

import * as link from "../src/index.ts";



describe("the package", () => {
  it("should export what makes a link and opens one, and what writes a text short and whole again", () => {
    expect(Object.keys(link).toSorted()).toEqual([
      "ELinkForm",
      "ELinkProblem",
      "LINK_EASY_LENGTH",
      "LINK_MARK",
      "LINK_MAX_LENGTH",
      "LINK_TEXT_MAX_LENGTH",
      "LinkError",
      "blankPartNames",
      "createLink",
      "createLockedLink",
      "foldSheet",
      "openLink",
      "readLink",
      "unfoldSheet",
    ]);
  });
});
