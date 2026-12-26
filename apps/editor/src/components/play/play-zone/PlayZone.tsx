import type { CSSProperties, JSX } from "react";

import type { IPlayZoneProps } from "../../../core/types/props/play-zone.props.type.ts";

import { cn } from "../../../core/utils/cn.ts";



/**
 * @description
 * The rectangle of something a player can select, over the game's screen of the preview.
 *
 * - It is a stop of the Tab key wherever a click can name it: going to it points at it, and Enter clicks it. The frame of the focus shows where it is.
 *   The pointer goes through it, since what it points at is not told by what lies on top.
 * - It shows when the rectangles are asked for: a line around where it reacts, and a dashed one around what never does.
 *
 * @param props - The play zone props
 * @returns The rendered rectangle, or nothing when it neither shows nor can be gone to
 */
function PlayZone(props: IPlayZoneProps): JSX.Element | null {
  const { zone, screen, isLive, isShown } = props;
  const { id, isHit, label, place, rect } = zone;
  const style: CSSProperties = {
    left: `${rect.x / screen.width * 100}%`,
    top: `${rect.y / screen.height * 100}%`,
    width: `${rect.width / screen.width * 100}%`,
    height: `${rect.height / screen.height * 100}%`,
  };
  const className = cn(
    "pointer-events-none absolute block bg-transparent forced-color-adjust-none",
    isShown && isHit && "[box-shadow:inset_0_0_0_1px_var(--select),inset_0_0_0_2px_var(--casing)]",
    isShown && !isHit && "min-h-px min-w-px outline-1 outline-offset-0 outline-warning outline-dashed",
  );

  if (isLive && place !== null) {
    return (
      <button
        type="button"
        tabIndex={0}
        data-zone={id}
        aria-label={label}
        className={cn(className, "focus-frame [--frame-color:var(--select)] focus-visible:[box-shadow:0_0_0_2px_var(--casing)]")}
        style={style}
      />
    );
  }

  return isShown ? <span aria-hidden="true" data-slot="play-area" data-dead={isHit ? undefined : ""} className={className} style={style} /> : null;
}

export default PlayZone;
