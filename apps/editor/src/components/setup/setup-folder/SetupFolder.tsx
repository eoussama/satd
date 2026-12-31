import type { ChangeEvent, JSX } from "react";

import type { ISetupFolderProps } from "../../../core/types/props/setup-folder.props.type.ts";

import { EPlatform } from "@satd/keymap";
import { FolderInput } from "lucide-react";
import { useRef } from "react";
import { EGameReading } from "../../../core/enums/game-reading.enum.ts";
import { pickGameFolder, takeGameInput } from "../../../core/game/game.helper.ts";
import { hasDirectoryPicker, hasFolderInput } from "../../../core/game/listing.helper.ts";
import { getPlatform } from "../../../core/utils/platform.ts";
import { Button } from "../../ui/button.tsx";



/**
 * @description
 * Where the setup takes the game's folder: it can be dropped, which it can be anywhere on the window, or picked with the one way the browser is best at.
 * That is its directory picker, or the folder input where it has none, or a file input for the two font files where it takes no folder at all.
 * What is to know before that way is used stands under it. The settings have every way there is.
 *
 * @param props - The setup folder props
 * @returns The rendered place
 */
function SetupFolder(props: ISetupFolderProps): JSX.Element {
  const { isAgain } = props;
  const inputRef = useRef<HTMLInputElement>(null);
  const hasPicker = hasDirectoryPicker();
  const takesFolder = hasFolderInput();

  /**
   * @description
   * Read the files the input was given, and empty it, so that picking the same folder again is heard
   *
   * @param event - The input being given files
   */
  const onChange = (event: ChangeEvent<HTMLInputElement>): void => {
    const files = Array.from(event.target.files ?? []);

    event.target.value = "";

    if (files.length > 0) {
      void takeGameInput(files, EGameReading.REPLACE);
    }
  };

  /**
   * @description
   * Ask for the folder with the picker of the browser, or with its input
   */
  const ask = (): void => {
    if (hasPicker) {
      void pickGameFolder(EGameReading.REPLACE);
    }
    else {
      inputRef.current?.click();
    }
  };

  // A Mac has no such folder.
  const isKeptOut = hasPicker && getPlatform() !== EPlatform.APPLE;
  const label = hasPicker ? isAgain ? "Pick another folder" : "Pick folder" : takesFolder ? isAgain ? "Choose another folder" : "Choose folder" : "Choose files";
  const hint = takesFolder ? "The browser may ask to confirm an upload. That is its word for handing files to a page: nothing is sent." : "models/fonts.txd and data/fonts.dat are enough for text.";

  return (
    <>
      <FolderInput aria-hidden="true" className="size-6 text-muted-foreground" />
      <p className="font-medium">Drop the folder here</p>
      <Button data-first-focus onClick={ask}>{label}</Button>
      {isKeptOut && <p className="max-w-88 text-xs text-pretty text-muted-foreground">Chrome and Edge do not let you pick a folder under Program Files. Drop it here instead.</p>}
      {!hasPicker && <p className="max-w-88 text-xs text-pretty text-muted-foreground">{hint}</p>}

      {!hasPicker && (takesFolder
        ? <input ref={inputRef} type="file" hidden aria-label="Game folder" webkitdirectory="" onChange={onChange} />
        : <input ref={inputRef} type="file" hidden aria-label="Game files" multiple accept=".txd,.dat" onChange={onChange} />)}
    </>
  );
}

export default SetupFolder;
