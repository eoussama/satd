import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import SetupRow from "./SetupRow.tsx";



describe("a row of the setup", () => {
  it("should say what is chosen and what for, and hold what it is chosen with", () => {
    render(<SetupRow label="Server" hint="What the code of new projects is written for."><button type="button">SA-MP</button></SetupRow>);

    const row = screen.getByRole("group", { name: "Server", description: "What the code of new projects is written for." });

    expect(within(row).getByRole("button", { name: "SA-MP" })).toBeDefined();
  });
});
