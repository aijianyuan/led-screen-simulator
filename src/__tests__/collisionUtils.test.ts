import { describe, it, expect } from 'vitest';
import { checkCollision, checkCollisionWithExisting } from '@/utils/collisionUtils';
import type { Cabinet } from '@/types/cabinet.types';

describe('collisionUtils', () => {
  describe('checkCollision', () => {
    it('should detect overlapping rectangles', () => {
      const pos1 = { x: 0, y: 0 };
      const dim1 = { width: 500, height: 500 };
      const pos2 = { x: 250, y: 250 };
      const dim2 = { width: 500, height: 500 };

      expect(checkCollision(pos1, dim1, pos2, dim2)).toBe(true);
    });

    it('should not detect collision for separate rectangles', () => {
      const pos1 = { x: 0, y: 0 };
      const dim1 = { width: 500, height: 500 };
      const pos2 = { x: 600, y: 600 };
      const dim2 = { width: 500, height: 500 };

      expect(checkCollision(pos1, dim1, pos2, dim2)).toBe(false);
    });

    it('should detect collision when touching edges', () => {
      const pos1 = { x: 0, y: 0 };
      const dim1 = { width: 500, height: 500 };
      const pos2 = { x: 500, y: 0 };
      const dim2 = { width: 500, height: 500 };

      // Touching edges should not be considered collision
      expect(checkCollision(pos1, dim1, pos2, dim2)).toBe(false);
    });

    it('should detect collision with partial overlap', () => {
      const pos1 = { x: 0, y: 0 };
      const dim1 = { width: 500, height: 500 };
      const pos2 = { x: 400, y: 400 };
      const dim2 = { width: 500, height: 500 };

      expect(checkCollision(pos1, dim1, pos2, dim2)).toBe(true);
    });
  });

  describe('checkCollisionWithExisting', () => {
    it('should return true when colliding with existing cabinet', () => {
      const existingCabinet: Cabinet = {
        id: 'existing-1',
        type: 'square',
        position: { x: 250, y: 250 },
        rotation: 0,
        dimensions: { width: 500, height: 500 },
      };

      const newCabinet: Cabinet = {
        id: 'new-1',
        type: 'square',
        position: { x: 0, y: 0 },
        rotation: 0,
        dimensions: { width: 500, height: 500 },
      };

      const result = checkCollisionWithExisting(
        newCabinet,
        { x: 250, y: 250 },
        [existingCabinet],
        []
      );

      expect(result).toBe(true);
    });

    it('should return false when no collision', () => {
      const existingCabinet: Cabinet = {
        id: 'existing-1',
        type: 'square',
        position: { x: 0, y: 0 },
        rotation: 0,
        dimensions: { width: 500, height: 500 },
      };

      const newCabinet: Cabinet = {
        id: 'new-1',
        type: 'square',
        position: { x: 0, y: 0 },
        rotation: 0,
        dimensions: { width: 500, height: 500 },
      };

      const result = checkCollisionWithExisting(
        newCabinet,
        { x: 1000, y: 1000 },
        [existingCabinet],
        []
      );

      expect(result).toBe(false);
    });

    it('should exclude specified cabinet from collision check', () => {
      const cabinet1: Cabinet = {
        id: 'cabinet-1',
        type: 'square',
        position: { x: 0, y: 0 },
        rotation: 0,
        dimensions: { width: 500, height: 500 },
      };

      const result = checkCollisionWithExisting(
        cabinet1,
        { x: 0, y: 0 },
        [cabinet1],
        ['cabinet-1']
      );

      expect(result).toBe(false);
    });
  });
});
