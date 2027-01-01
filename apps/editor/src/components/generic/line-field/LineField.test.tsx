import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { EAsk } from "../../../core/enums/ask.enum.ts";
import { MIXED } from "../../../core/properties/mixed.helper.ts";
import { usePropertiesStore } from "../../../state/properties.state.ts";
import LineField from "./LineField.tsx";



describe("the field of a text of one line", () => {
  it("should hand on what is typed as it is, all of one stay under one name", () => {
    const onType = vi.fn<(text: string, stay: string) => void>();

    render(<LineField title="Name" value="Pistol" onType={onType} />);

    const field = screen.getByRole<HTMLInputElement>("textbox", { name: "Name" });

    fireEvent.focus(field);
    fireEvent.change(field, { target: { value: "Rif" } });
    fireEvent.change(field, { target: { value: "Rifle" } });
    fireEvent.blur(field);
    fireEvent.focus(field);
    fireEvent.change(field, { target: { value: "Knife" } });

    const [first, second, third] = onType.mock.calls.map(([, stay]) => stay);

    expect(onType.mock.calls.map(([text]) => text)).toEqual(["Rif", "Rifle", "Knife"]);
    expect(first).toBe(second);
    expect(third).not.toBe(first);
  });

  it("should say that texts differ, with nothing in it to be typed over", () => {
    render(<LineField title="Name" value={MIXED} onType={() => {}} />);

    expect(screen.getByRole<HTMLInputElement>("textbox").value).toBe("");
    expect(screen.getByPlaceholderText("Mixed")).toBeDefined();
  });

  it("should take the caret with all of it selected where it is asked for, and not where something else is", () => {
    render(<LineField title="Name" value="Buy" asks={EAsk.TEXT} onType={() => {}} />);

    const field = screen.getByRole<HTMLInputElement>("textbox");

    act(() => usePropertiesStore.getState().ask(EAsk.PALETTES));
    expect(document.activeElement).not.toBe(field);

    act(() => usePropertiesStore.getState().ask(EAsk.TEXT));
    expect(document.activeElement).toBe(field);
    expect([field.selectionStart, field.selectionEnd]).toEqual([0, 3]);
    expect(usePropertiesStore.getState().asked).toBeNull();
  });
});
