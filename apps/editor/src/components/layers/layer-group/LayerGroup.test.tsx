import { EScope } from "@satd/model";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import LayerGroup from "./LayerGroup.tsx";



describe("the layer group", () => {
  it("should name its scope", () => {
    render(<LayerGroup scope={EScope.PLAYER} count={3} top={0} />);

    expect(screen.getByText("Per-player")).toBeDefined();
  });

  it("should say how many TextDraws the scope has, of how many a server holds", () => {
    const { unmount } = render(<LayerGroup scope={EScope.PLAYER} count={3} top={0} />);

    expect(screen.getByText("3 / 256")).toBeDefined();

    unmount();
    render(<LayerGroup scope={EScope.GLOBAL} count={12} top={0} />);

    expect(screen.getByText("12 / 2048")).toBeDefined();
  });

  it("should show the count as an error once the scope has more than a server holds", () => {
    const { unmount } = render(<LayerGroup scope={EScope.PLAYER} count={256} top={0} />);

    expect(screen.getByText("256 / 256").classList.contains("text-destructive")).toBe(false);

    unmount();
    render(<LayerGroup scope={EScope.PLAYER} count={257} top={0} />);

    expect(screen.getByText("257 / 256").classList.contains("text-destructive")).toBe(true);
  });

  it("should stand where it is told to in the list", () => {
    const { container } = render(<LayerGroup scope={EScope.GLOBAL} count={1} top={84} />);

    expect((container.firstElementChild as HTMLElement).style.top).toBe("84px");
  });

  it("should be no row to select", () => {
    render(<LayerGroup scope={EScope.GLOBAL} count={1} top={0} />);

    expect(screen.queryByRole("option")).toBeNull();
  });
});
