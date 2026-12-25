import type { JSX } from "react";

import type { IModelPickerProps } from "../../../core/types/props/model-picker.props.type.ts";

import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { getModelName } from "../../../core/model/name.helper.ts";
import { isMixed } from "../../../core/properties/mixed.helper.ts";
import { useCustomStore } from "../../../state/custom.state.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import { useModelStore } from "../../../state/model.state.ts";
import { Button } from "../../ui/button.tsx";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "../../ui/dialog.tsx";
import ModelBrowser from "../model-browser/ModelBrowser.tsx";



/**
 * @description
 * The way to pick a model by what it is, in place of typing its number: a button with the name of the model that is set,
 * which opens every model there is in a dialog. Picking one hands its number over and closes.
 *
 * @param props - The model picker props
 * @returns The rendered button and its dialog
 */
function ModelPicker(props: IModelPickerProps): JSX.Element {
  const { value, title = "Pick a model", shelves, onPick } = props;
  const [open, setOpen] = useState(false);
  const [opened, setOpened] = useState(0);

  // The names of the game arrive after the button shows, and a custom model can be given a file of another name.
  useModelStore(state => state.names);
  useCustomStore(state => state.customs);

  const name = isMixed(value) ? "Mixed" : getModelName(value) ?? "No name";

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
      <DialogTrigger render={<Button variant="outline" size="sm" title={name} aria-label={`${title}: ${name}`} className="w-full min-w-0 shrink justify-between bg-stage font-normal hover:border-muted-foreground/60" />}>
        <span className="truncate">{name}</span>
        <ChevronDown className="size-3.5 text-muted-foreground" />
      </DialogTrigger>

      <DialogContent className="flex h-[36rem] max-h-[calc(100%-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-[50rem]">
        <div className="flex h-12 shrink-0 flex-col justify-center border-b px-4">
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className="sr-only">Every model a preview can show, by kind, to search by name or number.</DialogDescription>
        </div>

        {/* It is made anew each time the dialog opens, so that it opens on the model as it is then, with nothing searched for. */}
        <ModelBrowser
          key={opened}
          value={value}
          shelves={shelves}
          onPick={(model) => {
            setOpen(false);
            onPick(model);
          }}
          onCustoms={shelves === undefined
            ? () => {
                setOpen(false);
                useDialogStore.getState().openCustoms();
              }
            : undefined}
        />
      </DialogContent>
    </Dialog>
  );
}

export default ModelPicker;
