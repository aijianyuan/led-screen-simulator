import type { CabinetType } from '@/types/cabinet.types';

export interface CabinetDefinition {
  type: CabinetType;
  width: number;
  height: number;
  name: string;
}

export const CABINET_TYPES: Record<string, CabinetDefinition> = {
  SQUARE_500x500: {
    type: 'square',
    width: 500,
    height: 500,
    name: 'Square 500×500mm',
  },
  RECT_500x1000: {
    type: 'rectangle',
    width: 500,
    height: 1000,
    name: 'Rectangle 500×1000mm',
  },
  TRIANGLE_500: {
    type: 'triangle',
    width: 500,
    height: 500,
    name: 'Triangle 500mm',
  },
  QUARTER_CIRCLE_500: {
    type: 'quarterCircle',
    width: 500,
    height: 500,
    name: 'Quarter Circle 500mm',
  },
} as const;

export const SNAP_GRID_SIZE = 250;
export const MIN_ZOOM = 0.1;
export const MAX_ZOOM = 5;
export const ZOOM_STEP = 0.1;
