import type { JSX } from "react";

import type { ILoadFailureProps } from "../../../core/types/props/load-failure.props.type.ts";

import { Button } from "../../ui/button.tsx";



/**
 * @description
 * What stands in the place of a part of the editor that could not be loaded, with the way to try again
 *
 * @param props - The load failure props
 * @returns The rendered notice
 */
function LoadFailure(props: ILoadFailureProps): JSX.Element {
  const { what, onRetry } = props;

  return (
    <div role="alert" className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center text-xs text-muted-foreground">
      <p>{`${what} could not be loaded. Check the connection and try again.`}</p>

      <Button variant="outline" size="sm" onClick={onRetry}>Try again</Button>
    </div>
  );
}

export default LoadFailure;
