import type { JSX } from "react";

import type { IOptionMoreProps } from "../../../core/types/props/option-more.props.type.ts";

import { ChevronRight } from "lucide-react";
import { useId, useState } from "react";
import { cn } from "../../../core/utils/cn.ts";
import { Button } from "../../ui/button.tsx";



/**
 * @description
 * The options that are seldom touched, put away under a button that shows them and hides them again
 *
 * @param props - The option more props
 * @returns The rendered button, and the options while they show
 */
function OptionMore(props: IOptionMoreProps): JSX.Element {
  const { initially, children } = props;
  const [shown, setShown] = useState(initially);
  const id = useId();

  return (
    <>
      <Button
        variant="ghost"
        aria-expanded={shown}
        aria-controls={id}
        className="-mx-2 my-1 justify-start gap-1.5 px-2 aria-expanded:bg-transparent aria-expanded:hover:bg-muted"
        onClick={() => setShown(!shown)}
      >
        <ChevronRight className={cn("size-3.5 transition-transform", shown && "rotate-90")} />
        More
      </Button>

      <div id={id} hidden={!shown}>{shown && children}</div>
    </>
  );
}

export default OptionMore;
