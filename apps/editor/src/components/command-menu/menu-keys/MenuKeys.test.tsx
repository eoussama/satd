import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import MenuKeys from "./MenuKeys.tsx";



describe("the keys of the command menu", () => {
  it("should say what each does", () => {
    const { container } = render(<MenuKeys count={5} enter="Open" isNested={false} />);

    expect(container.textContent).toBe("↑↓MoveEnterOpenEscClose");
  });

  it("should say that Escape goes back, and leave out what does nothing", () => {
    const { container } = render(<MenuKeys count={0} enter={null} isNested />);

    expect(container.textContent).toBe("EscBack");
  });
});
