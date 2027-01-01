import type { JSX } from "react";

import type { IModelPickerProps } from "../../../core/types/props/model-picker.props.type.ts";

import { t } from "@satd/language";
import { ChevronDown } from "lucide-react";
import { MODELS_PART } from "../../../core/consts/part.const.ts";
import { MODEL_SEARCH } from "../../../core/consts/picker.const.ts";
import { findFirstFocus } from "../../../core/dialog/focus.helper.ts";
import { isMixed } from "../../../core/properties/mixed.helper.ts";
import { useAskedOpen } from "../../../hooks/asked-open.hook.ts";
import { useModelName } from "../../../hooks/model-name.hook.ts";
import { useTypedAhead } from "../../../hooks/typed-ahead.hook.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import LoadedPart from "../../generic/loaded-part/LoadedPart.tsx";
import SearchDraft from "../../generic/search-draft/SearchDraft.tsx";
import { Button } from "../../ui/button.tsx";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "../../ui/dialog.tsx";



/**
 * @description
 * The way to pick a model by what it is, in place of typing its number: a button with the name of the model that is set,
 * which opens every model there is in a dialog. Picking one hands its number over and closes.
 *
 * @param props - The model picker props
 * @returns The rendered button and its dialog
 */
function ModelPicker(props: IModelPickerProps): JSX.Element {
  const { value, title = t("models.pickAModel"), shelves, asks = null, onPick } = props;
  const { open, turn, setOpen, triggerRef, findFocus } = useAskedOpen(asks);
  const [ahead, setAhead] = useTypedAhead(turn);
  const known = useModelName(isMixed(value) ? 0 : value);
  const name = isMixed(value) ? t("models.modelPicker.mixed") : known ?? t("models.modelPicker.noName");

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger ref={triggerRef} render={<Button variant="outline" size="sm" title={name} aria-label={`${title}: ${name}`} className="w-full min-w-0 shrink justify-between bg-stage font-normal hover:border-muted-foreground" />}>
        <span className="truncate">{name}</span>
        <ChevronDown className="size-3.5 text-muted-foreground" />
      </DialogTrigger>

      <DialogContent initialFocus={findFirstFocus} finalFocus={findFocus} className="flex h-[36rem] flex-col gap-0 dialog-parts p-0 sm:max-w-[min(50rem,calc(100%-2rem))]">
        <div className="flex h-12 shrink-0 flex-col justify-center border-b px-4">
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className="sr-only">{t("models.everyModelAPreviewCanShowBy")}</DialogDescription>
        </div>

        {/* It is made anew each time the dialog opens, so that it opens on the model as it is then, with nothing searched for. */}
        <LoadedPart
          key={turn}
          part={MODELS_PART}
          what={t("models.modelPicker.theModels")}
          standIn={isFailed => <SearchDraft {...MODEL_SEARCH} ahead={ahead} isFailed={isFailed} onChange={setAhead} />}
          leavesRoom
          props={{
            value,
            ahead,
            shelves,
            onPick: (model) => {
              setOpen(false);
              onPick(model);
            },
            onCustoms: shelves === undefined
              ? () => {
                  setOpen(false);
                  useDialogStore.getState().openCustoms();
                }
              : undefined,
          }}
        />
      </DialogContent>
    </Dialog>
  );
}

export default ModelPicker;
