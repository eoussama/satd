import { describe, expect, it } from "vitest";

import { OverridesError } from "../../src/errors/overrides.error.ts";



describe("the overrides error", () => {
  it("should be an error named after itself", () => {
    const error = new OverridesError([{ path: "", message: "expected JSON" }]);

    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe("OverridesError");
  });

  it("should keep every problem, in order", () => {
    const problems = [
      { path: "overrides[\"edit.undo\"]", message: "expected a list" },
      { path: "overrides[\"edit.redo\"][0]", message: "expected a string" },
    ] as const;

    expect(new OverridesError(problems).problems).toEqual(problems);
  });

  it("should tell a problem with the text as a whole without a place", () => {
    const error = new OverridesError([{ path: "", message: "expected JSON" }]);

    expect(error.message).toBe("The shortcuts cannot be read. expected JSON");
  });

  it("should tell where a problem inside the text is", () => {
    const error = new OverridesError([{ path: "overrides[\"edit.undo\"][1]", message: "expected a string" }]);

    expect(error.message).toBe("The shortcuts cannot be read. overrides[\"edit.undo\"][1]: expected a string");
  });

  it("should tell the first of two problems and count the other", () => {
    const error = new OverridesError([
      { path: "overrides[\"edit.undo\"]", message: "expected a list" },
      { path: "overrides[\"edit.redo\"][0]", message: "expected a string" },
    ]);

    expect(error.message).toBe("The shortcuts cannot be read. overrides[\"edit.undo\"]: expected a list, and 1 more");
  });

  it("should tell the first problem and count the others", () => {
    const error = new OverridesError([
      { path: "overrides[\"edit.undo\"]", message: "expected a list" },
      { path: "overrides[\"edit.redo\"][0]", message: "expected a string" },
      { path: "overrides[\"edit.redo\"][1]", message: "expected a string" },
    ]);

    expect(error.message).toBe("The shortcuts cannot be read. overrides[\"edit.undo\"]: expected a list, and 2 more");
  });
});
