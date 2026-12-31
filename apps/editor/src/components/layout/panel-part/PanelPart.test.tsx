import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import PanelPart from "./PanelPart.tsx";



describe("a part of a panel", () => {
  it("should be a region named after what it is, with its title as a heading for whoever does not see it", () => {
    render(<PanelPart title="Text" area="sheet" header={<p>Tabs</p>}><p>Its content</p></PanelPart>);

    const part = screen.getByRole("complementary", { name: "Text" });
    const heading = screen.getByRole("heading", { level: 2, name: "Text" });

    expect(part.dataset.area).toBe("sheet");
    expect(heading.classList.contains("sr-only")).toBe(true);
    expect(heading.parentElement?.contains(screen.getByText("Tabs"))).toBe(true);
    expect(part.contains(screen.getByText("Its content"))).toBe(true);
  });

  it("should have what it is given at the end of its header, and no button of its own", () => {
    render(<PanelPart title="Text" area="sheet" header={null} actions={<button type="button">Copy</button>}>{null}</PanelPart>);

    expect(screen.getAllByRole("button").map(button => button.textContent)).toEqual(["Copy"]);
  });

  it("should be no stop of the Tab key where it scrolls, which Firefox makes of it unless it is told not to", () => {
    render(<PanelPart title="Text" area="sheet" header={null}><p>Its content</p></PanelPart>);

    const content = screen.getByText("Its content").parentElement;

    expect(content?.getAttribute("tabindex")).toBe("-1");
    expect(content?.dataset.areaStart).toBe("");
  });

  it("should be its header alone while it is collapsed, where the keyboard starts then", () => {
    render(<PanelPart title="Text" area="sheet" header={<button type="button">Name</button>}>{null}</PanelPart>);

    expect([...document.querySelectorAll("[data-area-start]")]).toEqual([screen.getByRole("button").parentElement]);
  });

  it("should have the line over its header, and the edge after all it holds", () => {
    render(<PanelPart title="Text" area="sheet" header={<p>Tabs</p>} line={<hr aria-label="Line" />} edge={<hr aria-label="Edge" />}><p>Its content</p></PanelPart>);

    expect(screen.getByRole("separator", { name: "Line" }).compareDocumentPosition(screen.getByText("Tabs"))).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(screen.getByText("Its content").compareDocumentPosition(screen.getByRole("separator", { name: "Edge" }))).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });
});
