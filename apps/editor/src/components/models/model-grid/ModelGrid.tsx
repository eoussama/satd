import type { JSX, KeyboardEvent } from "react";

import type { IModelGridProps } from "../../../core/types/props/model-grid.props.type.ts";

import { useLayoutEffect, useRef, useState } from "react";
import { MODEL_ROW_HEIGHTS, MODEL_TILE_WIDTH } from "../../../core/consts/shelf.const.ts";
import { toReadingKey } from "../../../core/utils/direction.ts";
import { useVirtualGrid } from "../../../hooks/virtual-grid.hook.ts";
import { useGameStore } from "../../../state/game.state.ts";
import ModelTile from "../model-tile/ModelTile.tsx";



/**
 * @description
 * The models of a shelf of the model picker, as tiles. Only the rows in view are rendered, and only their pictures are made,
 * so a shelf of fourteen thousand objects opens and scrolls like one of ten.
 *
 * It opens with the model that is set in view. It is one stop of the Tab key, and the arrow keys go from tile to tile.
 * Without the user's game there are no pictures, and the tiles are as low as their names.
 *
 * @param props - The model grid props
 * @returns The rendered grid
 */
function ModelGrid(props: IModelGridProps): JSX.Element {
  const { title, models, value, onPick, onHold } = props;
  const isPictured = useGameStore(state => state.game !== null);
  const rowHeight = isPictured ? MODEL_ROW_HEIGHTS.pictures : MODEL_ROW_HEIGHTS.names;
  const { ref, window, height, reveal, columns } = useVirtualGrid<HTMLDivElement>(models.length, MODEL_TILE_WIDTH, rowHeight);
  const set = models.findIndex(model => model.id === value);
  const [stop, setStop] = useState({ models, index: set });
  const goingRef = useRef<number | null>(null);
  // Where the keys were among other models, as before a letter more of a search, is nowhere among these.
  const current = Math.max(stop.models === models ? stop.index : set, 0);

  // The grid opens on the model that is set, and starts at its top for other models, as after a letter more of a search.
  useLayoutEffect(() => {
    if (ref.current !== null) {
      ref.current.scrollTop = 0;
    }

    if (set > 0) {
      reveal(Math.floor(set / columns));
    }
  }, [ref, models, set, columns, reveal]);

  // A tile the arrow keys go to may only be there once its row was brought into view.
  useLayoutEffect(() => {
    const tile = goingRef.current === null ? null : ref.current?.querySelector<HTMLElement>(`[data-index="${goingRef.current}"]`);

    if (tile !== null && tile !== undefined) {
      goingRef.current = null;
      tile.focus({ preventScroll: true });
      // Its row is in view in the grid, which itself can be out of view in a window too low for it.
      tile.scrollIntoView({ block: "nearest" });
    }
  });

  /**
   * @description
   * Go from tile to tile with the arrow keys, and to the first and the last with Home and End
   *
   * @param event - The key press
   */
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    const steps: Readonly<Record<string, number>> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columns, ArrowDown: columns, Home: -models.length, End: models.length };
    const step = steps[toReadingKey(event.key)];

    if (step === undefined || models.length === 0) {
      return;
    }

    const next = Math.min(models.length - 1, Math.max(0, current + step));

    event.preventDefault();
    goingRef.current = next;
    reveal(Math.floor(next / columns));
    setStop({ models, index: next });
  };

  const rows = Array.from({ length: Math.max(0, window.end - window.start) }, (_, offset) => window.start + offset);
  const isStopShown = Math.floor(current / columns) >= window.start && Math.floor(current / columns) < window.end;

  return (
    <div ref={ref} role="group" aria-label={title} data-slot="model-grid" className="relative min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto" onKeyDown={onKeyDown}>
      <div aria-hidden="true" style={{ height }} />

      {rows.map(row => (
        <div key={row} className="absolute inset-x-1.5 grid gap-x-1 py-0.5" style={{ top: row * rowHeight, height: rowHeight, gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
          {models.slice(row * columns, (row + 1) * columns).map((model, column) => {
            const index = row * columns + column;

            return (
              <ModelTile
                key={model.id}
                model={model}
                index={index}
                selected={model.id === value}
                // The Tab key stops at the first tile in view while the one it stopped at is scrolled away.
                isStop={isStopShown ? index === current : index === window.start * columns}
                isPictured={isPictured}
                onPick={() => onPick(model.id)}
                onHold={onHold === undefined ? undefined : press => onHold(model.id, model.name, press)}
              />
            );
          })}
        </div>
      ))}
    </div>
  );
}

export default ModelGrid;
