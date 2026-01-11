export const GRID = 128; // 128x128 grid
export const CELLS = GRID * GRID; // 16384
export const LAYER_BYTES = Math.ceil(CELLS / 8); // 2048 bytes

export const redisLayerKey = (layer: number) =>
  `thecube:layer:${layer}:bits`;
