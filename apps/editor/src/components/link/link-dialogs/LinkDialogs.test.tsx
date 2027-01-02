import type { ITestClipboard } from "../../../test/clipboard.ts";

import { createDocument, createTextDraw } from "@satd/model";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { EDialog } from "../../../core/enums/dialog.enum.ts";
import { createLockedLink, openLink, readLink } from "../../../core/link/pack.helper.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useLinkStore } from "../../../state/link.state.ts";
import { giveClipboard } from "../../../test/clipboard.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import LinkDialogs from "./LinkDialogs.tsx";



describe("the dialogs of a link with a password", () => {
  let clipboard: ITestClipboard;

  beforeEach(() => {
    clipboard = giveClipboard();
    useDocumentStore.getState().open(createDocument({ name: "Bank", textdraws: [createTextDraw({ id: "a", name: "a" })] }));
    render(<TooltipProvider><LinkDialogs /></TooltipProvider>);
  });

  afterEach(() => {
    act(() => useDialogStore.getState().closeDialog());
    vi.unstubAllGlobals();
  });

  it("should copy a link that opens with what was typed, on Enter as well, and close", async () => {
    act(() => useDialogStore.getState().openDialog(EDialog.LOCK_LINK));

    const dialog = screen.getByRole("dialog", { name: "Copy link with a password" });
    const field = within(dialog).getByLabelText("Password");

    expect(within(dialog).getByRole<HTMLButtonElement>("button", { name: "Copy link" }).getAttribute("aria-disabled")).toBe("true");
    expect(field.getAttribute("type")).toBe("password");

    fireEvent.change(field, { target: { value: " It’s… " } });
    fireEvent.submit(field);

    await waitFor(() => expect(useDialogStore.getState().dialog).toBeNull());

    const [, packed] = readLink(clipboard.text);

    expect(packed).not.toBeNull();
    expect((await openLink(packed!, " It’s… "))[1]).toContain("@name \"Bank\"");
  });

  it("should show what was typed once that is asked for, and hide it again", () => {
    act(() => useDialogStore.getState().openDialog(EDialog.LOCK_LINK));

    const field = screen.getByLabelText("Password");

    fireEvent.click(screen.getByRole("button", { name: "Show the password" }));

    expect(field.getAttribute("type")).toBe("text");

    fireEvent.click(screen.getByRole("button", { name: "Hide the password" }));

    expect(field.getAttribute("type")).toBe("password");
  });

  it("should say at once that another password was typed, until something else is", async () => {
    const [, packed] = readLink(await createLockedLink("https://satd.ouss.es/", "a { }", "open sesame"));

    act(() => {
      useLinkStore.getState().hold(packed!);
      useDialogStore.getState().openDialog(EDialog.OPEN_LINK);
    });

    const dialog = screen.getByRole("dialog", { name: "This screen is locked" });
    const field = within(dialog).getByLabelText("Password");

    fireEvent.change(field, { target: { value: "sesame" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Open" }));

    expect((await within(dialog).findByRole("alert")).textContent).toBe("That is not the password");
    expect(field.getAttribute("aria-invalid")).toBe("true");

    fireEvent.change(field, { target: { value: "open" } });

    expect(within(dialog).queryByRole("alert")).toBeNull();
    expect(useDialogStore.getState().dialog).toBe(EDialog.OPEN_LINK);

    fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));

    expect(useDialogStore.getState().dialog).toBeNull();
  });

  it("should do nothing with a password once it is closed while that is tried", async () => {
    const link = await createLockedLink("https://satd.ouss.es/", "@name \"Vault\"\na { text: \"b\"; }", "open sesame");
    const [, packed] = readLink(link);

    for (const [dialog, typed, button] of [[EDialog.OPEN_LINK, "open sesame", "Open"], [EDialog.OPEN_LINK, "sesame", "Open"], [EDialog.LOCK_LINK, "open sesame", "Copy link"]] as const) {
      act(() => {
        useLinkStore.getState().hold(packed!);
        useDialogStore.getState().openDialog(dialog);
      });

      expect(screen.queryByRole("alert")).toBeNull();

      fireEvent.change(screen.getByLabelText("Password"), { target: { value: typed } });
      fireEvent.click(screen.getByRole("button", { name: button }));
      fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
      act(() => useDialogStore.getState().openDialog(EDialog.SETUP));
      // Another one takes as long, and was begun after it.
      await act(async () => {
        await openLink(packed!, "sesame");
        await new Promise((resolve) => {
          setTimeout(resolve, 100);
        });
      });

      expect(useDialogStore.getState().dialog).toBe(EDialog.SETUP);
      expect(useDocumentStore.getState().history.present.state.name).toBe("Bank");
      expect(clipboard.text).toBe("");
    }
  });

  it("should go on asking for the screen of another link that comes while the password of the first is tried", async () => {
    const [first, second] = await Promise.all(["Vault", "Safe"].map(async name => readLink(await createLockedLink("https://satd.ouss.es/", `@name "${name}"\na { text: "b"; }`, "open sesame"))[1]));

    act(() => {
      useLinkStore.getState().hold(first!);
      useDialogStore.getState().openDialog(EDialog.OPEN_LINK);
    });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "open sesame" } });
    fireEvent.click(screen.getByRole("button", { name: "Open" }));
    act(() => useLinkStore.getState().hold(second!));
    await waitFor(() => expect(screen.getByRole("button", { name: "Open" }).getAttribute("aria-disabled")).not.toBe("true"));

    expect(useDialogStore.getState().dialog).toBe(EDialog.OPEN_LINK);
    expect(useDocumentStore.getState().history.present.state.name).toBe("Bank");

    fireEvent.click(screen.getByRole("button", { name: "Open" }));
    await waitFor(() => expect(useDocumentStore.getState().history.present.state.name).toBe("Safe"));
  });
});
