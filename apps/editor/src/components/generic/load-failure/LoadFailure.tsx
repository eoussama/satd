import type { JSX } from "react";

import type { ILoadFailureProps } from "../../../core/types/props/load-failure.props.type.ts";

import { t } from "@satd/language";
import { reopenEditor } from "../../../core/app/reopen.helper.ts";
import { Button } from "../../ui/button.tsx";



/**
 * @description
 * What stands in the place of a part of the editor that could not be loaded: why, with the way on.
 * That is to try again, or to reload the editor where that is what gets the part.
 *
 * @param props - The load failure props
 * @returns The rendered notice
 */
function LoadFailure(props: ILoadFailureProps): JSX.Element {
  const { what, error, onRetry } = props;

  return (
    <div role="alert" className="flex flex-1 flex-col items-center justify-center gap-3 px-6 py-5 text-center text-xs text-pretty text-muted-foreground">
      <p className="max-w-80">{t("generic.whatCouldNotBeLoadedMessage", { what, message: error.message })}</p>

      {error.needsReload
        ? <Button data-first-focus variant="outline" size="sm" onClick={() => void reopenEditor()}>{t("generic.loadFailure.reload")}</Button>
        : <Button data-first-focus variant="outline" size="sm" onClick={onRetry}>{t("generic.loadFailure.tryAgain")}</Button>}
    </div>
  );
}

export default LoadFailure;
