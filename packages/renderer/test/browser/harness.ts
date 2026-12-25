import { invariant, isDefined } from "@eoussama/core";

import { createRenderer } from "../../src/index.ts";
import { exhaust, loseContext, resize } from "./lifetime.ts";
import { measure } from "./measure.ts";
import { paintScene } from "./paint.ts";
import { showView } from "./view.ts";



const canvas = document.querySelector("canvas");

invariant(isDefined(canvas), "the page has a canvas");

const [error, renderer] = createRenderer(canvas.getContext("webgl2", { antialias: false, preserveDrawingBuffer: true }));

invariant(isDefined(renderer), `the renderer is created: ${error?.message}`);

window.harness = {
  paint: name => paintScene(renderer, name),
  view: view => showView(renderer, canvas, view),
  measure: commands => measure(renderer, canvas, commands),
  lose: () => loseContext(renderer, canvas),
  resize: () => resize(renderer),
  exhaust: () => exhaust(renderer, canvas),
};
