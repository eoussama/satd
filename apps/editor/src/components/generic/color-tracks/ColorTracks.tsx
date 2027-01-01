import type { TNullable } from "@eoussama/core";
import type { JSX, KeyboardEvent } from "react";

import type { IHsvColor } from "../../../core/types/color.type.ts";
import type { IColorTracksProps } from "../../../core/types/props/color-tracks.props.type.ts";
import type { ITrackPoint } from "../../../core/types/track.type.ts";

import { t } from "@satd/language";
import { withAlpha } from "@satd/model";
import { Pipette } from "lucide-react";
import { useEffect, useEffectEvent, useState } from "react";
import { fromHsv, toCssColor, toHsv } from "../../../core/color/color.helper.ts";
import { isPressOf } from "../../../core/commands/shortcut.helper.ts";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { getKeymap } from "../../../core/shortcuts/keymap.helper.ts";
import { cn } from "../../../core/utils/cn.ts";
import { getPlatform } from "../../../core/utils/platform.ts";
import { useTrackDrag } from "../../../hooks/track-drag.hook.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { Button } from "../../ui/button.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";
import CommandKeys from "../command-keys/CommandKeys.tsx";



/**
 * @description
 * What a track of the picker is styled with when the keyboard is on it
 */
const FOCUS_CLASS = "focus-frame [--frame-offset:2px]";

/**
 * @description
 * What the handle of a track is styled with: a ring in two shades, which shows on any color
 */
const THUMB_CLASS = "pointer-events-none absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgb(0_0_0/0.6)]";

/**
 * @description
 * The steps the keys take along a track, each a hundredth of it: left and down take away, right and up add, the page keys go ten steps up and down,
 * and Home and End go to the ends of what lies across
 */
const KEY_STEPS: Readonly<Record<string, ITrackPoint>> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: 1 },
  ArrowDown: { x: 0, y: -1 },
  PageUp: { x: 0, y: 10 },
  PageDown: { x: 0, y: -10 },
  Home: { x: -Infinity, y: 0 },
  End: { x: Infinity, y: 0 },
};

/**
 * @description
 * What a color is made with, alpha included, as the game's colors have one: an area for how saturated and how bright it is,
 * a slider for its hue and one for how opaque it is, but for a color that is solid whatever is picked.
 *
 * A drag over the area or a slider is told as one gesture, so that one undo takes it back.
 * The arrow keys move a track by one step, ten with Shift, Home and End go to its ends, and each is told as a color picked in one go, as a click on a color is.
 * Where there is a canvas to take a color from, a pipette beside the sliders does that, and so does its shortcut.
 *
 * What the user chose is kept for as long as the color is the one it makes: a color holds less than a track tells,
 * so a handle read back from the color would not stay under the pointer, and the hue would jump from one end of its
 * slider to the other, which are the same red. The hue and the saturation are kept through black and the grays too, which have neither.
 *
 * @param props - The color tracks props
 * @returns The rendered tracks
 */
function ColorTracks(props: IColorTracksProps): JSX.Element {
  const { color, isSolid = false, onStart, onChange, onEnd, onPick, onPipette } = props;
  const [kept, setKept] = useState<TNullable<IHsvColor>>(null);
  const read = toHsv(color);
  const hsv: IHsvColor = kept !== null && fromHsv(kept) === color
    ? kept
    : {
        ...read,
        hue: read.saturation === 0 ? kept?.hue ?? 0 : read.hue,
        saturation: read.value === 0 ? kept?.saturation ?? 0 : read.saturation,
      };
  const canTake = onPipette !== undefined;
  const pure = toCssColor(fromHsv({ hue: hsv.hue, saturation: 1, value: 1, alpha: 255 }));
  const solid = toCssColor(withAlpha(color, 255));

  /**
   * @description
   * Take a color the user made, and tell of it the way it was made
   *
   * @param next - The color, as the picker shows it
   * @param tell - Tells of the color: as a step of a drag, or as a color picked in one go
   */
  const apply = (next: IHsvColor, tell: (color: number) => void): void => {
    setKept(next);
    tell(fromHsv(next));
  };

  /**
   * @description
   * Step a track with a key, by a hundredth of it for an arrow, or a tenth with Shift
   *
   * @param event - The key press
   * @param step - Makes the color a step along each axis away: x to the right, y up
   */
  const onKey = (event: KeyboardEvent<HTMLDivElement>, step: (x: number, y: number) => IHsvColor): void => {
    const direction = KEY_STEPS[event.key];

    if (direction !== undefined) {
      const scale = event.shiftKey ? 0.1 : 0.01;

      event.preventDefault();
      apply(step(direction.x * scale, direction.y * scale), onPick);
    }
  };

  const area = useTrackDrag<HTMLDivElement>({
    onStart,
    onMove: point => apply({ ...hsv, saturation: point.x, value: 1 - point.y }, onChange),
    onEnd,
  });
  const hue = useTrackDrag<HTMLDivElement>({
    onStart,
    onMove: point => apply({ ...hsv, hue: point.x * 360 }, onChange),
    onEnd,
  });
  const alpha = useTrackDrag<HTMLDivElement>({
    onStart,
    onMove: point => apply({ ...hsv, alpha: Math.round(point.x * 255) }, onChange),
    onEnd,
  });

  /**
   * @description
   * Take a color from the canvas with the shortcut that does so everywhere else as well, while there is a pipette
   *
   * @param event - The key press
   */
  const onShortcut = useEffectEvent((event: globalThis.KeyboardEvent): void => {
    if (isPressOf(event, ECommand.COLOR_TOOL, getKeymap(useSettingsStore.getState().settings.shortcuts), getPlatform())) {
      event.preventDefault();
      event.stopPropagation();
      onPipette?.();
    }
  });

  // The key is heard before anything else hears it. What the tracks are in keeps the keys to itself while they are in there, and for a moment after
  // it was opened they are not yet: the canvas would take the tool up for what is selected, with the tracks still over it.
  useEffect(() => {
    if (!canTake) {
      return;
    }

    const onKeyDown = (event: globalThis.KeyboardEvent): void => onShortcut(event);

    document.addEventListener("keydown", onKeyDown, true);

    return () => document.removeEventListener("keydown", onKeyDown, true);
  }, [canTake]);

  /**
   * @description
   * Keep a fraction between 0 and 1
   *
   * @param value - The fraction
   * @returns The fraction, no lower than 0 and no higher than 1
   */
  const clamp = (value: number): number => Math.min(1, Math.max(0, value));

  return (
    <div dir="ltr" className="flex flex-col gap-2 forced-color-adjust-none" data-slot="color-tracks">
      <div
        role="slider"
        tabIndex={0}
        data-first-focus=""
        aria-label={t("generic.saturationAndBrightness")}
        aria-roledescription={t("generic.colorTracks.area")}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(hsv.saturation * 100)}
        aria-valuetext={t("generic.saturationBrightness", { saturation: Math.round(hsv.saturation * 100), brightness: Math.round(hsv.value * 100) })}
        className={cn("relative h-28 cursor-crosshair touch-none rounded-sm", FOCUS_CLASS)}
        style={{ backgroundColor: pure, backgroundImage: "linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, transparent)" }}
        onKeyDown={event => onKey(event, (x, y) => ({ ...hsv, saturation: clamp(hsv.saturation + x), value: clamp(hsv.value + y) }))}
        {...area}
      >
        <span className={THUMB_CLASS} style={{ left: `${hsv.saturation * 100}%`, top: `${(1 - hsv.value) * 100}%`, backgroundColor: solid }} />
      </div>

      <div className="flex items-center gap-2">
        {onPipette !== undefined && (
          <Tooltip>
            <TooltipTrigger render={<Button variant="ghost" aria-label={t("generic.takeAColorFromTheCanvas")} data-command={ECommand.COLOR_TOOL} className="-ms-1 size-8 forced-color-adjust-auto px-0 text-foreground" onClick={onPipette} />}>
              <Pipette />
            </TooltipTrigger>

            {/* Beside the popover, where it covers nothing of what is picked from. */}
            <TooltipContent side="left">
              {t("generic.takeAColorFromTheCanvas")}
              <CommandKeys command={ECommand.COLOR_TOOL} />
            </TooltipContent>
          </Tooltip>
        )}

        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div
            role="slider"
            tabIndex={0}
            aria-label={t("generic.colorTracks.hue")}
            aria-valuemin={0}
            aria-valuemax={360}
            aria-valuenow={Math.round(hsv.hue)}
            aria-valuetext={`${Math.round(hsv.hue)}°`}
            className={cn("relative h-4 cursor-ew-resize touch-none rounded-full", FOCUS_CLASS)}
            style={{ backgroundImage: "linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)" }}
            onKeyDown={event => onKey(event, (x, y) => ({ ...hsv, hue: Math.min(360, Math.max(0, hsv.hue + (x + y) * 360)) }))}
            {...hue}
          >
            <span className={cn(THUMB_CLASS, "top-1/2")} style={{ left: `${hsv.hue / 360 * 100}%`, backgroundColor: pure }} />
          </div>

          {!isSolid && (
            <div
              role="slider"
              tabIndex={0}
              aria-label={t("generic.colorTracks.alpha")}
              aria-valuemin={0}
              aria-valuemax={255}
              aria-valuenow={hsv.alpha}
              aria-valuetext={`${Math.round(hsv.alpha / 255 * 100)}%`}
              className={cn("relative h-4 cursor-ew-resize touch-none rounded-full bg-checker", FOCUS_CLASS)}
              onKeyDown={event => onKey(event, (x, y) => ({ ...hsv, alpha: Math.min(255, Math.max(0, Math.round(hsv.alpha + (x + y) * 100))) }))}
              {...alpha}
            >
              <span className="absolute inset-0 rounded-full" style={{ backgroundImage: `linear-gradient(to right, transparent, ${solid})` }} />
              <span className={cn(THUMB_CLASS, "top-1/2")} style={{ left: `${hsv.alpha / 255 * 100}%`, backgroundColor: solid }} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ColorTracks;
