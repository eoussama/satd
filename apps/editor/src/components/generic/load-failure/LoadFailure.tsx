import type { JSX } from "react";

import type { ILoadFailureProps } from "../../../core/types/props/load-failure.props.type.ts";

import { reloadIntoUpdate } from "../../../core/app/worker.helper.ts";
import { Button } from "../../ui/button.tsx";



/**
 * @description
 * What stands in the place of a part of the editor that could not be loaded: why, with the way on.
 * That is to try again, or to reload the editor once a new version of it took the place of the one that shows.
 *
 * @param props - The load failure props
 * @returns The rendered notice
 */
function LoadFailure(props: ILoadFailureProps): JSX.Element {
  const { what, error, onRetry } = props;

  return (
    <div role="alert" className="flex flex-1 flex-col items-center justify-center gap-3 px-6 py-5 text-center text-xs text-pretty text-muted-foreground">
      <p className="max-w-80">{`${what} could not be loaded. ${error.message}`}</p>

      {error.isReplaced
        ? <Button data-first-focus variant="outline" size="sm" onClick={() => void reloadIntoUpdate()}>Reload</Button>
        : <Button data-first-focus variant="outline" size="sm" onClick={onRetry}>Try again</Button>}
    </div>
  );
}

export default LoadFailure;
