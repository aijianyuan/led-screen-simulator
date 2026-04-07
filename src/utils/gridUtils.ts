import { SNAP_GRID_SIZE } from '@/constants/cabinets';

export function snapToGrid(value: number): number {
  return Math.round(value / SNAP_GRID_SIZE) * SNAP_GRID_SIZE;
}

export function snapPosition(x: number, y: number): { x: number; y: number } {
  return {
    x: snapToGrid(x),
    y: snapToGrid(y),
  };
}
