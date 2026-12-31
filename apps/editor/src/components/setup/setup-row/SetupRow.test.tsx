import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import SetupRow from "./SetupRow.tsx";



describe("a row of the setup", () => {
  it.each([false, true])("should say what is chosen and what for, and hold what it is chosen with, over the whole width or not", (isWide) => {
    render(<SetupRow label="Server" hint="What the code of new projects is written for." isWide={isWide}><button type="button">SA-MP</button></SetupRow>);

    const row = screen.getByRole("group", { name: "Server", description: "What the code of new projects is written for." });

    expect(within(row).getByRole("button", { name: "SA-MP" })).toBeDefined();
    expect(row.className.includes("grid-cols-[")).toBe(!isWide);
  });
});
