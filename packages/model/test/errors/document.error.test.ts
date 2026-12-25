import { describe, expect, it } from "vitest";

import { DocumentError } from "../../src/errors/document.error.ts";



describe("the document error", () => {
  it("should be an error named after itself", () => {
    const error = new DocumentError([{ path: "", message: "expected JSON" }]);

    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe("DocumentError");
  });

  it("should keep every problem, in order", () => {
    const problems = [
      { path: "name", message: "expected a string" },
      { path: "textdraws", message: "expected a list" },
    ] as const;

    expect(new DocumentError(problems).problems).toEqual(problems);
  });

  it("should tell a problem with the document as a whole without a place", () => {
    const error = new DocumentError([{ path: "", message: "expected JSON" }]);

    expect(error.message).toBe("The document cannot be read. expected JSON");
  });

  it("should tell where a problem inside the document is", () => {
    const error = new DocumentError([{ path: "textdraws[2].position.x", message: "expected a finite number" }]);

    expect(error.message).toBe("The document cannot be read. textdraws[2].position.x: expected a finite number");
  });

  it("should tell the first of two problems and count the other", () => {
    const error = new DocumentError([
      { path: "name", message: "expected a string" },
      { path: "textdraws", message: "expected a list" },
    ]);

    expect(error.message).toBe("The document cannot be read. name: expected a string, and 1 more");
  });

  it("should count the others after a problem with the document as a whole too", () => {
    const error = new DocumentError([
      { path: "", message: "expected an object" },
      { path: "name", message: "expected a string" },
    ]);

    expect(error.message).toBe("The document cannot be read. expected an object, and 1 more");
  });

  it("should tell the first problem and count the others", () => {
    const error = new DocumentError([
      { path: "name", message: "expected a string" },
      { path: "textdraws[0].id", message: "expected a string" },
      { path: "textdraws[0].font", message: "expected one of 0, 1, 2, 3, 4, 5" },
    ]);

    expect(error.message).toBe("The document cannot be read. name: expected a string, and 2 more");
  });
});
