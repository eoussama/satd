import type { TColor } from "@satd/model";
import type { JSX } from "react";

import type { IBackground } from "../../../core/types/background.type.ts";

import { withAlpha } from "@satd/model";
import { useRef } from "react";
import { chooseNewPicture } from "../../../core/background/new-picture.helper.ts";
import { listBackgroundOptions, readBackgroundOption, withBackgroundOption } from "../../../core/background/option.helper.ts";
import { EBackground } from "../../../core/enums/background.enum.ts";
import { useNewPicture } from "../../../hooks/new-picture.hook.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import ColorField from "../../generic/color-field/ColorField.tsx";
import SelectProperty from "../../properties/select-property/SelectProperty.tsx";
import { Button } from "../../ui/button.tsx";
import SettingRow from "../setting-row/SettingRow.tsx";



/**
 * @description
 * The row of the settings for what lies behind the TextDraws of a new project: a list of all a project can lie over, and beside it the color where that is one,
 * or the picture of the user's own with the way to another. That picture is in no settings file, which is said where it is the one that is picked.
 * A project keeps what it began with, so this changes nothing of the one that is open.
 *
 * @returns The rendered row
 */
function BackgroundSetting(): JSX.Element {
  const background = useSettingsStore(state => state.settings.editor.background);
  const picture = useNewPicture();
  const originRef = useRef<IBackground>(background);
  const option = readBackgroundOption(background);
  const isOwn = option === EBackground.PICTURE;

  /**
   * @description
   * Lay new projects over something from now on
   *
   * @param next - What lies behind their TextDraws
   */
  const set = (next: IBackground): void => {
    useSettingsStore.getState().setEditor({ background: next });
  };

  /**
   * @description
   * Lay new projects over a color, solid: a screen hides all of what lies behind it
   *
   * @param color - The color
   */
  const fill = (color: TColor): void => {
    set({ kind: EBackground.COLOR, color: withAlpha(color, 255) });
  };

  return (
    <SettingRow
      label="Background"
      hint={`What lies behind the TextDraws of a new project.${isOwn && picture === null ? " Black shows until you pick a picture." : ""}${isOwn ? " One of your own stays in the browser it was chosen in: no file carries it." : ""}`}
    >
      <div className="flex min-w-0 flex-wrap items-center justify-end gap-1.5 max-sm:w-36">
        {option === EBackground.COLOR && (
          <div className="flex w-32 max-sm:w-full">
            <ColorField
              title="Background color of new projects"
              value={background.color}
              isSolid
              onSet={fill}
              onDragStart={() => {
                originRef.current = background;
              }}
              onDrag={fill}
              onDragEnd={keep => !keep && set(originRef.current)}
            />
          </div>
        )}

        {isOwn && picture !== undefined && (
          <>
            <span data-slot="new-picture" className="max-w-28 min-w-0 truncate text-xs" title={picture?.name}>{picture === null ? "None" : picture.name}</span>
            <Button variant="outline" size="sm" className="shrink-0" onClick={() => void chooseNewPicture(set)}>{picture === null ? "Choose" : "Replace"}</Button>
          </>
        )}

        <div className="flex w-36">
          <SelectProperty title="Background" value={option} options={listBackgroundOptions()} onChange={next => set(withBackgroundOption(background, next))} />
        </div>
      </div>
    </SettingRow>
  );
}

export default BackgroundSetting;
