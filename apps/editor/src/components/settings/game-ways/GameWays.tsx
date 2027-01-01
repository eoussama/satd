import type { ChangeEvent, JSX } from "react";

import type { IGameWaysProps } from "../../../core/types/props/game-ways.props.type.ts";

import { t } from "@satd/language";
import { useRef } from "react";
import { pickGameFolder, takeGameInput } from "../../../core/game/game.helper.ts";
import { hasDirectoryPicker, hasFolderInput } from "../../../core/game/listing.helper.ts";
import { Button } from "../../ui/button.tsx";
import SettingRow from "../setting-row/SettingRow.tsx";



/**
 * @description
 * The ways a browser has of handing the editor the game's folder, each with what it does and what to know before using it:
 *
 * - The directory picker, where the browser has one. Chrome and Edge refuse a folder under Program Files, where the game
 *   often is, which is said here, before the user runs into it.
 * - Dropping the folder on the window, which works wherever the folder is.
 * - The folder input, where the browser has one. A browser asks to confirm an upload there, though nothing is sent.
 * - A file input, for the files alone: the two font files are enough for text.
 *
 * Each ends as one listing of files, which is read for what the component is told.
 *
 * @param props - The game ways props
 * @returns The rendered ways
 */
function GameWays(props: IGameWaysProps): JSX.Element {
  const { reading, disabled } = props;
  const folderRef = useRef<HTMLInputElement>(null);
  const filesRef = useRef<HTMLInputElement>(null);

  /**
   * @description
   * Read the files an input was given, and empty the input, so that picking the same folder again is heard
   *
   * @param event - The input being given files
   */
  const onChange = (event: ChangeEvent<HTMLInputElement>): void => {
    const files = Array.from(event.target.files ?? []);

    event.target.value = "";

    if (files.length > 0) {
      void takeGameInput(files, reading);
    }
  };

  return (
    <div data-slot="game-ways" className="flex flex-col">
      {hasDirectoryPicker() && (
        <SettingRow
          label={t("settings.pickTheFolder")}
          hint={t("settings.theBrowserAsksWhichFolderAndCan")}
        >
          <Button variant="outline" className="min-w-28" disabled={disabled} onClick={() => void pickGameFolder(reading)}>{t("settings.gameWays.pickFolder")}</Button>
        </SettingRow>
      )}

      <SettingRow
        label={t("settings.dropTheFolder")}
        hint={t("settings.dragTheGamesFolderOutOfYour")}
      >
        <span className="min-w-28 text-center text-xs text-muted-foreground">{t("settings.gameWays.anywhereHere")}</span>
      </SettingRow>

      {hasFolderInput() && (
        <SettingRow
          label={t("settings.chooseTheFolder")}
          hint={t("settings.theBrowsersOwnFolderChooserItAsks")}
        >
          <Button variant="outline" className="min-w-28" disabled={disabled} onClick={() => folderRef.current?.click()}>{t("settings.gameWays.chooseFolder")}</Button>
        </SettingRow>
      )}

      <SettingRow
        label={t("settings.gameWays.chooseFiles")}
        hint={t("settings.forTheFilesAloneModelsFontsTxd")}
      >
        <Button variant="outline" className="min-w-28" disabled={disabled} onClick={() => filesRef.current?.click()}>{t("settings.gameWays.chooseFiles")}</Button>
      </SettingRow>

      <input ref={folderRef} type="file" hidden aria-label={t("settings.gameWays.gameFolder")} webkitdirectory="" onChange={onChange} />
      <input ref={filesRef} type="file" hidden aria-label={t("settings.gameWays.gameFiles")} multiple accept=".txd,.dat" onChange={onChange} />
    </div>
  );
}

export default GameWays;
