import type { ILibraryFile } from "@satd/game";
import type { JSX } from "react";

import type { ISpritePickerProps } from "../../../core/types/props/sprite-picker.props.type.ts";

import { Images } from "lucide-react";
import { useState } from "react";
import { useGameStore } from "../../../state/game.state.ts";
import { Button } from "../../ui/button.tsx";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "../../ui/dialog.tsx";
import SpriteBrowser from "../sprite-browser/SpriteBrowser.tsx";



/**
 * @description
 * The libraries of a game nothing is known of: none
 */
const NO_LIBRARIES: ReadonlyArray<ILibraryFile> = [];

/**
 * @description
 * The way to pick the texture of a sprite from the user's own game, in place of typing its name: a button that opens
 * the sprite libraries of the game in a dialog, with their textures shown. Picking one hands its text over and closes.
 * It shows only once files of the game are known and hold a library: until then there is nothing to pick from,
 * and the text is typed.
 *
 * @param props - The sprite picker props
 * @returns The rendered button and its dialog, or nothing while the game has no library to pick from
 */
function SpritePicker(props: ISpritePickerProps): JSX.Element | null {
  const { text, onPick } = props;
  const libraries = useGameStore(state => state.game?.libraries ?? NO_LIBRARIES);
  const [open, setOpen] = useState(false);
  const [opened, setOpened] = useState(0);

  if (libraries.length === 0) {
    return null;
  }

  /**
   * @description
   * Open or close the dialog, and count each time it opens
   *
   * @param next - Whether the dialog is open from now on
   */
  const onOpenChange = (next: boolean): void => {
    setOpen(next);
    setOpened(opened + (next ? 1 : 0));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger render={<Button variant="outline" size="sm" />}>
        <Images />
        Pick a sprite
      </DialogTrigger>

      <DialogContent className="flex h-[34rem] max-h-[calc(100%-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-[46rem]">
        <div className="flex h-12 shrink-0 flex-col justify-center border-b px-4">
          <DialogTitle>Pick a sprite</DialogTitle>
          <DialogDescription className="sr-only">The sprite libraries of your game, and the textures each holds.</DialogDescription>
        </div>

        {/* It is made anew each time the dialog opens, so that it opens on the sprite as it is then, with nothing searched for. */}
        <SpriteBrowser
          key={opened}
          libraries={libraries}
          text={text}
          onPick={(picked) => {
            setOpen(false);
            onPick(picked);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}

export default SpritePicker;
