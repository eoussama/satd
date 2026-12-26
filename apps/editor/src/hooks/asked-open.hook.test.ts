import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { EAsk } from "../core/enums/ask.enum.ts";
import { usePropertiesStore } from "../state/properties.state.ts";
import { useAskedOpen } from "./asked-open.hook.ts";



describe("the hook that opens a picker", () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it("should open and close it from its button, and give the button the focus back", () => {
    const { result } = renderHook(() => useAskedOpen(EAsk.SPRITE));

    expect(result.current.open).toBe(false);

    act(() => result.current.setOpen(true));

    expect(result.current).toMatchObject({ open: true, turn: 1 });

    act(() => result.current.setOpen(false));

    expect(result.current).toMatchObject({ open: false, turn: 1 });
    expect(result.current.findFocus()).toBe(true);
  });

  it("should open it when the panel is asked for it, once", () => {
    const { result } = renderHook(() => useAskedOpen(EAsk.SPRITE));

    act(() => usePropertiesStore.getState().ask(EAsk.MODEL));

    expect(result.current.open).toBe(false);

    act(() => usePropertiesStore.getState().ask(EAsk.SPRITE));

    expect(result.current).toMatchObject({ open: true, turn: 1 });
    expect(usePropertiesStore.getState().asked).toBeNull();

    act(() => result.current.setOpen(false));

    expect(result.current).toMatchObject({ open: false, turn: 1 });

    act(() => usePropertiesStore.getState().ask(EAsk.SPRITE));

    expect(result.current).toMatchObject({ open: true, turn: 2 });
  });

  it("should give the focus back to what had it when it was opened from elsewhere, and to the canvas where that is gone", () => {
    document.body.innerHTML = "<main><div data-slot='canvas' tabindex='0'></div></main><div role='listbox' tabindex='0'></div><div role='menu'><div role='menuitem' tabindex='-1'></div></div>";

    const { result } = renderHook(() => useAskedOpen(EAsk.SPRITE));

    const given = ["[data-slot=canvas]", "[role='listbox']", "[role='menuitem']"].map((selector) => {
      document.querySelector<HTMLElement>(selector)?.focus();
      act(() => usePropertiesStore.getState().ask(EAsk.SPRITE));
      act(() => result.current.setOpen(false));

      return result.current.findFocus();
    });

    expect(given).toEqual([document.querySelector("[data-slot=canvas]"), document.querySelector("[role='listbox']"), document.querySelector("[data-slot=canvas]")]);
  });

  it("should give the focus to the canvas from the properties as a whole, whose first button would get it", () => {
    document.body.innerHTML = "<main><div data-slot='canvas' tabindex='0'></div></main><div role='group' tabindex='-1'><button>Duplicate</button></div>";
    document.querySelector<HTMLElement>("[role='group']")?.focus();

    const { result } = renderHook(() => useAskedOpen(EAsk.SPRITE));

    act(() => usePropertiesStore.getState().ask(EAsk.SPRITE));
    act(() => result.current.setOpen(false));

    expect(result.current.findFocus()).toBe(document.querySelector("[data-slot=canvas]"));
  });

  it("should open it when the panel was asked for it before it was there", () => {
    usePropertiesStore.getState().ask(EAsk.BOX_COLOR);

    expect(renderHook(() => useAskedOpen(EAsk.BOX_COLOR)).result.current.open).toBe(true);
    expect(renderHook(() => useAskedOpen(EAsk.BOX_COLOR)).result.current.open).toBe(false);
  });

  it("should leave one alone that nothing but its button opens", () => {
    const { result } = renderHook(() => useAskedOpen(null));

    act(() => usePropertiesStore.getState().ask(EAsk.MODEL));

    expect(result.current.open).toBe(false);
  });
});
