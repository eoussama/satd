import type { TNullable } from "@eoussama/core";
import type { JSX, KeyboardEvent } from "react";

import type { ISteppedSliderProps } from "../../../core/types/props/stepped-slider.props.type.ts";
import type { ITrackPoint } from "../../../core/types/track.type.ts";

import { t } from "@satd/language";
import { useEffect, useRef, useState } from "react";
import { isMixed } from "../../../core/properties/mixed.helper.ts";
import { useTrackDrag } from "../../../hooks/track-drag.hook.ts";



/**
 * @description
 * How wide the handle is, in CSS pixels. The first and the last stop are half of it from the ends, so that it never stands out over them.
 */
const THUMB = 16;

/**
 * @description
 * A slider with a few stops that each have a name, which stands at its end: it goes from stop to stop and never lies between two.
 * It is dragged and clicked, which is one gesture that Escape gives up, and stepped with the arrow keys, Home and End.
 * Where the things it sets are at several stops it says Mixed and has no handle, until one is chosen for all of them.
 * While it is off it is read like any other, and nothing moves it.
 *
 * @param props - The stepped slider props
 * @returns The rendered slider
 */
function SteppedSlider(props: ISteppedSliderProps): JSX.Element {
  const { title, stops, value, disabled = false, onSet, onDragStart, onDrag, onDragEnd } = props;
  const trackRef = useRef<HTMLDivElement>(null);
  const lastRef = useRef<TNullable<number>>(null);
  const [dragging, setDragging] = useState(false);
  const last = stops.length - 1;
  const stop = isMixed(value) ? null : value;
  const name = stop === null ? t("generic.steppedSlider.mixed") : stops[stop] ?? "";
  const share = `${(stop ?? 0) / last * 100}%`;

  /**
   * @description
   * End the drag, once
   *
   * @param keep - Whether what it changed stays
   */
  const end = (keep: boolean): void => {
    if (lastRef.current !== null) {
      lastRef.current = null;
      setDragging(false);
      onDragEnd(keep);
    }
  };

  const track = useTrackDrag<HTMLDivElement>({
    onStart: () => {
      lastRef.current = -1;
      setDragging(true);
      onDragStart();
    },
    onMove: ({ x }: ITrackPoint) => {
      const width = trackRef.current?.getBoundingClientRect().width ?? 0;
      const along = width > THUMB ? (x * width - THUMB / 2) / (width - THUMB) : x;
      const next = Math.min(last, Math.max(0, Math.round(along * last)));

      // One that was given up goes on until the button is let go of, and changes nothing more.
      if (lastRef.current !== null && next !== lastRef.current) {
        lastRef.current = next;
        onDrag(next);
      }
    },
    onEnd: end,
  });

  // Escape is heard before anything else hears it, and kept from the shortcuts.
  useEffect(() => {
    if (!dragging) {
      return;
    }

    const onEscape = (event: globalThis.KeyboardEvent): void => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        end(false);
      }
    };

    window.addEventListener("keydown", onEscape, true);

    return () => window.removeEventListener("keydown", onEscape, true);
  });

  /**
   * @description
   * Go to another stop with a key. From several stops it goes to the first, or to the last with a key that goes up.
   *
   * @param event - The key press
   */
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    const [down, up] = stop === null ? [0, last] : [Math.max(0, stop - 1), Math.min(last, stop + 1)];
    const places: Readonly<Record<string, number>> = { ArrowLeft: down, ArrowDown: down, ArrowRight: up, ArrowUp: up, PageDown: down, PageUp: up, Home: 0, End: last };
    const next = places[event.key];

    if (next === undefined || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }

    event.preventDefault();

    if (next !== stop) {
      onSet(next);
    }
  };

  return (
    <div data-slot="stepped-slider" className="flex min-w-0 flex-1 items-center gap-2">
      <div
        ref={trackRef}
        role="slider"
        tabIndex={disabled ? undefined : 0}
        aria-label={title}
        aria-disabled={disabled || undefined}
        aria-valuemin={0}
        aria-valuemax={last}
        aria-valuenow={stop ?? 0}
        aria-valuetext={name}
        dir="ltr"
        className="relative h-6 min-w-0 flex-1 cursor-pointer touch-none rounded-md focus-frame aria-disabled:cursor-default"
        {...disabled ? null : { onKeyDown, ...track }}
      >
        <div className="absolute inset-x-2 top-1/2 h-1 -translate-y-1/2 rounded-full bg-track forced-colors:bg-[CanvasText]">
          <div className="h-full rounded-full bg-primary-fill" style={{ width: share }} />
        </div>

        <div className="absolute inset-x-2 top-1/2">
          {stops.map((title, index) => <span key={title} className="absolute size-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-muted-foreground" style={{ left: `${index / last * 100}%` }} />)}
          {stop !== null && <span className="absolute size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-input bg-white shadow-sm" style={{ left: share }} />}
        </div>
      </div>

      <span aria-hidden className="w-12 shrink-0 text-end text-xs tabular-nums">{name}</span>
    </div>
  );
}

export default SteppedSlider;
