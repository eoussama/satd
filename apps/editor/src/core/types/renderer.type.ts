/**
 * @description
 * What draws the stage: an object that keeps its canvases showing the stores for as long as it lives.
 * It draws by itself, on the next animation frame after something it shows has changed, and never otherwise.
 */
export interface IRenderer {

  /**
   * @description
   * Stop drawing and listening, and take the canvases out of the stage
   */
  readonly dispose: () => void;
}
