import type { JSX } from "react";

import type { ISpritePickerProps } from "../../../core/types/props/sprite-picker.props.type.ts";

import { t } from "@satd/language";
import { Images } from "lucide-react";
import { SPRITES_PART } from "../../../core/consts/part.const.ts";
import { SPRITE_SEARCH } from "../../../core/consts/picker.const.ts";
import { findFirstFocus } from "../../../core/dialog/focus.helper.ts";
import { EAsk } from "../../../core/enums/ask.enum.ts";
import { useAskedOpen } from "../../../hooks/asked-open.hook.ts";
import { useTypedAhead } from "../../../hooks/typed-ahead.hook.ts";
import { useCustomStore } from "../../../state/custom.state.ts";
import { useGameStore } from "../../../state/game.state.ts";
import LoadedPart from "../../generic/loaded-part/LoadedPart.tsx";
import SearchDraft from "../../generic/search-draft/SearchDraft.tsx";
import { Button } from "../../ui/button.tsx";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "../../ui/dialog.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * The way to pick the texture of a sprite from the user's own game, in place of typing its name: a button beside that name, which opens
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
  const [ahead, setAhead] = useTypedAhead(turn);

  if (!hasLibraries && !hasCustoms) {
    return null;
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Tooltip>
        <TooltipTrigger render={<DialogTrigger ref={triggerRef} render={<Button variant="outline" size="icon-sm" aria-label={t("sprites.pickASprite")} className="bg-stage text-muted-foreground hover:border-muted-foreground" />} />}>
          <Images className="size-3.5" />
        </TooltipTrigger>

        <TooltipContent align="end">{t("sprites.pickASprite")}</TooltipContent>
      </Tooltip>

      <DialogContent initialFocus={findFirstFocus} finalFocus={findFocus} className="flex h-[34rem] flex-col gap-0 dialog-parts p-0 sm:max-w-[min(46rem,calc(100%-2rem))]">
        <div className="flex h-12 shrink-0 flex-col justify-center border-b px-4">
          <DialogTitle>{t("sprites.pickASprite")}</DialogTitle>
          <DialogDescription className="sr-only">{t("sprites.theSpriteLibrariesOfYourGameAnd")}</DialogDescription>
        </div>

        {/* It is made anew each time the dialog opens, so that it opens on the sprite as it is then, with nothing searched for. */}
        <LoadedPart
          key={turn}
          part={SPRITES_PART}
          what={t("sprites.spritePicker.theSprites")}
          standIn={isFailed => <SearchDraft {...SPRITE_SEARCH} ahead={ahead} isFailed={isFailed} onChange={setAhead} />}
          leavesRoom
          props={{
            text,
            ahead,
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
