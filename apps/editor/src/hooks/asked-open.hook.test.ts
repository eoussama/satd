import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { EAsk } from "../core/enums/ask.enum.ts";
import { usePropertiesStore } from "../state/properties.state.ts";
import { useAskedOpen } from "./asked-open.hook.ts";



describe("the hook that opens a picker", () => {
  it("should open and close it from its button, and give the button the focus back", () => {
    const { result } = renderHook(() => useAskedOpen(EAsk.SPRITE));

    expect(result.current.open).toBe(false);

    act(() => result.current.setOpen(true));

    expect(result.current).toMatchObject({ open: true, turn: 1, returnsFocus: true });

    act(() => result.current.setOpen(false));

    expect(result.current).toMatchObject({ open: false, turn: 1, returnsFocus: true });
  });

  it("should open it when the panel is asked for it, once, and leave the focus alone as it closes", () => {
    const { result } = renderHook(() => useAskedOpen(EAsk.SPRITE));

    act(() => usePropertiesStore.getState().ask(EAsk.MODEL));

    expect(result.current.open).toBe(false);

    act(() => usePropertiesStore.getState().ask(EAsk.SPRITE));

    expect(result.current).toMatchObject({ open: true, turn: 1, returnsFocus: false });
    expect(usePropertiesStore.getState().asked).toBeNull();

    act(() => result.current.setOpen(false));

    expect(result.current).toMatchObject({ open: false, turn: 1, returnsFocus: false });

    act(() => usePropertiesStore.getState().ask(EAsk.SPRITE));

    expect(result.current).toMatchObject({ open: true, turn: 2 });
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
