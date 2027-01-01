import { beforeEach, describe, expect, it, vi } from "vitest";
import { useDialogStore } from "../../state/dialog.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { reloadEditor } from "../app/worker.helper.ts";
import { REOPEN_STORAGE_KEY, SETUP_STORAGE_KEY } from "../consts/storage.const.ts";
import { EDialog } from "../enums/dialog.enum.ts";
import { ESettingsSection } from "../enums/settings-section.enum.ts";
import { changeLanguage, reopenSettings } from "./change.helper.ts";



vi.mock("../app/worker.helper.ts", async original => ({ ...await original<object>(), reloadEditor: vi.fn(async () => true) }));



describe("choosing the language of the editor", () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.mocked(reloadEditor).mockReset().mockResolvedValue(true);
    useSettingsStore.getState().setEditor({ language: null });
    useDialogStore.setState(useDialogStore.getInitialState());
  });

  it("should keep the choice and open the editor again", async () => {
    await changeLanguage("fr");

    expect(useSettingsStore.getState().settings.editor.language).toBe("fr");
    expect(reloadEditor).toHaveBeenCalledOnce();
  });

  it("should only keep the choice of the language that is spoken already", async () => {
    await changeLanguage("en");

    expect(useSettingsStore.getState().settings.editor.language).toBe("en");
    expect(reloadEditor).not.toHaveBeenCalled();
  });

  it("should have the settings open again where it was chosen in them, once", async () => {
    useDialogStore.getState().openSettings(ESettingsSection.EDITOR);
    await changeLanguage("fr");

    expect(sessionStorage.getItem(REOPEN_STORAGE_KEY)).not.toBeNull();

    useDialogStore.setState(useDialogStore.getInitialState());
    reopenSettings();

    expect(useDialogStore.getState()).toMatchObject({ settings: true, section: ESettingsSection.EDITOR });

    useDialogStore.setState(useDialogStore.getInitialState());
    reopenSettings();

    expect(useDialogStore.getState().settings).toBe(false);
  });

  it("should have the setup open again where it was chosen in it", async () => {
    useDialogStore.setState({ dialog: EDialog.SETUP });
    await changeLanguage("fr");

    expect(sessionStorage.getItem(SETUP_STORAGE_KEY)).not.toBeNull();
    expect(sessionStorage.getItem(REOPEN_STORAGE_KEY)).toBeNull();
  });

  it("should go back on the choice where the page cannot go, with nothing to open again", async () => {
    vi.mocked(reloadEditor).mockResolvedValue(false);
    useDialogStore.getState().openSettings(ESettingsSection.EDITOR);
    await changeLanguage("fr");

    expect(useSettingsStore.getState().settings.editor.language).toBeNull();
    expect(sessionStorage.getItem(REOPEN_STORAGE_KEY)).toBeNull();
  });
});
