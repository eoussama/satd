import { EPlatform } from "@satd/keymap";
import { describe, expect, it } from "vitest";

import { getAltName } from "./key-name.ts";



describe("what the Alt key is called", () => {
  it("should be Option on a Mac, and Alt anywhere else", () => {
    expect([getAltName(EPlatform.APPLE), getAltName(EPlatform.OTHER)]).toEqual(["Option", "Alt"]);
  });

  it("should go by the machine the editor runs on unless told otherwise", () => {
    expect(getAltName()).toBe("Alt");
  });
});
