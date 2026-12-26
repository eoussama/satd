import type { JSX } from "react";

import type { ISpritePickerProps } from "../../../core/types/props/sprite-picker.props.type.ts";

import { Images } from "lucide-react";
import { SPRITES_PART } from "../../../core/consts/part.const.ts";
import { EAsk } from "../../../core/enums/ask.enum.ts";
import { useAskedOpen } from "../../../hooks/asked-open.hook.ts";
import { useCustomStore } from "../../../state/custom.state.ts";
import { useGameStore } from "../../../state/game.state.ts";
import LoadedPart from "../../generic/loaded-part/LoadedPart.tsx";
import { Button } from "../../ui/button.tsx";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "../../ui/dialog.tsx";



/**
 * @description
 * The way to pick the texture of a sprite from the user's own game, in place of typing its name: a button that opens
 * the sprite libraries of the game and of the project's custom models in a dialog, with their textures shown.
 * Picking one hands its text over and closes. It shows only once there is a library: until then there is nothing
 * to pick from, and the text is typed. It opens as well when the properties are asked for the texture of a sprite from elsewhere.
 *
 * @param props - The sprite picker props
 * @returns The rendered button and its dialog, or nothing while there is no library to pick from
 */
function SpritePicker(props: ISpritePickerProps): JSX.Element | null {
  const { text, onPick } = props;
  const hasLibraries = useGameStore(state => (state.game?.libraries.length ?? 0) > 0);
  const hasCustoms = useCustomStore(state => state.customs.length > 0);
  const { open, turn, setOpen, triggerRef, findFocus } = useAskedOpen(EAsk.SPRITE);

  if (!hasLibraries && !hasCustoms) {
    return null;
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger ref={triggerRef} render={<Button variant="outline" size="sm" />}>
        <Images />
        Pick a sprite
      </DialogTrigger>

      <DialogContent finalFocus={findFocus} className="flex h-[34rem] max-h-[calc(100%-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-[46rem]">
        <div className="flex h-12 shrink-0 flex-col justify-center border-b px-4">
          <DialogTitle>Pick a sprite</DialogTitle>
          <DialogDescription className="sr-only">The sprite libraries of your game and of your custom models, and the textures each holds.</DialogDescription>
        </div>

        {/* It is made anew each time the dialog opens, so that it opens on the sprite as it is then, with nothing searched for. */}
        <LoadedPart
          key={turn}
          part={SPRITES_PART}
          what="The sprites"
          props={{
            text,
            onPick: (picked) => {
              setOpen(false);
              onPick(picked);
            },
          }}
        />
      </DialogContent>
    </Dialog>
  );
}

export default SpritePicker;
