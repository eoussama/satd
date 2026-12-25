import { describe, expect, it } from "vitest";

import { EAsk } from "../core/enums/ask.enum.ts";
import { usePropertiesStore } from "./properties.state.ts";



describe("the properties store", () => {
  it("should start with nothing asked of the panel", () => {
    expect(usePropertiesStore.getState().asked).toBeNull();
  });

  it("should ask for something until it is there, and tell each time from the others", () => {
    usePropertiesStore.getState().ask(EAsk.TEXT);

    const { asked, count } = usePropertiesStore.getState();

    expect(asked).toBe(EAsk.TEXT);

    usePropertiesStore.getState().answer();

    expect(usePropertiesStore.getState().asked).toBeNull();

    usePropertiesStore.getState().ask(EAsk.TEXT);

    expect(usePropertiesStore.getState().count).toBe(count + 1);
  });
});
