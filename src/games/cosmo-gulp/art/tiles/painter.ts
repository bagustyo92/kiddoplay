/** Paints one square atlas tile. Origin top left, `size` in canvas pixels. White shows the part's own colour. */
export type TilePainter = (ctx: CanvasRenderingContext2D, size: number) => void;
