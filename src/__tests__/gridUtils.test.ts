import { describe, it, expect } from 'vitest';
import { snapToGrid, snapPosition } from '@/utils/gridUtils';

describe('gridUtils', () => {
  describe('snapToGrid', () => {
    it('should snap value to nearest grid point', () => {
      expect(snapToGrid(0)).toBe(0);
      expect(snapToGrid(250)).toBe(250);
      expect(snapToGrid(500)).toBe(500);
    });

    it('should snap values between grid points', () => {
      expect(snapToGrid(100)).toBe(0);
      expect(snapToGrid(200)).toBe(250);
      expect(snapToGrid(400)).toBe(500);
    });

    it('should handle negative values', () => {
      expect(snapToGrid(-100)).toBeCloseTo(0, 0);
      expect(snapToGrid(-200)).toBe(-250);
      expect(snapToGrid(-400)).toBe(-500);
    });
  });

  describe('snapPosition', () => {
    it('should snap both x and y coordinates', () => {
      const result = snapPosition(100, 200);
      expect(result.x).toBe(0);
      expect(result.y).toBe(250);
    });
  });
});
