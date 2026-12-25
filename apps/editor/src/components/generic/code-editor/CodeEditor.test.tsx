import { ESeverity } from "@satd/model";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import CodeEditor from "./CodeEditor.tsx";



describe("the field code is typed in", () => {
  it("should hold the code, and show the same code in colors under it", () => {
    render(<CodeEditor label="Pawn code" placeholder="Paste it here" source={"new Text:a;\n"} marks={[]} range={null} onChange={() => {}} />);

    const field = screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Pawn code" });

    expect(field.value).toBe("new Text:a;\n");
    expect(field.placeholder).toBe("Paste it here");
    expect("firstFocus" in field.dataset).toBe(true);
    expect(document.querySelector("pre")?.textContent).toBe("new Text:a;\n");
    expect(document.querySelector(".text-code-keyword")?.textContent).toBe("new");
  });

  it("should tell each change of the code", () => {
    const onChange = vi.fn();

    render(<CodeEditor label="Pawn code" placeholder="" source="" marks={[]} range={null} onChange={onChange} />);
    fireEvent.change(screen.getByRole("textbox", { name: "Pawn code" }), { target: { value: "x;" } });

    expect(onChange).toHaveBeenCalledExactlyOnceWith("x;");
  });

  it("should mark and light the lines it is told to", () => {
    render(<CodeEditor label="Pawn code" placeholder="" source={"a;\nb;\n"} marks={[{ line: 1, severity: ESeverity.WARNING, title: "Computed" }]} range={{ start: 1, end: 2 }} onChange={() => {}} />);

    expect(document.querySelector<HTMLElement>("[data-slot=code-mark]")?.title).toBe("Computed");
    expect(document.querySelector<HTMLElement>("[data-slot=code-range]")?.style.height).toBe("18px");
  });
});
