import type { ChangeEvent, JSX } from "react";

import type { IGameWaysProps } from "../../../core/types/props/game-ways.props.type.ts";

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
          label="Pick the folder"
          hint="The browser asks which folder, and can be let into it again on a later visit. Chrome and Edge refuse a folder under Program Files, where the game often is, and say it holds system files. For a game that is there, use one of the ways below."
        >
          <Button variant="outline" className="w-28" disabled={disabled} onClick={() => void pickGameFolder(reading)}>Pick folder</Button>
        </SettingRow>
      )}

      <SettingRow
        label="Drop the folder"
        hint="Drag the game's folder out of your file manager and drop it anywhere on this window. It works wherever the folder is, under Program Files too."
      >
        <span className="w-28 text-center text-xs text-muted-foreground">Anywhere here</span>
      </SettingRow>

      {hasFolderInput() && (
        <SettingRow
          label="Choose the folder"
          hint="The browser's own folder chooser. It asks to confirm an upload, which is its word for handing files to a page: nothing is sent anywhere."
        >
          <Button variant="outline" className="w-28" disabled={disabled} onClick={() => folderRef.current?.click()}>Choose folder</Button>
        </SettingRow>
      )}

      <SettingRow
        label="Choose files"
        hint="For the files alone. models/fonts.txd and data/fonts.dat are enough for text, and any texture dictionary (.txd) is taken as a sprite library."
      >
        <Button variant="outline" className="w-28" disabled={disabled} onClick={() => filesRef.current?.click()}>Choose files</Button>
      </SettingRow>

      <input ref={folderRef} type="file" hidden aria-label="Game folder" webkitdirectory="" onChange={onChange} />
      <input ref={filesRef} type="file" hidden aria-label="Game files" multiple accept=".txd,.dat" onChange={onChange} />
    </div>
  );
}

export default GameWays;
