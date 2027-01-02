import { describe, expect, it } from "vitest";
import { version as editor } from "../../editor/package.json" with { type: "json" };
import { version } from "../package.json" with { type: "json" };
import { createServer } from "../src/server.ts";
import { STAND_IN } from "./builders/screen.builder.ts";



describe("createServer", () => {
  it("should be made without opening the game, which is done once a tool is used", () => {
    let opened = 0;

    createServer(async () => {
      opened++;

      return STAND_IN;
    });

    expect(opened).toBe(0);
  });

  it("should have the version of the editor, which goes out with it", () => {
    expect(version).toBe(editor);
  });
});
