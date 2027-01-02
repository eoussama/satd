import type { JSX } from "react";

import type { IStartButtonProps } from "../../../core/types/props/start-button.props.type.ts";

import { useEffect, useRef } from "react";
import { cn } from "../../../core/utils/cn.ts";
import { Kbd } from "../../ui/kbd.tsx";



/**
 * @description
 * A button of the start page that begins a project: its icon, what it does, what there is to say of that, and the keys that do the same.
 * The first one stands out and has the focus as the page shows, for Enter to begin with nothing more than that.
 *
 * @param props - The start button props
 * @returns The rendered button
 */
function StartButton(props: IStartButtonProps): JSX.Element {
  const { icon: Icon, title, note, keys, isFirst = false, onClick } = props;
  const ref = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (isFirst) {
      ref.current?.focus({ preventScroll: true });
    }
  }, [isFirst]);

  return (
    <button
      ref={ref}
      type="button"
      tabIndex={0}
      data-slot="start-button"
      className={cn(
        "flex min-w-0 cursor-pointer items-center gap-3 rounded-lg border bg-panel px-3.5 py-3 text-start transition-colors focus-frame hover:border-muted-foreground",
        isFirst && "border-primary ring-1 ring-primary hover:border-primary",
      )}
      onClick={onClick}
    >
      <span aria-hidden="true" className={cn("flex size-9 shrink-0 items-center justify-center rounded-md bg-muted text-foreground", isFirst && "bg-primary-fill text-primary-foreground")}>
        <Icon className="size-4.5" />
      </span>

      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-sm font-medium">{title}</span>
        <span className="line-clamp-2 text-xs text-pretty text-muted-foreground">{note}</span>
      </span>

      {keys !== null && <Kbd>{keys}</Kbd>}
    </button>
  );
}

export default StartButton;
