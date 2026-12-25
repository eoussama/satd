import { ESeverity } from "@satd/model";
import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createCode } from "../../../core/code/code.helper.ts";
import { CODE_BLOCK_LINES } from "../../../core/consts/code.const.ts";
import CodeBlock from "./CodeBlock.tsx";



const CODE = createCode(`new Text:a;\n${"f(1);\n".repeat(CODE_BLOCK_LINES)}`);

describe("some lines of code", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("should be shown in colors, with their numbers before them", () => {
    const { container } = render(<CodeBlock source={CODE.source} block={CODE.blocks[0]!} marks={[]} />);

    expect(container.querySelector("pre")?.textContent).toBe(CODE.source.slice(0, CODE.blocks[0]?.end));
    expect(container.querySelector("pre .text-code-keyword")?.textContent).toBe("new");
    expect(container.querySelector("pre .text-code-tag")?.textContent).toBe("Text");
    expect(container.querySelector("[aria-hidden]")?.textContent.startsWith("1\n2\n3")).toBe(true);
  });

  it("should go on with the numbers of the block before, and be plain until they come near the view", () => {
    vi.stubGlobal("IntersectionObserver", class {
      public observe(): void {}

      public disconnect(): void {}
    });

    const { container } = render(<CodeBlock source={CODE.source} block={CODE.blocks[1]!} marks={[]} />);

    expect(container.querySelector("[aria-hidden]")?.textContent).toBe(String(CODE_BLOCK_LINES + 1));
    expect(container.querySelector("pre")?.textContent).toBe("f(1);\n");
    expect(container.querySelector("pre span")).toBeNull();
  });

  it("should mark the lines something is said of, and no line of another block", () => {
    const marks = [
      { line: 1, severity: ESeverity.WARNING, title: "The name was changed" },
      { line: CODE_BLOCK_LINES, severity: ESeverity.ERROR, title: "Elsewhere" },
    ];
    const { container } = render(<CodeBlock source={CODE.source} block={CODE.blocks[0]!} marks={marks} />);
    const shown = [...container.querySelectorAll<HTMLElement>("[data-slot=code-mark]")];

    expect(shown.map(mark => [mark.title, mark.style.top])).toEqual([["The name was changed", "18px"]]);
    expect(shown[0]?.querySelector("[data-severity=warning]")).not.toBeNull();
  });
});
